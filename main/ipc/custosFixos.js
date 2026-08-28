const { ipcMain } = require('electron');
const repo = require('../repositories/custosFixos');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('custosFixos:list', async () => {
  return repo.list();
});

ipcMain.handle('custosFixos:create', async (_event, payload) => {
  const user = session.getCurrentUser();
  const created = await repo.create(payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'custos_fixos',
    registroId: created.id,
    dadosNovos: created,
  });

  const hoje = new Date();
  await repo.gerarLancamentosDoMes(hoje.getMonth() + 1, hoje.getFullYear(), user?.id);

  return created;
});

ipcMain.handle('custosFixos:update', async (_event, { id, ...payload }) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.update(id, payload);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'custos_fixos',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
});

ipcMain.handle('custosFixos:delete', async (_event, id) => {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'custos_fixos',
    registroId: id,
    dadosAnteriores: before,
  });
  return { ok: true };
});
