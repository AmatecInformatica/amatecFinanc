const pool = require('../db/pool');
const faturasRepo = require('./faturas');
const cartoesRepo = require('./cartoes');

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

function distribuirValor(valorTotal, quantidade) {
  const base = Math.floor((valorTotal / quantidade) * 100) / 100;
  const partes = [];
  for (let i = 1; i <= quantidade; i++) {
    if (i === quantidade) {
      partes.push(Math.round((valorTotal - base * (quantidade - 1)) * 100) / 100);
    } else {
      partes.push(base);
    }
  }
  return partes;
}

function faturaInicialPadrao({ data_compra, cartao }) {
  const compra = new Date(`${data_compra}T00:00:00`);
  let baseYear = compra.getFullYear();
  let baseMonthIdx = compra.getMonth();

  if (compra.getDate() > cartao.dia_fechamento) {
    baseMonthIdx += 1;
  }
  baseYear += Math.floor(baseMonthIdx / 12);
  baseMonthIdx = ((baseMonthIdx % 12) + 12) % 12;
  return { mes: baseMonthIdx + 1, ano: baseYear };
}

function buildParcelasCartao({ valor_total, num_parcelas, data_compra, cartao, mes_fatura_inicial, ano_fatura_inicial }) {
  const padrao = (mes_fatura_inicial && ano_fatura_inicial)
    ? { mes: mes_fatura_inicial, ano: ano_fatura_inicial }
    : faturaInicialPadrao({ data_compra, cartao });
  let baseYear = padrao.ano;
  let baseMonthIdx = padrao.mes - 1;

  const valores = distribuirValor(valor_total, num_parcelas);
  const parcelas = [];

  for (let i = 1; i <= num_parcelas; i++) {
    let monthIdx = baseMonthIdx + (i - 1);
    const ano = baseYear + Math.floor(monthIdx / 12);
    monthIdx = ((monthIdx % 12) + 12) % 12;
    const dia = clampDay(ano, monthIdx, cartao.dia_vencimento);
    const dataVencimento = toISODate(new Date(ano, monthIdx, dia));

    parcelas.push({
      numero_parcela: i,
      valor_parcela: valores[i - 1],
      mes_referencia: monthIdx + 1,
      ano_referencia: ano,
      data_vencimento: dataVencimento,
      status: 'aberta',
      data_pagamento: null,
    });
  }
  return parcelas;
}

