import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function ProtectedRoute({ rolesPermitidos }) {
  const { usuario } = useAuth();
  const token = localStorage.getItem("sigai_token");

  if (!token || !usuario) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return <Navigate to="/acceso-denegado" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
