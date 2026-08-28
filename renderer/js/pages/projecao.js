import { formatCurrency, formatDate } from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const charts = {};

function destroyCharts() {
  Object.values(charts).forEach((c) => c?.destroy());
}

const GRID_COLOR = 'rgba(255,255,255,0.06)';

function faturaRowHtml(f, hoje) {
  const key = f.ano_referencia * 100 + f.mes_referencia;
  const hojeKey = hoje.getFullYear() * 100 + (hoje.getMonth() + 1);
  const isPassada = key < hojeKey;
  const isAtual = key === hojeKey;
  return `
    <tr style="${isPassada ? 'opacity:0.55;' : ''}${isAtual ? 'background:rgba(247,201,72,0.08);' : ''}">
      <td>${String(f.mes_referencia).padStart(2, '0')}/${f.ano_referencia}${isAtual ? ' <span class="badge badge-warning">Atual</span>' : ''}</td>
      <td>${formatDate(f.data_vencimento)}</td>
      <td>${formatCurrency(f.valor_total)}</td>
      <td>${f.status === 'paga' ? '<span class="badge badge-success">Paga</span>' : '<span class="badge badge-warning">Aberta</span>'}</td>
    </tr>
  `;
}

function projecaoRowHtml(p) {
  return `
    <tr>
      <td>${MESES[p.mes - 1]}/${p.ano}</td>
      <td>${formatCurrency(p.receitas_total)}</td>
      <td>
        ${formatCurrency(p.despesas_total)}
        ${p.despesas_previstas > 0 ? `<div class="text-muted" style="font-size:11px;">inclui ${formatCurrency(p.despesas_previstas)} previsto (custo fixo)</div>` : ''}
      </td>
      <td>${p.reembolsos_a_receber > 0 ? formatCurrency(p.reembolsos_a_receber) : '-'}</td>
      <td style="color:${p.saldo_mes < 0 ? 'var(--color-danger)' : 'var(--color-success)'};">${formatCurrency(p.saldo_mes)}</td>
      <td style="color:${p.saldo_acumulado < 0 ? 'var(--color-danger)' : 'var(--color-success)'};font-weight:600;">${formatCurrency(p.saldo_acumulado)}</td>
    </tr>
  `;
}

