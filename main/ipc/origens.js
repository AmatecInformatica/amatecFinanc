const { ipcMain } = require('electron');
const repo = require('../repositories/origens');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('origens:list', async () => {
  return repo.list();
});

ipcMain.handle('origens:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create(payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'origens',
    registroId: created.id,
    dadosNovos: created,
  });
  return created;
});

ipcMain.handle('origens:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'origens',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('origens:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'origens',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});
