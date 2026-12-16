const jwt = require("jsonwebtoken");
const usuarioModel = require("../models/usuarioModel");

async function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization;

  if (!encabezado || !encabezado.startsWith("Bearer ")) {
    return res.status(401).json({
      mensaje: "Acceso denegado. Se requiere un token.",
    });
  }

  const token = encabezado.split(" ")[1];

  let datosToken;

  try {
    datosToken = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      mensaje: "Token inválido o expirado.",
    });
  }

  try {
    const usuario = await usuarioModel.buscarPorId(datosToken.id_usuario);

    if (!usuario) {
      return res.status(401).json({
        mensaje: "El usuario ya no existe.",
      });
    }

    if (usuario.estado !== "ACTIVO") {
      return res.status(403).json({
        mensaje: "La cuenta se encuentra desactivada.",
      });
    }

    req.usuario = datosToken;
    next();
  } catch (error) {
    console.error("Error al verificar el usuario:", error);

    return res.status(500).json({
      mensaje: "Error interno al verificar la autenticación.",
    });
  }
}

function verificarRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        mensaje: "No tienes permisos para realizar esta acción.",
      });
    }

    next();
  };
}

module.exports = {
  verificarToken,
  verificarRol,
};
