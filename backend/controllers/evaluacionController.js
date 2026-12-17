const evaluacionModel = require("../models/evaluacionModel");

// Listar evaluaciones del docente autenticado
async function listarEvaluaciones(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;

    const id_docente =
      await evaluacionModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    const evaluaciones = await evaluacionModel.listarPorDocente(id_docente);

    return res.status(200).json({
      total: evaluaciones.length,
      datos: evaluaciones,
    });
  } catch (error) {
    console.error("Error al listar evaluaciones:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las evaluaciones.",
    });
  }
}

// Registrar una evaluación
async function registrarEvaluacion(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;

    const {
      titulo,
      descripcion,
      fecha_inicio,
      fecha_fin,
      estado,
      id_competencias,
    } = req.body;

    // Identificar al docente autenticado
    const id_docente =
      await evaluacionModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    // Validar competencias activas
    const competenciasValidas =
      await evaluacionModel.validarCompetencias(id_competencias);

    if (!competenciasValidas) {
      return res.status(400).json({
        mensaje: "Una o varias competencias no existen o están inactivas.",
      });
    }

    // Validar coherencia de las fechas
    if (fecha_inicio && fecha_fin) {
      if (new Date(fecha_fin) <= new Date(fecha_inicio)) {
        return res.status(400).json({
          mensaje:
            "La fecha de finalización debe ser posterior a la fecha de inicio.",
        });
      }
    }

    // Registrar evaluación y asociaciones
    const id_evaluacion = await evaluacionModel.crearEvaluacion({
      id_docente,
      titulo,
      descripcion,
      fecha_inicio,
      fecha_fin,
      estado: estado || "BORRADOR",
      id_competencias,
    });

    return res.status(201).json({
      mensaje: "Evaluación registrada correctamente.",
      datos: {
        id_evaluacion,
        id_docente,
        titulo,
        fecha_inicio: fecha_inicio || null,
        fecha_fin: fecha_fin || null,
        estado: estado || "BORRADOR",
        id_competencias,
      },
    });
  } catch (error) {
    console.error("Error al registrar evaluación:", error);

    return res.status(500).json({
      mensaje: "Error interno al registrar la evaluación.",
    });
  }
}

async function editarEvaluacion(req, res) {
  try {
    const id_evaluacion = Number(req.params.id);
    const { titulo, descripcion, fecha_inicio, fecha_fin, id_competencias } =
      req.body;

    const id_docente = await evaluacionModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "No se encontró el perfil del docente.",
      });
    }

    const evaluacion = await evaluacionModel.buscarPorIdYDocente(
      id_evaluacion,
      id_docente,
    );

    if (!evaluacion) {
      return res.status(404).json({
        mensaje: "La evaluación no existe o no te pertenece.",
      });
    }

    const competenciasValidas =
      await evaluacionModel.validarCompetencias(id_competencias);

    if (!competenciasValidas) {
      return res.status(400).json({
        mensaje: "Una o varias competencias no existen o están inactivas.",
      });
    }

    if (
      fecha_inicio &&
      fecha_fin &&
      new Date(fecha_fin) <= new Date(fecha_inicio)
    ) {
      return res.status(400).json({
        mensaje:
          "La fecha de finalización debe ser posterior a la fecha de inicio.",
      });
    }

    await evaluacionModel.actualizarEvaluacion(id_evaluacion, {
      titulo,
      descripcion,
      fecha_inicio,
      fecha_fin,
      id_competencias,
    });

    return res.status(200).json({
      mensaje: "Evaluación actualizada correctamente.",
      id_evaluacion,
    });
  } catch (error) {
    console.error("Error al editar evaluación:", error);

    return res.status(500).json({
      mensaje: "Error interno al actualizar la evaluación.",
    });
  }
}

async function cambiarEstadoEvaluacion(req, res) {
  try {
    const id_evaluacion = Number(req.params.id);
    const { estado } = req.body;

    const id_docente = await evaluacionModel.buscarIdDocentePorUsuario(
      req.usuario.id_usuario,
    );

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "No se encontró el perfil del docente.",
      });
    }

    const evaluacion = await evaluacionModel.buscarPorIdYDocente(
      id_evaluacion,
      id_docente,
    );

    if (!evaluacion) {
      return res.status(404).json({
        mensaje: "La evaluación no existe o no te pertenece.",
      });
    }

    const actualizado = await evaluacionModel.cambiarEstadoEvaluacion(
      id_evaluacion,
      estado,
    );

    if (!actualizado) {
      return res.status(400).json({
        mensaje: "No se pudo actualizar el estado de la evaluación.",
      });
    }

    return res.status(200).json({
      mensaje: "Estado de la evaluación actualizado correctamente.",
      id_evaluacion,
      estado,
    });
  } catch (error) {
    console.error("Error al cambiar estado:", error);

    return res.status(500).json({
      mensaje: "Error interno al cambiar el estado de la evaluación.",
    });
  }
}

module.exports = {
  listarEvaluaciones,
  registrarEvaluacion,
  editarEvaluacion,
  cambiarEstadoEvaluacion,
};
