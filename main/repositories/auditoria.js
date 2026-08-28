const pool = require('../db/pool');

async function registrar({ envolvidoId, acao, tabela, registroId, dadosAnteriores, dadosNovos }) {
  await pool.execute(
    `INSERT INTO log_auditoria (envolvido_id, acao, tabela, registro_id, dados_anteriores, dados_novos)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      envolvidoId || null,
      acao,
      tabela,
      registroId,
      dadosAnteriores ? JSON.stringify(dadosAnteriores) : null,
      dadosNovos ? JSON.stringify(dadosNovos) : null,
    ]
  );
}

async function list({ tabela, envolvido_id, mes, ano } = {}) {
  let sql = `
    SELECT l.*, e.nome AS envolvido_nome
    FROM log_auditoria l
    LEFT JOIN envolvidos e ON e.id = l.envolvido_id
  `;
  const where = [];
  const params = [];
  if (tabela) { where.push('l.tabela = ?'); params.push(tabela); }
  if (envolvido_id) { where.push('l.envolvido_id = ?'); params.push(envolvido_id); }
  if (mes && ano) {
    where.push('MONTH(l.criado_em) = ? AND YEAR(l.criado_em) = ?');
    params.push(mes, ano);
  }
  if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
  sql += ' ORDER BY l.criado_em DESC LIMIT 300';
  const [rows] = await pool.query(sql, params);
  return rows;
}

module.exports = { registrar, list };
