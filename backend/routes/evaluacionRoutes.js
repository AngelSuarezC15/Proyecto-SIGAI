const express = require("express");
const { body, param, validationResult } = require("express-validator");

const evaluacionController = require("../controllers/evaluacionController");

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

// Listar evaluaciones del docente autenticado
router.get(
  "/",
  verificarToken,
  verificarRol("DOCENTE"),
  evaluacionController.listarEvaluaciones,
);

// Registrar una evaluación
router.post(
  "/",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    body("titulo")
      .trim()
      .notEmpty()
      .withMessage("El título es obligatorio.")
      .isLength({ max: 150 })
      .withMessage("El título no puede superar los 150 caracteres."),

    body("descripcion").optional().trim(),

    body("fecha_inicio")
      .optional()
      .isISO8601()
      .withMessage("La fecha de inicio debe tener un formato válido."),

    body("fecha_fin")
      .optional()
      .isISO8601()
      .withMessage("La fecha de finalización debe tener un formato válido."),

    body("estado")
      .optional()
      .isIn(["BORRADOR", "PUBLICADA"])
      .withMessage("El estado debe ser BORRADOR o PUBLICADA."),

    body("id_competencias")
      .isArray({ min: 1, max: 4 })
      .withMessage("Debe seleccionar entre una y cuatro competencias.")
      .custom((valores) => {
        if (new Set(valores).size !== valores.length) {
          throw new Error("No puede seleccionar competencias duplicadas.");
        }

        return true;
      }),

    body("id_competencias.*")
      .isInt({ min: 1 })
      .withMessage("Cada competencia debe tener un ID válido."),
  ],
  validarDatos,
  evaluacionController.registrarEvaluacion,
);

// Editar una evaluación
router.put(
  "/:id",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
    body("titulo")
      .trim()
      .notEmpty()
      .withMessage("El título es obligatorio.")
      .isLength({ max: 150 })
      .withMessage("El título no puede superar los 150 caracteres."),
    body("descripcion").optional({ nullable: true }).trim(),
    body("fecha_inicio").optional({ nullable: true }).isISO8601(),
    body("fecha_fin").optional({ nullable: true }).isISO8601(),
    body("id_competencias")
      .isArray({ min: 1, max: 4 })
      .withMessage("Debe seleccionar entre 1 y 4 competencias.")
      .custom((valores) => new Set(valores.map(Number)).size === valores.length)
      .withMessage("No se permiten competencias repetidas."),
    body("id_competencias.*")
      .isInt({ min: 1 })
      .withMessage("Los IDs de las competencias deben ser números positivos."),
  ],
  validarDatos,
  evaluacionController.editarEvaluacion,
);

// Cambiar el estado de una evaluación
router.patch(
  "/:id/estado",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
    body("estado")
      .isIn(["BORRADOR", "PUBLICADA", "CERRADA"])
      .withMessage("El estado debe ser BORRADOR, PUBLICADA o CERRADA."),
  ],
  validarDatos,
  evaluacionController.cambiarEstadoEvaluacion,
);

module.exports = router;
