const { pool } = require("../config/database");

async function buscarIdEstudiantePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_estudiante
     FROM estudiantes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_estudiante : null;
}

// Consultar las preguntas disponibles de un intento.
async function listarPreguntasPorIntento(id_intento, id_estudiante) {
  const [intentos] = await pool.execute(
    `SELECT i.id_intento, i.id_evaluacion, i.estado,
            e.estado AS estado_evaluacion
     FROM intentos_evaluacion i
     INNER JOIN evaluaciones e
       ON i.id_evaluacion = e.id_evaluacion
     WHERE i.id_intento = ?
       AND i.id_estudiante = ?
       AND i.estado = 'EN_PROCESO'
       AND e.estado = 'PUBLICADA'
       AND (e.fecha_inicio IS NULL OR e.fecha_inicio <= NOW())
       AND (e.fecha_fin IS NULL OR e.fecha_fin >= NOW())`,
    [id_intento, id_estudiante],
  );

  if (intentos.length === 0) {
    return { error: "INTENTO_NO_DISPONIBLE" };
  }

  const id_evaluacion = intentos[0].id_evaluacion;

  const [preguntas] = await pool.execute(
    `SELECT
       p.id_pregunta,
       p.enunciado,
       p.tipo_pregunta,
       p.puntaje_maximo,
       p.orden,
       c.nombre AS competencia
     FROM preguntas_evaluacion p
     INNER JOIN competencias c
       ON p.id_competencia = c.id_competencia
     WHERE p.id_evaluacion = ?
       AND p.estado = 'ACTIVA'
     ORDER BY p.orden ASC, p.id_pregunta ASC`,
    [id_evaluacion],
  );

  const ids = preguntas.map((p) => p.id_pregunta);

  let opciones = [];

  if (ids.length > 0) {
    const placeholders = ids.map(() => "?").join(",");

    // Importante: nunca enviar es_correcta al estudiante.
    const [filas] = await pool.execute(
      `SELECT
         id_opcion,
         id_pregunta,
         texto_opcion,
         orden
       FROM opciones_pregunta
       WHERE id_pregunta IN (${placeholders})
       ORDER BY orden ASC`,
      ids,
    );

    opciones = filas;
  }

  return {
    datos: preguntas.map((p) => ({
      ...p,
      opciones: opciones.filter((o) => o.id_pregunta === p.id_pregunta),
    })),
  };
}

// Registrar o actualizar una respuesta.
async function guardarRespuesta(datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Bloquear el intento durante el registro.
    const [intentos] = await connection.execute(
      `SELECT i.id_intento, i.id_evaluacion
       FROM intentos_evaluacion i
       INNER JOIN evaluaciones e
         ON i.id_evaluacion = e.id_evaluacion
       WHERE i.id_intento = ?
         AND i.id_estudiante = ?
         AND i.estado = 'EN_PROCESO'
         AND e.estado = 'PUBLICADA'
         AND (e.fecha_inicio IS NULL OR e.fecha_inicio <= NOW())
         AND (e.fecha_fin IS NULL OR e.fecha_fin >= NOW())
       FOR UPDATE`,
      [datos.id_intento, datos.id_estudiante],
    );

    if (intentos.length === 0) {
      await connection.rollback();
      return { error: "INTENTO_NO_DISPONIBLE" };
    }

    const id_evaluacion = intentos[0].id_evaluacion;

    // Comprobar que la pregunta pertenece a la evaluación.
    const [preguntas] = await connection.execute(
      `SELECT id_pregunta, tipo_pregunta, puntaje_maximo
       FROM preguntas_evaluacion
       WHERE id_pregunta = ?
         AND id_evaluacion = ?
         AND estado = 'ACTIVA'`,
      [datos.id_pregunta, id_evaluacion],
    );

    if (preguntas.length === 0) {
      await connection.rollback();
      return { error: "PREGUNTA_NO_DISPONIBLE" };
    }

    const pregunta = preguntas[0];

    const esObjetiva = ["OPCION_MULTIPLE", "VERDADERO_FALSO"].includes(
      pregunta.tipo_pregunta,
    );

    if (
      esObjetiva &&
      (!datos.id_opcion || datos.respuesta_texto || datos.archivo_url)
    ) {
      await connection.rollback();
      return { error: "FORMATO_RESPUESTA_INVALIDO" };
    }

    if (
      pregunta.tipo_pregunta === "RESPUESTA_ABIERTA" &&
      (!datos.respuesta_texto || datos.archivo_url || datos.id_opcion)
    ) {
      await connection.rollback();
      return { error: "FORMATO_RESPUESTA_INVALIDO" };
    }

    if (
      pregunta.tipo_pregunta === "AUDIO" &&
      (!datos.archivo_url || datos.respuesta_texto || datos.id_opcion)
    ) {
      await connection.rollback();
      return { error: "FORMATO_RESPUESTA_INVALIDO" };
    }

    let calificacion = null;
    let estado_revision = "PENDIENTE_REVISION";
    let id_opcion = null;
    let respuesta_texto = null;
    let archivo_url = null;

    if (
      pregunta.tipo_pregunta === "OPCION_MULTIPLE" ||
      pregunta.tipo_pregunta === "VERDADERO_FALSO"
    ) {
      const [opciones] = await connection.execute(
        `SELECT id_opcion, es_correcta
         FROM opciones_pregunta
         WHERE id_opcion = ?
           AND id_pregunta = ?`,
        [datos.id_opcion, datos.id_pregunta],
      );

      if (opciones.length === 0) {
        await connection.rollback();
        return { error: "OPCION_NO_VALIDA" };
      }

      id_opcion = datos.id_opcion;

      calificacion = opciones[0].es_correcta
        ? Number(pregunta.puntaje_maximo)
        : 0;

      estado_revision = "AUTO_CALIFICADA";
    } else if (pregunta.tipo_pregunta === "RESPUESTA_ABIERTA") {
      respuesta_texto = datos.respuesta_texto;
    } else if (pregunta.tipo_pregunta === "AUDIO") {
      archivo_url = datos.archivo_url;
    }

    // La restricción UNIQUE permite actualizar la respuesta
    // si el estudiante ya había respondido esta pregunta.
    const [resultado] = await connection.execute(
      `INSERT INTO respuestas_estudiante (
         id_intento,
         id_pregunta,
         id_opcion,
         respuesta_texto,
         archivo_url,
         calificacion_obtenida,
         estado_revision
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         id_opcion = VALUES(id_opcion),
         respuesta_texto = VALUES(respuesta_texto),
         archivo_url = VALUES(archivo_url),
         calificacion_obtenida = VALUES(calificacion_obtenida),
         estado_revision = VALUES(estado_revision),
         observacion = NULL,
         fecha_revision = NULL,
         fecha_respuesta = CURRENT_TIMESTAMP`,
      [
        datos.id_intento,
        datos.id_pregunta,
        id_opcion,
        respuesta_texto,
        archivo_url,
        calificacion,
        estado_revision,
      ],
    );

    await connection.commit();

    return {
      id_respuesta: resultado.insertId || null,
      calificacion_obtenida: calificacion,
      estado_revision,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  buscarIdEstudiantePorUsuario,
  listarPreguntasPorIntento,
  guardarRespuesta,
};
