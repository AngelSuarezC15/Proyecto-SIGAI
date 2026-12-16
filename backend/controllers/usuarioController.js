const bcrypt = require("bcryptjs");
const usuarioModel = require("../models/usuarioModel");

// Registrar docentes y estudiantes
async function registrarUsuario(req, res) {
  try {
    const {
      nombres,
      apellidos,
      correo,
      password,
      rol,
      codigo_estudiante,
      curso,
      paralelo,
      especialidad,
    } = req.body;

    // Verificar si el correo ya está registrado
    const usuarioExistente = await usuarioModel.buscarPorCorreo(correo);

    if (usuarioExistente) {
      return res.status(409).json({
        mensaje: "El correo electrónico ya está registrado.",
      });
    }

    // Proteger la contraseña
    const password_hash = await bcrypt.hash(password, 12);

    // Preparar información del usuario
    const nuevoUsuario = {
      nombres,
      apellidos,
      correo,
      password_hash,
      rol,
      codigo_estudiante,
      curso,
      paralelo,
      especialidad,
    };

    // Guardar usuario y perfil
    const id_usuario = await usuarioModel.crearUsuarioConPerfil(nuevoUsuario);

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      usuario: {
        id_usuario,
        nombres,
        apellidos,
        correo,
        rol,
        estado: "ACTIVO",
      },
    });
  } catch (error) {
    console.error("Error al registrar usuario:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "El correo o código de estudiante ya está registrado.",
      });
    }

    return res.status(500).json({
      mensaje: "Error interno al registrar el usuario.",
    });
  }
}

// Consultar todos los usuarios
async function listarUsuarios(req, res) {
  try {
    const usuarios = await usuarioModel.listarUsuarios();

    return res.status(200).json({
      total: usuarios.length,
      datos: usuarios,
    });
  } catch (error) {
    console.error("Error al listar usuarios:", error);

    return res.status(500).json({
      mensaje: "Error al consultar los usuarios.",
    });
  }
}

// Actualizar información de un usuario
async function actualizarUsuario(req, res) {
  try {
    const id_usuario = req.params.id;

    const {
      nombres,
      apellidos,
      correo,
      especialidad,
      codigo_estudiante,
      curso,
      paralelo,
    } = req.body;

    // Comprobar que el usuario existe
    const usuario = await usuarioModel.buscarPorId(id_usuario);

    if (!usuario) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    // Comprobar que el correo no pertenezca a otra cuenta
    const usuarioCorreo = await usuarioModel.buscarPorCorreo(correo);

    if (
      usuarioCorreo &&
      Number(usuarioCorreo.id_usuario) !== Number(id_usuario)
    ) {
      return res.status(409).json({
        mensaje: "El correo electrónico ya está registrado.",
      });
    }

    // Comprobar los datos específicos del estudiante
    if (
      usuario.rol === "ESTUDIANTE" &&
      (!codigo_estudiante || !curso || !paralelo)
    ) {
      return res.status(400).json({
        mensaje: "El código, curso y paralelo son obligatorios.",
      });
    }

    const datos = {
      nombres,
      apellidos,
      correo,
      especialidad,
      codigo_estudiante,
      curso,
      paralelo,
    };

    await usuarioModel.actualizarUsuarioConPerfil(id_usuario, datos);

    return res.status(200).json({
      mensaje: "Usuario actualizado correctamente.",
      id_usuario: Number(id_usuario),
    });
  } catch (error) {
    console.error("Error al actualizar usuario:", error);

    if (error.code === "USER_NOT_FOUND") {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "El correo o código de estudiante ya está registrado.",
      });
    }

    return res.status(500).json({
      mensaje: "Error interno al actualizar el usuario.",
    });
  }
}

async function cambiarEstadoUsuario(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    // Evitar que el administrador desactive su propia cuenta
    if (
      Number(id) === Number(req.usuario.id_usuario) &&
      estado === "INACTIVO"
    ) {
      return res.status(400).json({
        mensaje: "No puedes desactivar tu propia cuenta.",
      });
    }

    // Comprobar que el usuario exista
    const usuario = await usuarioModel.buscarPorId(id);

    if (!usuario) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    // Actualizar el estado
    await usuarioModel.cambiarEstadoUsuario(id, estado);

    return res.status(200).json({
      mensaje: `La cuenta se ha ${
        estado === "ACTIVO" ? "activado" : "desactivado"
      } correctamente.`,
      id_usuario: Number(id),
      estado,
    });
  } catch (error) {
    console.error("Error al cambiar el estado:", error);

    return res.status(500).json({
      mensaje: "Error interno al cambiar el estado del usuario.",
    });
  }
}

module.exports = {
  registrarUsuario,
  listarUsuarios,
  actualizarUsuario,
  cambiarEstadoUsuario,
};