export function renderProjecao(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = {
    aba: 'projecao',
    cartaoId: '',
    mesInicio: today.getMonth() + 1,
    anoInicio: today.getFullYear(),
    meses: 12,
    ...initialState,
  };
  onMount?.(state);

  container.innerHTML = `
    <div class="filters-bar" style="align-items:center;">
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-secondary" id="aba-faturas">Faturas por cartão</button>
        <button type="button" class="btn btn-secondary active" id="aba-projecao">Projeção financeira</button>
      </div>
      <div class="field hidden" id="filtros-faturas">
        <label>Cartão</label>
        <select id="f-cartao"></select>
      </div>
      <div class="field field-sm" id="filtros-mes-inicio">
        <label>Mês inicial</label>
        <select id="f-mes-inicio"></select>
      </div>
      <div class="field field-xs" id="filtros-ano-inicio">
        <label>Ano inicial</label>
        <input id="f-ano-inicio" type="number" value="${state.anoInicio}" />
      </div>
      <div class="field field-sm" id="filtros-meses">
        <label>Meses a projetar</label>
        <select id="f-meses">
          <option value="6" ${state.meses === 6 ? 'selected' : ''}>6 meses</option>
          <option value="12" ${state.meses === 12 ? 'selected' : ''}>12 meses</option>
          <option value="24" ${state.meses === 24 ? 'selected' : ''}>24 meses</option>
        </select>
      </div>
    </div>

    <div id="painel-faturas" class="hidden">
      <div class="card">
        <table class="data-table">
          <thead><tr><th>Fatura (mês/ano)</th><th>Vencimento</th><th>Valor</th><th>Status</th></tr></thead>
          <tbody id="faturas-tbody"></tbody>
        </table>
        <div id="faturas-empty" class="empty-state hidden">Nenhuma fatura encontrada para este cartão.</div>
      </div>
    </div>

    <div id="painel-projecao">
      <div class="card chart-card">
        <h4>Receitas x Despesas x Saldo acumulado</h4>
        <canvas id="chart-projecao"></canvas>
      </div>

      <div class="card" style="margin-top:16px;">
        <table class="data-table">
          <thead>
            <tr><th>Mês</th><th>Receitas previstas</th><th>Despesas previstas</th><th>Reembolsos a receber</th><th>Saldo do mês</th><th>Saldo acumulado</th></tr>
          </thead>
          <tbody id="projecao-tbody"></tbody>
        </table>
      </div>
    </div>
  `;

  const mesInicioSelect = document.getElementById('f-mes-inicio');
  mesInicioSelect.innerHTML = MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesInicioSelect.value = String(state.mesInicio);

  const painelFaturas = document.getElementById('painel-faturas');
  const painelProjecao = document.getElementById('painel-projecao');
  const abaFaturasBtn = document.getElementById('aba-faturas');
  const abaProjecaoBtn = document.getElementById('aba-projecao');

  function trocarAba(aba) {
    // a chamada pode chegar depois do usuário já ter saído desta aba/tela
    // (ex: loadCartoes().then(...) resolvendo tarde) — se o DOM já foi
    // trocado, não faz nada.
    const filtrosFaturas = document.getElementById('filtros-faturas');
    if (!filtrosFaturas) return;

    state.aba = aba;
    painelFaturas.classList.toggle('hidden', aba !== 'faturas');
    painelProjecao.classList.toggle('hidden', aba !== 'projecao');
    abaFaturasBtn.classList.toggle('active', aba === 'faturas');
    abaProjecaoBtn.classList.toggle('active', aba === 'projecao');
    filtrosFaturas.classList.toggle('hidden', aba !== 'faturas');
    document.getElementById('filtros-mes-inicio').classList.toggle('hidden', aba !== 'projecao');
    document.getElementById('filtros-ano-inicio').classList.toggle('hidden', aba !== 'projecao');
    document.getElementById('filtros-meses').classList.toggle('hidden', aba !== 'projecao');
    if (aba === 'projecao') loadProjecao();
    if (aba === 'faturas') loadFaturas();
  }
  abaFaturasBtn.addEventListener('click', () => trocarAba('faturas'));
  abaProjecaoBtn.addEventListener('click', () => trocarAba('projecao'));

  async function loadCartoes() {
    const cartoes = await window.api.cartoes.list();
    const select = document.getElementById('f-cartao');
    if (!select) return cartoes;
    select.innerHTML = cartoes.map((c) => `<option value="${c.id}">${c.nome}</option>`).join('');
    if (!state.cartaoId && cartoes.length > 0) state.cartaoId = cartoes[0].id;
    select.value = state.cartaoId;
    return cartoes;
  }

  async function loadFaturas() {
    if (!state.cartaoId) {
      const tbody = document.getElementById('faturas-tbody');
      if (!tbody) return;
      tbody.innerHTML = '';
      document.getElementById('faturas-empty').classList.remove('hidden');
      return;
    }
    const faturas = await window.api.projecao.faturasPorCartao(state.cartaoId);
    const tbody = document.getElementById('faturas-tbody');
    if (!tbody) return;
    tbody.innerHTML = faturas.map((f) => faturaRowHtml(f, today)).join('');
    document.getElementById('faturas-empty').classList.toggle('hidden', faturas.length > 0);
  }

  async function loadProjecao() {
    const dados = await window.api.projecao.projetar({
      mesInicio: state.mesInicio,
      anoInicio: state.anoInicio,
      meses: state.meses,
    });
    if (!document.getElementById('projecao-tbody')) return;

    document.getElementById('projecao-tbody').innerHTML = dados.map(projecaoRowHtml).join('');

    destroyCharts();
    charts.projecao = new Chart(document.getElementById('chart-projecao'), {
      data: {
        labels: dados.map((p) => `${MESES[p.mes - 1]}/${String(p.ano).slice(2)}`),
        datasets: [
          {
            type: 'bar',
            label: 'Receitas',
            data: dados.map((p) => p.receitas_total + p.reembolsos_a_receber),
            backgroundColor: '#4fd1a5',
            borderRadius: 6,
            maxBarThickness: 34,
            order: 2,
          },
          {
            type: 'bar',
            label: 'Despesas',
            data: dados.map((p) => p.despesas_total),
            backgroundColor: '#f76c6c',
            borderRadius: 6,
            maxBarThickness: 34,
            order: 2,
          },
          {
            type: 'line',
            label: 'Saldo acumulado',
            data: dados.map((p) => p.saldo_acumulado),
            borderColor: '#f7c948',
            backgroundColor: '#f7c948',
            pointRadius: 3,
            pointBackgroundColor: '#f7c948',
            borderWidth: 3,
            tension: 0.35,
            yAxisID: 'y1',
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: true, labels: { color: '#9895b5', boxWidth: 12 } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#9895b5' } },
          y: { grid: { color: GRID_COLOR }, border: { display: false }, ticks: { color: '#9895b5' } },
          y1: {
            position: 'right',
            grid: { display: false },
            border: { display: false },
            ticks: { color: '#9895b5' },
          },
        },
      },
    });
  }

  document.getElementById('f-cartao').addEventListener('change', (e) => {
    state.cartaoId = Number(e.target.value);
    loadFaturas();
  });
  mesInicioSelect.addEventListener('change', (e) => { state.mesInicio = Number(e.target.value); loadProjecao(); });
  document.getElementById('f-ano-inicio').addEventListener('change', (e) => { state.anoInicio = Number(e.target.value); loadProjecao(); });
  document.getElementById('f-meses').addEventListener('change', (e) => { state.meses = Number(e.target.value); loadProjecao(); });

  loadCartoes().then(() => trocarAba(state.aba));
}
