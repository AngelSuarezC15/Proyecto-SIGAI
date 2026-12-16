const actividadModel = require("../models/actividadModel");

// Listar actividades del docente autenticado
async function listarActividades(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;

    const id_docente =
      await actividadModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    const actividades = await actividadModel.listarPorDocente(id_docente);

    return res.status(200).json({
      total: actividades.length,
      datos: actividades,
    });
  } catch (error) {
    console.error("Error al listar actividades:", error);

    return res.status(500).json({
      mensaje: "Error interno al consultar las actividades.",
    });
  }
}

// Registrar una actividad
async function registrarActividad(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;

    const {
      id_competencia,
      titulo,
      descripcion,
      instrucciones,
      nivel,
      tipo_actividad,
      url_recurso,
      estado,
    } = req.body;

    // Identificar al docente autenticado
    const id_docente =
      await actividadModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    // Verificar que la competencia exista y esté activa
    const competencia =
      await actividadModel.buscarCompetenciaActiva(id_competencia);

    if (!competencia) {
      return res.status(400).json({
        mensaje: "La competencia seleccionada no existe o está inactiva.",
      });
    }

    // Guardar la actividad
    const id_actividad = await actividadModel.crearActividad({
      id_competencia,
      id_docente,
      titulo,
      descripcion,
      instrucciones,
      nivel,
      tipo_actividad,
      url_recurso,
      estado: estado || "BORRADOR",
    });

    return res.status(201).json({
      mensaje: "Actividad registrada correctamente.",
      datos: {
        id_actividad,
        id_competencia,
        competencia: competencia.nombre,
        id_docente,
        titulo,
        estado: estado || "BORRADOR",
      },
    });
  } catch (error) {
    console.error("Error al registrar actividad:", error);

    return res.status(500).json({
      mensaje: "Error interno al registrar la actividad.",
    });
  }
}

async function editarActividad(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;
    const id_actividad = req.params.id;

    const {
      id_competencia,
      titulo,
      descripcion,
      instrucciones,
      nivel,
      tipo_actividad,
      url_recurso,
    } = req.body;

    // Identificar al docente autenticado
    const id_docente =
      await actividadModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    // Comprobar que la actividad pertenezca al docente
    const actividad = await actividadModel.buscarPorIdYDocente(
      id_actividad,
      id_docente,
    );

    if (!actividad) {
      return res.status(404).json({
        mensaje:
          "Actividad no encontrada o no tienes permiso para modificarla.",
      });
    }

    // Comprobar que la competencia esté activa
    const competencia =
      await actividadModel.buscarCompetenciaActiva(id_competencia);

    if (!competencia) {
      return res.status(400).json({
        mensaje: "La competencia seleccionada no existe o está inactiva.",
      });
    }

    // Actualizar los datos
    await actividadModel.actualizarActividad(id_actividad, id_docente, {
      id_competencia,
      titulo,
      descripcion,
      instrucciones,
      nivel,
      tipo_actividad,
      url_recurso,
    });

    return res.status(200).json({
      mensaje: "Actividad actualizada correctamente.",
      id_actividad: Number(id_actividad),
      competencia: competencia.nombre,
      titulo,
    });
  } catch (error) {
    console.error("Error al editar actividad:", error);

    return res.status(500).json({
      mensaje: "Error interno al actualizar la actividad.",
    });
  }
}

async function cambiarEstadoActividad(req, res) {
  try {
    const id_usuario = req.usuario.id_usuario;
    const id_actividad = req.params.id;
    const { estado } = req.body;

    // Identificar al docente autenticado
    const id_docente =
      await actividadModel.buscarIdDocentePorUsuario(id_usuario);

    if (!id_docente) {
      return res.status(403).json({
        mensaje: "El usuario no tiene un perfil de docente registrado.",
      });
    }

    // Comprobar que la actividad pertenezca al docente
    const actividad = await actividadModel.buscarPorIdYDocente(
      id_actividad,
      id_docente,
    );

    if (!actividad) {
      return res.status(404).json({
        mensaje:
          "Actividad no encontrada o no tienes permiso para modificarla.",
      });
    }

    // Cambiar el estado
    await actividadModel.cambiarEstadoActividad(
      id_actividad,
      id_docente,
      estado,
    );

    return res.status(200).json({
      mensaje: "Estado de la actividad actualizado correctamente.",
      id_actividad: Number(id_actividad),
      estado,
    });
  } catch (error) {
    console.error("Error al cambiar estado de actividad:", error);

    return res.status(500).json({
      mensaje: "Error interno al cambiar el estado de la actividad.",
    });
  }
}

module.exports = {
  listarActividades,
  registrarActividad,
  editarActividad,
  cambiarEstadoActividad,
};
