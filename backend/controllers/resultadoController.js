const resultadoModel = require("../models/resultadoModel");

async function generarResultados(req, res) {
  try {
    const id_docente = await resultadoModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const resultado = await resultadoModel.generarResultados(
      Number(req.params.id_intento),
      id_docente,
    );

    if (resultado.error === "INTENTO_NO_ENCONTRADO") {
      return res.status(404).json({
        mensaje:
          "El intento no existe o no pertenece a una evaluación del docente.",
      });
    }

    if (resultado.error === "INTENTO_NO_FINALIZADO") {
      return res.status(409).json({
        mensaje:
          "No se pueden generar resultados de un intento que no está finalizado.",
      });
    }

    if (resultado.error === "EVALUACION_SIN_PREGUNTAS") {
      return res.status(400).json({
        mensaje: "La evaluación no tiene preguntas activas.",
      });
    }

    if (resultado.error === "RESPUESTAS_PENDIENTES") {
      return res.status(409).json({
        mensaje: "Todavía existen respuestas pendientes de calificación.",
        total_pendientes: resultado.total,
      });
    }

    if (resultado.error === "RESULTADOS_NO_DISPONIBLES") {
      return res.status(400).json({
        mensaje: "No se pudieron calcular los resultados.",
      });
    }

    return res.status(200).json({
      mensaje: "Resultados por competencia generados correctamente.",
      ...resultado,
    });
  } catch (error) {
    console.error("Error al generar resultados:", error);

    return res.status(500).json({
      mensaje: "Error interno al generar los resultados.",
    });
  }
}

async function listarResultados(req, res) {
  try {
    const id_docente = await resultadoModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil docente.",
      });
    }

    const datos = await resultadoModel.listarPorIntento(
      Number(req.params.id_intento),
      id_docente,
    );

    return res.status(200).json({
      total: datos.length,
      datos,
    });
  } catch (error) {
    console.error("Error al consultar resultados:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar los resultados.",
    });
  }
}

module.exports = {
  generarResultados,
  listarResultados,
};
