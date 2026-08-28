const { ipcMain } = require('electron');
const repo = require('../repositories/receitas');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('receitas:list', async (_event, filters) => {
  return repo.list(filters || {});
});

ipcMain.handle('receitas:resumoAnual', async (_event, filtros) => {
  return repo.resumoAnual(filtros || {});
});

ipcMain.handle('receitas:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create(payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'receitas',
    registroId: created.id,
    dadosNovos: created,
  });
  return created;
});

ipcMain.handle('receitas:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'receitas',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('receitas:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'receitas',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});
