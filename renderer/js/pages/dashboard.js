import { formatCurrency } from '../ui.js';

const charts = {};

function destroyCharts() {
  Object.values(charts).forEach((c) => c?.destroy());
}

let defaultsApplied = false;
function applyChartDefaults() {
  if (defaultsApplied || typeof Chart === 'undefined') return;
  Chart.defaults.color = '#9895b5';
  Chart.defaults.font.family = "'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.plugins.tooltip.backgroundColor = '#2d2a4a';
  Chart.defaults.plugins.tooltip.titleColor = '#f5f4fb';
  Chart.defaults.plugins.tooltip.bodyColor = '#f5f4fb';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,0.08)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  Chart.defaults.plugins.tooltip.displayColors = false;
  defaultsApplied = true;
}

const GRID_COLOR = 'rgba(255,255,255,0.06)';
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const ICONS = {
  wallet: '<path d="M2.5 6.5A1.5 1.5 0 0 1 4 5h11a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 15 15H4a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M13 10.2h2.5"/>',
  check: '<circle cx="10" cy="10" r="7.2"/><path d="M7 10.2l2 2 4-4.4"/>',
  clock: '<circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.3l3 1.8"/>',
  bank: '<path d="M2.5 8 10 3l7.5 5"/><path d="M3.5 8h13v7h-13z"/><path d="M2.5 17h15"/>',
};

function iconBadge(name, variant) {
  return `<div class="icon-badge ${variant || ''}"><svg viewBox="0 0 20 20" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg></div>`;
}

function makeGradient(ctx, chartArea, colorFrom, colorTo) {
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  gradient.addColorStop(0, colorFrom);
  gradient.addColorStop(1, colorTo);
  return gradient;
}

