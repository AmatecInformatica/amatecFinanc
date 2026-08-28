const pool = require('../db/pool');

function addMonths(ano, mes, n) {
  const total = ano * 12 + (mes - 1) + n;
  return { ano: Math.floor(total / 12), mes: (total % 12) + 1 };
}

function monthKey(ano, mes) {
  return ano * 100 + mes;
}

// data_inicio vem como string 'YYYY-MM-DD' (dateStrings:true no pool).
// Extrair ano/mês direto da string evita o bug de `new Date('YYYY-MM-DD')`
// ser interpretado como UTC e "voltar" um dia (às vezes um mês) ao
// converter pro fuso local.
function dateKeyFromISO(dateStr) {
  const [y, m] = String(dateStr).split('-');
  return Number(y) * 100 + Number(m);
}

async function faturasPorCartao(cartao_id) {
  const [rows] = await pool.execute(
    `SELECT f.* FROM faturas f WHERE f.cartao_id = ? ORDER BY f.ano_referencia, f.mes_referencia`,
    [cartao_id]
  );
  return rows.map((r) => ({ ...r, valor_total: Number(r.valor_total) }));
}

async function projetar({ mesInicio, anoInicio, meses = 12 }) {
  const mesesList = [];
  for (let i = 0; i < meses; i++) mesesList.push(addMonths(anoInicio, mesInicio, i));
  const inicioKey = monthKey(anoInicio, mesInicio);
  const ultimo = mesesList[mesesList.length - 1];
  const fimKey = monthKey(ultimo.ano, ultimo.mes);

  const [[parcelas], [custos], [custosGerados], [avulsas], [fixas], [reembolsos]] = await Promise.all([
    pool.query(
      `SELECT p.mes_referencia AS mes, p.ano_referencia AS ano, SUM(p.valor_parcela) AS total
       FROM lancamento_parcelas p
       WHERE (p.ano_referencia * 100 + p.mes_referencia) BETWEEN ? AND ?
       GROUP BY p.ano_referencia, p.mes_referencia`,
      [inicioKey, fimKey]
    ),
    pool.query('SELECT * FROM custos_fixos WHERE ativo = 1'),
    pool.query(
      `SELECT l.custo_fixo_id, p.mes_referencia AS mes, p.ano_referencia AS ano
       FROM lancamentos l JOIN lancamento_parcelas p ON p.lancamento_id = l.id
       WHERE l.custo_fixo_id IS NOT NULL AND (p.ano_referencia * 100 + p.mes_referencia) BETWEEN ? AND ?`,
      [inicioKey, fimKey]
    ),
    pool.query(
      `SELECT MONTH(data_recebimento) AS mes, YEAR(data_recebimento) AS ano, SUM(valor) AS total
       FROM receitas
       WHERE tipo = 'avulsa' AND ativo = 1 AND data_recebimento IS NOT NULL
         AND (YEAR(data_recebimento) * 100 + MONTH(data_recebimento)) BETWEEN ? AND ?
       GROUP BY YEAR(data_recebimento), MONTH(data_recebimento)`,
      [inicioKey, fimKey]
    ),
    pool.query("SELECT * FROM receitas WHERE tipo = 'fixa' AND ativo = 1"),
    pool.query(
      `SELECT mes_referencia AS mes, ano_referencia AS ano, SUM(valor) AS total
       FROM reembolsos
       WHERE status = 'pendente' AND (ano_referencia * 100 + mes_referencia) BETWEEN ? AND ?
       GROUP BY ano_referencia, mes_referencia`,
      [inicioKey, fimKey]
    ),
  ]);

  const despesasPorMes = new Map(parcelas.map((r) => [monthKey(r.ano, r.mes), Number(r.total)]));
  const jaGerado = new Set(custosGerados.map((r) => `${r.custo_fixo_id}-${monthKey(r.ano, r.mes)}`));
  const receitasAvulsasPorMes = new Map(avulsas.map((r) => [monthKey(r.ano, r.mes), Number(r.total)]));
  const reembolsosPorMes = new Map(reembolsos.map((r) => [monthKey(r.ano, r.mes), Number(r.total)]));

  let saldoAcumulado = 0;
  return mesesList.map((m) => {
    const key = monthKey(m.ano, m.mes);

    const despesasConfirmadas = despesasPorMes.get(key) || 0;
    let despesasPrevistas = 0;
    for (const custo of custos) {
      if (dateKeyFromISO(custo.data_inicio) > key) continue;
      if (jaGerado.has(`${custo.id}-${key}`)) continue;
      despesasPrevistas += Number(custo.valor);
    }
    const despesasTotal = despesasConfirmadas + despesasPrevistas;

    const receitasFixas = fixas
      .filter((r) => {
        if (!r.data_inicio) return true;
        return dateKeyFromISO(r.data_inicio) <= key;
      })
      .reduce((acc, r) => acc + Number(r.valor), 0);
    const receitasAvulsas = receitasAvulsasPorMes.get(key) || 0;
    const receitasTotal = receitasFixas + receitasAvulsas;

    const reembolsosAReceber = reembolsosPorMes.get(key) || 0;

    const saldoMes = receitasTotal + reembolsosAReceber - despesasTotal;
    saldoAcumulado += saldoMes;

    return {
      mes: m.mes,
      ano: m.ano,
      despesas_confirmadas: despesasConfirmadas,
      despesas_previstas: despesasPrevistas,
      despesas_total: despesasTotal,
      receitas_fixas: receitasFixas,
      receitas_avulsas: receitasAvulsas,
      receitas_total: receitasTotal,
      reembolsos_a_receber: reembolsosAReceber,
      saldo_mes: saldoMes,
      saldo_acumulado: saldoAcumulado,
    };
  });
}

module.exports = { faturasPorCartao, projetar };
