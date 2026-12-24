import { useState } from "react";
import { AuthContext } from "./AuthContext";
import authService from "../services/authService";

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const usuarioGuardado = localStorage.getItem("sigai_usuario");

    try {
      return usuarioGuardado ? JSON.parse(usuarioGuardado) : null;
    } catch {
      localStorage.removeItem("sigai_usuario");
      return null;
    }
  });

  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async (correo, password) => {
    setCargando(true);

    try {
      const datos = await authService.iniciarSesion(correo, password);

      if (!datos.token || !datos.usuario) {
        throw new Error(
          "La respuesta del servidor no contiene los datos de autenticación esperados.",
        );
      }

      localStorage.setItem("sigai_token", datos.token);
      localStorage.setItem("sigai_usuario", JSON.stringify(datos.usuario));

      setUsuario(datos.usuario);

      return datos.usuario;
    } finally {
      setCargando(false);
    }
  };

  const cerrarSesion = () => {
    localStorage.removeItem("sigai_token");
    localStorage.removeItem("sigai_usuario");
    setUsuario(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        iniciarSesion,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
