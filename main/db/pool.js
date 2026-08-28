const path = require('node:path');
const mysql = require('mysql2/promise');

function resolveEnvPath() {
  if (process.versions.electron) {
    const { app } = require('electron');
    if (app.isPackaged) {
      return path.join(process.resourcesPath, '.env');
    }
  }
  return path.join(__dirname, '..', '..', '.env');
}

require('dotenv').config({ path: resolveEnvPath() });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});

// Este host remoto (hospedagem compartilhada) tolera mal rajadas de
// conexões novas simultâneas — abrir várias ao mesmo tempo pode travar por
// vários segundos (chegou a dar ETIMEDOUT com ~12 de uma vez). Abrindo-as
// uma a uma agora, no boot do app, a pool já fica com conexões quentes
// prontas para reuso quando as telas começarem a disparar queries em
// paralelo (dashboard, saldo de bancos etc.).
async function warmup(count = 10) {
  const conns = [];
  try {
    for (let i = 0; i < count; i++) {
      conns.push(await pool.getConnection());
    }
  } catch (err) {
    console.error('Falha ao aquecer pool de conexões:', err.message);
  } finally {
    conns.forEach((c) => c.release());
  }
}

module.exports = pool;
module.exports.warmup = warmup;
