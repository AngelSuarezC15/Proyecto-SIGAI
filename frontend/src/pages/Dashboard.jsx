import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const paneles = {
  ADMINISTRADOR: {
    titulo: "Panel de administración",
    descripcion: "Gestiona los usuarios y supervisa la plataforma SIGAI.",
  },
  DOCENTE: {
    titulo: "Panel docente",
    descripcion:
      "Gestiona actividades, evaluaciones y consulta el desempeño de tus estudiantes.",
  },
  ESTUDIANTE: {
    titulo: "Panel del estudiante",
    descripcion: "Realiza tus evaluaciones y consulta tu progreso en inglés.",
  },
};

function Dashboard() {
  const { usuario, cerrarSesion } = useAuth();
  const navegar = useNavigate();

  const panel = paneles[usuario?.rol];

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navegar("/login", { replace: true });
  };

  if (!panel) {
    return <p>No se reconoce el rol del usuario.</p>;
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "40px",
        background: "#F2F6FC",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
          padding: "25px",
          background: "#173B68",
          color: "#FFFFFF",
          borderRadius: "12px",
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>SIGAI</h1>
          <p style={{ marginBottom: 0 }}>Plataforma educativa de inglés</p>
        </div>

        <button
          onClick={manejarCerrarSesion}
          style={{
            padding: "11px 18px",
            border: "none",
            borderRadius: "7px",
            background: "#F28C28",
            color: "#FFFFFF",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          Cerrar sesión
        </button>
      </header>

      <section
        style={{
          marginTop: "35px",
          padding: "30px",
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
          borderRadius: "12px",
        }}
      >
        <h2 style={{ color: "#173B68" }}>{panel.titulo}</h2>

        <p style={{ color: "#64748B" }}>{panel.descripcion}</p>

        <div style={{ marginTop: "25px" }}>
          <p>
            <strong>Usuario:</strong> {usuario.nombres} {usuario.apellidos}
          </p>
          <p>
            <strong>Correo:</strong> {usuario.correo}
          </p>
          <p>
            <strong>Rol:</strong> {usuario.rol}
          </p>
        </div>
      </section>
    </main>
  );
}

export default Dashboard;
