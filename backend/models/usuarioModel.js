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

// Listar todos los usuarios con sus perfiles
async function listarUsuarios() {
  const [rows] = await pool.execute(
    `SELECT
            u.id_usuario,
            u.nombres,
            u.apellidos,
            u.correo,
            u.rol,
            u.estado,
            u.fecha_creacion,
            u.fecha_actualizacion,
            d.id_docente,
            d.especialidad,
            e.id_estudiante,
            e.codigo_estudiante,
            e.curso,
            e.paralelo
        FROM usuarios u
        LEFT JOIN docentes d
            ON u.id_usuario = d.id_usuario
        LEFT JOIN estudiantes e
            ON u.id_usuario = e.id_usuario
        ORDER BY u.id_usuario DESC`,
  );

  return rows;
}

// Actualizar los datos de un usuario y su perfil
async function actualizarUsuarioConPerfil(id_usuario, datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // Comprobar que el usuario existe y obtener su rol
    const [usuarios] = await connection.execute(
      `SELECT rol
             FROM usuarios
             WHERE id_usuario = ?
             FOR UPDATE`,
      [id_usuario],
    );

    if (usuarios.length === 0) {
      const error = new Error("Usuario no encontrado.");
      error.code = "USER_NOT_FOUND";
      throw error;
    }

    const rol = usuarios[0].rol;

    // Actualizar información general
    await connection.execute(
      `UPDATE usuarios
             SET nombres = ?,
                 apellidos = ?,
                 correo = ?
             WHERE id_usuario = ?`,
      [datos.nombres, datos.apellidos, datos.correo, id_usuario],
    );

    // Actualizar información específica según el rol
    if (rol === "DOCENTE") {
      await connection.execute(
        `UPDATE docentes
                 SET especialidad = ?
                 WHERE id_usuario = ?`,
        [datos.especialidad || null, id_usuario],
      );
    }

    if (rol === "ESTUDIANTE") {
      await connection.execute(
        `UPDATE estudiantes
                 SET codigo_estudiante = ?,
                     curso = ?,
                     paralelo = ?
                 WHERE id_usuario = ?`,
        [datos.codigo_estudiante, datos.curso, datos.paralelo, id_usuario],
      );
    }

    await connection.commit();

    return rol;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function cambiarEstadoUsuario(id_usuario, estado) {
  const [resultado] = await pool.execute(
    `UPDATE usuarios
     SET estado = ?
     WHERE id_usuario = ?`,
    [estado, id_usuario],
  );

  return resultado.affectedRows;
}

module.exports = {
  buscarPorCorreo,
  buscarPorId,
  crearUsuarioConPerfil,
  listarUsuarios,
  actualizarUsuarioConPerfil,
  cambiarEstadoUsuario,
};
