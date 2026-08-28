const { ipcMain } = require('electron');
const repo = require('../repositories/lancamentos');
const cartoesRepo = require('../repositories/cartoes');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('lancamentos:list', async (_event, filters) => {
  return repo.list(filters || {});
});

ipcMain.handle('lancamentos:parcelas', async (_event, lancamentoId) => {
  return repo.listParcelas(lancamentoId);
});

ipcMain.handle('lancamentos:detalhe', async (_event, id) => {
  return repo.findById(id);
});

ipcMain.handle('lancamentos:faturaPadrao', async (_event, { cartao_id, data_compra }) => {
  const cartao = await cartoesRepo.findById(cartao_id);
  if (!cartao) return null;
  return repo.faturaInicialPadrao({ data_compra, cartao });
});

ipcMain.handle('lancamentos:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create({ ...payload, criado_por: user?.id });
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'lancamentos',
    registroId: created.id,
    dadosNovos: created,
  });
  return created;
});

ipcMain.handle('lancamentos:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'lancamentos',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('lancamentos:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'lancamentos',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});

ipcMain.handle('lancamentos:marcarParcela', async (_event, { parcelaId, paga }) => {
  const user = session.getCurrentUser();
  await repo.marcarParcelaPaga(parcelaId, paga);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'lancamento_parcelas',
    registroId: parcelaId,
    dadosNovos: { status: paga ? 'paga' : 'aberta' },
  });
  return { ok: true };
});
