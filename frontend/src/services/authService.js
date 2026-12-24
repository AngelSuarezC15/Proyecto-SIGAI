import api from "./api";

const iniciarSesion = async (correo, password) => {
  const respuesta = await api.post("/auth/login", {
    correo,
    password,
  });

  return respuesta.data;
};

const obtenerPerfil = async () => {
  const respuesta = await api.get("/auth/perfil");
  return respuesta.data;
};

export default {
  iniciarSesion,
  obtenerPerfil,
};