export function renderDashboard(container, { initialState, onMount } = {}) {
  applyChartDefaults();
  const today = new Date();
  const state = { periodo: 'mensal', mes: today.getMonth() + 1, ano: today.getFullYear(), envolvido_id: '', ...initialState };
  onMount?.(state);

  container.innerHTML = `
    <div class="filters-bar">
      <div class="field field-sm">
        <label>Período</label>
        <select id="f-periodo">
          <option value="mensal">Mensal</option>
          <option value="semestral">Semestral</option>
          <option value="anual">Anual</option>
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
        <select id="f-envolvido"><option value="">Todos</option></select>
      </div>
    </div>

    <div class="stat-grid">
      <div class="card stat-card">${iconBadge('wallet')}<div class="label">Total no período</div><div class="value" id="stat-total">-</div></div>
      <div class="card stat-card">${iconBadge('check', 'success')}<div class="label">Pago</div><div class="value" id="stat-pago" style="color:var(--color-success);">-</div></div>
      <div class="card stat-card">${iconBadge('clock')}<div class="label">Em aberto</div><div class="value" id="stat-aberto" style="color:var(--color-warning);">-</div></div>
      <div class="card stat-card">${iconBadge('bank', 'blue')}<div class="label">Saldo total em contas</div><div class="value" id="stat-saldo">-</div></div>
    </div>

    <div class="stat-grid" style="grid-template-columns: 2fr 1fr;">
      <div class="card chart-card">
        <h4>Evolução de gastos</h4>
        <canvas id="chart-evolucao"></canvas>
      </div>
      <div class="card ring-card">
        <h4 style="align-self:flex-start;">Participação por envolvido</h4>
        <div class="ring-wrap">
          <canvas id="chart-envolvido"></canvas>
          <div class="ring-center">
            <div class="ring-value" id="ring-total">-</div>
            <div class="ring-label">total</div>
          </div>
        </div>
        <div class="legend-list" id="envolvido-legend"></div>
      </div>
    </div>

    <div class="card chart-card">
      <h4>Gastos por cartão</h4>
      <canvas id="chart-cartao"></canvas>
    </div>
  `;

  document.getElementById('f-periodo').value = state.periodo;
  const mesSelect = document.getElementById('f-mes');
  mesSelect.innerHTML = MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesSelect.value = String(state.mes);

  async function loadEnvolvidos() {
    const envolvidos = await window.api.envolvidos.list();
    const select = document.getElementById('f-envolvido');
    if (!select) return;
    select.innerHTML = '<option value="">Todos</option>' + envolvidos
      .map((e) => `<option value="${e.id}">${e.nome}</option>`)
      .join('');
    select.value = state.envolvido_id;
  }

  async function load() {
    const [resumo, saldoTotal] = await Promise.all([
      window.api.dashboard.resumo(state),
      window.api.bancos.saldoTotal(),
    ]);
    if (!document.getElementById('stat-total')) return;

    document.getElementById('stat-total').textContent = formatCurrency(resumo.total);
    document.getElementById('stat-pago').textContent = formatCurrency(resumo.totalPago);
    document.getElementById('stat-aberto').textContent = formatCurrency(resumo.totalAberto);
    const saldoEl = document.getElementById('stat-saldo');
    saldoEl.textContent = formatCurrency(saldoTotal);
    saldoEl.style.color = saldoTotal < 0 ? 'var(--color-danger)' : 'var(--color-success)';

    destroyCharts();

    charts.evolucao = new Chart(document.getElementById('chart-evolucao'), {
      type: 'line',
      data: {
        labels: resumo.evolucao.map((e) => `${MESES[e.mes - 1]}/${String(e.ano).slice(2)}`),
        datasets: [{
          label: 'Gastos',
          data: resumo.evolucao.map((e) => e.total),
          borderColor: '#f7c948',
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            if (!chartArea) return 'transparent';
            return makeGradient(ctx, chartArea, 'rgba(247,201,72,0.28)', 'rgba(247,201,72,0)');
          },
          pointRadius: 0,
          pointHoverRadius: 5,
          pointBackgroundColor: '#f7c948',
          pointHoverBorderColor: '#26213f',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#9895b5' } },
          y: { grid: { color: GRID_COLOR }, border: { display: false }, ticks: { color: '#9895b5' } },
        },
      },
    });

    const totalEnvolvidos = resumo.porEnvolvido.reduce((acc, e) => acc + e.total, 0);
    document.getElementById('ring-total').textContent = formatCurrency(totalEnvolvidos).replace('R$', '').trim();

    charts.envolvido = new Chart(document.getElementById('chart-envolvido'), {
      type: 'doughnut',
      data: {
        labels: resumo.porEnvolvido.map((e) => e.nome),
        datasets: [{
          data: resumo.porEnvolvido.map((e) => e.total),
          backgroundColor: resumo.porEnvolvido.map((e) => e.cor_identificacao),
          borderColor: '#2d2a4a',
          borderWidth: 3,
          hoverOffset: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 1,
        cutout: '74%',
        plugins: { legend: { display: false } },
      },
    });

    const legendEl = document.getElementById('envolvido-legend');
    legendEl.innerHTML = resumo.porEnvolvido.length === 0
      ? '<p class="text-muted" style="font-size:12.5px;">Sem dados no período.</p>'
      : resumo.porEnvolvido.map((e) => `
        <div class="legend-row">
          <span class="legend-dot" style="background:${e.cor_identificacao};"></span>
          <span class="legend-name">${e.nome}</span>
          <span class="legend-value">${formatCurrency(e.total)}</span>
        </div>
      `).join('');

    charts.cartao = new Chart(document.getElementById('chart-cartao'), {
      type: 'bar',
      data: {
        labels: resumo.porCartao.map((c) => c.nome),
        datasets: [{
          label: 'Gasto no período',
          data: resumo.porCartao.map((c) => c.total),
          backgroundColor: resumo.porCartao.map((c) => c.cor),
          borderRadius: 8,
          maxBarThickness: 46,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#9895b5' } },
          y: { grid: { color: GRID_COLOR }, border: { display: false }, ticks: { color: '#9895b5' } },
        },
      },
    });
  }

  document.getElementById('f-periodo').addEventListener('change', (e) => { state.periodo = e.target.value; load(); });
  mesSelect.addEventListener('change', (e) => { state.mes = Number(e.target.value); load(); });
  document.getElementById('f-ano').addEventListener('change', (e) => { state.ano = Number(e.target.value); load(); });
  document.getElementById('f-envolvido').addEventListener('change', (e) => {
    state.envolvido_id = e.target.value ? Number(e.target.value) : '';
    load();
  });

  loadEnvolvidos().then(load);
}
