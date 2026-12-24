const { pool } = require("../config/database");

// Obtener el ID del estudiante a partir del usuario autenticado.
async function buscarIdEstudiantePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_estudiante
     FROM estudiantes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_estudiante : null;
}

// Consultar evaluaciones publicadas y dentro de su período disponible.
async function listarEvaluacionesDisponibles() {
  const [filas] = await pool.execute(
    `SELECT
        e.id_evaluacion,
        e.titulo,
        e.descripcion,
        e.fecha_inicio,
        e.fecha_fin,
        GROUP_CONCAT(
          c.nombre ORDER BY c.id_competencia SEPARATOR ', '
        ) AS competencias
     FROM evaluaciones e
     INNER JOIN evaluacion_competencias ec
        ON e.id_evaluacion = ec.id_evaluacion
     INNER JOIN competencias c
        ON ec.id_competencia = c.id_competencia
     WHERE e.estado = 'PUBLICADA'
       AND (e.fecha_inicio IS NULL OR e.fecha_inicio <= NOW())
       AND (e.fecha_fin IS NULL OR e.fecha_fin >= NOW())
     GROUP BY
        e.id_evaluacion,
        e.titulo,
        e.descripcion,
        e.fecha_inicio,
        e.fecha_fin
     ORDER BY e.id_evaluacion DESC`,
  );

  return filas;
}

// Registrar un nuevo intento de evaluación.
async function crearIntento(id_evaluacion, id_estudiante) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Bloquear temporalmente la evaluación para evitar
    // asignar simultáneamente el mismo número de intento.
    const [evaluaciones] = await connection.execute(
      `SELECT id_evaluacion, estado, fecha_inicio, fecha_fin
       FROM evaluaciones
       WHERE id_evaluacion = ?
       FOR UPDATE`,
      [id_evaluacion],
    );

    if (evaluaciones.length === 0) {
      await connection.rollback();
      return { error: "EVALUACION_NO_EXISTE" };
    }

    const evaluacion = evaluaciones[0];

    if (evaluacion.estado !== "PUBLICADA") {
      await connection.rollback();
      return { error: "EVALUACION_NO_PUBLICADA" };
    }

    const [disponibilidad] = await connection.execute(
      `SELECT
         (fecha_inicio IS NULL OR fecha_inicio <= NOW()) AS inicio_valido,
         (fecha_fin IS NULL OR fecha_fin >= NOW()) AS fin_valido
       FROM evaluaciones
       WHERE id_evaluacion = ?`,
      [id_evaluacion],
    );

    if (!disponibilidad[0].inicio_valido) {
      await connection.rollback();
      return { error: "EVALUACION_NO_INICIADA" };
    }

    if (!disponibilidad[0].fin_valido) {
      await connection.rollback();
      return { error: "EVALUACION_FINALIZADA" };
    }

    // Calcular el siguiente número de intento del estudiante.
    const [intentos] = await connection.execute(
      `SELECT COALESCE(MAX(numero_intento), 0) + 1 AS siguiente_intento
       FROM intentos_evaluacion
       WHERE id_evaluacion = ?
         AND id_estudiante = ?`,
      [id_evaluacion, id_estudiante],
    );

    const numero_intento = intentos[0].siguiente_intento;

    const [resultado] = await connection.execute(
      `INSERT INTO intentos_evaluacion
       (id_evaluacion, id_estudiante, numero_intento)
       VALUES (?, ?, ?)`,
      [id_evaluacion, id_estudiante, numero_intento],
    );

    await connection.commit();

    return {
      id_intento: resultado.insertId,
      id_evaluacion,
      numero_intento,
      estado: "EN_PROCESO",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Consultar los intentos pertenecientes al estudiante autenticado.
async function listarPorEstudiante(id_estudiante) {
  const [filas] = await pool.execute(
    `SELECT
        i.id_intento,
        i.id_evaluacion,
        e.titulo AS evaluacion,
        i.numero_intento,
        i.fecha_inicio,
        i.fecha_fin,
        i.estado
     FROM intentos_evaluacion i
     INNER JOIN evaluaciones e
        ON i.id_evaluacion = e.id_evaluacion
     WHERE i.id_estudiante = ?
     ORDER BY i.id_intento DESC`,
    [id_estudiante],
  );

  return filas;
}

async function finalizarIntento(id_intento, id_estudiante) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [intentos] = await connection.execute(
      `SELECT id_intento, id_evaluacion, estado
       FROM intentos_evaluacion
       WHERE id_intento = ?
         AND id_estudiante = ?
       FOR UPDATE`,
      [id_intento, id_estudiante],
    );

    if (intentos.length === 0) {
      await connection.rollback();
      return { error: "INTENTO_NO_ENCONTRADO" };
    }

    if (intentos[0].estado !== "EN_PROCESO") {
      await connection.rollback();
      return { error: "INTENTO_NO_EN_PROCESO" };
    }

    const id_evaluacion = intentos[0].id_evaluacion;

    const [pendientes] = await connection.execute(
      `SELECT COUNT(*) AS total
       FROM preguntas_evaluacion p
       LEFT JOIN respuestas_estudiante r
         ON r.id_pregunta = p.id_pregunta
        AND r.id_intento = ?
       WHERE p.id_evaluacion = ?
         AND p.estado = 'ACTIVA'
         AND r.id_respuesta IS NULL`,
      [id_intento, id_evaluacion],
    );

    if (Number(pendientes[0].total) > 0) {
      await connection.rollback();
      return {
        error: "PREGUNTAS_SIN_RESPONDER",
        total: Number(pendientes[0].total),
      };
    }

    await connection.execute(
      `UPDATE intentos_evaluacion
       SET estado = 'FINALIZADO',
           fecha_fin = NOW()
       WHERE id_intento = ?`,
      [id_intento],
    );

    await connection.commit();

    return {
      id_intento,
      estado: "FINALIZADO",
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
  listarEvaluacionesDisponibles,
  crearIntento,
  listarPorEstudiante,
  finalizarIntento,
};
