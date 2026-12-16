const express = require("express");
const { body, param, validationResult } = require("express-validator");

const usuarioController = require("../controllers/usuarioController");

const {
  verificarToken,
  verificarRol,
} = require("../middlewares/authMiddleware");

const router = express.Router();

// Comprobar errores de validación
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

// Registrar docentes y estudiantes
router.post(
  "/",
  verificarToken,
  verificarRol("ADMINISTRADOR"),
  [
    body("nombres")
      .trim()
      .notEmpty()
      .withMessage("Los nombres son obligatorios."),

    body("apellidos")
      .trim()
      .notEmpty()
      .withMessage("Los apellidos son obligatorios."),

    body("correo")
      .isEmail()
      .withMessage("Ingrese un correo válido.")
      .normalizeEmail(),

    body("password")
      .isLength({ min: 8 })
      .withMessage("La contraseña debe tener al menos 8 caracteres."),

    body("rol")
      .isIn(["DOCENTE", "ESTUDIANTE"])
      .withMessage("El rol debe ser DOCENTE o ESTUDIANTE."),

    body("codigo_estudiante")
      .if((value, { req }) => req.body.rol === "ESTUDIANTE")
      .trim()
      .notEmpty()
      .withMessage("El código del estudiante es obligatorio."),

    body("curso")
      .if((value, { req }) => req.body.rol === "ESTUDIANTE")
      .trim()
      .notEmpty()
      .withMessage("El curso es obligatorio."),

    body("paralelo")
      .if((value, { req }) => req.body.rol === "ESTUDIANTE")
      .trim()
      .notEmpty()
      .withMessage("El paralelo es obligatorio."),

    body("especialidad").optional().trim(),
  ],
  validarDatos,
  usuarioController.registrarUsuario,
);

// Consultar todos los usuarios (solo administrador)
router.get(
  "/",
  verificarToken,
  verificarRol("ADMINISTRADOR"),
  usuarioController.listarUsuarios,
);

// Actualizar un usuario (solo administrador)
router.put(
  "/:id",
  verificarToken,
  verificarRol("ADMINISTRADOR"),
  [
    body("nombres")
      .trim()
      .notEmpty()
      .withMessage("Los nombres son obligatorios."),

    body("apellidos")
      .trim()
      .notEmpty()
      .withMessage("Los apellidos son obligatorios."),

    body("correo")
      .isEmail()
      .withMessage("Ingrese un correo válido.")
      .normalizeEmail(),

    body("especialidad").optional().trim(),
    body("codigo_estudiante").optional().trim(),
    body("curso").optional().trim(),
    body("paralelo").optional().trim(),
  ],
  validarDatos,
  usuarioController.actualizarUsuario,
);

router.patch(
  "/:id/estado",
  verificarToken,
  verificarRol("ADMINISTRADOR"),
  [
    param("id")
      .isInt({ min: 1 })
      .withMessage("El ID del usuario debe ser un número válido."),

    body("estado")
      .isIn(["ACTIVO", "INACTIVO"])
      .withMessage("El estado debe ser ACTIVO o INACTIVO."),
  ],
  validarDatos,
  usuarioController.cambiarEstadoUsuario,
);

module.exports = router;
