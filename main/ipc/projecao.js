const { ipcMain } = require('electron');
const repo = require('../repositories/projecao');

ipcMain.handle('projecao:faturasPorCartao', async (_event, cartaoId) => {
  return repo.faturasPorCartao(cartaoId);
});

ipcMain.handle('projecao:projetar', async (_event, filtros) => {
  return repo.projetar(filtros || {});
});
