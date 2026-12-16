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

module.exports = {
  registrarUsuario,
};
