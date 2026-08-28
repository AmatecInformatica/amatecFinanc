const pool = require('../db/pool');

async function findByUsuario(usuario) {
  const [rows] = await pool.execute(
    'SELECT * FROM envolvidos WHERE usuario = ? AND ativo = 1 LIMIT 1',
    [usuario]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.execute('SELECT * FROM envolvidos WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function list() {
  const [rows] = await pool.execute(
    'SELECT id, nome, usuario, cor_identificacao, is_admin, reembolso_referencia, ativo, criado_em FROM envolvidos ORDER BY nome'
  );
  return rows;
}

async function create({ nome, usuario, senha_hash, cor_identificacao, is_admin, reembolso_referencia }) {
  const [result] = await pool.execute(
    'INSERT INTO envolvidos (nome, usuario, senha_hash, cor_identificacao, is_admin, reembolso_referencia) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, usuario, senha_hash, cor_identificacao || '#4F8EF7', is_admin ? 1 : 0, reembolso_referencia || 'data_parcela']
  );
  return findById(result.insertId);
}

async function update(id, { nome, usuario, senha_hash, cor_identificacao, is_admin, reembolso_referencia, ativo }) {
  const fields = [];
  const values = [];
  if (nome !== undefined) { fields.push('nome = ?'); values.push(nome); }
  if (usuario !== undefined) { fields.push('usuario = ?'); values.push(usuario); }
  if (senha_hash !== undefined) { fields.push('senha_hash = ?'); values.push(senha_hash); }
  if (cor_identificacao !== undefined) { fields.push('cor_identificacao = ?'); values.push(cor_identificacao); }
  if (is_admin !== undefined) { fields.push('is_admin = ?'); values.push(is_admin ? 1 : 0); }
  if (reembolso_referencia !== undefined) { fields.push('reembolso_referencia = ?'); values.push(reembolso_referencia); }
  if (ativo !== undefined) { fields.push('ativo = ?'); values.push(ativo); }
  if (fields.length === 0) return findById(id);
  values.push(id);
  await pool.execute(`UPDATE envolvidos SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM envolvidos WHERE id = ?', [id]);
}

async function countAdminsAtivos(excludeId) {
  const params = [];
  let sql = 'SELECT COUNT(*) AS total FROM envolvidos WHERE is_admin = 1 AND ativo = 1';
  if (excludeId) {
    sql += ' AND id != ?';
    params.push(excludeId);
  }
  const [rows] = await pool.execute(sql, params);
  return rows[0].total;
}

module.exports = { findByUsuario, findById, list, create, update, remove, countAdminsAtivos };
