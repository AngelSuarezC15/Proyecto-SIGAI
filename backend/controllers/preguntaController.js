const preguntaModel = require("../models/preguntaModel");

const TIPOS_PREGUNTA = [
  "OPCION_MULTIPLE",
  "VERDADERO_FALSO",
  "RESPUESTA_ABIERTA",
  "AUDIO",
];

// Validar estructura de una pregunta y sus opciones.
function validarPregunta(datos) {
  const {
    id_competencia,
    enunciado,
    tipo_pregunta,
    puntaje_maximo,
    orden,
    opciones,
  } = datos;

  if (!Number.isInteger(Number(id_competencia)) || Number(id_competencia) < 1) {
    return "La competencia no es válida.";
  }

  if (typeof enunciado !== "string" || !enunciado.trim()) {
    return "El enunciado de la pregunta es obligatorio.";
  }

  if (!TIPOS_PREGUNTA.includes(tipo_pregunta)) {
    return "El tipo de pregunta no es válido.";
  }

  if (
    puntaje_maximo === undefined ||
    !Number.isFinite(Number(puntaje_maximo)) ||
    Number(puntaje_maximo) <= 0 ||
    Number(puntaje_maximo) > 999.99
  ) {
    return "El puntaje máximo debe ser mayor que cero y no superar 999.99.";
  }

  if (
    orden !== undefined &&
    (!Number.isInteger(Number(orden)) || Number(orden) < 1)
  ) {
    return "El orden debe ser un número entero positivo.";
  }

  const esObjetiva = ["OPCION_MULTIPLE", "VERDADERO_FALSO"].includes(
    tipo_pregunta,
  );

  if (esObjetiva) {
    if (!Array.isArray(opciones) || opciones.length < 2) {
      return "Las preguntas objetivas deben tener al menos dos opciones.";
    }

    if (tipo_pregunta === "VERDADERO_FALSO" && opciones.length !== 2) {
      return "Las preguntas de verdadero o falso deben tener exactamente dos opciones.";
    }

    const correctas = opciones.filter((opcion) => opcion.es_correcta === true);

    if (correctas.length !== 1) {
      return "Debe existir exactamente una opción correcta.";
    }

    for (const opcion of opciones) {
      if (
        typeof opcion.texto_opcion !== "string" ||
        !opcion.texto_opcion.trim()
      ) {
        return "Todas las opciones deben tener un texto.";
      }
    }
  } else if (
    opciones !== undefined &&
    (!Array.isArray(opciones) || opciones.length > 0)
  ) {
    return "Las preguntas abiertas y de audio no deben tener opciones.";
  }

  return null;
}

// Obtener las preguntas de una evaluación.
async function listarPreguntas(req, res) {
  try {
    const id_docente = await preguntaModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const id_evaluacion = Number(req.params.id_evaluacion);

    const pertenece = await preguntaModel.verificarEvaluacionDocente(
      id_evaluacion,
      id_docente,
    );

    if (!pertenece) {
      return res.status(404).json({
        mensaje: "La evaluación no existe o no pertenece al docente.",
      });
    }

    const datos = await preguntaModel.listarPorEvaluacion(
      id_evaluacion,
      id_docente,
    );

    return res.status(200).json({
      total: datos.length,
      datos,
    });
  } catch (error) {
    console.error("Error al listar preguntas:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las preguntas.",
    });
  }
}

// Registrar una pregunta.
async function registrarPregunta(req, res) {
  try {
    const errorValidacion = validarPregunta(req.body);

    if (errorValidacion) {
      return res.status(400).json({
        mensaje: errorValidacion,
      });
    }

    const id_docente = await preguntaModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const datos = {
      ...req.body,
      id_evaluacion: Number(req.params.id_evaluacion),
      id_competencia: Number(req.body.id_competencia),
      id_docente,
      puntaje_maximo: Number(req.body.puntaje_maximo),
      orden: Number(req.body.orden || 1),
    };

    const resultado = await preguntaModel.crearPregunta(datos);

    if (resultado.error === "EVALUACION_NO_ENCONTRADA") {
      return res.status(404).json({
        mensaje: "La evaluación no existe o no pertenece al docente.",
      });
    }

    if (resultado.error === "COMPETENCIA_NO_ASOCIADA") {
      return res.status(400).json({
        mensaje: "La competencia no está asociada a esta evaluación.",
      });
    }

    return res.status(201).json({
      mensaje: "Pregunta registrada correctamente.",
      id_pregunta: resultado.id_pregunta,
    });
  } catch (error) {
    console.error("Error al registrar pregunta:", error);

    return res.status(500).json({
      mensaje: "Error interno al registrar la pregunta.",
    });
  }
}

// Editar una pregunta.
async function editarPregunta(req, res) {
  try {
    const errorValidacion = validarPregunta(req.body);

    if (errorValidacion) {
      return res.status(400).json({
        mensaje: errorValidacion,
      });
    }

    const id_docente = await preguntaModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const datos = {
      ...req.body,
      id_docente,
      id_competencia: Number(req.body.id_competencia),
      puntaje_maximo: Number(req.body.puntaje_maximo),
      orden: Number(req.body.orden || 1),
    };

    const resultado = await preguntaModel.actualizarPregunta(
      Number(req.params.id_pregunta),
      datos,
    );

    if (resultado.error === "PREGUNTA_NO_ENCONTRADA") {
      return res.status(404).json({
        mensaje: "La pregunta no existe o no pertenece al docente.",
      });
    }

    if (resultado.error === "PREGUNTA_CON_RESPUESTAS") {
      return res.status(409).json({
        mensaje:
          "No se puede editar una pregunta que ya tiene respuestas registradas.",
      });
    }

    if (resultado.error === "COMPETENCIA_NO_ASOCIADA") {
      return res.status(400).json({
        mensaje: "La competencia no está asociada a la evaluación.",
      });
    }

    return res.status(200).json({
      mensaje: "Pregunta actualizada correctamente.",
      id_pregunta: resultado.id_pregunta,
    });
  } catch (error) {
    console.error("Error al editar pregunta:", error);

    return res.status(500).json({
      mensaje: "Error interno al actualizar la pregunta.",
    });
  }
}

// Activar o desactivar una pregunta.
async function cambiarEstadoPregunta(req, res) {
  try {
    const { estado } = req.body;

    if (!["ACTIVA", "INACTIVA"].includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado debe ser ACTIVA o INACTIVA.",
      });
    }

    const id_docente = await preguntaModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const actualizado = await preguntaModel.cambiarEstadoPregunta(
      Number(req.params.id_pregunta),
      id_docente,
      estado,
    );

    if (!actualizado) {
      return res.status(404).json({
        mensaje: "La pregunta no existe o no pertenece al docente.",
      });
    }

    return res.status(200).json({
      mensaje: "Estado de la pregunta actualizado correctamente.",
      estado,
    });
  } catch (error) {
    console.error("Error al cambiar estado:", error);

    return res.status(500).json({
      mensaje: "Error interno al cambiar el estado.",
    });
  }
}

module.exports = {
  listarPreguntas,
  registrarPregunta,
  editarPregunta,
  cambiarEstadoPregunta,
};
