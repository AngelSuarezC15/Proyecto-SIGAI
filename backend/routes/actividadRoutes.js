const express = require("express");
const { body, param, validationResult } = require("express-validator");

const actividadController = require("../controllers/actividadController");
const {
  verificarToken,
  verificarRol,
} = require("../middlewares/authMiddleware");

const router = express.Router();

// Validar los datos recibidos
function validarDatos(req, res, next) {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      mensaje: "Error en los datos enviados.",
      errores: errores.array(),
    });
  }

  next();
}

// Listar actividades del docente autenticado
router.get(
  "/",
  verificarToken,
  verificarRol("DOCENTE"),
  actividadController.listarActividades,
);

// Registrar una actividad
router.post(
  "/",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    body("id_competencia")
      .isInt({ min: 1 })
      .withMessage("Debe seleccionar una competencia válida."),

    body("titulo")
      .trim()
      .notEmpty()
      .withMessage("El título es obligatorio.")
      .isLength({ max: 150 })
      .withMessage("El título no puede superar los 150 caracteres."),

    body("descripcion").optional().trim(),

    body("instrucciones").optional().trim(),

    body("nivel")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("El nivel no puede superar los 50 caracteres."),

    body("tipo_actividad")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("El tipo de actividad no puede superar los 50 caracteres."),

    body("url_recurso")
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage("El enlace no puede superar los 500 caracteres.")
      .isURL({ protocols: ["http", "https"], require_protocol: true })
      .withMessage(
        "El enlace debe ser una URL válida que comience con http o https.",
      ),

    body("estado")
      .optional()
      .isIn(["BORRADOR", "PUBLICADA"])
      .withMessage("El estado debe ser BORRADOR o PUBLICADA."),
  ],
  validarDatos,
  actividadController.registrarActividad,
);

router.put(
  "/:id",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id")
      .isInt({ min: 1 })
      .withMessage("El ID de la actividad no es válido."),

    body("id_competencia")
      .isInt({ min: 1 })
      .withMessage("Debe seleccionar una competencia válida."),

    body("titulo")
      .trim()
      .notEmpty()
      .withMessage("El título es obligatorio.")
      .isLength({ max: 150 })
      .withMessage("El título no puede superar los 150 caracteres."),

    body("descripcion").optional().trim(),

    body("instrucciones").optional().trim(),

    body("nivel")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("El nivel no puede superar los 50 caracteres."),

    body("tipo_actividad")
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage("El tipo de actividad no puede superar los 50 caracteres."),

    body("url_recurso")
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage("El enlace no puede superar los 500 caracteres.")
      .isURL({
        protocols: ["http", "https"],
        require_protocol: true,
      })
      .withMessage("El enlace debe ser una URL válida."),
  ],
  validarDatos,
  actividadController.editarActividad,
);

router.patch(
  "/:id/estado",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id")
      .isInt({ min: 1 })
      .withMessage("El ID de la actividad no es válido."),

    body("estado")
      .isIn(["BORRADOR", "PUBLICADA", "INACTIVA"])
      .withMessage("El estado debe ser BORRADOR, PUBLICADA o INACTIVA."),
  ],
  validarDatos,
  actividadController.cambiarEstadoActividad,
);

module.exports = router;
