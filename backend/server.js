const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { pool, testConnection } = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const usuarioRoutes = require("./routes/usuarioRoutes");
const actividadRoutes = require("./routes/actividadRoutes");
const evaluacionRoutes = require("./routes/evaluacionRoutes");
const intentoRoutes = require("./routes/intentoRoutes");
const preguntaRoutes = require("./routes/preguntaRoutes");
const respuestaRoutes = require("./routes/respuestaRoutes");
const resultadoRoutes = require("./routes/resultadoRoutes");

const app = express();

// Configuración de middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/actividades", actividadRoutes);
app.use("/api/evaluaciones", evaluacionRoutes);
app.use("/api/intentos", intentoRoutes);
app.use("/api/preguntas", preguntaRoutes);
app.use("/api/respuestas", respuestaRoutes);
app.use("/api/resultados", resultadoRoutes);

// Ruta principal
app.get("/", (req, res) => {
  res.json({
    mensaje: "API de SIGAI funcionando correctamente",
  });
});

// Verificar estado del servidor y base de datos
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      servidor: "Funcionando",
      base_datos: "Conectada",
    });
  } catch (error) {
    res.status(500).json({
      servidor: "Funcionando",
      base_datos: "Desconectada",
      error: error.message,
    });
  }
});

// Consultar las competencias
app.get("/api/competencias", async (req, res) => {
  try {
    const [competencias] = await pool.query(
      `SELECT id_competencia, nombre, descripcion, estado
             FROM competencias
             WHERE estado = 'ACTIVA'
             ORDER BY id_competencia`,
    );

    res.json({
      total: competencias.length,
      datos: competencias,
    });
  } catch (error) {
    console.error("Error al consultar competencias:", error);

    res.status(500).json({
      mensaje: "Error al obtener las competencias",
    });
  }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
  console.log(`Servidor SIGAI ejecutándose en http://localhost:${PORT}`);

  await testConnection();
});
