const { pool } = require("../config/database");

// Buscar el perfil de docente según el usuario autenticado
async function buscarIdDocentePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_docente
     FROM docentes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_docente : null;
}

// Comprobar que todas las competencias existan y estén activas
async function validarCompetencias(id_competencias) {
  const placeholders = id_competencias.map(() => "?").join(",");

  const [filas] = await pool.execute(
    `SELECT id_competencia, nombre
     FROM competencias
     WHERE id_competencia IN (${placeholders})
       AND estado = 'ACTIVA'`,
    id_competencias,
  );

  return filas.length === id_competencias.length;
}

// Registrar evaluación y sus competencias en una transacción
async function crearEvaluacion(evaluacion) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      id_docente,
      titulo,
      descripcion,
      fecha_inicio,
      fecha_fin,
      estado,
      id_competencias,
    } = evaluacion;

    // Insertar evaluación principal
    const [resultado] = await connection.execute(
      `INSERT INTO evaluaciones (
        id_docente,
        titulo,
        descripcion,
        fecha_inicio,
        fecha_fin,
        estado
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id_docente,
        titulo,
        descripcion || null,
        fecha_inicio || null,
        fecha_fin || null,
        estado || "BORRADOR",
      ],
    );

    const id_evaluacion = resultado.insertId;

    // Asociar las competencias seleccionadas
    const valores = id_competencias.map((id_competencia) => [
      id_evaluacion,
      id_competencia,
    ]);

    await connection.query(
      `INSERT INTO evaluacion_competencias
       (id_evaluacion, id_competencia)
       VALUES ?`,
      [valores],
    );

    await connection.commit();

    return id_evaluacion;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Listar evaluaciones pertenecientes a un docente
async function listarPorDocente(id_docente) {
  const [filas] = await pool.execute(
    `SELECT
       e.id_evaluacion,
       e.titulo,
       e.descripcion,
       e.fecha_inicio,
       e.fecha_fin,
       e.estado,
       e.fecha_creacion,
       GROUP_CONCAT(
         c.nombre
         ORDER BY c.id_competencia
         SEPARATOR ', '
       ) AS competencias,
       COUNT(ec.id_competencia) AS total_competencias
     FROM evaluaciones e
     INNER JOIN evaluacion_competencias ec
       ON e.id_evaluacion = ec.id_evaluacion
     INNER JOIN competencias c
       ON ec.id_competencia = c.id_competencia
     WHERE e.id_docente = ?
     GROUP BY
       e.id_evaluacion,
       e.titulo,
       e.descripcion,
       e.fecha_inicio,
       e.fecha_fin,
       e.estado,
       e.fecha_creacion
     ORDER BY e.id_evaluacion DESC`,
    [id_docente],
  );

  return filas;
}
async function buscarPorIdYDocente(id_evaluacion, id_docente) {
  const [filas] = await pool.execute(
    `SELECT id_evaluacion, titulo, descripcion, fecha_inicio, fecha_fin, estado
     FROM evaluaciones
     WHERE id_evaluacion = ? AND id_docente = ?`,
    [id_evaluacion, id_docente],
  );

  return filas.length > 0 ? filas[0] : null;
}

async function actualizarEvaluacion(id_evaluacion, evaluacion) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { titulo, descripcion, fecha_inicio, fecha_fin, id_competencias } =
      evaluacion;

    await connection.execute(
      `UPDATE evaluaciones
       SET titulo = ?, descripcion = ?, fecha_inicio = ?, fecha_fin = ?
       WHERE id_evaluacion = ?`,
      [
        titulo,
        descripcion || null,
        fecha_inicio || null,
        fecha_fin || null,
        id_evaluacion,
      ],
    );

    // Reemplazar las competencias asociadas.
    await connection.execute(
      `DELETE FROM evaluacion_competencias
       WHERE id_evaluacion = ?`,
      [id_evaluacion],
    );

    const asociaciones = id_competencias.map((id_competencia) => [
      id_evaluacion,
      id_competencia,
    ]);

    await connection.query(
      `INSERT INTO evaluacion_competencias
       (id_evaluacion, id_competencia)
       VALUES ?`,
      [asociaciones],
    );

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function cambiarEstadoEvaluacion(id_evaluacion, estado) {
  const [resultado] = await pool.execute(
    `UPDATE evaluaciones
     SET estado = ?
     WHERE id_evaluacion = ?`,
    [estado, id_evaluacion],
  );

  return resultado.affectedRows > 0;
}

module.exports = {
  buscarIdDocentePorUsuario,
  validarCompetencias,
  crearEvaluacion,
  listarPorDocente,
  buscarPorIdYDocente,
  actualizarEvaluacion,
  cambiarEstadoEvaluacion,
};
