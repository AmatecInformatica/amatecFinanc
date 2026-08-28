const pool = require('../db/pool');
const { periodoRange } = require('./dashboard');

async function detalhado({ periodo = 'mensal', mes, ano, envolvido_id }) {
  const { startKey, endKey } = periodoRange(periodo, mes, ano);
  const envolvidoClause = envolvido_id ? 'AND r.envolvido_id = ?' : '';
  const params = [startKey, endKey];
  if (envolvido_id) params.push(envolvido_id);

  const [rows] = await pool.query(
    `SELECT
       p.id AS parcela_id,
       p.numero_parcela,
       (p.valor_parcela * r.valor / l.valor_total) AS valor_parcela,
       p.mes_referencia,
       p.ano_referencia,
       p.data_vencimento,
       p.status,
       l.descricao,
       l.categoria,
       l.forma_pagamento,
       e.id AS envolvido_id,
       e.nome AS envolvido_nome,
       c.nome AS cartao_nome,
       b.nome AS banco_nome,
       r.valor_reembolsavel > 0 AS tem_reembolso
     FROM lancamento_parcelas p
     JOIN lancamentos l ON l.id = p.lancamento_id
     JOIN lancamento_rateios r ON r.lancamento_id = l.id
     JOIN envolvidos e ON e.id = r.envolvido_id
     LEFT JOIN cartoes c ON c.id = l.cartao_id
     LEFT JOIN bancos b ON b.id = l.banco_id
     WHERE (p.ano_referencia * 12 + (p.mes_referencia - 1)) BETWEEN ? AND ? ${envolvidoClause}
     ORDER BY e.nome, p.data_vencimento`,
    params
  );
  return rows.map((r) => ({ ...r, valor_parcela: Number(r.valor_parcela), tem_reembolso: !!r.tem_reembolso }));
}

module.exports = { detalhado };
