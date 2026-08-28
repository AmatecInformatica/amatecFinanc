const { ipcMain } = require('electron');
const repo = require('../repositories/bancos');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('bancos:list', async () => {
  return repo.listComSaldo();
});

ipcMain.handle('bancos:saldoTotal', async () => {
  return repo.saldoTotal();
});

ipcMain.handle('bancos:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create(payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'bancos',
    registroId: created.id,
    dadosNovos: created,
  });
  return created;
});

ipcMain.handle('bancos:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'bancos',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('bancos:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'bancos',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});
