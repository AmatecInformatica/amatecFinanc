const pool = require('../db/pool');

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function mesesDecorridos(dataInicioStr, hoje, diaRecebimento) {
  const inicio = new Date(`${dataInicioStr}T00:00:00`);
  let meses = (hoje.getFullYear() - inicio.getFullYear()) * 12 + (hoje.getMonth() - inicio.getMonth());
  if (hoje.getDate() < diaRecebimento) meses -= 1;
  meses += 1;
  return Math.max(0, meses);
}

async function findById(id) {
  const [rows] = await pool.execute('SELECT * FROM bancos WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function list() {
  const [rows] = await pool.execute('SELECT * FROM bancos ORDER BY nome');
  return rows;
}

async function calcularSaldo(bancoId) {
  const hoje = new Date();
  const hojeISO = toISODate(hoje);

  const [banco, [[{ totalAvulsas }]], [fixas], [[{ totalDespesas }]]] = await Promise.all([
    findById(bancoId),
    pool.query(
      `SELECT COALESCE(SUM(valor), 0) AS totalAvulsas FROM receitas
       WHERE banco_id = ? AND tipo = 'avulsa' AND ativo = 1 AND data_recebimento <= ?`,
      [bancoId, hojeISO]
    ),
    pool.query(
      `SELECT valor, dia_recebimento, data_inicio FROM receitas
       WHERE banco_id = ? AND tipo = 'fixa' AND ativo = 1 AND data_inicio IS NOT NULL AND data_inicio <= ?`,
      [bancoId, hojeISO]
    ),
    pool.query(
      `SELECT COALESCE(SUM(p.valor_parcela), 0) AS totalDespesas
       FROM lancamento_parcelas p
       JOIN lancamentos l ON l.id = p.lancamento_id
       WHERE l.banco_id = ?
         AND l.forma_pagamento IN ('dinheiro', 'pix', 'ted', 'debito_automatico')
         AND p.status = 'paga'`,
      [bancoId]
    ),
  ]);
  if (!banco) return 0;

  let totalFixas = 0;
  for (const r of fixas) {
    totalFixas += Number(r.valor) * mesesDecorridos(r.data_inicio, hoje, r.dia_recebimento);
  }

  return Number(banco.saldo_inicial) + Number(totalAvulsas) + totalFixas - Number(totalDespesas);
}

async function listComSaldo() {
  const bancos = await list();
  const saldos = await Promise.all(bancos.map((banco) => calcularSaldo(banco.id)));
  return bancos.map((banco, i) => ({ ...banco, saldo_atual: saldos[i] }));
}

async function saldoTotal() {
  const bancos = await list();
  const saldos = await Promise.all(bancos.filter((b) => b.ativo).map((banco) => calcularSaldo(banco.id)));
  return saldos.reduce((acc, s) => acc + s, 0);
}

async function create({ nome, tipo, agencia, numero_conta, saldo_inicial, cor }) {
  const [result] = await pool.execute(
    `INSERT INTO bancos (nome, tipo, agencia, numero_conta, saldo_inicial, cor)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [nome, tipo || 'Conta corrente', agencia || null, numero_conta || null, saldo_inicial || 0, cor || '#4F8EF7']
  );
  return findById(result.insertId);
}

async function update(id, payload) {
  const fields = [];
  const values = [];
  const map = {
    nome: payload.nome,
    tipo: payload.tipo,
    agencia: payload.agencia,
    numero_conta: payload.numero_conta,
    saldo_inicial: payload.saldo_inicial,
    cor: payload.cor,
    ativo: payload.ativo,
  };
  for (const [key, val] of Object.entries(map)) {
    if (val !== undefined) {
      fields.push(`${key} = ?`);
      values.push(val);
    }
  }
  if (fields.length === 0) return findById(id);
  values.push(id);
  await pool.execute(`UPDATE bancos SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM bancos WHERE id = ?', [id]);
}

module.exports = { findById, list, listComSaldo, calcularSaldo, saldoTotal, create, update, remove };
