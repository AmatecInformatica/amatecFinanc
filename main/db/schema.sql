-- Amatec Financ - schema completo
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS envolvidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  usuario VARCHAR(60) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  cor_identificacao VARCHAR(7) NOT NULL DEFAULT '#4F8EF7',
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  reembolso_referencia ENUM('data_compra','data_parcela') NOT NULL DEFAULT 'data_parcela',
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cartoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  bandeira VARCHAR(60),
  banco VARCHAR(60),
  envolvido_id INT NULL,
  dia_fechamento TINYINT NOT NULL,
  dia_vencimento TINYINT NOT NULL,
  limite DECIMAL(12,2) NOT NULL DEFAULT 0,
  cor VARCHAR(7) NOT NULL DEFAULT '#4F8EF7',
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cartoes_envolvido FOREIGN KEY (envolvido_id) REFERENCES envolvidos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS origens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  tipo VARCHAR(60) NOT NULL,
  descricao VARCHAR(255),
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS bancos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  tipo ENUM('Conta corrente','Poupança','Carteira','Investimento','Outro') NOT NULL DEFAULT 'Conta corrente',
  agencia VARCHAR(20),
  numero_conta VARCHAR(30),
  saldo_inicial DECIMAL(12,2) NOT NULL DEFAULT 0,
  cor VARCHAR(7) NOT NULL DEFAULT '#4F8EF7',
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS custos_fixos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  descricao VARCHAR(255) NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  banco_id INT NOT NULL,
  dia_vencimento TINYINT NOT NULL,
  envolvido_id INT NOT NULL,
  debito_automatico TINYINT(1) NOT NULL DEFAULT 0,
  data_inicio DATE NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_custofixo_banco FOREIGN KEY (banco_id) REFERENCES bancos(id) ON DELETE RESTRICT,
  CONSTRAINT fk_custofixo_envolvido FOREIGN KEY (envolvido_id) REFERENCES envolvidos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lancamentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  descricao VARCHAR(255) NOT NULL,
  categoria VARCHAR(80),
  valor_total DECIMAL(12,2) NOT NULL,
  data_compra DATE NOT NULL,
  num_parcelas SMALLINT NOT NULL DEFAULT 1,
  forma_pagamento ENUM('cartao','dinheiro','pix','ted','debito_automatico') NOT NULL DEFAULT 'cartao',
  cartao_id INT NULL,
  banco_id INT NULL,
  custo_fixo_id INT NULL,
  criado_por INT NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_lanc_cartao FOREIGN KEY (cartao_id) REFERENCES cartoes(id) ON DELETE SET NULL,
  CONSTRAINT fk_lanc_banco FOREIGN KEY (banco_id) REFERENCES bancos(id) ON DELETE SET NULL,
  CONSTRAINT fk_lanc_custofixo FOREIGN KEY (custo_fixo_id) REFERENCES custos_fixos(id) ON DELETE SET NULL,
  CONSTRAINT fk_lanc_criador FOREIGN KEY (criado_por) REFERENCES envolvidos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS faturas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cartao_id INT NOT NULL,
  mes_referencia TINYINT NOT NULL,
  ano_referencia SMALLINT NOT NULL,
  valor_total DECIMAL(12,2) NOT NULL DEFAULT 0,
  data_vencimento DATE NOT NULL,
  status ENUM('aberta','paga') NOT NULL DEFAULT 'aberta',
  data_pagamento DATE NULL,
  CONSTRAINT fk_fatura_cartao FOREIGN KEY (cartao_id) REFERENCES cartoes(id) ON DELETE CASCADE,
  UNIQUE KEY uq_fatura_cartao_mes (cartao_id, mes_referencia, ano_referencia)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lancamento_parcelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lancamento_id INT NOT NULL,
  numero_parcela SMALLINT NOT NULL,
  valor_parcela DECIMAL(12,2) NOT NULL,
  mes_referencia TINYINT NOT NULL,
  ano_referencia SMALLINT NOT NULL,
  data_vencimento DATE NOT NULL,
  fatura_id INT NULL,
  status ENUM('aberta','paga') NOT NULL DEFAULT 'aberta',
  data_pagamento DATE NULL,
  CONSTRAINT fk_parcela_lancamento FOREIGN KEY (lancamento_id) REFERENCES lancamentos(id) ON DELETE CASCADE,
  CONSTRAINT fk_parcela_fatura FOREIGN KEY (fatura_id) REFERENCES faturas(id) ON DELETE SET NULL,
  INDEX idx_parcela_mes_ano (mes_referencia, ano_referencia)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lancamento_rateios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lancamento_id INT NOT NULL,
  envolvido_id INT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  valor_reembolsavel DECIMAL(12,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_rateio_lancamento FOREIGN KEY (lancamento_id) REFERENCES lancamentos(id) ON DELETE CASCADE,
  CONSTRAINT fk_rateio_envolvido FOREIGN KEY (envolvido_id) REFERENCES envolvidos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS reembolsos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lancamento_rateio_id INT NOT NULL,
  numero_parcela SMALLINT NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  mes_referencia TINYINT NOT NULL,
  ano_referencia SMALLINT NOT NULL,
  status ENUM('pendente','recebido') NOT NULL DEFAULT 'pendente',
  data_recebimento DATE NULL,
  CONSTRAINT fk_reembolso_rateio FOREIGN KEY (lancamento_rateio_id) REFERENCES lancamento_rateios(id) ON DELETE CASCADE,
  INDEX idx_reembolso_mes_ano (mes_referencia, ano_referencia)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS receitas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  descricao VARCHAR(255) NOT NULL,
  valor DECIMAL(12,2) NOT NULL,
  tipo ENUM('fixa','avulsa') NOT NULL,
  envolvido_id INT NOT NULL,
  origem_id INT NULL,
  banco_id INT NULL,
  dia_recebimento TINYINT NULL,
  data_recebimento DATE NULL,
  data_inicio DATE NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_receita_envolvido FOREIGN KEY (envolvido_id) REFERENCES envolvidos(id) ON DELETE RESTRICT,
  CONSTRAINT fk_receita_origem FOREIGN KEY (origem_id) REFERENCES origens(id) ON DELETE SET NULL,
  CONSTRAINT fk_receita_banco FOREIGN KEY (banco_id) REFERENCES bancos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS log_auditoria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  envolvido_id INT NULL,
  acao ENUM('create','update','delete') NOT NULL,
  tabela VARCHAR(60) NOT NULL,
  registro_id INT NOT NULL,
  dados_anteriores JSON NULL,
  dados_novos JSON NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_log_envolvido FOREIGN KEY (envolvido_id) REFERENCES envolvidos(id) ON DELETE SET NULL,
  INDEX idx_log_tabela_registro (tabela, registro_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
