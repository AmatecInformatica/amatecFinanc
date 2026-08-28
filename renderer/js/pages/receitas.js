import { toast, openModal, closeModal, confirmDialog, formatCurrency, formatDate } from '../ui.js';

function rowHtml(r) {
  const quando = r.tipo === 'fixa' ? `Dia ${r.dia_recebimento} de cada mês` : formatDate(r.data_recebimento);
  return `
    <tr data-id="${r.id}">
      <td>${r.descricao}</td>
      <td>${formatCurrency(r.valor)}</td>
      <td>${r.tipo === 'fixa' ? '<span class="badge badge-muted">Fixa</span>' : '<span class="badge badge-muted">Avulsa</span>'}</td>
      <td>${quando}</td>
      <td>${r.envolvido_nome || '-'}</td>
      <td>${r.origem_nome || '-'}</td>
      <td>${r.banco_nome || '-'}</td>
      <td>${r.ativo ? '<span class="badge badge-success">Ativa</span>' : '<span class="badge badge-muted">Inativa</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function formHtml(receita, { envolvidos, origens, bancos }) {
  const isEdit = Boolean(receita);
  const tipo = receita?.tipo || 'fixa';
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar receita' : 'Nova receita'}</h3></div>
    <form id="receita-form">
      <div class="field">
        <label>Descrição</label>
        <input name="descricao" required value="${receita?.descricao ?? ''}" />
      </div>
      <div class="field">
        <label>Valor (R$)</label>
        <input name="valor" type="number" step="0.01" min="0.01" required value="${receita?.valor ?? ''}" />
      </div>
      <div class="field">
        <label>Tipo</label>
        <select name="tipo" id="tipo-select">
          <option value="fixa" ${tipo === 'fixa' ? 'selected' : ''}>Fixa (recorrente mensal)</option>
          <option value="avulsa" ${tipo === 'avulsa' ? 'selected' : ''}>Avulsa (única)</option>
        </select>
      </div>
      <div class="field" id="dia-field">
        <label>Dia do recebimento</label>
        <input name="dia_recebimento" type="number" min="1" max="31" value="${receita?.dia_recebimento ?? ''}" />
      </div>
      <div class="field hidden" id="data-field">
        <label>Data do recebimento</label>
        <input name="data_recebimento" type="date" value="${receita?.data_recebimento ?? ''}" />
      </div>
      <div class="field" id="inicio-field">
        <label>Data de início da recorrência</label>
        <input name="data_inicio" type="date" value="${receita?.data_inicio ?? ''}" />
      </div>
      <div class="field">
        <label>Envolvido</label>
        <select name="envolvido_id" required>
          ${envolvidos.map((e) => `<option value="${e.id}" ${receita?.envolvido_id === e.id ? 'selected' : ''}>${e.nome}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Origem (fonte da receita)</label>
        <select name="origem_id">
          <option value="">-- não definida --</option>
          ${origens.map((o) => `<option value="${o.id}" ${receita?.origem_id === o.id ? 'selected' : ''}>${o.nome}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Conta (em qual banco cai)</label>
        <select name="banco_id">
          <option value="">-- não definida --</option>
          ${bancos.map((b) => `<option value="${b.id}" ${receita?.banco_id === b.id ? 'selected' : ''}>${b.nome}</option>`).join('')}
        </select>
      </div>
      ${isEdit ? `
      <div class="field">
        <label><input type="checkbox" name="ativo" ${receita.ativo ? 'checked' : ''} style="width:auto;margin-right:6px;" />Ativa</label>
      </div>` : ''}
      <p class="error-text" id="receita-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="receita-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export function renderReceitas(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = {
    busca: '', envolvido_id: '', tipo: '', ativo: '', ordenar: 'padrao',
    mesResumo: today.getMonth() + 1, anoResumo: today.getFullYear(),
    ...initialState,
  };
  onMount?.(state);

  container.innerHTML = `
    <div class="filters-bar" style="margin-bottom:12px;">
      <div class="field field-sm">
        <label>Ver receita do mês</label>
        <select id="f-mes-resumo"></select>
      </div>
      <div class="field field-xs">
        <label>Ano</label>
        <input id="f-ano-resumo" type="number" value="${state.anoResumo}" />
      </div>
    </div>
    <div class="stat-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px;">
      <div class="card stat-card">
        <div class="label" id="stat-mes-label">Receita do mês</div>
        <div class="value" id="stat-mes-atual" style="color:var(--color-success);">-</div>
      </div>
      <div class="card stat-card">
        <div class="label">Média mensal do ano</div>
        <div class="value" id="stat-media-mensal">-</div>
      </div>
      <div class="card stat-card">
        <div class="label" id="stat-anual-label">Receita anual</div>
        <div class="value" id="stat-anual">-</div>
      </div>
    </div>

    <div class="filters-bar" style="align-items:center;">
      <div class="field" style="flex:1;min-width:160px;">
        <label>Buscar</label>
        <input id="f-busca" type="text" placeholder="Descrição..." value="${state.busca}" />
      </div>
      <div class="field">
        <label>Envolvido</label>
        <select id="f-envolvido"><option value="">Todos</option></select>
      </div>
      <div class="field field-sm">
        <label>Tipo</label>
        <select id="f-tipo">
          <option value="" ${state.tipo === '' ? 'selected' : ''}>Todos</option>
          <option value="fixa" ${state.tipo === 'fixa' ? 'selected' : ''}>Fixa</option>
          <option value="avulsa" ${state.tipo === 'avulsa' ? 'selected' : ''}>Avulsa</option>
        </select>
      </div>
      <div class="field field-sm">
        <label>Status</label>
        <select id="f-ativo">
          <option value="" ${state.ativo === '' ? 'selected' : ''}>Todos</option>
          <option value="1" ${state.ativo === '1' ? 'selected' : ''}>Ativa</option>
          <option value="0" ${state.ativo === '0' ? 'selected' : ''}>Inativa</option>
        </select>
      </div>
      <div class="field field-lg">
        <label>Ordenar por</label>
        <select id="f-ordenar">
          <option value="padrao" ${state.ordenar === 'padrao' ? 'selected' : ''}>Padrão (ativas primeiro)</option>
          <option value="valor_desc" ${state.ordenar === 'valor_desc' ? 'selected' : ''}>Valor (maior primeiro)</option>
          <option value="valor_asc" ${state.ordenar === 'valor_asc' ? 'selected' : ''}>Valor (menor primeiro)</option>
          <option value="descricao_asc" ${state.ordenar === 'descricao_asc' ? 'selected' : ''}>Descrição (A-Z)</option>
        </select>
      </div>
      <button class="btn btn-primary" id="btn-nova-receita" style="margin-left:auto;">+ Nova receita</button>
    </div>

    <div class="card">
      <table class="data-table">
        <thead>
          <tr><th>Descrição</th><th>Valor</th><th>Tipo</th><th>Quando</th><th>Envolvido</th><th>Origem</th><th>Conta</th><th>Status</th><th></th></tr>
        </thead>
        <tbody id="receitas-tbody"></tbody>
      </table>
      <div id="receitas-empty" class="empty-state hidden">Nenhuma receita encontrada com esses filtros.</div>
    </div>
  `;

  async function loadResumo() {
    const resumo = await window.api.receitas.resumoAnual({ mes: state.mesResumo, ano: state.anoResumo });
    if (!document.getElementById('stat-mes-label')) return;
    document.getElementById('stat-mes-label').textContent = `Receita de ${MESES[resumo.mes_atual - 1]}/${resumo.ano}`;
    document.getElementById('stat-mes-atual').textContent = formatCurrency(resumo.receita_mes_atual);
    document.getElementById('stat-media-mensal').textContent = formatCurrency(resumo.media_mensal);
    document.getElementById('stat-anual-label').textContent = `Receita anual (${resumo.ano})`;
    document.getElementById('stat-anual').textContent = formatCurrency(resumo.receita_anual);
  }

  async function load() {
    const filtros = {
      busca: state.busca || undefined,
      envolvido_id: state.envolvido_id || undefined,
      tipo: state.tipo || undefined,
      ativo: state.ativo,
      ordenar: state.ordenar || undefined,
    };
    const items = await window.api.receitas.list(filtros);
    const tbody = document.getElementById('receitas-tbody');
    if (!tbody) return;
    tbody.innerHTML = items.map(rowHtml).join('');
    document.getElementById('receitas-empty').classList.toggle('hidden', items.length > 0);
  }

  async function loadFiltrosAuxiliares() {
    const envolvidos = await window.api.envolvidos.list();
    const select = document.getElementById('f-envolvido');
    if (!select) return;
    select.innerHTML = '<option value="">Todos</option>' + envolvidos
      .map((e) => `<option value="${e.id}">${e.nome}</option>`).join('');
    select.value = state.envolvido_id;
  }

  const mesResumoSelect = document.getElementById('f-mes-resumo');
  mesResumoSelect.innerHTML = MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesResumoSelect.value = String(state.mesResumo);
  mesResumoSelect.addEventListener('change', (e) => { state.mesResumo = Number(e.target.value); loadResumo(); });
  document.getElementById('f-ano-resumo').addEventListener('change', (e) => { state.anoResumo = Number(e.target.value); loadResumo(); });

  let buscaTimeout;
  document.getElementById('f-busca').addEventListener('input', (e) => {
    clearTimeout(buscaTimeout);
    buscaTimeout = setTimeout(() => { state.busca = e.target.value.trim(); load(); }, 300);
  });
  document.getElementById('f-envolvido').addEventListener('change', (e) => { state.envolvido_id = e.target.value; load(); });
  document.getElementById('f-tipo').addEventListener('change', (e) => { state.tipo = e.target.value; load(); });
  document.getElementById('f-ativo').addEventListener('change', (e) => { state.ativo = e.target.value; load(); });
  document.getElementById('f-ordenar').addEventListener('change', (e) => { state.ordenar = e.target.value; load(); });

  async function openForm(receita) {
    const [envolvidos, origens, bancos] = await Promise.all([
      window.api.envolvidos.list(),
      window.api.origens.list(),
      window.api.bancos.list(),
    ]);
    if (envolvidos.length === 0) {
      toast('Cadastre ao menos um Envolvido antes de criar uma receita.', 'error');
      return;
    }

    const overlay = openModal(formHtml(receita, { envolvidos, origens, bancos }));
    overlay.querySelector('#receita-cancel').addEventListener('click', closeModal);

    const tipoSelect = overlay.querySelector('#tipo-select');
    const diaField = overlay.querySelector('#dia-field');
    const dataField = overlay.querySelector('#data-field');
    const inicioField = overlay.querySelector('#inicio-field');
    const applyTipo = () => {
      const isFixa = tipoSelect.value === 'fixa';
      diaField.classList.toggle('hidden', !isFixa);
      dataField.classList.toggle('hidden', isFixa);
      inicioField.classList.toggle('hidden', !isFixa);
    };
    applyTipo();
    tipoSelect.addEventListener('change', applyTipo);

    overlay.querySelector('#receita-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const tipo = fd.get('tipo');
      const payload = {
        descricao: fd.get('descricao')?.toString().trim(),
        valor: Number(fd.get('valor')),
        tipo,
        envolvido_id: Number(fd.get('envolvido_id')),
        origem_id: fd.get('origem_id') ? Number(fd.get('origem_id')) : null,
        banco_id: fd.get('banco_id') ? Number(fd.get('banco_id')) : null,
        dia_recebimento: tipo === 'fixa' ? Number(fd.get('dia_recebimento')) : null,
        data_recebimento: tipo === 'avulsa' ? fd.get('data_recebimento') : null,
        data_inicio: tipo === 'fixa' ? (fd.get('data_inicio') || null) : null,
      };
      if (receita) payload.ativo = fd.get('ativo') ? 1 : 0;

      try {
        if (receita) {
          await window.api.receitas.update({ id: receita.id, ...payload });
          toast('Receita atualizada.', 'success');
        } else {
          await window.api.receitas.create(payload);
          toast('Receita criada.', 'success');
        }
        closeModal();
        load();
        loadResumo();
      } catch (err) {
        document.getElementById('receita-form-error').textContent = 'Erro ao salvar a receita.';
      }
    });
  }

  document.getElementById('btn-nova-receita').addEventListener('click', () => openForm(null));

  document.getElementById('receitas-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = Number(tr.dataset.id);

    if (btn.dataset.action === 'edit') {
      const items = await window.api.receitas.list();
      const receita = items.find((i) => i.id === id);
      openForm(receita);
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmDialog('Excluir esta receita?');
      if (!confirmed) return;
      await window.api.receitas.remove(id);
      toast('Receita excluída.', 'success');
      load();
      loadResumo();
    }
  });

  loadFiltrosAuxiliares().then(load);
  loadResumo();
}
