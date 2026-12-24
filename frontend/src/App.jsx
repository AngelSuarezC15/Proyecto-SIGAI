import { Navigate, Route, Routes } from "react-router-dom";

import Login from "./pages/auth/Login";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AccesoDenegado from "./pages/AccesoDenegado";
import ProtectedRoute from "./routes/ProtectedRoute";
import { useAuth } from "./context/useAuth";

function Inicio() {
  const { usuario } = useAuth();

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  const rutasPorRol = {
    ADMINISTRADOR: "/admin",
    DOCENTE: "/docente",
    ESTUDIANTE: "/estudiante",
  };

  return (
    <Navigate to={rutasPorRol[usuario.rol] || "/acceso-denegado"} replace />
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute rolesPermitidos={["ADMINISTRADOR"]} />}>
        <Route path="/admin" element={<AdminDashboard />} />
      </Route>

      <Route element={<ProtectedRoute rolesPermitidos={["DOCENTE"]} />}>
        <Route path="/docente" element={<Dashboard />} />
      </Route>

      <Route element={<ProtectedRoute rolesPermitidos={["ESTUDIANTE"]} />}>
        <Route path="/estudiante" element={<Dashboard />} />
      </Route>

      <Route
        element={
          <ProtectedRoute
            rolesPermitidos={["ADMINISTRADOR", "DOCENTE", "ESTUDIANTE"]}
          />
        }
      >
        <Route path="/panel" element={<Dashboard />} />
      </Route>

      <Route path="/acceso-denegado" element={<AccesoDenegado />} />
      <Route path="/" element={<Inicio />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
