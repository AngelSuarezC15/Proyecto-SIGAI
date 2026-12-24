const express = require("express");
const { param, validationResult } = require("express-validator");

const intentoController = require("../controllers/intentoController");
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

// Consultar evaluaciones disponibles.
router.get(
  "/evaluaciones-disponibles",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  intentoController.listarEvaluacionesDisponibles,
);

// Registrar un intento.
router.post(
  "/:id_evaluacion",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  [
    param("id_evaluacion")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
  ],
  validarDatos,
  intentoController.registrarIntento,
);

// Consultar los intentos del estudiante.
router.get(
  "/",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  intentoController.listarIntentos,
);

router.patch(
  "/:id_intento/finalizar",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  [
    param("id_intento")
      .isInt({ min: 1 })
      .withMessage("El ID del intento no es válido."),
  ],
  validarDatos,
  intentoController.finalizarIntento,
);

module.exports = router;
