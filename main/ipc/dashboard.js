const { ipcMain } = require('electron');
const repo = require('../repositories/dashboard');

ipcMain.handle('dashboard:resumo', async (_event, filters) => {
  return repo.resumo(filters || {});
});
