import {
  Users,
  GraduationCap,
  UserRound,
  BookOpen,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import AdminLayout from "../../layouts/AdminLayout";
import { useAuth } from "../../context/useAuth";
import "./AdminDashboard.css";

const modulos = [
  {
    titulo: "Gestión de usuarios",
    descripcion: "Administra las cuentas y los permisos de acceso a SIGAI.",
    icono: Users,
    etiqueta: "Administración",
  },
  {
    titulo: "Docentes",
    descripcion: "Consulta y administra los usuarios con rol docente.",
    icono: GraduationCap,
    etiqueta: "Personal académico",
  },
  {
    titulo: "Estudiantes",
    descripcion: "Gestiona las cuentas de los estudiantes registrados.",
    icono: UserRound,
    etiqueta: "Comunidad educativa",
  },
  {
    titulo: "Competencias",
    descripcion: "Consulta las cuatro competencias del aprendizaje del inglés.",
    icono: BookOpen,
    etiqueta: "Área académica",
  },
];

function AdminDashboard() {
  const { usuario } = useAuth();

  const nombre = usuario?.nombres || "Administrador";

  return (
    <AdminLayout>
      <section className="admin-welcome">
        <div className="welcome-text">
          <span className="welcome-label">PANEL DE ADMINISTRACIÓN</span>

          <h1>¡Bienvenido, {nombre}!</h1>

          <p>
            Desde este espacio podrás administrar y supervisar los principales
            módulos de la plataforma educativa SIGAI.
          </p>
        </div>

        <div className="welcome-icon">
          <ShieldCheck size={58} strokeWidth={1.5} />
        </div>
      </section>

      <section className="admin-section">
        <div className="section-heading">
          <div>
            <h2>Administración de SIGAI</h2>
            <p>Accede a los módulos principales de la plataforma.</p>
          </div>
        </div>

        <div className="admin-module-grid">
          {modulos.map((modulo) => {
            const Icono = modulo.icono;

            return (
              <article className="admin-module-card" key={modulo.titulo}>
                <div className="module-card-top">
                  <div className="module-icon">
                    <Icono size={25} />
                  </div>

                  <span className="module-tag">{modulo.etiqueta}</span>
                </div>

                <h3>{modulo.titulo}</h3>

                <p>{modulo.descripcion}</p>

                <div className="module-card-footer">
                  <span>Módulo administrativo</span>
                  <ArrowRight size={18} />
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="admin-information">
        <div className="information-icon">
          <ShieldCheck size={23} />
        </div>

        <div>
          <h3>Plataforma SIGAI</h3>
          <p>
            SIGAI permite gestionar actividades y evaluaciones de inglés,
            analizar el desempeño por competencias y ofrecer recomendaciones
            personalizadas a los estudiantes.
          </p>
        </div>
      </section>
    </AdminLayout>
  );
}

export default AdminDashboard;
