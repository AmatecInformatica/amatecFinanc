import { toast, openModal, closeModal, confirmDialog } from '../ui.js';

function rowHtml(o) {
  return `
    <tr data-id="${o.id}">
      <td>${o.nome}</td>
      <td>${o.tipo}</td>
      <td>${o.descricao || '-'}</td>
      <td>${o.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function formHtml(origem) {
  const isEdit = Boolean(origem);
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar origem' : 'Nova origem'}</h3></div>
    <form id="origem-form">
      <div class="field">
        <label>Nome</label>
        <input name="nome" required value="${origem?.nome ?? ''}" />
      </div>
      <div class="field">
        <label>Tipo</label>
        <select name="tipo">
          ${['Conta corrente', 'Poupança', 'Carteira', 'Investimento', 'Outro']
            .map((t) => `<option ${origem?.tipo === t ? 'selected' : ''}>${t}</option>`)
            .join('')}
        </select>
      </div>
      <div class="field">
        <label>Descrição</label>
        <textarea name="descricao" rows="2">${origem?.descricao ?? ''}</textarea>
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${origem.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativo</label>
      </div>` : ''}
      <p class="error-text" id="origem-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="origem-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

export function renderOrigens(container) {
  container.innerHTML = `
    <div class="toolbar">
      <div></div>
      <button class="btn btn-primary" id="btn-nova-origem">+ Nova origem</button>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>Nome</th><th>Tipo</th><th>Descrição</th><th>Status</th><th></th></tr></thead>
        <tbody id="origens-tbody"></tbody>
      </table>
      <div id="origens-empty" class="empty-state hidden">Nenhuma origem cadastrada ainda.</div>
    </div>
  `;

  async function load() {
    const items = await window.api.origens.list();
    const tbody = document.getElementById('origens-tbody');
    if (!tbody) return;
    tbody.innerHTML = items.map(rowHtml).join('');
    document.getElementById('origens-empty').classList.toggle('hidden', items.length > 0);
  }

  function openForm(origem) {
    const overlay = openModal(formHtml(origem));
    overlay.querySelector('#origem-cancel').addEventListener('click', closeModal);
    overlay.querySelector('#origem-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        nome: fd.get('nome')?.toString().trim(),
        tipo: fd.get('tipo'),
        descricao: fd.get('descricao')?.toString().trim() || null,
      };
      if (origem) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (origem) {
          await window.api.origens.update({ id: origem.id, ...payload });
          toast('Origem atualizada.', 'success');
        } else {
          await window.api.origens.create(payload);
          toast('Origem criada.', 'success');
        }
        closeModal();
        load();
      } catch (err) {
        document.getElementById('origem-form-error').textContent = 'Erro ao salvar a origem.';
      }
    });
  }

  document.getElementById('btn-nova-origem').addEventListener('click', () => openForm(null));

  document.getElementById('origens-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = Number(tr.dataset.id);

    if (btn.dataset.action === 'edit') {
      const items = await window.api.origens.list();
      const origem = items.find((i) => i.id === id);
      openForm(origem);
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmDialog('Excluir esta origem? Essa ação não pode ser desfeita.');
      if (!confirmed) return;
      try {
        await window.api.origens.remove(id);
        toast('Origem excluída.', 'success');
        load();
      } catch (err) {
        toast('Não foi possível excluir (verifique se há lançamentos vinculados).', 'error');
      }
    }
  });

  load();
}
