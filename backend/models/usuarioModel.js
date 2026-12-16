const { pool } = require("../config/database");

// Buscar un usuario por correo
async function buscarPorCorreo(correo) {
  const [rows] = await pool.execute(
    `SELECT id_usuario, nombres, apellidos, correo,
                password_hash, rol, estado
         FROM usuarios
         WHERE correo = ?
         LIMIT 1`,
    [correo],
  );

  return rows[0] || null;
}

// Buscar un usuario por identificador
async function buscarPorId(id_usuario) {
  const [rows] = await pool.execute(
    `SELECT id_usuario, nombres, apellidos,
                correo, rol, estado
         FROM usuarios
         WHERE id_usuario = ?
         LIMIT 1`,
    [id_usuario],
  );

  return rows[0] || null;
}

// Crear usuario y su perfil académico en una transacción
async function crearUsuarioConPerfil(usuario) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const {
      nombres,
      apellidos,
      correo,
      password_hash,
      rol,
      codigo_estudiante,
      curso,
      paralelo,
      especialidad,
    } = usuario;

    // Crear cuenta general
    const [resultado] = await connection.execute(
      `INSERT INTO usuarios
                (nombres, apellidos, correo, password_hash, rol)
             VALUES (?, ?, ?, ?, ?)`,
      [nombres, apellidos, correo, password_hash, rol],
    );

    const id_usuario = resultado.insertId;

    // Crear perfil según el rol
    if (rol === "ESTUDIANTE") {
      await connection.execute(
        `INSERT INTO estudiantes
                    (id_usuario, codigo_estudiante, curso, paralelo)
                 VALUES (?, ?, ?, ?)`,
        [id_usuario, codigo_estudiante, curso, paralelo],
      );
    }

    if (rol === "DOCENTE") {
      await connection.execute(
        `INSERT INTO docentes
                    (id_usuario, especialidad)
                 VALUES (?, ?)`,
        [id_usuario, especialidad || null],
      );
    }

    await connection.commit();

    return id_usuario;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  buscarPorCorreo,
  buscarPorId,
  crearUsuarioConPerfil,
};
