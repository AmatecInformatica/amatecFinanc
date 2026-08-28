const { ipcMain } = require('electron');
const bcrypt = require('bcrypt');
const envolvidosRepo = require('../repositories/envolvidos');
const custosFixosRepo = require('../repositories/custosFixos');
const session = require('../session');

ipcMain.handle('auth:login', async (_event, { usuario, senha }) => {
  if (!usuario || !senha) {
    return { ok: false, message: 'Informe usuário e senha.' };
  }

  const envolvido = await envolvidosRepo.findByUsuario(usuario);
  if (!envolvido) {
    return { ok: false, message: 'Usuário ou senha inválidos.' };
  }

  const senhaValida = await bcrypt.compare(senha, envolvido.senha_hash);
  if (!senhaValida) {
    return { ok: false, message: 'Usuário ou senha inválidos.' };
  }

  const user = {
    id: envolvido.id,
    nome: envolvido.nome,
    usuario: envolvido.usuario,
    corIdentificacao: envolvido.cor_identificacao,
    isAdmin: !!envolvido.is_admin,
  };
  session.setCurrentUser(user);

  const hoje = new Date();
  try {
    await custosFixosRepo.gerarLancamentosDoMes(hoje.getMonth() + 1, hoje.getFullYear(), user.id);
  } catch (err) {
    console.error('Falha ao gerar lançamentos de custos fixos do mês:', err.message);
  }

  return { ok: true, user };
});

ipcMain.handle('auth:logout', async () => {
  session.setCurrentUser(null);
  return { ok: true };
});
