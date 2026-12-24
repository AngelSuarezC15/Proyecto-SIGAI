const intentoModel = require("../models/intentoModel");

// Listar evaluaciones disponibles para el estudiante.
async function listarEvaluacionesDisponibles(req, res) {
  try {
    const id_estudiante = await intentoModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "No se encontró el perfil del estudiante.",
      });
    }

    const evaluaciones = await intentoModel.listarEvaluacionesDisponibles();

    return res.status(200).json({
      total: evaluaciones.length,
      datos: evaluaciones,
    });
  } catch (error) {
    console.error("Error al listar evaluaciones disponibles:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las evaluaciones.",
    });
  }
}

// Registrar un intento de evaluación.
async function registrarIntento(req, res) {
  try {
    const id_evaluacion = Number(req.params.id_evaluacion);

    const id_estudiante = await intentoModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "No se encontró el perfil del estudiante.",
      });
    }

    const resultado = await intentoModel.crearIntento(
      id_evaluacion,
      id_estudiante,
    );

    if (resultado.error) {
      const errores = {
        EVALUACION_NO_EXISTE: {
          codigo: 404,
          mensaje: "La evaluación no existe.",
        },
        EVALUACION_NO_PUBLICADA: {
          codigo: 403,
          mensaje: "La evaluación no se encuentra publicada.",
        },
        EVALUACION_NO_INICIADA: {
          codigo: 403,
          mensaje: "La evaluación todavía no está disponible.",
        },
        EVALUACION_FINALIZADA: {
          codigo: 403,
          mensaje: "El período de la evaluación ha finalizado.",
        },
      };

      const error = errores[resultado.error];

      return res.status(error.codigo).json({
        mensaje: error.mensaje,
      });
    }

    return res.status(201).json({
      mensaje: "Intento de evaluación registrado correctamente.",
      datos: resultado,
    });
  } catch (error) {
    console.error("Error al registrar intento:", error);

    return res.status(500).json({
      mensaje: "Error interno al registrar el intento.",
    });
  }
}

// Consultar los intentos del estudiante.
async function listarIntentos(req, res) {
  try {
    const id_estudiante = await intentoModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "No se encontró el perfil del estudiante.",
      });
    }

    const intentos = await intentoModel.listarPorEstudiante(id_estudiante);

    return res.status(200).json({
      total: intentos.length,
      datos: intentos,
    });
  } catch (error) {
    console.error("Error al consultar intentos:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar los intentos.",
    });
  }
}

async function finalizarIntento(req, res) {
  try {
    const id_estudiante = await intentoModel.buscarIdEstudiantePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_estudiante) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de estudiante.",
      });
    }

    const resultado = await intentoModel.finalizarIntento(
      Number(req.params.id_intento),
      id_estudiante,
    );

    if (resultado.error === "INTENTO_NO_ENCONTRADO") {
      return res.status(404).json({
        mensaje: "El intento no existe o no pertenece al estudiante.",
      });
    }

    if (resultado.error === "INTENTO_NO_EN_PROCESO") {
      return res.status(409).json({
        mensaje: "El intento ya fue finalizado o no está en proceso.",
      });
    }

    if (resultado.error === "PREGUNTAS_SIN_RESPONDER") {
      return res.status(400).json({
        mensaje:
          "No puedes finalizar la evaluación porque existen preguntas sin responder.",
        preguntas_pendientes: resultado.total,
      });
    }

    return res.status(200).json({
      mensaje: "Evaluación finalizada correctamente.",
      ...resultado,
    });
  } catch (error) {
    console.error("Error al finalizar intento:", error);

    return res.status(500).json({
      mensaje: "Error interno al finalizar la evaluación.",
    });
  }
}

module.exports = {
  listarEvaluacionesDisponibles,
  registrarIntento,
  listarIntentos,
  finalizarIntento,
};
