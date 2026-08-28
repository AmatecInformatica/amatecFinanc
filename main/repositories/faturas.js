const pool = require('../db/pool');

function clampDay(year, monthIndex0, day) {
  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  return Math.min(day, daysInMonth);
}

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function recalcTotais(conn, faturaIds) {
  if (faturaIds.length === 0) return;
  await conn.query(
    `UPDATE faturas f
     JOIN (
       SELECT fatura_id, COALESCE(SUM(valor_parcela), 0) AS total
       FROM lancamento_parcelas
       WHERE fatura_id IN (?)
       GROUP BY fatura_id
     ) t ON t.fatura_id = f.id
     SET f.valor_total = t.total
     WHERE f.id IN (?)`,
    [faturaIds, faturaIds]
  );
  // faturas sem nenhuma parcela restante (ex: última parcela removida/editada
  // pra outro mês) não aparecem no JOIN acima — como não sobrou nada ligado a
  // elas (fatura_id é ON DELETE SET NULL), a fatura em si deixa de fazer
  // sentido e é removida, em vez de ficar exibida pra sempre como R$ 0,00.
  await conn.query(
    `DELETE FROM faturas
     WHERE id IN (?) AND NOT EXISTS (
       SELECT 1 FROM lancamento_parcelas p WHERE p.fatura_id = faturas.id
     )`,
    [faturaIds]
  );
}

async function list({ mes, ano } = {}) {
  let sql = `
    SELECT f.*, c.nome AS cartao_nome, c.cor AS cartao_cor
    FROM faturas f
    JOIN cartoes c ON c.id = f.cartao_id
  `;
  const params = [];
  const where = [];
  if (mes) { where.push('f.mes_referencia = ?'); params.push(mes); }
  if (ano) { where.push('f.ano_referencia = ?'); params.push(ano); }
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ' ORDER BY f.data_vencimento';
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT f.*, c.nome AS cartao_nome, c.cor AS cartao_cor
     FROM faturas f JOIN cartoes c ON c.id = f.cartao_id
     WHERE f.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function setStatus(id, status) {
  const dataPagamento = status === 'paga' ? toISODate(new Date()) : null;
  await pool.execute('UPDATE faturas SET status = ?, data_pagamento = ? WHERE id = ?', [status, dataPagamento, id]);
  return findById(id);
}

async function calendario({ mes, ano }) {
  const [[cartoes], [existentes]] = await Promise.all([
    pool.execute('SELECT id, nome, cor, dia_vencimento FROM cartoes WHERE ativo = 1 ORDER BY nome'),
    pool.execute(
      `SELECT f.id, f.cartao_id, f.data_vencimento, f.status, f.valor_total
       FROM faturas f WHERE f.mes_referencia = ? AND f.ano_referencia = ?`,
      [mes, ano]
    ),
  ]);
  const porCartao = new Map(existentes.map((f) => [f.cartao_id, f]));

  return cartoes
    .map((c) => {
      const existente = porCartao.get(c.id);
      if (existente) {
        return {
          id: existente.id,
          data_vencimento: existente.data_vencimento,
          status: existente.status,
          valor_total: Number(existente.valor_total),
          cartao_nome: c.nome,
          cartao_cor: c.cor,
        };
      }
      const dia = clampDay(ano, mes - 1, c.dia_vencimento);
      return {
        id: null,
        data_vencimento: toISODate(new Date(ano, mes - 1, dia)),
        status: 'aberta',
        valor_total: 0,
        cartao_nome: c.nome,
        cartao_cor: c.cor,
      };
    })
    .sort((a, b) => (a.data_vencimento < b.data_vencimento ? -1 : a.data_vencimento > b.data_vencimento ? 1 : 0));
}

module.exports = { recalcTotais, list, findById, setStatus, calendario, clampDay, toISODate };
