const pool = require('../db/pool');

// data_inicio vem como string 'YYYY-MM-DD' (dateStrings:true no pool). Extrair
// ano/mês direto da string evita o bug de `new Date('YYYY-MM-DD')` ser
// interpretado como UTC e "voltar" um dia (e às vezes um mês) ao converter
// pra fuso local — foi o que fazia uma receita iniciando em setembro contar
// como se tivesse começado em agosto.
function dateKeyFromISO(dateStr) {
  const [y, m] = String(dateStr).split('-');
  return Number(y) * 100 + Number(m);
}

async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT r.*, e.nome AS envolvido_nome, o.nome AS origem_nome, b.nome AS banco_nome
     FROM receitas r
     LEFT JOIN envolvidos e ON e.id = r.envolvido_id
     LEFT JOIN origens o ON o.id = r.origem_id
     LEFT JOIN bancos b ON b.id = r.banco_id
     WHERE r.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

const ORDENACOES = {
  padrao: 'r.ativo DESC, r.descricao',
  valor_desc: 'r.valor DESC, r.descricao',
  valor_asc: 'r.valor ASC, r.descricao',
  descricao_asc: 'r.descricao ASC',
};

async function list({ envolvido_id, tipo, ativo, busca, ordenar } = {}) {
  let sql = `
    SELECT r.*, e.nome AS envolvido_nome, o.nome AS origem_nome, b.nome AS banco_nome
    FROM receitas r
    LEFT JOIN envolvidos e ON e.id = r.envolvido_id
    LEFT JOIN origens o ON o.id = r.origem_id
    LEFT JOIN bancos b ON b.id = r.banco_id
  `;
  const where = [];
  const params = [];
  if (envolvido_id) { where.push('r.envolvido_id = ?'); params.push(envolvido_id); }
  if (tipo) { where.push('r.tipo = ?'); params.push(tipo); }
  if (ativo !== undefined && ativo !== '') { where.push('r.ativo = ?'); params.push(Number(ativo)); }
  if (busca) { where.push('r.descricao LIKE ?'); params.push(`%${busca}%`); }
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ` ORDER BY ${ORDENACOES[ordenar] || ORDENACOES.padrao}`;
  const [rows] = await pool.execute(sql, params);
  return rows;
}

// O sistema entrou em uso em setembro/2026 — meses anteriores desse ano não
// tiveram receita cadastrada porque ainda não existiam aqui, não porque a
// receita foi zero. Contá-los no divisor da média mensal deixaria a média
// de 2026 artificialmente baixa. A partir de 2027 o ano já é usado por
// completo, então a média volta a dividir por 12 normalmente.
const SISTEMA_INICIO_ANO = 2026;
const SISTEMA_INICIO_MES = 9;

async function resumoAnual({ mes, ano } = {}) {
  const hoje = new Date();
  const anoCalculo = ano || hoje.getFullYear();
  const mesSelecionado = mes || (anoCalculo === hoje.getFullYear() ? hoje.getMonth() + 1 : 1);

  const [[avulsas], [fixas]] = await Promise.all([
    pool.query(
      `SELECT MONTH(data_recebimento) AS mes, SUM(valor) AS total
       FROM receitas WHERE tipo = 'avulsa' AND ativo = 1 AND YEAR(data_recebimento) = ?
       GROUP BY MONTH(data_recebimento)`,
      [anoCalculo]
    ),
    pool.query("SELECT valor, data_inicio FROM receitas WHERE tipo = 'fixa' AND ativo = 1"),
  ]);
  const avulsasPorMes = new Map(avulsas.map((r) => [r.mes, Number(r.total)]));
  const listaFixas = fixas;

  let receitaAnual = 0;
  let receitaMesSelecionado = 0;
  for (let mes2 = 1; mes2 <= 12; mes2++) {
    let totalMes = avulsasPorMes.get(mes2) || 0;
    for (const f of listaFixas) {
      const inicioKey = f.data_inicio ? dateKeyFromISO(f.data_inicio) : 0;
      if (inicioKey <= anoCalculo * 100 + mes2) totalMes += Number(f.valor);
    }
    receitaAnual += totalMes;
    if (mes2 === mesSelecionado) receitaMesSelecionado = totalMes;
  }

  const divisorMedia = anoCalculo === SISTEMA_INICIO_ANO ? (12 - SISTEMA_INICIO_MES + 1) : 12;

  return {
    ano: anoCalculo,
    mes_atual: mesSelecionado,
    receita_mes_atual: receitaMesSelecionado,
    receita_anual: receitaAnual,
    media_mensal: receitaAnual / divisorMedia,
  };
}

async function create(payload) {
  const [result] = await pool.execute(
    `INSERT INTO receitas (descricao, valor, tipo, envolvido_id, origem_id, banco_id, dia_recebimento, data_recebimento, data_inicio)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.descricao,
      payload.valor,
      payload.tipo,
      payload.envolvido_id,
      payload.origem_id || null,
      payload.banco_id || null,
      payload.tipo === 'fixa' ? payload.dia_recebimento : null,
      payload.tipo === 'avulsa' ? payload.data_recebimento : null,
      payload.tipo === 'fixa' ? payload.data_inicio : null,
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
    tipo: payload.tipo,
    envolvido_id: payload.envolvido_id,
    origem_id: payload.origem_id,
    banco_id: payload.banco_id,
    dia_recebimento: payload.tipo === 'fixa' ? payload.dia_recebimento : null,
    data_recebimento: payload.tipo === 'avulsa' ? payload.data_recebimento : null,
    data_inicio: payload.tipo === 'fixa' ? payload.data_inicio : null,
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
  await pool.execute(`UPDATE receitas SET ${fields.join(', ')} WHERE id = ?`, values);
  return findById(id);
}

async function remove(id) {
  await pool.execute('DELETE FROM receitas WHERE id = ?', [id]);
}

module.exports = { findById, list, create, update, remove, resumoAnual };
