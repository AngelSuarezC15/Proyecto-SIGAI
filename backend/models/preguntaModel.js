const { pool } = require("../config/database");

// Obtener el ID del docente relacionado con el usuario autenticado.
async function buscarIdDocentePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_docente
     FROM docentes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_docente : null;
}

// Comprobar que la evaluación pertenece al docente.
async function verificarEvaluacionDocente(id_evaluacion, id_docente) {
  const [filas] = await pool.execute(
    `SELECT id_evaluacion
     FROM evaluaciones
     WHERE id_evaluacion = ?
       AND id_docente = ?`,
    [id_evaluacion, id_docente],
  );

  return filas.length > 0;
}

// Comprobar que la competencia está asociada a la evaluación.
async function verificarCompetenciaEvaluacion(id_evaluacion, id_competencia) {
  const [filas] = await pool.execute(
    `SELECT id_competencia
     FROM evaluacion_competencias
     WHERE id_evaluacion = ?
       AND id_competencia = ?`,
    [id_evaluacion, id_competencia],
  );

  return filas.length > 0;
}

// Consultar preguntas de una evaluación, incluyendo sus opciones.
async function listarPorEvaluacion(id_evaluacion, id_docente) {
  const [preguntas] = await pool.execute(
    `SELECT
       p.id_pregunta,
       p.id_evaluacion,
       p.id_competencia,
       c.nombre AS competencia,
       p.enunciado,
       p.tipo_pregunta,
       p.puntaje_maximo,
       p.orden,
       p.estado,
       p.fecha_creacion
     FROM preguntas_evaluacion p
     INNER JOIN competencias c
       ON p.id_competencia = c.id_competencia
     INNER JOIN evaluaciones e
       ON p.id_evaluacion = e.id_evaluacion
     WHERE p.id_evaluacion = ?
       AND e.id_docente = ?
     ORDER BY p.orden ASC, p.id_pregunta ASC`,
    [id_evaluacion, id_docente],
  );

  if (preguntas.length === 0) {
    return [];
  }

  const ids = preguntas.map((p) => p.id_pregunta);
  const placeholders = ids.map(() => "?").join(",");

  const [opciones] = await pool.execute(
    `SELECT
       id_opcion,
       id_pregunta,
       texto_opcion,
       es_correcta,
       orden
     FROM opciones_pregunta
     WHERE id_pregunta IN (${placeholders})
     ORDER BY orden ASC`,
    ids,
  );

  return preguntas.map((pregunta) => ({
    ...pregunta,
    opciones: opciones.filter(
      (opcion) => opcion.id_pregunta === pregunta.id_pregunta,
    ),
  }));
}

