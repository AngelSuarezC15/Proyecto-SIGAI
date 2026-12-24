const express = require("express");
const { param, validationResult } = require("express-validator");

const preguntaController = require("../controllers/preguntaController");
const {
  verificarToken,
  verificarRol,
} = require("../middlewares/authMiddleware");

const router = express.Router();

function validarDatos(req, res, next) {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      errores: errores.array(),
    });
  }

  next();
}

// Consultar preguntas de una evaluación.
router.get(
  "/evaluacion/:id_evaluacion",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_evaluacion")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
  ],
  validarDatos,
  preguntaController.listarPreguntas,
);

// Registrar pregunta.
router.post(
  "/evaluacion/:id_evaluacion",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_evaluacion")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
  ],
  validarDatos,
  preguntaController.registrarPregunta,
);

// Editar pregunta.
router.put(
  "/:id_pregunta",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_pregunta")
      .isInt({ min: 1 })
      .withMessage("El ID de la pregunta no es válido."),
  ],
  validarDatos,
  preguntaController.editarPregunta,
);

// Cambiar estado de pregunta.
router.patch(
  "/:id_pregunta/estado",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_pregunta")
      .isInt({ min: 1 })
      .withMessage("El ID de la pregunta no es válido."),
  ],
  validarDatos,
  preguntaController.cambiarEstadoPregunta,
);

module.exports = router;
