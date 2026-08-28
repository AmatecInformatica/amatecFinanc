import { toast, formatCurrency } from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function rowHtml(r) {
  return `
    <tr data-id="${r.id}">
      <td>${String(r.mes_referencia).padStart(2, '0')}/${r.ano_referencia}</td>
      <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${r.cor_identificacao};margin-right:8px;"></span>${r.envolvido_nome}</td>
      <td>${r.lancamento_descricao}${r.categoria ? ` <span class="text-muted">(${r.categoria})</span>` : ''}</td>
      <td>${formatCurrency(r.valor)}</td>
      <td>${r.status === 'recebido' ? '<span class="badge badge-success">Recebido</span>' : '<span class="badge badge-warning">Pendente</span>'}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="toggle" data-status="${r.status}">
          ${r.status === 'recebido' ? 'Reabrir' : 'Marcar recebido'}
        </button>
      </td>
    </tr>
  `;
}

function toCSV(rows) {
  const header = ['Referência', 'Envolvido', 'Lançamento', 'Categoria', 'Valor', 'Status'];
  const lines = [header.join(';')];
  for (const r of rows) {
    lines.push([
      `${String(r.mes_referencia).padStart(2, '0')}/${r.ano_referencia}`,
      r.envolvido_nome,
      r.lancamento_descricao,
      r.categoria || '',
      r.valor.toFixed(2).replace('.', ','),
      r.status === 'recebido' ? 'Recebido' : 'Pendente',
    ].join(';'));
  }
  return lines.join('\n');
}

function downloadCSV(rows, filename) {
  const csv = '﻿' + toCSV(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function renderReembolsos(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = { envolvido_id: '', mes: today.getMonth() + 1, ano: today.getFullYear(), status: '', ...initialState };
  onMount?.(state);
  let lastReembolsos = [];

  container.innerHTML = `
    <div class="filters-bar" style="align-items:center;">
      <div class="field">
        <label>Envolvido</label>
        <select id="f-envolvido"><option value="">Consolidado (todos)</option></select>
      </div>
      <div class="field field-sm">
        <label>Mês</label>
        <select id="f-mes"></select>
      </div>
      <div class="field field-xs">
        <label>Ano</label>
        <input id="f-ano" type="number" value="${state.ano}" />
      </div>
      <div class="field field-sm">
        <label>Status</label>
        <select id="f-status">
          <option value="" ${state.status === '' ? 'selected' : ''}>Todos</option>
          <option value="pendente" ${state.status === 'pendente' ? 'selected' : ''}>Pendente</option>
          <option value="recebido" ${state.status === 'recebido' ? 'selected' : ''}>Recebido</option>
        </select>
      </div>
      <div style="margin-left:auto;display:flex;gap:10px;align-items:stretch;flex-wrap:wrap;">
        <div class="mini-stat">
          <div class="mini-stat-label" id="label-pendente-periodo">Pendente no período</div>
          <div class="mini-stat-value" id="stat-pendente-periodo">-</div>
        </div>
        <div class="mini-stat">
          <div class="mini-stat-label">Pendente (todos os meses)</div>
          <div class="mini-stat-value" id="stat-pendente-total">-</div>
        </div>
        <button class="btn btn-secondary" id="btn-export">Exportar</button>
      </div>
    </div>

    <div class="card">
      <table class="data-table">
        <thead><tr><th>Referência</th><th>Envolvido</th><th>Lançamento</th><th>Valor</th><th>Status</th><th></th></tr></thead>
        <tbody id="reembolsos-tbody"></tbody>
      </table>
      <div id="reembolsos-empty" class="empty-state hidden">Nenhum reembolso no período/filtro selecionado.</div>
    </div>
  `;

  const mesSelect = document.getElementById('f-mes');
  mesSelect.innerHTML = '<option value="">Todo o ano</option>' + MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesSelect.value = String(state.mes);

  async function loadEnvolvidos() {
    const envolvidos = await window.api.envolvidos.list();
    const select = document.getElementById('f-envolvido');
    if (!select) return;
    select.innerHTML = '<option value="">Consolidado (todos)</option>' + envolvidos
      .map((e) => `<option value="${e.id}">${e.nome}</option>`)
      .join('');
    select.value = state.envolvido_id;
  }

  async function load() {
    const filtros = {
      envolvido_id: state.envolvido_id || undefined,
      mes: state.mes || undefined,
      ano: state.mes ? state.ano : undefined,
      status: state.status || undefined,
    };
    const [reembolsos, pendentePeriodo, pendenteTotal] = await Promise.all([
      window.api.reembolsos.list(filtros),
      window.api.reembolsos.totalPendente({ envolvido_id: state.envolvido_id || undefined, mes: state.mes || undefined, ano: state.ano || undefined }),
      window.api.reembolsos.totalPendente({ envolvido_id: state.envolvido_id || undefined }),
    ]);
    lastReembolsos = reembolsos;

    const tbody = document.getElementById('reembolsos-tbody');
    if (!tbody) return;

    document.getElementById('label-pendente-periodo').textContent = state.mes
      ? `Pendente em ${MESES[state.mes - 1]}/${state.ano}`
      : `Pendente em ${state.ano}`;
    document.getElementById('stat-pendente-periodo').textContent = formatCurrency(pendentePeriodo);
    document.getElementById('stat-pendente-total').textContent = formatCurrency(pendenteTotal);
    tbody.innerHTML = reembolsos.map(rowHtml).join('');
    document.getElementById('reembolsos-empty').classList.toggle('hidden', reembolsos.length > 0);
  }

  document.getElementById('f-envolvido').addEventListener('change', (e) => { state.envolvido_id = e.target.value; load(); });
  mesSelect.addEventListener('change', (e) => { state.mes = e.target.value ? Number(e.target.value) : ''; load(); });
  document.getElementById('f-ano').addEventListener('change', (e) => { state.ano = Number(e.target.value); load(); });
  document.getElementById('f-status').addEventListener('change', (e) => { state.status = e.target.value; load(); });

  document.getElementById('btn-export').addEventListener('click', () => {
    if (lastReembolsos.length === 0) {
      toast('Nenhum reembolso para exportar com os filtros atuais.', 'error');
      return;
    }
    const quem = state.envolvido_id
      ? (document.getElementById('f-envolvido').selectedOptions[0]?.textContent || 'envolvido').replace(/\s+/g, '_')
      : 'consolidado';
    downloadCSV(lastReembolsos, `reembolsos_${quem}_${state.ano}.csv`);
  });

  document.getElementById('reembolsos-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="toggle"]');
    if (!btn) return;
    const id = Number(btn.closest('tr').dataset.id);
    const isRecebido = btn.dataset.status === 'recebido';
    try {
      if (isRecebido) {
        await window.api.reembolsos.marcarPendente(id);
        toast('Reembolso reaberto.', 'success');
      } else {
        await window.api.reembolsos.marcarRecebido(id);
        toast('Reembolso marcado como recebido.', 'success');
      }
      load();
    } catch (err) {
      toast('Não foi possível atualizar o reembolso.', 'error');
    }
  });

  loadEnvolvidos().then(load);
}
