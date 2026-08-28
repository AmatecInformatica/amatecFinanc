const { ipcMain } = require('electron');
const repo = require('../repositories/cartoes');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('cartoes:list', async () => {
  return repo.list();
});

ipcMain.handle('cartoes:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create(payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'cartoes',
    registroId: created.id,
    dadosNovos: created,
  });
  return created;
});

ipcMain.handle('cartoes:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'cartoes',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('cartoes:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'cartoes',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});
