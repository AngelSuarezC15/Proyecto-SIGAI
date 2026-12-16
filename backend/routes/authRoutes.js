const express = require("express");
const { body, validationResult } = require("express-validator");

const authController = require("../controllers/authController");
const { verificarToken } = require("../middlewares/authMiddleware");

const router = express.Router();

// Middleware para comprobar los errores de validación
function validarDatos(req, res, next) {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      mensaje: "Los datos enviados no son válidos.",
      errores: errores.array(),
    });
  }

  next();
}

// Ruta para iniciar sesión
router.post(
  "/login",
  [
    body("correo")
      .isEmail()
      .withMessage("Ingrese un correo electrónico válido.")
      .normalizeEmail(),

    body("password").notEmpty().withMessage("La contraseña es obligatoria."),
  ],
  validarDatos,
  authController.iniciarSesion,
);

// Ruta para consultar el perfil del usuario autenticado
router.get("/perfil", verificarToken, authController.obtenerPerfil);

module.exports = router;
