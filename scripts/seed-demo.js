const bcrypt = require('bcrypt');
const envolvidosRepo = require('../main/repositories/envolvidos');
const cartoesRepo = require('../main/repositories/cartoes');
const bancosRepo = require('../main/repositories/bancos');
const origensRepo = require('../main/repositories/origens');
const lancamentosRepo = require('../main/repositories/lancamentos');
const receitasRepo = require('../main/repositories/receitas');
const custosFixosRepo = require('../main/repositories/custosFixos');
const auditoriaRepo = require('../main/repositories/auditoria');

function isoHojeMenos(dias) {
  const d = new Date();
  d.setDate(d.getDate() - dias);
  return d.toISOString().slice(0, 10);
}

async function run() {
  const admin = await envolvidosRepo.findByUsuario('admin');
  const senhaHash = await bcrypt.hash('demo123', 10);

  const ana = await envolvidosRepo.create({ nome: 'Ana Amaral', usuario: 'ana', senha_hash: senhaHash, cor_identificacao: '#4fd0ff' });
  const marcos = await envolvidosRepo.create({ nome: 'Marcos Amaral', usuario: 'marcos', senha_hash: senhaHash, cor_identificacao: '#3ddc97' });

  const nubank = await cartoesRepo.create({ nome: 'Nubank Roxinho', bandeira: 'Mastercard', banco: 'Nubank', envolvido_id: ana.id, dia_fechamento: 5, dia_vencimento: 12, limite: 5000, cor: '#a78bfa' });
  const itau = await cartoesRepo.create({ nome: 'Itaú Click', bandeira: 'Visa', banco: 'Itaú', envolvido_id: admin.id, dia_fechamento: 20, dia_vencimento: 27, limite: 3000, cor: '#f7c948' });

  const inter = await bancosRepo.create({ nome: 'Banco Inter', tipo: 'Conta corrente', agencia: '0001', numero_conta: '123456-7', saldo_inicial: 8000, cor: '#f7c948' });
  const carteira = await bancosRepo.create({ nome: 'Carteira', tipo: 'Carteira', saldo_inicial: 300, cor: '#4fd0ff' });

  const salarioOrigem = await origensRepo.create({ nome: 'Salário CLT', tipo: 'Outro', descricao: 'Folha de pagamento' });
  const clienteOrigem = await origensRepo.create({ nome: 'Cliente - Consultoria XPTO', tipo: 'Conta corrente', descricao: 'Prestação de serviço' });

  await lancamentosRepo.create({ descricao: 'Supermercado Extra', categoria: 'Mercado', valor_total: 450, data_compra: isoHojeMenos(6), forma_pagamento: 'cartao', cartao_id: nubank.id, num_parcelas: 1, envolvido_id: ana.id, criado_por: admin.id });
  await lancamentosRepo.create({ descricao: 'Notebook Dell', categoria: 'Eletrônicos', valor_total: 3600, data_compra: isoHojeMenos(10), forma_pagamento: 'cartao', cartao_id: itau.id, num_parcelas: 6, envolvido_id: admin.id, criado_por: admin.id });
  await lancamentosRepo.create({ descricao: 'Conta de internet', categoria: 'Casa', valor_total: 120, data_compra: isoHojeMenos(3), forma_pagamento: 'pix', banco_id: inter.id, envolvido_id: marcos.id, criado_por: admin.id });
  await lancamentosRepo.create({ descricao: 'Feira livre', categoria: 'Mercado', valor_total: 60, data_compra: isoHojeMenos(1), forma_pagamento: 'dinheiro', banco_id: carteira.id, envolvido_id: ana.id, criado_por: admin.id });
  await lancamentosRepo.create({ descricao: 'Farmácia', categoria: 'Saúde', valor_total: 85.5, data_compra: isoHojeMenos(15), forma_pagamento: 'cartao', cartao_id: nubank.id, num_parcelas: 1, envolvido_id: marcos.id, criado_por: admin.id });

  await receitasRepo.create({ descricao: 'Salário Ana', valor: 4500, tipo: 'fixa', envolvido_id: ana.id, origem_id: salarioOrigem.id, banco_id: inter.id, dia_recebimento: 5, data_inicio: isoHojeMenos(120) });
  await receitasRepo.create({ descricao: 'Consultoria XPTO', valor: 2200, tipo: 'avulsa', envolvido_id: admin.id, origem_id: clienteOrigem.id, banco_id: inter.id, data_recebimento: isoHojeMenos(4) });

  await custosFixosRepo.create({ descricao: 'Netflix', valor: 39.9, banco_id: inter.id, dia_vencimento: 10, envolvido_id: admin.id, debito_automatico: true, data_inicio: isoHojeMenos(90) });
  await custosFixosRepo.create({ descricao: 'Conta de luz', valor: 220, banco_id: inter.id, dia_vencimento: 15, envolvido_id: marcos.id, debito_automatico: false, data_inicio: isoHojeMenos(90) });

  const hoje = new Date();
  await custosFixosRepo.gerarLancamentosDoMes(hoje.getMonth() + 1, hoje.getFullYear(), admin.id);

  await auditoriaRepo.registrar({
    envolvidoId: admin.id,
    acao: 'update',
    tabela: 'cartoes',
    registroId: nubank.id,
    dadosAnteriores: { nome: 'Nubank Roxinho', limite: 4000 },
    dadosNovos: { nome: 'Nubank Roxinho', limite: 5000 },
  });

  console.log('Dados de demonstração criados com sucesso.');
  console.log(JSON.stringify({ ana: ana.id, marcos: marcos.id, nubank: nubank.id, itau: itau.id, inter: inter.id, carteira: carteira.id, salarioOrigem: salarioOrigem.id, clienteOrigem: clienteOrigem.id }));
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
