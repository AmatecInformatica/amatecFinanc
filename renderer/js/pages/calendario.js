import { toast, formatCurrency } from '../ui.js';

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function renderCalendario(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = { mes: today.getMonth() + 1, ano: today.getFullYear(), ...initialState };
  onMount?.(state);

  container.innerHTML = `
    <div class="toolbar">
      <div class="filters-bar">
        <button class="btn btn-secondary" id="cal-prev">‹ Anterior</button>
        <h3 id="cal-label" style="min-width:160px;text-align:center;"></h3>
        <button class="btn btn-secondary" id="cal-next">Próximo ›</button>
      </div>
    </div>
    <div class="card">
      <div id="cal-grid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;"></div>
    </div>
  `;

  const grid = document.getElementById('cal-grid');
  const label = document.getElementById('cal-label');

  async function load() {
    label.textContent = new Date(state.ano, state.mes - 1, 1).toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });

    const faturas = await window.api.faturas.calendario({ mes: state.mes, ano: state.ano });
    const porDia = {};
    for (const f of faturas) {
      const dia = Number(String(f.data_vencimento).split('T')[0].split('-')[2]);
      if (!porDia[dia]) porDia[dia] = [];
      porDia[dia].push(f);
    }

    const firstWeekday = new Date(state.ano, state.mes - 1, 1).getDay();
    const daysInMonth = new Date(state.ano, state.mes, 0).getDate();

    let html = DIAS_SEMANA.map((d) => `<div class="text-muted" style="font-size:12px;font-weight:600;text-align:center;">${d}</div>`).join('');
    for (let i = 0; i < firstWeekday; i++) html += '<div></div>';

    for (let dia = 1; dia <= daysInMonth; dia++) {
      const faturasDoDia = porDia[dia] || [];
      const badges = faturasDoDia.map((f) => {
        const semLancamento = f.id === null || Number(f.valor_total) === 0;
        const corTexto = semLancamento ? 'var(--color-text-muted)' : f.cartao_cor;
        const corFundo = semLancamento ? 'var(--color-surface-alt)' : `${f.cartao_cor}26`;
        const marcaPaga = !semLancamento && f.status === 'paga' ? '✓ ' : '';
        return `
        <button class="badge"
          data-fatura-id="${f.id ?? ''}" data-status="${f.status}"
          style="display:block;width:100%;margin-top:4px;border:none;text-align:left;
            color:${corTexto};background:${corFundo};
            ${semLancamento ? 'cursor:default;opacity:0.7;' : 'cursor:pointer;font-weight:700;'}"
          title="${f.cartao_nome} — ${formatCurrency(f.valor_total)}${semLancamento ? ' (sem lançamentos neste mês)' : f.status === 'paga' ? ' (paga)' : ' (em aberto)'}">
          ${marcaPaga}${f.cartao_nome}
        </button>
      `;
      }).join('');

      html += `
        <div class="card" style="padding:8px;min-height:88px;">
          <div style="font-size:12.5px;font-weight:600;">${dia}</div>
          ${badges}
        </div>
      `;
    }

    grid.innerHTML = html;

    grid.querySelectorAll('button[data-fatura-id]').forEach((btn) => {
      if (!btn.dataset.faturaId) return;
      btn.addEventListener('click', async () => {
        const id = Number(btn.dataset.faturaId);
        const isPaga = btn.dataset.status === 'paga';
        if (isPaga) {
          await window.api.faturas.marcarAberta(id);
          toast('Fatura marcada como em aberto.', 'success');
        } else {
          await window.api.faturas.marcarPaga(id);
          toast('Fatura marcada como paga.', 'success');
        }
        load();
      });
    });
  }

  document.getElementById('cal-prev').addEventListener('click', () => {
    state.mes -= 1;
    if (state.mes < 1) { state.mes = 12; state.ano -= 1; }
    load();
  });
  document.getElementById('cal-next').addEventListener('click', () => {
    state.mes += 1;
    if (state.mes > 12) { state.mes = 1; state.ano += 1; }
    load();
  });

  load();
}
