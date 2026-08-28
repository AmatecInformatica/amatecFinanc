const pool = require('../db/pool');

const MESES_POR_PERIODO = { mensal: 1, semestral: 6, anual: 12 };

function periodoRange(periodo, mes, ano) {
  const numMeses = MESES_POR_PERIODO[periodo] || 1;
  const endKey = ano * 12 + (mes - 1);
  const startKey = endKey - (numMeses - 1);
  return { startKey, endKey };
}

async function resumo({ periodo = 'mensal', mes, ano, envolvido_id }) {
  const { startKey, endKey } = periodoRange(periodo, mes, ano);

  // Quando filtrado por envolvido, cada valor vira a fatia proporcional
  // daquele envolvido no rateio do lançamento — não o valor cheio da
  // parcela (que pode incluir a parte de outras pessoas).
  const rateioJoin = envolvido_id
    ? 'JOIN lancamento_rateios rf ON rf.lancamento_id = l.id AND rf.envolvido_id = ?'
    : '';
  const valorExpr = envolvido_id ? '(p.valor_parcela * rf.valor / l.valor_total)' : 'p.valor_parcela';
  const params = envolvido_id ? [envolvido_id, startKey, endKey] : [startKey, endKey];

  const porEnvolvidoFiltro = envolvido_id ? 'AND r2.envolvido_id = ?' : '';
  const porEnvolvidoParams = envolvido_id ? [startKey, endKey, envolvido_id] : [startKey, endKey];

  const [[[totais]], [porCartao], [evolucao], [porEnvolvido]] = await Promise.all([
    pool.query(
      `SELECT
         COALESCE(SUM(${valorExpr}), 0) AS total,
         COALESCE(SUM(CASE WHEN p.status = 'paga' THEN ${valorExpr} ELSE 0 END), 0) AS totalPago,
         COALESCE(SUM(CASE WHEN p.status = 'aberta' THEN ${valorExpr} ELSE 0 END), 0) AS totalAberto
       FROM lancamento_parcelas p
       JOIN lancamentos l ON l.id = p.lancamento_id
       ${rateioJoin}
       WHERE (p.ano_referencia * 12 + (p.mes_referencia - 1)) BETWEEN ? AND ?`,
      params
    ),
    pool.query(
      `SELECT c.id, c.nome, c.cor, COALESCE(SUM(${valorExpr}), 0) AS total
       FROM lancamento_parcelas p
       JOIN lancamentos l ON l.id = p.lancamento_id
       JOIN cartoes c ON c.id = l.cartao_id
       ${rateioJoin}
       WHERE l.cartao_id IS NOT NULL
         AND (p.ano_referencia * 12 + (p.mes_referencia - 1)) BETWEEN ? AND ?
       GROUP BY c.id, c.nome, c.cor
       ORDER BY total DESC`,
      params
    ),
    pool.query(
      `SELECT p.ano_referencia AS ano, p.mes_referencia AS mes, COALESCE(SUM(${valorExpr}), 0) AS total
       FROM lancamento_parcelas p
       JOIN lancamentos l ON l.id = p.lancamento_id
       ${rateioJoin}
       WHERE (p.ano_referencia * 12 + (p.mes_referencia - 1)) BETWEEN ? AND ?
       GROUP BY p.ano_referencia, p.mes_referencia
       ORDER BY p.ano_referencia, p.mes_referencia`,
      params
    ),
    pool.query(
      `SELECT e.id, e.nome, e.cor_identificacao,
         COALESCE(SUM(p.valor_parcela * r2.valor / l.valor_total), 0) AS total
       FROM lancamento_parcelas p
       JOIN lancamentos l ON l.id = p.lancamento_id
       JOIN lancamento_rateios r2 ON r2.lancamento_id = l.id
       JOIN envolvidos e ON e.id = r2.envolvido_id
       WHERE (p.ano_referencia * 12 + (p.mes_referencia - 1)) BETWEEN ? AND ? ${porEnvolvidoFiltro}
       GROUP BY e.id, e.nome, e.cor_identificacao
       ORDER BY total DESC`,
      porEnvolvidoParams
    ),
  ]);

  return {
    total: Number(totais.total),
    totalPago: Number(totais.totalPago),
    totalAberto: Number(totais.totalAberto),
    porCartao: porCartao.map((r) => ({ ...r, total: Number(r.total) })),
    porEnvolvido: porEnvolvido.map((r) => ({ ...r, total: Number(r.total) })),
    evolucao: evolucao.map((r) => ({ ...r, total: Number(r.total) })),
  };
}

module.exports = { resumo, periodoRange };