// Registrar una pregunta y sus opciones.
async function crearPregunta(datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [evaluaciones] = await connection.execute(
      `SELECT id_evaluacion
       FROM evaluaciones
       WHERE id_evaluacion = ?
         AND id_docente = ?
       FOR UPDATE`,
      [datos.id_evaluacion, datos.id_docente],
    );

    if (evaluaciones.length === 0) {
      await connection.rollback();
      return { error: "EVALUACION_NO_ENCONTRADA" };
    }

    const [competencias] = await connection.execute(
      `SELECT id_competencia
       FROM evaluacion_competencias
       WHERE id_evaluacion = ?
         AND id_competencia = ?`,
      [datos.id_evaluacion, datos.id_competencia],
    );

    if (competencias.length === 0) {
      await connection.rollback();
      return { error: "COMPETENCIA_NO_ASOCIADA" };
    }

    const [resultado] = await connection.execute(
      `INSERT INTO preguntas_evaluacion
       (
         id_evaluacion,
         id_competencia,
         enunciado,
         tipo_pregunta,
         puntaje_maximo,
         orden
       )
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        datos.id_evaluacion,
        datos.id_competencia,
        datos.enunciado,
        datos.tipo_pregunta,
        datos.puntaje_maximo,
        datos.orden,
      ],
    );

    const id_pregunta = resultado.insertId;

    for (const opcion of datos.opciones || []) {
      await connection.execute(
        `INSERT INTO opciones_pregunta
         (id_pregunta, texto_opcion, es_correcta, orden)
         VALUES (?, ?, ?, ?)`,
        [id_pregunta, opcion.texto_opcion, opcion.es_correcta, opcion.orden],
      );
    }

    await connection.commit();

    return { id_pregunta };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Comprobar si una pregunta ya tiene respuestas registradas.
async function tieneRespuestas(id_pregunta) {
  const [filas] = await pool.execute(
    `SELECT id_respuesta
     FROM respuestas_estudiante
     WHERE id_pregunta = ?
     LIMIT 1`,
    [id_pregunta],
  );

  return filas.length > 0;
}

// Editar pregunta y reemplazar sus opciones.
async function actualizarPregunta(id_pregunta, datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [preguntas] = await connection.execute(
      `SELECT p.id_pregunta, p.id_evaluacion
       FROM preguntas_evaluacion p
       INNER JOIN evaluaciones e
         ON p.id_evaluacion = e.id_evaluacion
       WHERE p.id_pregunta = ?
         AND e.id_docente = ?
       FOR UPDATE`,
      [id_pregunta, datos.id_docente],
    );

    if (preguntas.length === 0) {
      await connection.rollback();
      return { error: "PREGUNTA_NO_ENCONTRADA" };
    }

    const [respuestas] = await connection.execute(
      `SELECT id_respuesta
       FROM respuestas_estudiante
       WHERE id_pregunta = ?
       LIMIT 1`,
      [id_pregunta],
    );

    if (respuestas.length > 0) {
      await connection.rollback();
      return { error: "PREGUNTA_CON_RESPUESTAS" };
    }

    const pregunta = preguntas[0];

    const [competencias] = await connection.execute(
      `SELECT id_competencia
       FROM evaluacion_competencias
       WHERE id_evaluacion = ?
         AND id_competencia = ?`,
      [pregunta.id_evaluacion, datos.id_competencia],
    );

    if (competencias.length === 0) {
      await connection.rollback();
      return { error: "COMPETENCIA_NO_ASOCIADA" };
    }

    await connection.execute(
      `UPDATE preguntas_evaluacion
       SET id_competencia = ?,
           enunciado = ?,
           tipo_pregunta = ?,
           puntaje_maximo = ?,
           orden = ?
       WHERE id_pregunta = ?`,
      [
        datos.id_competencia,
        datos.enunciado,
        datos.tipo_pregunta,
        datos.puntaje_maximo,
        datos.orden,
        id_pregunta,
      ],
    );

    await connection.execute(
      `DELETE FROM opciones_pregunta
       WHERE id_pregunta = ?`,
      [id_pregunta],
    );

    for (const opcion of datos.opciones || []) {
      await connection.execute(
        `INSERT INTO opciones_pregunta
         (id_pregunta, texto_opcion, es_correcta, orden)
         VALUES (?, ?, ?, ?)`,
        [id_pregunta, opcion.texto_opcion, opcion.es_correcta, opcion.orden],
      );
    }

    await connection.commit();

    return { id_pregunta };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Activar o desactivar una pregunta.
async function cambiarEstadoPregunta(id_pregunta, id_docente, estado) {
  const [resultado] = await pool.execute(
    `UPDATE preguntas_evaluacion p
     INNER JOIN evaluaciones e
       ON p.id_evaluacion = e.id_evaluacion
     SET p.estado = ?
     WHERE p.id_pregunta = ?
       AND e.id_docente = ?`,
    [estado, id_pregunta, id_docente],
  );

  return resultado.affectedRows > 0;
}

module.exports = {
  buscarIdDocentePorUsuario,
  verificarEvaluacionDocente,
  listarPorEvaluacion,
  crearPregunta,
  actualizarPregunta,
  cambiarEstadoPregunta,
};
