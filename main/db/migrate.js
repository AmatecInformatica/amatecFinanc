const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const DEFAULT_ADMIN_USUARIO = 'admin';
const DEFAULT_ADMIN_SENHA = 'admin123';

async function columnExists(connection, table, column) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].total > 0;
}

async function constraintExists(connection, table, constraintName) {
  const [rows] = await connection.query(
    `SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?`,
    [table, constraintName]
  );
  return rows[0].total > 0;
}

async function migrarLancamentosEReceitas(connection) {
  if (await constraintExists(connection, 'lancamentos', 'fk_lanc_origem')) {
    await connection.query('ALTER TABLE lancamentos DROP FOREIGN KEY fk_lanc_origem');
  }
  if (await columnExists(connection, 'lancamentos', 'origem_id')) {
    await connection.query('ALTER TABLE lancamentos DROP COLUMN origem_id');
  }
  if (!(await columnExists(connection, 'lancamentos', 'forma_pagamento'))) {
    await connection.query(
      `ALTER TABLE lancamentos
       ADD COLUMN forma_pagamento ENUM('cartao','dinheiro','pix','ted','debito_automatico') NOT NULL DEFAULT 'cartao' AFTER num_parcelas`
    );
  }
  if (!(await columnExists(connection, 'lancamentos', 'banco_id'))) {
    await connection.query('ALTER TABLE lancamentos ADD COLUMN banco_id INT NULL AFTER cartao_id');
    await connection.query(
      'ALTER TABLE lancamentos ADD CONSTRAINT fk_lanc_banco FOREIGN KEY (banco_id) REFERENCES bancos(id) ON DELETE SET NULL'
    );
  }
  if (!(await columnExists(connection, 'lancamentos', 'custo_fixo_id'))) {
    await connection.query('ALTER TABLE lancamentos ADD COLUMN custo_fixo_id INT NULL AFTER banco_id');
    await connection.query(
      'ALTER TABLE lancamentos ADD CONSTRAINT fk_lanc_custofixo FOREIGN KEY (custo_fixo_id) REFERENCES custos_fixos(id) ON DELETE SET NULL'
    );
  }

  if (!(await columnExists(connection, 'receitas', 'banco_id'))) {
    await connection.query('ALTER TABLE receitas ADD COLUMN banco_id INT NULL AFTER origem_id');
    await connection.query(
      'ALTER TABLE receitas ADD CONSTRAINT fk_receita_banco FOREIGN KEY (banco_id) REFERENCES bancos(id) ON DELETE SET NULL'
    );
  }
  if (!(await columnExists(connection, 'receitas', 'data_inicio'))) {
    await connection.query('ALTER TABLE receitas ADD COLUMN data_inicio DATE NULL AFTER data_recebimento');
  }

  console.log('Migração de lancamentos/receitas (bancos, forma de pagamento, custo fixo) aplicada.');
}

async function migrarEnvolvidosAdmin(connection) {
  if (!(await columnExists(connection, 'envolvidos', 'is_admin'))) {
    await connection.query(
      'ALTER TABLE envolvidos ADD COLUMN is_admin TINYINT(1) NOT NULL DEFAULT 0 AFTER cor_identificacao'
    );
    await connection.query(
      'UPDATE envolvidos SET is_admin = 1 WHERE usuario = ?',
      [DEFAULT_ADMIN_USUARIO]
    );
    console.log('Coluna envolvidos.is_admin criada; usuário "admin" promovido a administrador.');
  }
}

async function migrarRateiosEReembolsos(connection) {
  if (!(await columnExists(connection, 'envolvidos', 'reembolso_referencia'))) {
    await connection.query(
      `ALTER TABLE envolvidos
       ADD COLUMN reembolso_referencia ENUM('data_compra','data_parcela') NOT NULL DEFAULT 'data_parcela' AFTER is_admin`
    );
    console.log('Coluna envolvidos.reembolso_referencia criada.');
  }

  if (await columnExists(connection, 'lancamentos', 'envolvido_id')) {
    const [semRateio] = await connection.query(
      `SELECT l.id, l.envolvido_id, l.valor_total FROM lancamentos l
       WHERE NOT EXISTS (SELECT 1 FROM lancamento_rateios r WHERE r.lancamento_id = l.id)`
    );
    for (const l of semRateio) {
      await connection.query(
        'INSERT INTO lancamento_rateios (lancamento_id, envolvido_id, valor, valor_reembolsavel) VALUES (?, ?, ?, 0)',
        [l.id, l.envolvido_id, l.valor_total]
      );
    }
    if (semRateio.length > 0) {
      console.log(`${semRateio.length} lançamento(s) migrado(s) para rateio de 1 participante (100%).`);
    }

    if (await constraintExists(connection, 'lancamentos', 'fk_lanc_envolvido')) {
      await connection.query('ALTER TABLE lancamentos DROP FOREIGN KEY fk_lanc_envolvido');
    }
    await connection.query('ALTER TABLE lancamentos DROP COLUMN envolvido_id');
    console.log('Coluna lancamentos.envolvido_id removida (atribuição agora é via lancamento_rateios).');
  }
}

async function migrate() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await connection.query(sql);
  console.log('Schema aplicado com sucesso.');

  await migrarLancamentosEReceitas(connection);
  await migrarEnvolvidosAdmin(connection);
  await migrarRateiosEReembolsos(connection);

  const [rows] = await connection.query('SELECT COUNT(*) AS total FROM envolvidos');
  if (rows[0].total === 0) {
    const senhaHash = await bcrypt.hash(DEFAULT_ADMIN_SENHA, 10);
    await connection.query(
      'INSERT INTO envolvidos (nome, usuario, senha_hash, cor_identificacao, is_admin) VALUES (?, ?, ?, ?, ?)',
      ['Administrador', DEFAULT_ADMIN_USUARIO, senhaHash, '#4F8EF7', 1]
    );
    console.log(
      `Envolvido inicial criado -> usuário: "${DEFAULT_ADMIN_USUARIO}" / senha: "${DEFAULT_ADMIN_SENHA}" (troque depois em Envolvidos).`
    );
  }

  await connection.end();
}

migrate().catch((err) => {
  console.error('Falha ao aplicar schema:', err.message);
  process.exit(1);
});
