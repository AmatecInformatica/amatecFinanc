import { toast, openModal, closeModal, confirmDialog, formatCurrency } from '../ui.js';

function rowHtml(c) {
  return `
    <tr data-id="${c.id}">
      <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c.cor};margin-right:8px;"></span>${c.nome}</td>
      <td>${c.bandeira || '-'}</td>
      <td>${c.banco || '-'}</td>
      <td>${c.envolvido_nome || '-'}</td>
      <td>Fecha dia ${c.dia_fechamento} / Vence dia ${c.dia_vencimento}</td>
      <td>${formatCurrency(c.limite)}</td>
      <td>${c.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function formHtml(cartao, envolvidos) {
  const isEdit = Boolean(cartao);
  const options = envolvidos
    .map((e) => `<option value="${e.id}" ${cartao?.envolvido_id === e.id ? 'selected' : ''}>${e.nome}</option>`)
    .join('');
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar cartão' : 'Novo cartão'}</h3></div>
    <form id="cartao-form">
      <div class="field">
        <label>Nome</label>
        <input name="nome" required value="${cartao?.nome ?? ''}" />
      </div>
      <div class="field">
        <label>Bandeira</label>
        <input name="bandeira" value="${cartao?.bandeira ?? ''}" />
      </div>
      <div class="field">
        <label>Banco</label>
        <input name="banco" value="${cartao?.banco ?? ''}" />
      </div>
      <div class="field">
        <label>Envolvido (titular)</label>
        <select name="envolvido_id">
          <option value="">-- não definido --</option>
          ${options}
        </select>
      </div>
      <div class="field">
        <label>Dia de fechamento</label>
        <input name="dia_fechamento" type="number" min="1" max="31" required value="${cartao?.dia_fechamento ?? ''}" />
      </div>
      <div class="field">
        <label>Dia de vencimento</label>
        <input name="dia_vencimento" type="number" min="1" max="31" required value="${cartao?.dia_vencimento ?? ''}" />
      </div>
      <div class="field">
        <label>Limite (R$)</label>
        <input name="limite" type="number" step="0.01" min="0" value="${cartao?.limite ?? 0}" />
      </div>
      <div class="field">
        <label>Cor</label>
        <input name="cor" type="color" value="${cartao?.cor ?? '#4F8EF7'}" />
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${cartao.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativo</label>
      </div>` : ''}
      <p class="error-text" id="cartao-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="cartao-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

export function renderCartoes(container) {
  container.innerHTML = `
    <div class="toolbar">
      <div></div>
      <button class="btn btn-primary" id="btn-novo-cartao">+ Novo cartão</button>
    </div>
    <div class="card">
      <table class="data-table">
        <thead>
          <tr><th>Nome</th><th>Bandeira</th><th>Banco</th><th>Titular</th><th>Ciclo</th><th>Limite</th><th>Status</th><th></th></tr>
        </thead>
        <tbody id="cartoes-tbody"></tbody>
      </table>
      <div id="cartoes-empty" class="empty-state hidden">Nenhum cartão cadastrado ainda.</div>
    </div>
  `;

  async function load() {
    const items = await window.api.cartoes.list();
    const tbody = document.getElementById('cartoes-tbody');
    if (!tbody) return items;
    tbody.innerHTML = items.map(rowHtml).join('');
    document.getElementById('cartoes-empty').classList.toggle('hidden', items.length > 0);
    return items;
  }

  async function openForm(cartao) {
    const envolvidos = await window.api.envolvidos.list();
    const overlay = openModal(formHtml(cartao, envolvidos));
    overlay.querySelector('#cartao-cancel').addEventListener('click', closeModal);
    overlay.querySelector('#cartao-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        nome: fd.get('nome')?.toString().trim(),
        bandeira: fd.get('bandeira')?.toString().trim() || null,
        banco: fd.get('banco')?.toString().trim() || null,
        envolvido_id: fd.get('envolvido_id') ? Number(fd.get('envolvido_id')) : null,
        dia_fechamento: Number(fd.get('dia_fechamento')),
        dia_vencimento: Number(fd.get('dia_vencimento')),
        limite: Number(fd.get('limite') || 0),
        cor: fd.get('cor'),
      };
      if (cartao) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (cartao) {
          await window.api.cartoes.update({ id: cartao.id, ...payload });
          toast('Cartão atualizado.', 'success');
        } else {
          await window.api.cartoes.create(payload);
          toast('Cartão criado.', 'success');
        }
        closeModal();
        load();
      } catch (err) {
        document.getElementById('cartao-form-error').textContent = 'Erro ao salvar o cartão.';
      }
    });
  }

  document.getElementById('btn-novo-cartao').addEventListener('click', () => openForm(null));

  document.getElementById('cartoes-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = Number(tr.dataset.id);

    if (btn.dataset.action === 'edit') {
      const items = await window.api.cartoes.list();
      const cartao = items.find((i) => i.id === id);
      openForm(cartao);
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmDialog('Excluir este cartão? Essa ação não pode ser desfeita.');
      if (!confirmed) return;
      try {
        await window.api.cartoes.remove(id);
        toast('Cartão excluído.', 'success');
        load();
      } catch (err) {
        toast('Não foi possível excluir (verifique se há lançamentos vinculados).', 'error');
      }
    }
  });

  load();
}
