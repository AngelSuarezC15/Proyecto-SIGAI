const bcrypt = require("bcryptjs");
const readline = require("readline");
require("dotenv").config();

const { pool } = require("../config/database");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function preguntar(texto) {
  return new Promise((resolve) => {
    rl.question(texto, resolve);
  });
}

async function crearAdministrador() {
  try {
    console.log("\n=== CREACIÓN DEL ADMINISTRADOR SIGAI ===\n");

    const nombres = (await preguntar("Nombres: ")).trim();
    const apellidos = (await preguntar("Apellidos: ")).trim();
    const correo = (await preguntar("Correo electrónico: "))
      .trim()
      .toLowerCase();
    const password = await preguntar("Contraseña: ");

    if (!nombres || !apellidos || !correo || !password) {
      console.log("\nTodos los campos son obligatorios.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      console.log("\nIngrese un correo electrónico válido.");
      return;
    }

    if (password.length < 8) {
      console.log("\nLa contraseña debe tener al menos 8 caracteres.");
      return;
    }

    const [usuarios] = await pool.execute(
      "SELECT id_usuario FROM usuarios WHERE correo = ?",
      [correo],
    );

    if (usuarios.length > 0) {
      console.log("\nYa existe un usuario registrado con ese correo.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [resultado] = await pool.execute(
      `INSERT INTO usuarios
                (nombres, apellidos, correo, password_hash, rol)
             VALUES (?, ?, ?, ?, 'ADMINISTRADOR')`,
      [nombres, apellidos, correo, passwordHash],
    );

    console.log("\nAdministrador creado correctamente.");
    console.log("Identificador:", resultado.insertId);
    console.log("Correo:", correo);
    console.log("Rol: ADMINISTRADOR");
    console.log("Estado: ACTIVO");
  } catch (error) {
    console.error("\nError al crear el administrador:", error.message);
  } finally {
    rl.close();
    await pool.end();
  }
}

crearAdministrador();
