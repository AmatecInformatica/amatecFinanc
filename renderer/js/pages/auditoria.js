import { openModal, closeModal, formatDateTime } from '../ui.js';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const TABELAS = [
  { value: '', label: 'Todas as tabelas' },
  { value: 'envolvidos', label: 'Envolvidos' },
  { value: 'cartoes', label: 'Cartões' },
  { value: 'origens', label: 'Origens' },
  { value: 'bancos', label: 'Bancos' },
  { value: 'custos_fixos', label: 'Custos fixos' },
  { value: 'lancamentos', label: 'Lançamentos' },
  { value: 'lancamento_parcelas', label: 'Parcelas' },
  { value: 'receitas', label: 'Receitas' },
  { value: 'faturas', label: 'Faturas' },
];

const ACAO_BADGE = {
  create: '<span class="badge badge-success">Criação</span>',
  update: '<span class="badge badge-warning">Alteração</span>',
  delete: '<span class="badge badge-danger">Exclusão</span>',
};

const IGNORED_KEYS = new Set(['id', 'criado_em']);

function isIgnoredKey(key) {
  return IGNORED_KEYS.has(key) || key.endsWith('_nome') || key.endsWith('_hash');
}

function formatValue(v) {
  if (v === null || v === undefined || v === '') return '<span class="text-muted">—</span>';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function diffFields(antes, depois) {
  const keys = new Set([
    ...Object.keys(antes || {}),
    ...Object.keys(depois || {}),
  ]);
  const rows = [];
  for (const key of keys) {
    if (isIgnoredKey(key)) continue;
    const de = antes ? antes[key] : undefined;
    const para = depois ? depois[key] : undefined;
    if (JSON.stringify(de) === JSON.stringify(para)) continue;
    rows.push({ campo: key, de, para });
  }
  return rows;
}

function detalhesModalHtml(log) {
  const rows = diffFields(log.dados_anteriores, log.dados_novos);
  const titulo = log.acao === 'create' ? 'Valores criados' : log.acao === 'delete' ? 'Valores excluídos' : 'Campos alterados';

  return `
    <div class="modal-header"><h3>${titulo}</h3></div>
    <p class="text-muted" style="font-size:12.5px;margin-bottom:14px;">
      ${log.envolvido_nome || 'Sistema'} — ${TABELAS.find((t) => t.value === log.tabela)?.label || log.tabela} #${log.registro_id} — ${formatDateTime(log.criado_em)}
    </p>
    ${rows.length === 0 ? '<p class="text-muted">Nenhum campo com alteração de valor.</p>' : `
    <div class="table-scroll">
      <table class="data-table">
        <thead><tr><th>Campo</th><th>De</th><th>Para</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr>
              <td>${r.campo}</td>
              <td>${formatValue(r.de)}</td>
              <td>${formatValue(r.para)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>`}
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" id="detalhes-close">Fechar</button>
    </div>
  `;
}

function rowHtml(log) {
  return `
    <tr data-id="${log.id}">
      <td>${formatDateTime(log.criado_em)}</td>
      <td>${log.envolvido_nome || '<span class="text-muted">Sistema</span>'}</td>
      <td>${ACAO_BADGE[log.acao] || log.acao}</td>
      <td>${TABELAS.find((t) => t.value === log.tabela)?.label || log.tabela}</td>
      <td>#${log.registro_id}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="ver">Ver alterações</button>
      </td>
    </tr>
  `;
}

export function renderAuditoria(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = { tabela: '', envolvido_id: '', mes: today.getMonth() + 1, ano: today.getFullYear(), ...initialState };
  onMount?.(state);
  let lastLogs = [];

  container.innerHTML = `
    <div class="filters-bar">
      <div class="field">
        <label>Tabela</label>
        <select id="f-tabela">
          ${TABELAS.map((t) => `<option value="${t.value}" ${state.tabela === t.value ? 'selected' : ''}>${t.label}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Envolvido</label>
        <select id="f-envolvido"><option value="">Todos</option></select>
      </div>
      <div class="field field-sm">
        <label>Mês</label>
        <select id="f-mes"></select>
      </div>
      <div class="field field-xs">
        <label>Ano</label>
        <input id="f-ano" type="number" value="${state.ano}" />
      </div>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Tabela</th><th>Registro</th><th></th></tr></thead>
        <tbody id="auditoria-tbody"></tbody>
      </table>
      <div id="auditoria-empty" class="empty-state hidden">Nenhum registro de auditoria no período/filtro selecionado.</div>
    </div>
  `;

  const mesSelect = document.getElementById('f-mes');
  mesSelect.innerHTML = '<option value="">Todo o ano</option>' + MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesSelect.value = String(state.mes || '');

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
    const filters = {
      tabela: state.tabela || undefined,
      envolvido_id: state.envolvido_id || undefined,
      mes: state.mes || undefined,
      ano: state.mes ? state.ano : undefined,
    };
    const logs = await window.api.auditoria.list(filters);
    lastLogs = logs;
    const tbody = document.getElementById('auditoria-tbody');
    if (!tbody) return;
    tbody.innerHTML = logs.map(rowHtml).join('');
    document.getElementById('auditoria-empty').classList.toggle('hidden', logs.length > 0);
  }

  document.getElementById('f-tabela').addEventListener('change', (e) => { state.tabela = e.target.value; load(); });
  document.getElementById('f-envolvido').addEventListener('change', (e) => { state.envolvido_id = e.target.value; load(); });
  mesSelect.addEventListener('change', (e) => { state.mes = e.target.value ? Number(e.target.value) : ''; load(); });
  document.getElementById('f-ano').addEventListener('change', (e) => { state.ano = Number(e.target.value); load(); });

  document.getElementById('auditoria-tbody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="ver"]');
    if (!btn) return;
    const id = Number(btn.closest('tr').dataset.id);
    const log = lastLogs.find((l) => l.id === id);
    const overlay = openModal(detalhesModalHtml(log), { wide: true });
    overlay.querySelector('#detalhes-close').addEventListener('click', closeModal);
  });

  loadEnvolvidos().then(load);
}
