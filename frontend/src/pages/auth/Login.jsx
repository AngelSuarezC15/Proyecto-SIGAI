import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { useState } from "react";
import {
  GraduationCap,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import "./Login.css";

function Login() {
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const navegar = useNavigate();
  const { iniciarSesion, cargando } = useAuth();
  const [tipoMensaje, setTipoMensaje] = useState("error");

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setMensaje("");

    try {
      const usuario = await iniciarSesion(correo.trim(), password);

      const rutasPorRol = {
        ADMINISTRADOR: "/admin",
        DOCENTE: "/docente",
        ESTUDIANTE: "/estudiante",
      };

      const ruta = rutasPorRol[usuario.rol];

      if (!ruta) {
        throw new Error("El rol del usuario no está reconocido.");
      }

      navegar(ruta, { replace: true });
    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      setTipoMensaje("error");

      setMensaje(
        error.response?.data?.mensaje ||
          error.message ||
          "No fue posible conectar con el servidor.",
      );
    }
  };

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-content">
          <div className="brand-logo">
            <GraduationCap size={38} strokeWidth={1.8} />
          </div>

          <span className="brand-label">PLATAFORMA EDUCATIVA</span>
          <h1>SIGAI</h1>

          <h2>
            Aprende inglés.
            <br />
            Desarrolla tus competencias.
          </h2>

          <p>
            Una experiencia de aprendizaje personalizada para fortalecer tus
            habilidades en el idioma inglés.
          </p>

          <div className="brand-decoration">
            <span>READING</span>
            <span>LISTENING</span>
            <span>WRITING</span>
            <span>SPEAKING</span>
          </div>
        </div>

        <div className="brand-footer">
          Unidad Educativa José Domingo de Santistevan
        </div>
      </section>

      <section className="login-content">
        <div className="login-card">
          <div className="login-card-icon">
            <ShieldCheck size={25} />
          </div>

          <span className="login-overline">BIENVENIDO A SIGAI</span>
          <h2>Iniciar sesión</h2>
          <p className="login-description">
            Ingresa tus credenciales para acceder a la plataforma.
          </p>

          <form onSubmit={manejarEnvio}>
            <div className="form-group">
              <label htmlFor="correo">Correo electrónico</label>

              <div className="input-wrapper">
                <Mail size={19} />
                <input
                  id="correo"
                  type="email"
                  placeholder="ejemplo@correo.com"
                  value={correo}
                  onChange={(e) => {
                    setCorreo(e.target.value);
                    setMensaje("");
                  }}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Contraseña</label>

              <div className="input-wrapper">
                <LockKeyhole size={19} />
                <input
                  id="password"
                  type={mostrarPassword ? "text" : "password"}
                  placeholder="Ingresa tu contraseña"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setMensaje("");
                  }}
                  autoComplete="current-password"
                  required
                />

                <button
                  className="password-toggle"
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  aria-label={
                    mostrarPassword
                      ? "Ocultar contraseña"
                      : "Mostrar contraseña"
                  }
                >
                  {mostrarPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {mensaje && (
              <div className={`login-message ${tipoMensaje}`} role="alert">
                {mensaje}
              </div>
            )}

            <button className="login-button" type="submit" disabled={cargando}>
              {cargando ? "Verificando..." : "Ingresar a SIGAI"}
            </button>
          </form>

          <div className="login-security">
            <ShieldCheck size={17} />
            <span>Acceso seguro para usuarios autorizados</span>
          </div>
        </div>

        <footer className="login-copyright">
          © {new Date().getFullYear()} SIGAI · Plataforma de aprendizaje de
          inglés
        </footer>
      </section>
    </main>
  );
}

export default Login;
