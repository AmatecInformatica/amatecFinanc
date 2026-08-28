const { ipcMain } = require('electron');
const repo = require('../repositories/reembolsos');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('reembolsos:list', async (_event, filters) => {
  return repo.list(filters || {});
});

ipcMain.handle('reembolsos:totalPendente', async (_event, filters) => {
  return repo.totalPendente(filters || {});
});

async function setStatus(id, status) {
  const user = session.getCurrentUser();
  const before = await repo.findById(id);
  const updated = await repo.marcarStatus(id, status);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'reembolsos',
    registroId: id,
    dadosAnteriores: before,
    dadosNovos: updated,
  });
  return updated;
}

ipcMain.handle('reembolsos:marcarRecebido', async (_event, id) => setStatus(id, 'recebido'));
ipcMain.handle('reembolsos:marcarPendente', async (_event, id) => setStatus(id, 'pendente'));
