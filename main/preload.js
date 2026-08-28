const { contextBridge, ipcRenderer } = require('electron');

function invoker(channel) {
  return (...args) => ipcRenderer.invoke(channel, ...args);
}

contextBridge.exposeInMainWorld('api', {
  auth: {
    login: invoker('auth:login'),
    logout: invoker('auth:logout'),
  },
  envolvidos: {
    list: invoker('envolvidos:list'),
    create: invoker('envolvidos:create'),
    update: invoker('envolvidos:update'),
    remove: invoker('envolvidos:delete'),
  },
  cartoes: {
    list: invoker('cartoes:list'),
    create: invoker('cartoes:create'),
    update: invoker('cartoes:update'),
    remove: invoker('cartoes:delete'),
  },
  origens: {
    list: invoker('origens:list'),
    create: invoker('origens:create'),
    update: invoker('origens:update'),
    remove: invoker('origens:delete'),
  },
  bancos: {
    list: invoker('bancos:list'),
    saldoTotal: invoker('bancos:saldoTotal'),
    create: invoker('bancos:create'),
    update: invoker('bancos:update'),
    remove: invoker('bancos:delete'),
  },
  custosFixos: {
    list: invoker('custosFixos:list'),
    create: invoker('custosFixos:create'),
    update: invoker('custosFixos:update'),
    remove: invoker('custosFixos:delete'),
  },
  lancamentos: {
    list: invoker('lancamentos:list'),
    parcelas: invoker('lancamentos:parcelas'),
    detalhe: invoker('lancamentos:detalhe'),
    faturaPadrao: invoker('lancamentos:faturaPadrao'),
    create: invoker('lancamentos:create'),
    update: invoker('lancamentos:update'),
    remove: invoker('lancamentos:delete'),
    marcarParcela: invoker('lancamentos:marcarParcela'),
  },
  receitas: {
    list: invoker('receitas:list'),
    resumoAnual: invoker('receitas:resumoAnual'),
    create: invoker('receitas:create'),
    update: invoker('receitas:update'),
    remove: invoker('receitas:delete'),
  },
  faturas: {
    list: invoker('faturas:list'),
    marcarPaga: invoker('faturas:marcarPaga'),
    marcarAberta: invoker('faturas:marcarAberta'),
    calendario: invoker('faturas:calendario'),
  },
  dashboard: {
    resumo: invoker('dashboard:resumo'),
  },
  relatorios: {
    porEnvolvido: invoker('relatorios:porEnvolvido'),
    consolidado: invoker('relatorios:consolidado'),
  },
  auditoria: {
    list: invoker('auditoria:list'),
  },
  reembolsos: {
    list: invoker('reembolsos:list'),
    totalPendente: invoker('reembolsos:totalPendente'),
    marcarRecebido: invoker('reembolsos:marcarRecebido'),
    marcarPendente: invoker('reembolsos:marcarPendente'),
  },
  projecao: {
    faturasPorCartao: invoker('projecao:faturasPorCartao'),
    projetar: invoker('projecao:projetar'),
  },
});
