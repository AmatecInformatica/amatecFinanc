const pool = require('../db/pool');

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT re.*, e.nome AS envolvido_nome, l.descricao AS lancamento_descricao
     FROM reembolsos re
     JOIN lancamento_rateios r ON r.id = re.lancamento_rateio_id
     JOIN envolvidos e ON e.id = r.envolvido_id
     JOIN lancamentos l ON l.id = r.lancamento_id
     WHERE re.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function list({ envolvido_id, mes, ano, status } = {}) {
  let sql = `
    SELECT re.*, e.id AS envolvido_id, e.nome AS envolvido_nome, e.cor_identificacao,
      l.id AS lancamento_id, l.descricao AS lancamento_descricao, l.categoria
    FROM reembolsos re
    JOIN lancamento_rateios r ON r.id = re.lancamento_rateio_id
    JOIN envolvidos e ON e.id = r.envolvido_id
    JOIN lancamentos l ON l.id = r.lancamento_id
  `;
  const where = [];
  const params = [];
  if (envolvido_id) { where.push('e.id = ?'); params.push(envolvido_id); }
  if (mes && ano) { where.push('re.mes_referencia = ? AND re.ano_referencia = ?'); params.push(mes, ano); }
  if (status) { where.push('re.status = ?'); params.push(status); }
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ' ORDER BY re.ano_referencia DESC, re.mes_referencia DESC, e.nome';
  const [rows] = await pool.query(sql, params);
  return rows.map((r) => ({ ...r, valor: Number(r.valor) }));
}

async function totalPendente({ envolvido_id, mes, ano } = {}) {
  let sql = `SELECT COALESCE(SUM(re.valor), 0) AS total
    FROM reembolsos re
    JOIN lancamento_rateios r ON r.id = re.lancamento_rateio_id
    WHERE re.status = 'pendente'`;
  const params = [];
  if (envolvido_id) {
    sql += ' AND r.envolvido_id = ?';
    params.push(envolvido_id);
  }
  if (mes && ano) {
    sql += ' AND re.mes_referencia = ? AND re.ano_referencia = ?';
    params.push(mes, ano);
  } else if (ano) {
    sql += ' AND re.ano_referencia = ?';
    params.push(ano);
  }
  const [[row]] = await pool.query(sql, params);
  return Number(row.total);
}

async function marcarStatus(id, status) {
  const dataRecebimento = status === 'recebido' ? toISODate(new Date()) : null;
  await pool.execute(
    'UPDATE reembolsos SET status = ?, data_recebimento = ? WHERE id = ?',
    [status, dataRecebimento, id]
  );
  return findById(id);
}

module.exports = { findById, list, totalPendente, marcarStatus };
