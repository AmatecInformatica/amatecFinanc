const { ipcMain } = require('electron');
const repo = require('../repositories/auditoria');
const session = require('../session');

ipcMain.handle('auditoria:list', async (_event, filters) => {
  session.assertAdmin();
  return repo.list(filters || {});
});
