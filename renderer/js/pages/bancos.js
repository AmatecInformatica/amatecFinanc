import { toast, openModal, closeModal, confirmDialog, formatCurrency, formatDate } from '../ui.js';

function bancoRowHtml(b) {
  return `
    <tr data-id="${b.id}">
      <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${b.cor};margin-right:8px;"></span>${b.nome}</td>
      <td>${b.tipo}</td>
      <td>${b.agencia || '-'} / ${b.numero_conta || '-'}</td>
      <td style="font-weight:600;color:${b.saldo_atual < 0 ? 'var(--color-danger)' : 'var(--color-text)'};">${formatCurrency(b.saldo_atual)}</td>
      <td>${b.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function bancoFormHtml(banco) {
  const isEdit = Boolean(banco);
  const tipos = ['Conta corrente', 'Poupança', 'Carteira', 'Investimento', 'Outro'];
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar conta' : 'Nova conta'}</h3></div>
    <form id="banco-form">
      <div class="field">
        <label>Nome</label>
        <input name="nome" required value="${banco?.nome ?? ''}" placeholder="Ex: Itaú, Nubank, Carteira" />
      </div>
      <div class="field">
        <label>Tipo</label>
        <select name="tipo">
          ${tipos.map((t) => `<option ${banco?.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Agência</label>
        <input name="agencia" value="${banco?.agencia ?? ''}" />
      </div>
      <div class="field">
        <label>Número da conta</label>
        <input name="numero_conta" value="${banco?.numero_conta ?? ''}" />
      </div>
      <div class="field">
        <label>Saldo inicial (R$)</label>
        <input name="saldo_inicial" type="number" step="0.01" value="${banco?.saldo_inicial ?? 0}" ${isEdit ? '' : ''} />
      </div>
      <div class="field">
        <label>Cor</label>
        <input name="cor" type="color" value="${banco?.cor ?? '#4F8EF7'}" />
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${banco.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativo</label>
      </div>` : ''}
      <p class="error-text" id="banco-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="banco-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

function custoFixoRowHtml(c) {
  return `
    <tr data-id="${c.id}">
      <td>${c.descricao}</td>
      <td>${formatCurrency(c.valor)}</td>
      <td>${c.banco_nome || '-'}</td>
      <td>Dia ${c.dia_vencimento}</td>
      <td>${c.envolvido_nome || '-'}</td>
      <td>${c.debito_automatico ? '<span class="badge badge-success">Débito automático</span>' : '<span class="badge badge-muted">Manual</span>'}</td>
      <td>${c.ativo ? '<span class="badge badge-success">Ativo</span>' : '<span class="badge badge-muted">Inativo</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function custoFixoFormHtml(custo, { bancos, envolvidos }) {
  const isEdit = Boolean(custo);
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar custo fixo' : 'Novo custo fixo'}</h3></div>
    <form id="custo-fixo-form">
      <div class="field">
        <label>Descrição</label>
        <input name="descricao" required value="${custo?.descricao ?? ''}" placeholder="Ex: Assinatura Netflix, Conta de luz" />
      </div>
      <div class="field">
        <label>Valor (R$)</label>
        <input name="valor" type="number" step="0.01" min="0.01" required value="${custo?.valor ?? ''}" />
      </div>
      <div class="field">
        <label>Conta (banco)</label>
        <select name="banco_id" required>
          ${bancos.map((b) => `<option value="${b.id}" ${custo?.banco_id === b.id ? 'selected' : ''}>${b.nome}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Dia de vencimento</label>
        <input name="dia_vencimento" type="number" min="1" max="31" required value="${custo?.dia_vencimento ?? ''}" />
      </div>
      <div class="field">
        <label>Envolvido responsável</label>
        <select name="envolvido_id" required>
          ${envolvidos.map((e) => `<option value="${e.id}" ${custo?.envolvido_id === e.id ? 'selected' : ''}>${e.nome}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Data de início</label>
        <input name="data_inicio" type="date" required value="${custo?.data_inicio ?? ''}" />
      </div>
      <div class="field">
        <label><input type="checkbox" name="debito_automatico" ${custo?.debito_automatico ? 'checked' : ''} style="width:auto;margin-right:6px;" />Débito automático (baixa sozinho no vencimento)</label>
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${custo.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativo</label>
      </div>` : ''}
      <p class="error-text" id="custo-fixo-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="custo-fixo-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

export function renderBancos(container, { initialState, onMount } = {}) {
  const state = { activeTab: 'contas', ...initialState };
  onMount?.(state);

  container.innerHTML = `
    <div class="toolbar" style="align-items:center;">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <button class="btn btn-secondary ${state.activeTab === 'contas' ? 'active' : ''}" id="tab-contas" data-tab="contas">Contas</button>
        <button class="btn btn-secondary ${state.activeTab === 'custos' ? 'active' : ''}" id="tab-custos" data-tab="custos">Custos fixos</button>
        <span id="saldo-inline" style="margin-left:12px;font-size:13px;color:var(--color-text-muted);"></span>
      </div>
      <button class="btn btn-primary" id="btn-novo">+ Novo</button>
    </div>
    <div id="tab-content"></div>
  `;

  let loadToken = 0;

  function setActiveTab(tab) {
    state.activeTab = tab;
    loadToken += 1;
    container.querySelector('#tab-contas').classList.toggle('active', tab === 'contas');
    container.querySelector('#tab-custos').classList.toggle('active', tab === 'custos');
    document.getElementById('btn-novo').textContent = tab === 'contas' ? '+ Nova conta' : '+ Novo custo fixo';
    if (tab === 'contas') loadContas(loadToken);
    else loadCustos(loadToken);
  }

  async function loadContas(token = loadToken) {
    const [bancos, saldoTotal] = await Promise.all([
      window.api.bancos.list(),
      window.api.bancos.saldoTotal(),
    ]);
    const content = document.getElementById('tab-content');
    if (token !== loadToken || !content) return;
    document.getElementById('saldo-inline').innerHTML = `Saldo total em contas: <strong style="color:${saldoTotal < 0 ? 'var(--color-danger)' : 'var(--color-success)'};">${formatCurrency(saldoTotal)}</strong>`;
    content.innerHTML = `
      <div class="card">
        <table class="data-table">
          <thead><tr><th>Nome</th><th>Tipo</th><th>Agência/Conta</th><th>Saldo atual</th><th>Status</th><th></th></tr></thead>
          <tbody id="bancos-tbody">${bancos.map(bancoRowHtml).join('')}</tbody>
        </table>
        ${bancos.length === 0 ? '<div class="empty-state">Nenhuma conta cadastrada ainda.</div>' : ''}
      </div>
    `;

    document.getElementById('bancos-tbody').addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = Number(btn.closest('tr').dataset.id);
      if (btn.dataset.action === 'edit') {
        const banco = bancos.find((b) => b.id === id);
        openBancoForm(banco);
      } else if (btn.dataset.action === 'delete') {
        const confirmed = await confirmDialog('Excluir esta conta? Essa ação não pode ser desfeita.');
        if (!confirmed) return;
        try {
          await window.api.bancos.remove(id);
          toast('Conta excluída.', 'success');
          loadContas();
        } catch (err) {
          toast('Não foi possível excluir (verifique se há lançamentos/receitas/custos vinculados).', 'error');
        }
      }
    });
  }

  async function loadCustos(token = loadToken) {
    const custos = await window.api.custosFixos.list();
    const content = document.getElementById('tab-content');
    if (token !== loadToken || !content) return;
    content.innerHTML = `
      <div class="card">
        <table class="data-table">
          <thead><tr><th>Descrição</th><th>Valor</th><th>Conta</th><th>Vencimento</th><th>Envolvido</th><th>Débito</th><th>Status</th><th></th></tr></thead>
          <tbody id="custos-tbody">${custos.map(custoFixoRowHtml).join('')}</tbody>
        </table>
        ${custos.length === 0 ? '<div class="empty-state">Nenhum custo fixo cadastrado ainda.</div>' : ''}
      </div>
    `;

    document.getElementById('custos-tbody').addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = Number(btn.closest('tr').dataset.id);
      if (btn.dataset.action === 'edit') {
        const custo = custos.find((c) => c.id === id);
        openCustoFixoForm(custo);
      } else if (btn.dataset.action === 'delete') {
        const confirmed = await confirmDialog('Excluir este custo fixo? Lançamentos já gerados no histórico não são apagados.');
        if (!confirmed) return;
        await window.api.custosFixos.remove(id);
        toast('Custo fixo excluído.', 'success');
        loadCustos();
      }
    });
  }

  function openBancoForm(banco) {
    const overlay = openModal(bancoFormHtml(banco));
    overlay.querySelector('#banco-cancel').addEventListener('click', closeModal);
    overlay.querySelector('#banco-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        nome: fd.get('nome')?.toString().trim(),
        tipo: fd.get('tipo'),
        agencia: fd.get('agencia')?.toString().trim() || null,
        numero_conta: fd.get('numero_conta')?.toString().trim() || null,
        saldo_inicial: Number(fd.get('saldo_inicial') || 0),
        cor: fd.get('cor'),
      };
      if (banco) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (banco) {
          await window.api.bancos.update({ id: banco.id, ...payload });
          toast('Conta atualizada.', 'success');
        } else {
          await window.api.bancos.create(payload);
          toast('Conta criada.', 'success');
        }
        closeModal();
        loadContas();
      } catch (err) {
        document.getElementById('banco-form-error').textContent = 'Erro ao salvar a conta.';
      }
    });
  }

  async function openCustoFixoForm(custo) {
    const [bancos, envolvidos] = await Promise.all([
      window.api.bancos.list(),
      window.api.envolvidos.list(),
    ]);
    if (bancos.length === 0) {
      toast('Cadastre ao menos uma Conta antes de criar um custo fixo.', 'error');
      return;
    }
    const overlay = openModal(custoFixoFormHtml(custo, { bancos, envolvidos }));
    overlay.querySelector('#custo-fixo-cancel').addEventListener('click', closeModal);
    overlay.querySelector('#custo-fixo-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        descricao: fd.get('descricao')?.toString().trim(),
        valor: Number(fd.get('valor')),
        banco_id: Number(fd.get('banco_id')),
        dia_vencimento: Number(fd.get('dia_vencimento')),
        envolvido_id: Number(fd.get('envolvido_id')),
        data_inicio: fd.get('data_inicio'),
        debito_automatico: fd.get('debito_automatico') ? 1 : 0,
      };
      if (custo) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (custo) {
          await window.api.custosFixos.update({ id: custo.id, ...payload });
          toast('Custo fixo atualizado.', 'success');
        } else {
          await window.api.custosFixos.create(payload);
          toast('Custo fixo criado.', 'success');
        }
        closeModal();
        loadCustos();
      } catch (err) {
        document.getElementById('custo-fixo-form-error').textContent = 'Erro ao salvar o custo fixo.';
      }
    });
  }

  container.querySelector('#tab-contas').addEventListener('click', () => setActiveTab('contas'));
  container.querySelector('#tab-custos').addEventListener('click', () => setActiveTab('custos'));
  document.getElementById('btn-novo').addEventListener('click', () => {
    if (state.activeTab === 'contas') openBancoForm(null);
    else openCustoFixoForm(null);
  });

  setActiveTab(state.activeTab);
}
