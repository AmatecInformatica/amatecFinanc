const path = require('node:path');
const { app, BrowserWindow, dialog } = require('electron');
const { autoUpdater } = require('electron-updater');
const dbPool = require('./db/pool');

require('./ipc/auth');
require('./ipc/envolvidos');
require('./ipc/cartoes');
require('./ipc/origens');
require('./ipc/bancos');
require('./ipc/custosFixos');
require('./ipc/lancamentos');
require('./ipc/receitas');
require('./ipc/faturas');
require('./ipc/dashboard');
require('./ipc/relatorios');
require('./ipc/auditoria');
require('./ipc/reembolsos');
require('./ipc/projecao');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    autoHideMenuBar: true,
    backgroundColor: '#141227',
    icon: path.join(__dirname, '..', 'renderer', 'img', 'app-icon.png'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });

  if (!app.isPackaged) {
    win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
      console.log(`[renderer:${level}] ${message} (${sourceId}:${line})`);
    });
  }

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

// Verifica atualização silenciosamente ao abrir. Se não houver nada novo,
// não acontece nada visível — o app simplesmente abre normal. Se houver,
// baixa em segundo plano e só então pergunta se quer reiniciar pra aplicar.
function verificarAtualizacao() {
  if (!app.isPackaged) return;

  autoUpdater.on('update-downloaded', async (info) => {
    const win = BrowserWindow.getAllWindows()[0];
    const { response } = await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Atualização disponível',
      message: `Uma nova versão do Amatec Financ (${info.version}) foi baixada.`,
      detail: 'Reinicie agora para aplicar, ou deixe para a próxima vez que abrir o programa.',
      buttons: ['Reiniciar agora', 'Depois'],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });

  autoUpdater.on('error', (err) => {
    console.error('Falha ao verificar atualização:', err.message);
  });

  autoUpdater.checkForUpdates().catch((err) => {
    console.error('Falha ao verificar atualização:', err.message);
  });
}

app.whenReady().then(() => {
  createWindow();
  dbPool.warmup();
  verificarAtualizacao();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
