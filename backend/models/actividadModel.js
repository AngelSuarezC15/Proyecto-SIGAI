const { pool } = require("../config/database");

// Obtener el ID del docente según el usuario autenticado
async function buscarIdDocentePorUsuario(id_usuario) {
  const [filas] = await pool.execute(
    `SELECT id_docente
     FROM docentes
     WHERE id_usuario = ?`,
    [id_usuario],
  );

  return filas.length > 0 ? filas[0].id_docente : null;
}

async function buscarCompetenciaActiva(id_competencia) {
  const [filas] = await pool.execute(
    `SELECT id_competencia, nombre
     FROM competencias
     WHERE id_competencia = ?
       AND estado = 'ACTIVA'`,
    [id_competencia],
  );

  return filas.length > 0 ? filas[0] : null;
}

// Listar las actividades registradas por un docente
async function listarPorDocente(id_docente) {
  const [filas] = await pool.execute(
    `SELECT
        a.id_actividad,
        a.titulo,
        a.descripcion,
        a.instrucciones,
        a.nivel,
        a.tipo_actividad,
        a.url_recurso,
        a.estado,
        a.fecha_creacion,
        c.id_competencia,
        c.nombre AS competencia
     FROM actividades a
     INNER JOIN competencias c
        ON a.id_competencia = c.id_competencia
     WHERE a.id_docente = ?
     ORDER BY a.id_actividad DESC`,
    [id_docente],
  );

  return filas;
}

// Registrar una actividad
async function crearActividad(actividad) {
  const {
    id_competencia,
    id_docente,
    titulo,
    descripcion,
    instrucciones,
    nivel,
    tipo_actividad,
    url_recurso,
    estado,
  } = actividad;

  const [resultado] = await pool.execute(
    `INSERT INTO actividades (
        id_competencia,
        id_docente,
        titulo,
        descripcion,
        instrucciones,
        nivel,
        tipo_actividad,
        url_recurso,
        estado
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id_competencia,
      id_docente,
      titulo,
      descripcion || null,
      instrucciones || null,
      nivel || null,
      tipo_actividad || null,
      url_recurso || null,
      estado || "BORRADOR",
    ],
  );

  return resultado.insertId;
}

// Buscar una actividad perteneciente a un docente
async function buscarPorIdYDocente(id_actividad, id_docente) {
  const [filas] = await pool.execute(
    `SELECT *
     FROM actividades
     WHERE id_actividad = ?
       AND id_docente = ?`,
    [id_actividad, id_docente],
  );

  return filas.length > 0 ? filas[0] : null;
}

// Actualizar los datos de una actividad
async function actualizarActividad(id_actividad, id_docente, actividad) {
  const {
    id_competencia,
    titulo,
    descripcion,
    instrucciones,
    nivel,
    tipo_actividad,
    url_recurso,
  } = actividad;

  const [resultado] = await pool.execute(
    `UPDATE actividades
     SET
       id_competencia = ?,
       titulo = ?,
       descripcion = ?,
       instrucciones = ?,
       nivel = ?,
       tipo_actividad = ?,
       url_recurso = ?
     WHERE id_actividad = ?
       AND id_docente = ?`,
    [
      id_competencia,
      titulo,
      descripcion || null,
      instrucciones || null,
      nivel || null,
      tipo_actividad || null,
      url_recurso || null,
      id_actividad,
      id_docente,
    ],
  );

  return resultado.affectedRows;
}

// Cambiar el estado de una actividad
async function cambiarEstadoActividad(id_actividad, id_docente, estado) {
  const [resultado] = await pool.execute(
    `UPDATE actividades
     SET estado = ?
     WHERE id_actividad = ?
       AND id_docente = ?`,
    [estado, id_actividad, id_docente],
  );

  return resultado.affectedRows;
}

module.exports = {
  buscarIdDocentePorUsuario,
  buscarCompetenciaActiva,
  listarPorDocente,
  crearActividad,
  buscarPorIdYDocente,
  actualizarActividad,
  cambiarEstadoActividad,
};
