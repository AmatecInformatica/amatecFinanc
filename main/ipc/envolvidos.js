const { ipcMain } = require('electron');
const bcrypt = require('bcrypt');
const repo = require('../repositories/envolvidos');
const auditoria = require('../repositories/auditoria');
const session = require('../session');

function sanitize(envolvido) {
  if (!envolvido) return envolvido;
  const { senha_hash, ...rest } = envolvido;
  return rest;
}

ipcMain.handle('envolvidos:list', async () => {
  return repo.list();
});

ipcMain.handle('envolvidos:create', async (_event, payload) => {
  session.assertAdmin();
  const user = session.getCurrentUser();
  const senha_hash = await bcrypt.hash(payload.senha, 10);
  const created = await repo.create({
    nome: payload.nome,
    usuario: payload.usuario,
    senha_hash,
    cor_identificacao: payload.cor_identificacao,
    is_admin: payload.is_admin,
    reembolso_referencia: payload.reembolso_referencia,
  });
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'create',
    tabela: 'envolvidos',
    registroId: created.id,
    dadosNovos: sanitize(created),
  });
  return sanitize(created);
});

ipcMain.handle('envolvidos:update', async (_event, { id, ...payload }) => {
  session.assertAdmin();
  const user = session.getCurrentUser();
  const before = await repo.findById(id);

  if (before.is_admin) {
    const willLoseAdmin = payload.is_admin === 0 || payload.is_admin === false;
    const willBeInactive = payload.ativo === 0 || payload.ativo === false;
    if (willLoseAdmin || willBeInactive) {
      const outrosAdmins = await repo.countAdminsAtivos(id);
      if (outrosAdmins === 0) {
        throw new Error('Não é possível remover o único administrador ativo do sistema.');
      }
    }
  }

  const updates = {
    nome: payload.nome,
    usuario: payload.usuario,
    cor_identificacao: payload.cor_identificacao,
    is_admin: payload.is_admin,
    reembolso_referencia: payload.reembolso_referencia,
    ativo: payload.ativo,
  };
  if (payload.senha) {
    updates.senha_hash = await bcrypt.hash(payload.senha, 10);
  }
  const updated = await repo.update(id, updates);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'update',
    tabela: 'envolvidos',
    registroId: id,
    dadosAnteriores: sanitize(before),
    dadosNovos: sanitize(updated),
  });
  return sanitize(updated);
});

ipcMain.handle('envolvidos:delete', async (_event, id) => {
  session.assertAdmin();
  const user = session.getCurrentUser();
  const before = await repo.findById(id);

  if (before.is_admin && before.ativo) {
    const outrosAdmins = await repo.countAdminsAtivos(id);
    if (outrosAdmins === 0) {
      throw new Error('Não é possível excluir o único administrador ativo do sistema.');
    }
  }

  await repo.remove(id);
  await auditoria.registrar({
    envolvidoId: user?.id,
    acao: 'delete',
    tabela: 'envolvidos',
    registroId: id,
    dadosAnteriores: sanitize(before),
  });
  return { ok: true };
});
