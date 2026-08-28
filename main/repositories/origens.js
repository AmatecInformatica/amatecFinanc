const pool = require('../db/pool');

async function findById(id) {
  const [rows] = await pool.execute('SELECT * FROM origens WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function list() {
  const [rows] = await pool.execute('SELECT * FROM origens ORDER BY nome');
  return rows;
}

async function create({ nome, tipo, descricao }) {
  const [result] = await pool.execute(
    'INSERT INTO origens (nome, tipo, descricao) VALUES (?, ?, ?)',
    [nome, tipo, descricao || null]
  );
  return findById(result.insertId);
}

async function update(id, { nome, tipo, descricao, ativo }) {
  const fields = [];
  const values = [];
  const map = { nome, tipo, descricao, ativo };
  for (const [key, val] of Object.entries(map)) {
    if (val !== undefined) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
  }
  if (fields.length === 0) return findById(id);
  values.push(id);
  await pool.execute(`UPDATE origens SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM origens WHERE id = ?', [id]);
}

module.exports = { findById, list, create, update, remove };
