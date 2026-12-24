import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  UserRound,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import "./AdminLayout.css";

function AdminLayout({ children }) {
  const { usuario, cerrarSesion } = useAuth();
  const navegar = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const manejarCerrarSesion = () => {
    cerrarSesion();
    navegar("/login", { replace: true });
  };

  const nombreCompleto =
    `${usuario?.nombres || ""} ${usuario?.apellidos || ""}`.trim();

  const cerrarMenu = () => setMenuAbierto(false);

  return (
    <div className="admin-layout">
      {menuAbierto && (
        <button
          className="sidebar-overlay"
          onClick={cerrarMenu}
          aria-label="Cerrar menú"
        />
      )}

      <aside className={`admin-sidebar ${menuAbierto ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={27} />
          </div>

          <div className="brand-text">
            <h2>SIGAI</h2>
            <span>Plataforma educativa</span>
          </div>

          <button
            className="sidebar-close"
            onClick={cerrarMenu}
            aria-label="Cerrar menú"
          >
            <X size={22} />
          </button>
        </div>

        <div className="sidebar-section-title">MENÚ PRINCIPAL</div>

        <nav className="sidebar-nav">
          <NavLink
            to="/admin"
            end
            onClick={cerrarMenu}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
          >
            <LayoutDashboard size={20} />
            <span>Panel principal</span>
          </NavLink>

          <div className="sidebar-link sidebar-link-disabled">
            <Users size={20} />
            <span>Gestión de usuarios</span>
            <small>Próximamente</small>
          </div>

          <div className="sidebar-link sidebar-link-disabled">
            <GraduationCap size={20} />
            <span>Docentes</span>
          </div>

          <div className="sidebar-link sidebar-link-disabled">
            <UserRound size={20} />
            <span>Estudiantes</span>
          </div>

          <div className="sidebar-link sidebar-link-disabled">
            <BookOpen size={20} />
            <span>Competencias</span>
          </div>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-section-title">PREFERENCIAS</div>

          <div className="sidebar-link sidebar-link-disabled">
            <Settings size={20} />
            <span>Configuración</span>
          </div>

          <button className="sidebar-logout" onClick={manejarCerrarSesion}>
            <LogOut size={20} />
            <span>Cerrar sesión</span>
          </button>

          <div className="sidebar-version">SIGAI · Plataforma educativa</div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() => setMenuAbierto(true)}
              aria-label="Abrir menú"
            >
              <Menu size={23} />
            </button>

            <div>
              <span className="topbar-subtitle">Administración</span>
              <h2>Panel principal</h2>
            </div>
          </div>

          <div className="topbar-user">
            <div className="topbar-user-info">
              <strong>{nombreCompleto || "Administrador"}</strong>
              <span>Administrador</span>
            </div>

            <div className="topbar-avatar">
              <UserRound size={22} />
            </div>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

export default AdminLayout;
