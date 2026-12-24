const { pool } = require("../config/database");

// Obtener el perfil docente del usuario autenticado.
async function buscarIdDocentePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_docente
     FROM docentes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_docente : null;
}

// Listar respuestas pendientes de revisión del docente.
async function listarPendientes(id_evaluacion, id_docente) {
  const [filas] = await pool.execute(
    `SELECT
       r.id_respuesta,
       r.id_intento,
       r.id_pregunta,
       r.id_opcion,
       r.respuesta_texto,
       r.archivo_url,
       r.estado_revision,
       r.fecha_respuesta,
       p.enunciado,
       p.tipo_pregunta,
       p.puntaje_maximo,
       p.id_competencia,
       c.nombre AS competencia,
       e.id_evaluacion,
       e.titulo AS evaluacion,
       i.id_estudiante,
       u.nombres,
       u.apellidos,
       u.correo
     FROM respuestas_estudiante r
     INNER JOIN preguntas_evaluacion p
       ON r.id_pregunta = p.id_pregunta
     INNER JOIN competencias c
       ON p.id_competencia = c.id_competencia
     INNER JOIN intentos_evaluacion i
       ON r.id_intento = i.id_intento
     INNER JOIN evaluaciones e
       ON i.id_evaluacion = e.id_evaluacion
     INNER JOIN docentes d
       ON e.id_docente = d.id_docente
     INNER JOIN estudiantes es
       ON i.id_estudiante = es.id_estudiante
     INNER JOIN usuarios u
       ON es.id_usuario = u.id_usuario
     WHERE e.id_evaluacion = ?
       AND e.id_docente = ?
       AND i.estado = 'FINALIZADO'
       AND r.estado_revision = 'PENDIENTE_REVISION'
     ORDER BY i.id_intento DESC, p.orden ASC`,
    [id_evaluacion, id_docente],
  );

  return filas;
}

// Buscar un audio verificando que pertenezca a una evaluación del docente.
async function buscarAudio(id_respuesta, id_docente) {
  const [filas] = await pool.execute(
    `SELECT
       r.id_respuesta,
       r.archivo_url,
       p.tipo_pregunta,
       e.id_docente,
       i.estado AS estado_intento
     FROM respuestas_estudiante r
     INNER JOIN preguntas_evaluacion p
       ON r.id_pregunta = p.id_pregunta
     INNER JOIN intentos_evaluacion i
       ON r.id_intento = i.id_intento
     INNER JOIN evaluaciones e
       ON i.id_evaluacion = e.id_evaluacion
     WHERE r.id_respuesta = ?
       AND e.id_docente = ?
       AND p.tipo_pregunta = 'AUDIO'
       AND i.estado = 'FINALIZADO'`,
    [id_respuesta, id_docente],
  );

  return filas.length > 0 ? filas[0] : null;
}

// Calificar una respuesta abierta o de audio.
async function calificarRespuesta(
  id_respuesta,
  id_docente,
  calificacion,
  observacion,
) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [filas] = await connection.execute(
      `SELECT
         r.id_respuesta,
         r.estado_revision,
         p.tipo_pregunta,
         p.puntaje_maximo
       FROM respuestas_estudiante r
       INNER JOIN preguntas_evaluacion p
         ON r.id_pregunta = p.id_pregunta
       INNER JOIN intentos_evaluacion i
         ON r.id_intento = i.id_intento
       INNER JOIN evaluaciones e
         ON i.id_evaluacion = e.id_evaluacion
       WHERE r.id_respuesta = ?
         AND e.id_docente = ?
         AND i.estado = 'FINALIZADO'
       FOR UPDATE`,
      [id_respuesta, id_docente],
    );

    if (filas.length === 0) {
      await connection.rollback();
      return { error: "RESPUESTA_NO_ENCONTRADA" };
    }

    const respuesta = filas[0];

    if (!["RESPUESTA_ABIERTA", "AUDIO"].includes(respuesta.tipo_pregunta)) {
      await connection.rollback();
      return { error: "RESPUESTA_NO_MANUAL" };
    }

    if (respuesta.estado_revision !== "PENDIENTE_REVISION") {
      await connection.rollback();
      return { error: "RESPUESTA_YA_REVISADA" };
    }

    if (
      Number(calificacion) < 0 ||
      Number(calificacion) > Number(respuesta.puntaje_maximo)
    ) {
      await connection.rollback();
      return { error: "CALIFICACION_FUERA_DE_RANGO" };
    }

    await connection.execute(
      `UPDATE respuestas_estudiante
       SET calificacion_obtenida = ?,
           estado_revision = 'CALIFICADA_MANUAL',
           observacion = ?,
           fecha_revision = NOW()
       WHERE id_respuesta = ?`,
      [calificacion, observacion, id_respuesta],
    );

    await connection.commit();

    return {
      id_respuesta,
      calificacion_obtenida: Number(calificacion),
      estado_revision: "CALIFICADA_MANUAL",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  buscarIdDocentePorUsuario,
  listarPendientes,
  buscarAudio,
  calificarRespuesta,
};
