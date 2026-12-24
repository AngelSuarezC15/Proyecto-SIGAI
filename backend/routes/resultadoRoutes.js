const express = require("express");
const { param, validationResult } = require("express-validator");

const resultadoController = require("../controllers/resultadoController");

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

// Generar resultados por competencia.
router.post(
  "/intento/:id_intento/generar",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_intento")
      .isInt({ min: 1 })
      .withMessage("El ID del intento no es válido."),
  ],
  validarDatos,
  resultadoController.generarResultados,
);

// Consultar resultados de un intento.
router.get(
  "/intento/:id_intento",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    param("id_intento")
      .isInt({ min: 1 })
      .withMessage("El ID del intento no es válido."),
  ],
  validarDatos,
  resultadoController.listarResultados,
);

module.exports = router;
