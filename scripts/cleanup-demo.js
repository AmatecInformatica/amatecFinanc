const pool = require('../main/db/pool');

async function run() {
  await pool.query("DELETE FROM lancamentos WHERE descricao IN ('Supermercado Extra','Notebook Dell','Conta de internet','Feira livre','Farmácia','Netflix','Conta de luz')");
  await pool.query("DELETE FROM receitas WHERE descricao IN ('Salário Ana','Consultoria XPTO')");
  await pool.query("DELETE FROM custos_fixos WHERE descricao IN ('Netflix','Conta de luz')");
  await pool.query("DELETE FROM cartoes WHERE nome IN ('Nubank Roxinho','Itaú Click')");
  await pool.query("DELETE FROM bancos WHERE nome IN ('Banco Inter','Carteira')");
  await pool.query("DELETE FROM origens WHERE nome IN ('Salário CLT','Cliente - Consultoria XPTO')");
  await pool.query("DELETE FROM envolvidos WHERE usuario IN ('ana','marcos')");
  await pool.query("DELETE FROM log_auditoria WHERE tabela = 'cartoes' AND dados_anteriores LIKE '%Nubank Roxinho%'");
  console.log('Dados de demonstração removidos.');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
