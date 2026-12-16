const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const usuarioModel = require("../models/usuarioModel");

// Iniciar sesión
async function iniciarSesion(req, res) {
  try {
    const { correo, password } = req.body;

    // Buscar usuario por correo
    const usuario = await usuarioModel.buscarPorCorreo(correo);

    if (!usuario) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    // Verificar estado de la cuenta
    if (usuario.estado !== "ACTIVO") {
      return res.status(403).json({
        mensaje: "La cuenta se encuentra inactiva.",
      });
    }

    // Comparar contraseña ingresada con el hash almacenado
    const passwordValida = await bcrypt.compare(
      password,
      usuario.password_hash,
    );

    if (!passwordValida) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    // Generar token de autenticación
    const token = jwt.sign(
      {
        id_usuario: usuario.id_usuario,
        rol: usuario.rol,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      },
    );

    // Responder sin exponer la contraseña
    return res.status(200).json({
      mensaje: "Inicio de sesión exitoso.",
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);

    return res.status(500).json({
      mensaje: "Error interno al iniciar sesión.",
    });
  }
}

// Obtener información del usuario autenticado
async function obtenerPerfil(req, res) {
  try {
    const usuario = await usuarioModel.buscarPorId(req.usuario.id_usuario);

    if (!usuario) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    if (usuario.estado !== "ACTIVO") {
      return res.status(403).json({
        mensaje: "La cuenta se encuentra inactiva.",
      });
    }

    return res.status(200).json({
      usuario,
    });
  } catch (error) {
    console.error("Error al obtener perfil:", error);

    return res.status(500).json({
      mensaje: "Error interno al obtener el perfil.",
    });
  }
}

module.exports = {
  iniciarSesion,
  obtenerPerfil,
};
