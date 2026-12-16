const jwt = require("jsonwebtoken");

// Verificar que el usuario tenga un token válido
function verificarToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        mensaje: "Acceso denegado. Se requiere autenticación.",
      });
    }

    const token = authHeader.split(" ")[1];

    const datosUsuario = jwt.verify(token, process.env.JWT_SECRET);

    req.usuario = datosUsuario;

    next();
  } catch (error) {
    return res.status(401).json({
      mensaje: "Token inválido o expirado.",
    });
  }
}

// Verificar que el usuario tenga uno de los roles permitidos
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
