const fs = require("fs");
const path = require("path");

const revisionModel = require("../models/revisionRespuestaModel");

// Consultar respuestas pendientes.
async function listarPendientes(req, res) {
  try {
    const id_docente = await revisionModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const id_evaluacion = Number(req.params.id_evaluacion);

    const datos = await revisionModel.listarPendientes(
      id_evaluacion,
      id_docente,
    );

    return res.status(200).json({
      total: datos.length,
      datos,
    });
  } catch (error) {
    console.error("Error al consultar respuestas pendientes:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las respuestas pendientes.",
    });
  }
}

// Escuchar un audio con autorización del docente.
async function escucharAudio(req, res) {
  try {
    const id_docente = await revisionModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const audio = await revisionModel.buscarAudio(
      Number(req.params.id_respuesta),
      id_docente,
    );

    if (!audio || !audio.archivo_url) {
      return res.status(404).json({
        mensaje:
          "El audio no existe o no pertenece a una evaluación del docente.",
      });
    }

    const carpetaAudios = path.resolve(__dirname, "..", "uploads", "audios");

    const rutaArchivo = path.resolve(__dirname, "..", audio.archivo_url);

    // Evitar que una ruta almacenada en la BD permita salir
    // de la carpeta autorizada de audios.
    if (!rutaArchivo.startsWith(carpetaAudios + path.sep)) {
      return res.status(400).json({
        mensaje: "La ruta del audio no es válida.",
      });
    }

    if (!fs.existsSync(rutaArchivo)) {
      return res.status(404).json({
        mensaje: "El archivo de audio no se encuentra en el servidor.",
      });
    }

    return res.sendFile(rutaArchivo);
  } catch (error) {
    console.error("Error al reproducir audio:", error);

    return res.status(500).json({
      mensaje: "Error interno al obtener el audio.",
    });
  }
}

// Calificar una respuesta manualmente.
async function calificarRespuesta(req, res) {
  try {
    const calificacion = Number(req.body.calificacion);
    const observacion = req.body.observacion ?? null;

    if (
      req.body.calificacion === undefined ||
      req.body.calificacion === null ||
      req.body.calificacion === "" ||
      !Number.isFinite(calificacion) ||
      calificacion < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(String(req.body.calificacion))
    ) {
      return res.status(400).json({
        mensaje:
          "La calificación debe ser un número válido con máximo dos decimales.",
      });
    }

    if (
      observacion !== null &&
      (typeof observacion !== "string" || observacion.length > 5000)
    ) {
      return res.status(400).json({
        mensaje: "La observación debe ser un texto de máximo 5000 caracteres.",
      });
    }

    const id_docente = await revisionModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const resultado = await revisionModel.calificarRespuesta(
      Number(req.params.id_respuesta),
      id_docente,
      calificacion,
      observacion,
    );

    if (resultado.error === "RESPUESTA_NO_ENCONTRADA") {
      return res.status(404).json({
        mensaje: "La respuesta no existe o no pertenece al docente.",
      });
    }

    if (resultado.error === "RESPUESTA_NO_MANUAL") {
      return res.status(400).json({
        mensaje:
          "Esta respuesta se califica automáticamente y no puede revisarse manualmente.",
      });
    }

    if (resultado.error === "RESPUESTA_YA_REVISADA") {
      return res.status(409).json({
        mensaje: "Esta respuesta ya fue revisada.",
      });
    }

    if (resultado.error === "CALIFICACION_FUERA_DE_RANGO") {
      return res.status(400).json({
        mensaje: "La calificación supera el puntaje máximo de la pregunta.",
      });
    }

    return res.status(200).json({
      mensaje: "Respuesta calificada correctamente.",
      ...resultado,
    });
  } catch (error) {
    console.error("Error al calificar respuesta:", error);

    return res.status(500).json({
      mensaje: "Error interno al calificar la respuesta.",
    });
  }
}

module.exports = {
  listarPendientes,
  escucharAudio,
  calificarRespuesta,
};
