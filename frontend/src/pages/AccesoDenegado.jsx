import { Link } from "react-router-dom";

function AccesoDenegado() {
  return (
    <main style={{ padding: "60px 20px", textAlign: "center" }}>
      <h1 style={{ color: "#DC4545" }}>Acceso denegado</h1>
      <p>No tienes permisos para acceder a esta sección.</p>
      <Link to="/">Volver al inicio</Link>
    </main>
  );
}

export default AccesoDenegado;
