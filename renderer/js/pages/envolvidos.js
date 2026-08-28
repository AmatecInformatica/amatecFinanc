import { toast, openModal, closeModal, confirmDialog, formatDateTime } from '../ui.js';

function rowHtml(e) {
  return `
    <tr data-id="${e.id}">
      <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${e.cor_identificacao};margin-right:8px;"></span>${e.nome}${e.is_admin ? ' <span class="badge badge-warning">Admin</span>' : ''}</td>
      <td>${e.usuario}</td>
      <td>${e.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
      <td>${formatDateTime(e.criado_em)}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function formHtml(envolvido) {
  const isEdit = Boolean(envolvido);
  return `
    <div class="modal-header">
      <h3>${isEdit ? 'Editar envolvido' : 'Novo envolvido'}</h3>
    </div>
    <form id="envolvido-form">
      <div class="field">
        <label>Nome</label>
        <input name="nome" required value="${envolvido?.nome ?? ''}" />
      </div>
      <div class="field">
        <label>Usuário (login)</label>
        <input name="usuario" required value="${envolvido?.usuario ?? ''}" />
      </div>
      <div class="field">
        <label>${isEdit ? 'Nova senha (deixe em branco para manter)' : 'Senha'}</label>
        <input name="senha" type="password" ${isEdit ? '' : 'required'} />
      </div>
      <div class="field">
        <label>Cor de identificação</label>
        <input name="cor_identificacao" type="color" value="${envolvido?.cor_identificacao ?? '#4F8EF7'}" />
      </div>
      <div class="field">
        <label><input type="checkbox" name="is_admin" ${envolvido?.is_admin ? 'checked' : ''} style="width:auto;margin-right:6px;" />Administrador (pode gerenciar usuários e ver a auditoria)</label>
      </div>
      <div class="field">
        <label>Quando cobrar reembolso</label>
        <select name="reembolso_referencia">
          <option value="data_parcela" ${(!envolvido || envolvido?.reembolso_referencia === 'data_parcela') ? 'selected' : ''}>Na data de cada parcela/fatura</option>
          <option value="data_compra" ${envolvido?.reembolso_referencia === 'data_compra' ? 'selected' : ''}>Na data da compra (valor cheio de uma vez)</option>
        </select>
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${envolvido.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativo</label>
      </div>` : ''}
      <p class="error-text" id="envolvido-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="envolvido-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

export function renderEnvolvidos(container) {
  container.innerHTML = `
    <div class="toolbar">
      <div></div>
      <button class="btn btn-primary" id="btn-novo-envolvido">+ Novo envolvido</button>
    </div>
    <div class="card">
      <table class="data-table">
        <thead>
          <tr><th>Nome</th><th>Usuário</th><th>Status</th><th>Cadastrado em</th><th></th></tr>
        </thead>
        <tbody id="envolvidos-tbody"></tbody>
      </table>
      <div id="envolvidos-empty" class="empty-state hidden">Nenhum envolvido cadastrado ainda.</div>
    </div>
  `;

  async function load() {
    const items = await window.api.envolvidos.list();
    const tbody = document.getElementById('envolvidos-tbody');
    if (!tbody) return;
    tbody.innerHTML = items.map(rowHtml).join('');
    document.getElementById('envolvidos-empty').classList.toggle('hidden', items.length > 0);
  }

  function openForm(envolvido) {
    const overlay = openModal(formHtml(envolvido));
    overlay.querySelector('#envolvido-cancel').addEventListener('click', closeModal);
    overlay.querySelector('#envolvido-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        nome: fd.get('nome')?.toString().trim(),
        usuario: fd.get('usuario')?.toString().trim(),
        cor_identificacao: fd.get('cor_identificacao'),
        is_admin: fd.get('is_admin') ? 1 : 0,
        reembolso_referencia: fd.get('reembolso_referencia'),
      };
      const senha = fd.get('senha')?.toString();
      if (senha) payload.senha = senha;
      if (envolvido) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (envolvido) {
          await window.api.envolvidos.update({ id: envolvido.id, ...payload });
          toast('Envolvido atualizado.', 'success');
        } else {
          await window.api.envolvidos.create(payload);
          toast('Envolvido criado.', 'success');
        }
        closeModal();
        load();
      } catch (err) {
        const msg = String(err?.message || '');
        document.getElementById('envolvido-form-error').textContent = msg.includes('único administrador')
          ? 'Não é possível remover o único administrador ativo do sistema.'
          : 'Erro ao salvar. Verifique os dados (usuário deve ser único).';
      }
    });
  }

  document.getElementById('btn-novo-envolvido').addEventListener('click', () => openForm(null));

  document.getElementById('envolvidos-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = Number(tr.dataset.id);

    if (btn.dataset.action === 'edit') {
      const items = await window.api.envolvidos.list();
      const envolvido = items.find((i) => i.id === id);
      openForm(envolvido);
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmDialog('Excluir este envolvido? Essa ação não pode ser desfeita.');
      if (!confirmed) return;
      try {
        await window.api.envolvidos.remove(id);
        toast('Envolvido excluído.', 'success');
        load();
      } catch (err) {
        toast('Não foi possível excluir (verifique se há lançamentos vinculados).', 'error');
      }
    }
  });

  load();
}
