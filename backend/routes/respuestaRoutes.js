const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const respuestaController = require("../controllers/respuestaController");
const revisionRespuestaController = require("../controllers/revisionRespuestaController");

const {
  verificarToken,
  verificarRol,
} = require("../middlewares/authMiddleware");

const router = express.Router();

// Crear carpeta de audios si todavía no existe.
const carpetaAudios = path.join(__dirname, "..", "uploads", "audios");

fs.mkdirSync(carpetaAudios, { recursive: true });

const tiposAudio = {
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "audio/x-wav": ".wav",
  "audio/webm": ".webm",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/aac": ".aac",
};

const almacenamiento = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, carpetaAudios);
  },

  filename: (req, file, callback) => {
    const extension = tiposAudio[file.mimetype];
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

const upload = multer({
  storage: almacenamiento,
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    if (!tiposAudio[file.mimetype]) {
      return callback(new Error("FORMATO_AUDIO_NO_PERMITIDO"));
    }

    callback(null, true);
  },
});

// Consultar preguntas de un intento.
router.get(
  "/intento/:id_intento/preguntas",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  respuestaController.listarPreguntas,
);

// Registrar o actualizar una respuesta.
// Para audio, enviar el archivo en el campo "audio".
router.post(
  "/intento/:id_intento/pregunta/:id_pregunta",
  verificarToken,
  verificarRol("ESTUDIANTE"),
  upload.single("audio"),
  respuestaController.registrarRespuesta,
);

// Consultar respuestas pendientes de una evaluación.
router.get(
  "/docente/evaluacion/:id_evaluacion/pendientes",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    require("express-validator")
      .param("id_evaluacion")
      .isInt({ min: 1 })
      .withMessage("El ID de la evaluación no es válido."),
  ],
  (req, res, next) => {
    const { validationResult } = require("express-validator");
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
      return res.status(400).json({
        errores: errores.array(),
      });
    }

    next();
  },
  revisionRespuestaController.listarPendientes,
);

// Escuchar un audio de forma protegida.
router.get(
  "/docente/:id_respuesta/audio",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    require("express-validator")
      .param("id_respuesta")
      .isInt({ min: 1 })
      .withMessage("El ID de la respuesta no es válido."),
  ],
  (req, res, next) => {
    const { validationResult } = require("express-validator");
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
      return res.status(400).json({
        errores: errores.array(),
      });
    }

    next();
  },
  revisionRespuestaController.escucharAudio,
);

// Calificar una respuesta abierta o de audio.
router.patch(
  "/docente/:id_respuesta/calificar",
  verificarToken,
  verificarRol("DOCENTE"),
  [
    require("express-validator")
      .param("id_respuesta")
      .isInt({ min: 1 })
      .withMessage("El ID de la respuesta no es válido."),
  ],
  (req, res, next) => {
    const { validationResult } = require("express-validator");
    const errores = validationResult(req);

    if (!errores.isEmpty()) {
      return res.status(400).json({
        errores: errores.array(),
      });
    }

    next();
  },
  revisionRespuestaController.calificarRespuesta,
);

module.exports = router;
