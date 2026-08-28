import { formatCurrency, formatDate } from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function groupByEnvolvido(rows) {
  const groups = new Map();
  for (const r of rows) {
    if (!groups.has(r.envolvido_id)) groups.set(r.envolvido_id, { nome: r.envolvido_nome, rows: [], total: 0 });
    const g = groups.get(r.envolvido_id);
    g.rows.push(r);
    g.total += r.valor_parcela;
  }
  return [...groups.values()];
}

const FORMAS_LABEL = {
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  ted: 'TED',
  debito_automatico: 'Débito automático',
};

function toCSV(rows) {
  const header = ['Envolvido', 'Descrição', 'Categoria', 'Parcela', 'Referência', 'Vencimento', 'Status', 'Valor', 'Forma de pagamento', 'Cartão/Conta'];
  const lines = [header.join(';')];
  for (const r of rows) {
    lines.push([
      r.envolvido_nome,
      r.descricao,
      r.categoria || '',
      `${r.numero_parcela}`,
      `${String(r.mes_referencia).padStart(2, '0')}/${r.ano_referencia}`,
      formatDate(r.data_vencimento),
      r.status,
      r.valor_parcela.toFixed(2).replace('.', ','),
      FORMAS_LABEL[r.forma_pagamento] || r.forma_pagamento,
      r.cartao_nome || r.banco_nome || '',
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

export function renderRelatorios(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = { periodo: 'mensal', mes: today.getMonth() + 1, ano: today.getFullYear(), envolvido_id: '', ...initialState };
  onMount?.(state);
  let lastRows = [];

  container.innerHTML = `
    <div class="filters-bar">
      <div class="field field-sm">
        <label>Período</label>
        <select id="f-periodo">
          <option value="mensal" ${state.periodo === 'mensal' ? 'selected' : ''}>Mensal</option>
          <option value="semestral" ${state.periodo === 'semestral' ? 'selected' : ''}>Semestral</option>
          <option value="anual" ${state.periodo === 'anual' ? 'selected' : ''}>Anual</option>
        </select>
      </div>
      <div class="field field-sm">
        <label>Mês de referência</label>
        <select id="f-mes"></select>
      </div>
      <div class="field field-xs">
        <label>Ano</label>
        <input id="f-ano" type="number" value="${state.ano}" />
      </div>
      <div class="field">
        <label>Envolvido</label>
        <select id="f-envolvido"><option value="">Consolidado (todos)</option></select>
      </div>
      <button class="btn btn-secondary" id="btn-export">Exportar CSV</button>
    </div>
    <div id="relatorio-content"></div>
  `;

  const mesSelect = document.getElementById('f-mes');
  mesSelect.innerHTML = MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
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

  function renderGroup(group) {
    return `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h4>${group.nome}</h4>
          <strong>${formatCurrency(group.total)}</strong>
        </div>
        <table class="data-table">
          <thead><tr><th>Descrição</th><th>Categoria</th><th>Parcela</th><th>Vencimento</th><th>Meio</th><th>Status</th><th>Valor</th></tr></thead>
          <tbody>
            ${group.rows.map((r) => `
              <tr>
                <td>${r.descricao}</td>
                <td>${r.categoria || '-'}</td>
                <td>${r.numero_parcela}</td>
                <td>${formatDate(r.data_vencimento)}</td>
                <td>${FORMAS_LABEL[r.forma_pagamento] || r.forma_pagamento} — ${r.cartao_nome || r.banco_nome || '-'}</td>
                <td>${r.status === 'paga' ? '<span class="badge badge-success">Paga</span>' : '<span class="badge badge-warning">Aberta</span>'}</td>
                <td>${formatCurrency(r.valor_parcela)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function load() {
    const rows = state.envolvido_id
      ? await window.api.relatorios.porEnvolvido(state)
      : await window.api.relatorios.consolidado(state);
    lastRows = rows;

    const content = document.getElementById('relatorio-content');
    if (!content) return;
    if (rows.length === 0) {
      content.innerHTML = '<div class="card empty-state">Nenhum lançamento no período selecionado.</div>';
      return;
    }

    const groups = groupByEnvolvido(rows);
    const totalGeral = groups.reduce((acc, g) => acc + g.total, 0);
    content.innerHTML = `
      <div class="card stat-card" style="margin-bottom:16px;">
        <div class="label">Total do período</div>
        <div class="value">${formatCurrency(totalGeral)}</div>
      </div>
      ${groups.map(renderGroup).join('')}
    `;
  }

  document.getElementById('f-periodo').addEventListener('change', (e) => { state.periodo = e.target.value; load(); });
  mesSelect.addEventListener('change', (e) => { state.mes = Number(e.target.value); load(); });
  document.getElementById('f-ano').addEventListener('change', (e) => { state.ano = Number(e.target.value); load(); });
  document.getElementById('f-envolvido').addEventListener('change', (e) => {
    state.envolvido_id = e.target.value ? Number(e.target.value) : '';
    load();
  });
  document.getElementById('btn-export').addEventListener('click', () => {
    downloadCSV(lastRows, `relatorio_${state.ano}_${String(state.mes).padStart(2, '0')}.csv`);
  });

  loadEnvolvidos().then(load);
}
