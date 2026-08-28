const { ipcMain } = require('electron');
const repo = require('../repositories/faturas');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('faturas:list', async (_event, filters) => {
  return repo.list(filters || {});
});

ipcMain.handle('faturas:calendario', async (_event, filters) => {
  return repo.calendario(filters);
});

async function setStatus(id, status) {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.setStatus(id, status);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'faturas',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
}

ipcMain.handle('faturas:marcarPaga', async (_event, id) => setStatus(id, 'paga'));
ipcMain.handle('faturas:marcarAberta', async (_event, id) => setStatus(id, 'aberta'));
