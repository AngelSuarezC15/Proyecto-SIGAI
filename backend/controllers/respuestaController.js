const fs = require("fs");
const respuestaModel = require("../models/respuestaModel");

async function listarPreguntas(req, res) {
  try {
    const id_estudiante = await respuestaModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de estudiante.",
      });
    }

    const resultado = await respuestaModel.listarPreguntasPorIntento(
      Number(req.params.id_intento),
      id_estudiante,
    );

    if (resultado.error === "INTENTO_NO_DISPONIBLE") {
      return res.status(404).json({
        mensaje: "El intento no existe, no te pertenece o no está disponible.",
      });
    }

    return res.status(200).json({
      total: resultado.datos.length,
      datos: resultado.datos,
    });
  } catch (error) {
    console.error("Error al consultar preguntas:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las preguntas.",
    });
  }
}

async function registrarRespuesta(req, res) {
  try {
    const id_estudiante = await respuestaModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de estudiante.",
      });
    }

    const id_opcion = req.body.id_opcion ? Number(req.body.id_opcion) : null;

    const respuesta_texto = req.body.respuesta_texto;
    const archivo_url = req.file ? `uploads/audios/${req.file.filename}` : null;

    // Validar el formato de los datos recibidos.
    if (
      req.body.id_opcion !== undefined &&
      (!Number.isInteger(id_opcion) || id_opcion < 1)
    ) {
      return res.status(400).json({
        mensaje: "El ID de la opción no es válido.",
      });
    }

    if (respuesta_texto !== undefined && typeof respuesta_texto !== "string") {
      return res.status(400).json({
        mensaje: "La respuesta debe ser un texto válido.",
      });
    }

    const datos = {
      id_intento: Number(req.params.id_intento),
      id_pregunta: Number(req.params.id_pregunta),
      id_estudiante,
      id_opcion,
      respuesta_texto:
        typeof respuesta_texto === "string" ? respuesta_texto.trim() : null,
      archivo_url,
    };

    if (!datos.id_opcion && !datos.respuesta_texto && !datos.archivo_url) {
      return res.status(400).json({
        mensaje: "Debes proporcionar una respuesta.",
      });
    }

    const resultado = await respuestaModel.guardarRespuesta(datos);

    if (resultado.error === "INTENTO_NO_DISPONIBLE") {
      if (req.file) fs.unlinkSync(req.file.path);

      return res.status(403).json({
        mensaje: "El intento no está disponible para responder.",
      });
    }

    if (resultado.error === "PREGUNTA_NO_DISPONIBLE") {
      if (req.file) fs.unlinkSync(req.file.path);

      return res.status(404).json({
        mensaje: "La pregunta no existe o no está disponible.",
      });
    }

    if (resultado.error === "OPCION_NO_VALIDA") {
      if (req.file) fs.unlinkSync(req.file.path);

      return res.status(400).json({
        mensaje: "La opción seleccionada no pertenece a esta pregunta.",
      });
    }

    if (resultado.error === "FORMATO_RESPUESTA_INVALIDO") {
      if (req.file) fs.unlinkSync(req.file.path);

      return res.status(400).json({
        mensaje: "El tipo de respuesta no corresponde al tipo de pregunta.",
      });
    }

    return res.status(200).json({
      mensaje: "Respuesta registrada correctamente.",
      ...resultado,
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    console.error("Error al registrar respuesta:", error);

    return res.status(500).json({
      mensaje: "Error interno al registrar la respuesta.",
    });
  }
}

module.exports = {
  listarPreguntas,
  registrarRespuesta,
};
