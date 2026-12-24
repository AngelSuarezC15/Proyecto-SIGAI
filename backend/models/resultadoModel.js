const { pool } = require("../config/database");

async function buscarIdDocentePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_docente
     FROM docentes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_docente : null;
}

async function generarResultados(id_intento, id_docente) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 1. Verificar que el intento esté finalizado
    // y que pertenezca a una evaluación del docente.
    const [intentos] = await connection.execute(
      `SELECT
         i.id_intento,
         i.id_evaluacion,
         i.id_estudiante,
         i.estado
       FROM intentos_evaluacion i
       INNER JOIN evaluaciones e
         ON i.id_evaluacion = e.id_evaluacion
       WHERE i.id_intento = ?
         AND e.id_docente = ?
       FOR UPDATE`,
      [id_intento, id_docente],
    );

    if (intentos.length === 0) {
      await connection.rollback();
      return { error: "INTENTO_NO_ENCONTRADO" };
    }

    if (intentos[0].estado !== "FINALIZADO") {
      await connection.rollback();
      return { error: "INTENTO_NO_FINALIZADO" };
    }

    const id_evaluacion = intentos[0].id_evaluacion;

    // 2. Comprobar que todas las preguntas activas
    // tengan respuesta y calificación.
    const [pendientes] = await connection.execute(
      `SELECT
         COUNT(p.id_pregunta) AS total_preguntas,
         SUM(
           CASE
             WHEN r.id_respuesta IS NULL
               OR r.calificacion_obtenida IS NULL
               OR r.estado_revision NOT IN (
                 'AUTO_CALIFICADA',
                 'CALIFICADA_MANUAL'
               )
             THEN 1
             ELSE 0
           END
         ) AS total_pendientes
       FROM preguntas_evaluacion p
       LEFT JOIN respuestas_estudiante r
         ON r.id_pregunta = p.id_pregunta
        AND r.id_intento = ?
       WHERE p.id_evaluacion = ?
         AND p.estado = 'ACTIVA'`,
      [id_intento, id_evaluacion],
    );

    const totalPreguntas = Number(pendientes[0].total_preguntas);

    const totalPendientes = Number(pendientes[0].total_pendientes || 0);

    if (totalPreguntas === 0) {
      await connection.rollback();
      return { error: "EVALUACION_SIN_PREGUNTAS" };
    }

    if (totalPendientes > 0) {
      await connection.rollback();
      return {
        error: "RESPUESTAS_PENDIENTES",
        total: totalPendientes,
      };
    }

    // 3. Calcular los resultados agrupados por competencia.
    const [resultados] = await connection.execute(
      `SELECT
         p.id_competencia,
         c.nombre AS competencia,
         SUM(r.calificacion_obtenida) AS puntos_obtenidos,
         SUM(p.puntaje_maximo) AS puntaje_maximo,
         ROUND(
           (
             SUM(r.calificacion_obtenida) /
             SUM(p.puntaje_maximo)
           ) * 10,
           2
         ) AS calificacion
       FROM preguntas_evaluacion p
       INNER JOIN competencias c
         ON p.id_competencia = c.id_competencia
       INNER JOIN respuestas_estudiante r
         ON r.id_pregunta = p.id_pregunta
        AND r.id_intento = ?
       WHERE p.id_evaluacion = ?
         AND p.estado = 'ACTIVA'
       GROUP BY p.id_competencia, c.nombre
       ORDER BY p.id_competencia`,
      [id_intento, id_evaluacion],
    );

    if (resultados.length === 0) {
      await connection.rollback();
      return { error: "RESULTADOS_NO_DISPONIBLES" };
    }

    // 4. Guardar o actualizar los resultados por competencia.
    for (const resultado of resultados) {
      await connection.execute(
        `INSERT INTO resultados_competencia (
           id_intento,
           id_competencia,
           calificacion,
           puntaje_maximo,
           observacion
         )
         VALUES (?, ?, ?, 10.00, ?)
         ON DUPLICATE KEY UPDATE
           calificacion = VALUES(calificacion),
           puntaje_maximo = VALUES(puntaje_maximo),
           observacion = VALUES(observacion),
           fecha_registro = CURRENT_TIMESTAMP`,
        [
          id_intento,
          resultado.id_competencia,
          resultado.calificacion,
          `Resultado calculado automáticamente para ${resultado.competencia}.`,
        ],
      );
    }

    await connection.commit();

    return {
      id_intento,
      total_competencias: resultados.length,
      resultados: resultados.map((resultado) => ({
        id_competencia: resultado.id_competencia,
        competencia: resultado.competencia,
        puntos_obtenidos: Number(resultado.puntos_obtenidos),
        puntaje_maximo: Number(resultado.puntaje_maximo),
        calificacion: Number(resultado.calificacion),
        escala: 10,
      })),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listarPorIntento(id_intento, id_docente) {
  const [filas] = await pool.execute(
    `SELECT
       rc.id_resultado,
       rc.id_intento,
       rc.id_competencia,
       c.nombre AS competencia,
       rc.calificacion,
       rc.puntaje_maximo,
       rc.observacion,
       rc.fecha_registro
     FROM resultados_competencia rc
     INNER JOIN competencias c
       ON rc.id_competencia = c.id_competencia
     INNER JOIN intentos_evaluacion i
       ON rc.id_intento = i.id_intento
     INNER JOIN evaluaciones e
       ON i.id_evaluacion = e.id_evaluacion
     WHERE rc.id_intento = ?
       AND e.id_docente = ?
     ORDER BY rc.id_competencia`,
    [id_intento, id_docente],
  );

  return filas;
}

module.exports = {
  buscarIdDocentePorUsuario,
  generarResultados,
  listarPorIntento,
};
