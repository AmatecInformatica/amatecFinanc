const pool = require('../db/pool');

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT c.*, e.nome AS envolvido_nome
     FROM cartoes c
     LEFT JOIN envolvidos e ON e.id = c.envolvido_id
     WHERE c.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function list() {
  const [rows] = await pool.execute(
    `SELECT c.*, e.nome AS envolvido_nome
     FROM cartoes c
     LEFT JOIN envolvidos e ON e.id = c.envolvido_id
     ORDER BY c.nome`
  );
  return rows;
}

async function create({ nome, bandeira, banco, envolvido_id, dia_fechamento, dia_vencimento, limite, cor }) {
  const [result] = await pool.execute(
    `INSERT INTO cartoes (nome, bandeira, banco, envolvido_id, dia_fechamento, dia_vencimento, limite, cor)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [nome, bandeira || null, banco || null, envolvido_id || null, dia_fechamento, dia_vencimento, limite || 0, cor || '#4F8EF7']
  );
  return findById(result.insertId);
}

async function update(id, { nome, bandeira, banco, envolvido_id, dia_fechamento, dia_vencimento, limite, cor, ativo }) {
  const fields = [];
  const values = [];
  const map = { nome, bandeira, banco, envolvido_id, dia_fechamento, dia_vencimento, limite, cor, ativo };
  for (const [key, val] of Object.entries(map)) {
    if (val !== undefined) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
  }
  if (fields.length === 0) return findById(id);
  values.push(id);
  await pool.execute(`UPDATE cartoes SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM cartoes WHERE id = ?', [id]);
}

module.exports = { findById, list, create, update, remove };
