const pool = require('../db/pool');
const lancamentosRepo = require('./lancamentos');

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

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT cf.*, b.nome AS banco_nome, e.nome AS envolvido_nome
     FROM custos_fixos cf
     LEFT JOIN bancos b ON b.id = cf.banco_id
     LEFT JOIN envolvidos e ON e.id = cf.envolvido_id
     WHERE cf.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function list() {
  const [rows] = await pool.execute(
    `SELECT cf.*, b.nome AS banco_nome, e.nome AS envolvido_nome
     FROM custos_fixos cf
     LEFT JOIN bancos b ON b.id = cf.banco_id
     LEFT JOIN envolvidos e ON e.id = cf.envolvido_id
     ORDER BY cf.ativo DESC, cf.descricao`
  );
  return rows;
}

async function create(payload) {
  const [result] = await pool.execute(
    `INSERT INTO custos_fixos (descricao, valor, banco_id, dia_vencimento, envolvido_id, debito_automatico, data_inicio)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.descricao,
      payload.valor,
      payload.banco_id,
      payload.dia_vencimento,
      payload.envolvido_id,
      payload.debito_automatico ? 1 : 0,
      payload.data_inicio,
    ]
  );
  return findById(result.insertId);
}

async function update(id, payload) {
  const fields = [];
  const values = [];
  const map = {
    descricao: payload.descricao,
    valor: payload.valor,
    banco_id: payload.banco_id,
    dia_vencimento: payload.dia_vencimento,
    envolvido_id: payload.envolvido_id,
    debito_automatico: payload.debito_automatico !== undefined ? (payload.debito_automatico ? 1 : 0) : undefined,
    data_inicio: payload.data_inicio,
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
  await pool.execute(`UPDATE custos_fixos SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM custos_fixos WHERE id = ?', [id]);
}

async function gerarLancamentosDoMes(mes, ano, criadoPorId) {
  const fimDoMes = toISODate(new Date(ano, mes, 0));
  const [custos] = await pool.execute(
    'SELECT * FROM custos_fixos WHERE ativo = 1 AND data_inicio <= ?',
    [fimDoMes]
  );
  if (custos.length === 0) return [];

  const jaGerados = await lancamentosRepo.existemLancamentosCustoFixo(custos.map((c) => c.id), mes, ano);
  const pendentes = custos.filter((custo) => !jaGerados.has(custo.id));

  return Promise.all(pendentes.map((custo) => {
    const dia = clampDay(ano, mes - 1, custo.dia_vencimento);
    const dataCompra = toISODate(new Date(ano, mes - 1, dia));

    return lancamentosRepo.create({
      descricao: custo.descricao,
      categoria: 'Custo fixo',
      valor_total: custo.valor,
      data_compra: dataCompra,
      forma_pagamento: custo.debito_automatico ? 'debito_automatico' : 'ted',
      banco_id: custo.banco_id,
      custo_fixo_id: custo.id,
      rateios: [{ envolvido_id: custo.envolvido_id, valor: custo.valor, valor_reembolsavel: 0 }],
      criado_por: criadoPorId || custo.envolvido_id,
      status: custo.debito_automatico ? 'paga' : 'aberta',
    });
  }));
}

module.exports = { findById, list, create, update, remove, gerarLancamentosDoMes };