function buildParcelaUnica({ valor_total, data_compra, status }) {
  const compra = new Date(`${data_compra}T00:00:00`);
  const parcelaStatus = status || 'paga';
  return [{
    numero_parcela: 1,
    valor_parcela: Math.round(valor_total * 100) / 100,
    mes_referencia: compra.getMonth() + 1,
    ano_referencia: compra.getFullYear(),
    data_vencimento: data_compra,
    status: parcelaStatus,
    data_pagamento: parcelaStatus === 'paga' ? data_compra : null,
  }];
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT l.*, c.nome AS cartao_nome, b.nome AS banco_nome
     FROM lancamentos l
     LEFT JOIN cartoes c ON c.id = l.cartao_id
     LEFT JOIN bancos b ON b.id = l.banco_id
     WHERE l.id = ? LIMIT 1`,
    [id]
  );
  const lancamento = rows[0] || null;
  if (!lancamento) return null;
  lancamento.rateios = await listRateios(id);
  return lancamento;
}

async function listRateios(lancamentoId) {
  const [rows] = await pool.execute(
    `SELECT r.*, e.nome AS envolvido_nome, e.cor_identificacao
     FROM lancamento_rateios r
     JOIN envolvidos e ON e.id = r.envolvido_id
     WHERE r.lancamento_id = ?
     ORDER BY e.nome`,
    [lancamentoId]
  );
  return rows.map((r) => ({ ...r, valor: Number(r.valor), valor_reembolsavel: Number(r.valor_reembolsavel) }));
}

async function listParcelas(lancamentoId) {
  const [rows] = await pool.execute(
    'SELECT * FROM lancamento_parcelas WHERE lancamento_id = ? ORDER BY numero_parcela',
    [lancamentoId]
  );
  return rows;
}

async function existeLancamentoCustoFixo(custoFixoId, mes, ano) {
  const [rows] = await pool.execute(
    `SELECT id FROM lancamentos
     WHERE custo_fixo_id = ? AND MONTH(data_compra) = ? AND YEAR(data_compra) = ?
     LIMIT 1`,
    [custoFixoId, mes, ano]
  );
  return rows.length > 0;
}

async function existemLancamentosCustoFixo(custoFixoIds, mes, ano) {
  if (custoFixoIds.length === 0) return new Set();
  const [rows] = await pool.query(
    `SELECT DISTINCT custo_fixo_id FROM lancamentos
     WHERE custo_fixo_id IN (?) AND MONTH(data_compra) = ? AND YEAR(data_compra) = ?`,
    [custoFixoIds, mes, ano]
  );
  return new Set(rows.map((r) => r.custo_fixo_id));
}

const ORDENACOES = {
  lancamento_desc: 'l.criado_em DESC, l.id DESC',
  lancamento_asc: 'l.criado_em ASC, l.id ASC',
  data_desc: 'l.data_compra DESC, l.id DESC',
  data_asc: 'l.data_compra ASC, l.id ASC',
  valor_desc: 'l.valor_total DESC, l.id DESC',
  valor_asc: 'l.valor_total ASC, l.id ASC',
  descricao_asc: 'l.descricao ASC, l.id DESC',
};

async function list({ envolvido_id, mes, ano, cartao_id, forma_pagamento, busca, ordenar } = {}) {
  let sql = `
    SELECT l.*, c.nome AS cartao_nome, b.nome AS banco_nome,
      (SELECT COUNT(*) FROM lancamento_parcelas p WHERE p.lancamento_id = l.id AND p.status = 'paga') AS parcelas_pagas,
      (SELECT p.valor_parcela FROM lancamento_parcelas p
         WHERE p.lancamento_id = l.id ORDER BY p.numero_parcela LIMIT 1) AS valor_parcela_unitaria,
      (SELECT GROUP_CONCAT(e.nome ORDER BY e.nome SEPARATOR ', ')
         FROM lancamento_rateios r JOIN envolvidos e ON e.id = r.envolvido_id
         WHERE r.lancamento_id = l.id) AS envolvidos_nomes
    FROM lancamentos l
    LEFT JOIN cartoes c ON c.id = l.cartao_id
    LEFT JOIN bancos b ON b.id = l.banco_id
  `;
  const where = [];
  const params = [];
  if (envolvido_id) {
    where.push('EXISTS (SELECT 1 FROM lancamento_rateios r WHERE r.lancamento_id = l.id AND r.envolvido_id = ?)');
    params.push(envolvido_id);
  }
  if (mes && ano) {
    where.push('EXISTS (SELECT 1 FROM lancamento_parcelas p WHERE p.lancamento_id = l.id AND p.mes_referencia = ? AND p.ano_referencia = ?)');
    params.push(mes, ano);
  } else if (ano) {
    where.push('EXISTS (SELECT 1 FROM lancamento_parcelas p WHERE p.lancamento_id = l.id AND p.ano_referencia = ?)');
    params.push(ano);
  }
  if (cartao_id) {
    where.push('l.cartao_id = ?');
    params.push(cartao_id);
  }
  if (forma_pagamento) {
    where.push('l.forma_pagamento = ?');
    params.push(forma_pagamento);
  }
  if (busca) {
    where.push('(l.descricao LIKE ? OR l.categoria LIKE ?)');
    params.push(`%${busca}%`, `%${busca}%`);
  }
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ` ORDER BY ${ORDENACOES[ordenar] || ORDENACOES.lancamento_desc}`;
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function resolverFaturas(conn, { cartaoId, diaVencimento, pares }) {
  if (pares.length === 0) return new Map();

  const values = pares.map((p) => {
    const dia = clampDay(p.ano, p.mes - 1, diaVencimento);
    const dataVencimento = toISODate(new Date(p.ano, p.mes - 1, dia));
    return [cartaoId, p.mes, p.ano, 0, dataVencimento];
  });
  const placeholders = values.map(() => '(?, ?, ?, ?, ?)').join(', ');
  await conn.query(
    `INSERT IGNORE INTO faturas (cartao_id, mes_referencia, ano_referencia, valor_total, data_vencimento)
     VALUES ${placeholders}`,
    values.flat()
  );

  const keys = pares.map((p) => p.ano * 100 + p.mes);
  const [rows] = await conn.query(
    `SELECT id, mes_referencia, ano_referencia FROM faturas
     WHERE cartao_id = ? AND (ano_referencia * 100 + mes_referencia) IN (?)`,
    [cartaoId, keys]
  );

  const map = new Map();
  for (const row of rows) map.set(row.ano_referencia * 100 + row.mes_referencia, row.id);
  return map;
}

async function inserirParcelas(conn, lancamentoId, parcelas, faturaIdPorMesAno) {
  const values = parcelas.map((p) => [
    lancamentoId, p.numero_parcela, p.valor_parcela, p.mes_referencia, p.ano_referencia,
    p.data_vencimento, faturaIdPorMesAno.get(p.ano_referencia * 100 + p.mes_referencia) || null,
    p.status, p.data_pagamento,
  ]);
  const placeholders = values.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
  await conn.query(
    `INSERT INTO lancamento_parcelas
      (lancamento_id, numero_parcela, valor_parcela, mes_referencia, ano_referencia, data_vencimento, fatura_id, status, data_pagamento)
     VALUES ${placeholders}`,
    values.flat()
  );
}

async function inserirRateiosEReembolsos(conn, lancamentoId, rateios, parcelas) {
  if (rateios.length === 0) return;

  const envolvidoIds = [...new Set(rateios.map((r) => r.envolvido_id))];
  const [envRows] = await conn.query(
    'SELECT id, reembolso_referencia FROM envolvidos WHERE id IN (?)',
    [envolvidoIds]
  );
  const referenciaPorEnvolvido = new Map(envRows.map((r) => [r.id, r.reembolso_referencia || 'data_parcela']));

  const rateioValues = rateios.map((r) => [lancamentoId, r.envolvido_id, r.valor, r.valor_reembolsavel || 0]);
  const rateioPlaceholders = rateioValues.map(() => '(?, ?, ?, ?)').join(', ');
  const [rResult] = await conn.query(
    `INSERT INTO lancamento_rateios (lancamento_id, envolvido_id, valor, valor_reembolsavel)
     VALUES ${rateioPlaceholders}`,
    rateioValues.flat()
  );
  const primeiroRateioId = rResult.insertId;

  const reembolsoRows = [];
  rateios.forEach((r, i) => {
    const valorReembolsavel = Number(r.valor_reembolsavel || 0);
    if (valorReembolsavel <= 0) return;
    const rateioId = primeiroRateioId + i;
    const referencia = referenciaPorEnvolvido.get(r.envolvido_id) || 'data_parcela';

    if (referencia === 'data_compra') {
      const primeira = parcelas[0];
      reembolsoRows.push([rateioId, 1, Math.round(valorReembolsavel * 100) / 100, primeira.mes_referencia, primeira.ano_referencia]);
    } else {
      const valores = distribuirValor(valorReembolsavel, parcelas.length);
      parcelas.forEach((p, idx) => {
        reembolsoRows.push([rateioId, p.numero_parcela, valores[idx], p.mes_referencia, p.ano_referencia]);
      });
    }
  });

  if (reembolsoRows.length > 0) {
    const placeholders = reembolsoRows.map(() => '(?, ?, ?, ?, ?)').join(', ');
    await conn.query(
      `INSERT INTO reembolsos (lancamento_rateio_id, numero_parcela, valor, mes_referencia, ano_referencia)
       VALUES ${placeholders}`,
      reembolsoRows.flat()
    );
  }
}

async function create(payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const formaPagamento = payload.forma_pagamento || 'cartao';
    const isCartao = formaPagamento === 'cartao';
    const cartao = isCartao ? await cartoesRepo.findById(payload.cartao_id) : null;
    const numParcelas = isCartao ? payload.num_parcelas : 1;

    const parcelas = isCartao
      ? buildParcelasCartao({
          valor_total: payload.valor_total,
          num_parcelas: numParcelas,
          data_compra: payload.data_compra,
          cartao,
          mes_fatura_inicial: payload.mes_fatura_inicial,
          ano_fatura_inicial: payload.ano_fatura_inicial,
        })
      : buildParcelaUnica({
          valor_total: payload.valor_total,
          data_compra: payload.data_compra,
          status: payload.status,
        });

    const [result] = await conn.execute(
      `INSERT INTO lancamentos
        (descricao, categoria, valor_total, data_compra, num_parcelas, forma_pagamento, cartao_id, banco_id, custo_fixo_id, criado_por)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.descricao,
        payload.categoria || null,
        payload.valor_total,
        payload.data_compra,
        numParcelas,
        formaPagamento,
        isCartao ? payload.cartao_id : null,
        isCartao ? null : payload.banco_id,
        payload.custo_fixo_id || null,
        payload.criado_por,
      ]
    );
    const lancamentoId = result.insertId;

    let faturaIdPorMesAno = new Map();
    if (isCartao) {
      const pares = [...new Map(parcelas.map((p) => [p.ano_referencia * 100 + p.mes_referencia, { mes: p.mes_referencia, ano: p.ano_referencia }])).values()];
      faturaIdPorMesAno = await resolverFaturas(conn, { cartaoId: cartao.id, diaVencimento: cartao.dia_vencimento, pares });
    }
    await inserirParcelas(conn, lancamentoId, parcelas, faturaIdPorMesAno);
    const faturaIdsTocadas = new Set(faturaIdPorMesAno.values());

    await inserirRateiosEReembolsos(conn, lancamentoId, payload.rateios || [], parcelas);

    await conn.commit();
    if (faturaIdsTocadas.size > 0) {
      await faturasRepo.recalcTotais(pool, [...faturaIdsTocadas]);
    }
    return findById(lancamentoId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function podeEditar(conn, id) {
  const [parcelasPagas] = await conn.execute(
    "SELECT id FROM lancamento_parcelas WHERE lancamento_id = ? AND status = 'paga' LIMIT 1",
    [id]
  );
  if (parcelasPagas.length > 0) return false;

  const [reembolsosRecebidos] = await conn.execute(
    `SELECT re.id FROM reembolsos re
     JOIN lancamento_rateios r ON r.id = re.lancamento_rateio_id
     WHERE r.lancamento_id = ? AND re.status = 'recebido' LIMIT 1`,
    [id]
  );
  return reembolsosRecebidos.length === 0;
}

async function update(id, payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (!(await podeEditar(conn, id))) {
      const err = new Error('LANCAMENTO_COM_PAGAMENTO');
      err.code = 'LANCAMENTO_COM_PAGAMENTO';
      throw err;
    }

    const [faturasAntigas] = await conn.execute(
      'SELECT DISTINCT fatura_id FROM lancamento_parcelas WHERE lancamento_id = ? AND fatura_id IS NOT NULL',
      [id]
    );

    await conn.execute('DELETE FROM lancamento_parcelas WHERE lancamento_id = ?', [id]);
    await conn.execute('DELETE FROM lancamento_rateios WHERE lancamento_id = ?', [id]);

    const formaPagamento = payload.forma_pagamento || 'cartao';
    const isCartao = formaPagamento === 'cartao';
    const cartao = isCartao ? await cartoesRepo.findById(payload.cartao_id) : null;
    const numParcelas = isCartao ? payload.num_parcelas : 1;

    const parcelas = isCartao
      ? buildParcelasCartao({
          valor_total: payload.valor_total,
          num_parcelas: numParcelas,
          data_compra: payload.data_compra,
          cartao,
          mes_fatura_inicial: payload.mes_fatura_inicial,
          ano_fatura_inicial: payload.ano_fatura_inicial,
        })
      : buildParcelaUnica({
          valor_total: payload.valor_total,
          data_compra: payload.data_compra,
          status: payload.status,
        });

    await conn.execute(
      `UPDATE lancamentos
       SET descricao = ?, categoria = ?, valor_total = ?, data_compra = ?, num_parcelas = ?,
           forma_pagamento = ?, cartao_id = ?, banco_id = ?
       WHERE id = ?`,
      [
        payload.descricao,
        payload.categoria || null,
        payload.valor_total,
        payload.data_compra,
        numParcelas,
        formaPagamento,
        isCartao ? payload.cartao_id : null,
        isCartao ? null : payload.banco_id,
        id,
      ]
    );

    let faturaIdPorMesAno = new Map();
    if (isCartao) {
      const pares = [...new Map(parcelas.map((p) => [p.ano_referencia * 100 + p.mes_referencia, { mes: p.mes_referencia, ano: p.ano_referencia }])).values()];
      faturaIdPorMesAno = await resolverFaturas(conn, { cartaoId: cartao.id, diaVencimento: cartao.dia_vencimento, pares });
    }
    await inserirParcelas(conn, id, parcelas, faturaIdPorMesAno);

    const faturaIdsTocadas = new Set(faturaIdPorMesAno.values());
    for (const row of faturasAntigas) faturaIdsTocadas.add(row.fatura_id);

    await inserirRateiosEReembolsos(conn, id, payload.rateios || [], parcelas);

    await conn.commit();
    if (faturaIdsTocadas.size > 0) {
      await faturasRepo.recalcTotais(pool, [...faturaIdsTocadas]);
    }
    return findById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function remove(id) {
  const conn = await pool.getConnection();
  let faturaRows;
  try {
    await conn.beginTransaction();
    [faturaRows] = await conn.execute(
      'SELECT DISTINCT fatura_id FROM lancamento_parcelas WHERE lancamento_id = ? AND fatura_id IS NOT NULL',
      [id]
    );
    await conn.execute('DELETE FROM lancamentos WHERE id = ?', [id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  if (faturaRows.length > 0) {
    await faturasRepo.recalcTotais(pool, faturaRows.map((row) => row.fatura_id));
  }
}

async function marcarParcelaPaga(parcelaId, paga) {
  const status = paga ? 'paga' : 'aberta';
  const dataPagamento = paga ? toISODate(new Date()) : null;
  await pool.execute(
    'UPDATE lancamento_parcelas SET status = ?, data_pagamento = ? WHERE id = ?',
    [status, dataPagamento, parcelaId]
  );
}

module.exports = {
  findById, list, listParcelas, listRateios, create, update, remove, marcarParcelaPaga,
  existeLancamentoCustoFixo, existemLancamentosCustoFixo, distribuirValor, faturaInicialPadrao,
};
