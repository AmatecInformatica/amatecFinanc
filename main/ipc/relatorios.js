const { ipcMain } = require('electron');
const repo = require('../repositories/relatorios');

ipcMain.handle('relatorios:porEnvolvido', async (_event, filters) => {
  return repo.detalhado(filters || {});
});

ipcMain.handle('relatorios:consolidado', async (_event, filters) => {
  return repo.detalhado({ ...(filters || {}), envolvido_id: null });
});
