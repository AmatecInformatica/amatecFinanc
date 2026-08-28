import { initLogin } from './pages/login.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderCartoes } from './pages/cartoes.js';
import { renderBancos } from './pages/bancos.js';
import { renderEnvolvidos } from './pages/envolvidos.js';
import { renderOrigens } from './pages/origens.js';
import { renderLancamentos } from './pages/lancamentos.js';
import { renderReceitas } from './pages/receitas.js';
import { renderCalendario } from './pages/calendario.js';
import { renderRelatorios } from './pages/relatorios.js';
import { renderProjecao } from './pages/projecao.js';
import { renderReembolsos } from './pages/reembolsos.js';
import { renderAuditoria } from './pages/auditoria.js';
import { renderManual } from './pages/manual.js';

const VIEWS = {
  dashboard: { title: 'Dashboard', render: renderDashboard },
  lancamentos: { title: 'Lançamentos', render: renderLancamentos },
  receitas: { title: 'Receitas', render: renderReceitas },
  calendario: { title: 'Calendário', render: renderCalendario },
  relatorios: { title: 'Relatórios', render: renderRelatorios },
  projecao: { title: 'Projeção', render: renderProjecao },
  reembolsos: { title: 'Reembolsos', render: renderReembolsos },
  cartoes: { title: 'Cartões', render: renderCartoes },
  bancos: { title: 'Bancos', render: renderBancos },
  envolvidos: { title: 'Envolvidos', render: renderEnvolvidos, adminOnly: true },
  origens: { title: 'Origens', render: renderOrigens },
  auditoria: { title: 'Auditoria', render: renderAuditoria, adminOnly: true },
  manual: { title: 'Manual', render: renderManual },
};

let currentUser = null;
let tabs = [];
let activeTabId = null;
let nextTabId = 1;

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function showApp(user) {
  currentUser = user;
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  document.getElementById('user-name').textContent = user.nome;
  const avatar = document.getElementById('user-avatar');
  avatar.textContent = initials(user.nome);
  avatar.style.background = user.corIdentificacao || '#4F8EF7';
  document.querySelectorAll('.nav-item[data-admin-only]').forEach((btn) => {
    btn.classList.toggle('hidden', !user.isAdmin);
  });

  tabs = [];
  nextTabId = 1;
  const firstTab = createTab('dashboard');
  activateTab(firstTab.id);
}

function showLogin() {
  currentUser = null;
  tabs = [];
  activeTabId = null;
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('hidden');
}

function createTab(viewKey) {
  const tab = { id: nextTabId++, viewKey, filters: null };
  tabs.push(tab);
  return tab;
}

function renderTabBar() {
  const bar = document.getElementById('tabbar');
  const chips = tabs.map((t) => {
    const view = VIEWS[t.viewKey];
    return `
      <div class="tab-chip ${t.id === activeTabId ? 'active' : ''}" data-tab-id="${t.id}">
        <span class="tab-title">${view?.title || t.viewKey}</span>
        ${tabs.length > 1 ? `<span class="tab-close" data-close-tab="${t.id}" title="Fechar aba">✕</span>` : ''}
      </div>
    `;
  }).join('');
  bar.innerHTML = `${chips}<button type="button" class="tab-add-btn" id="tab-add" title="Nova aba">+</button>`;
}

function renderActiveTabContent() {
  const tab = tabs.find((t) => t.id === activeTabId);
  if (!tab) return;
  const view = VIEWS[tab.viewKey];
  if (!view) return;

  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === tab.viewKey);
  });
  document.getElementById('page-title').textContent = view.title;

  const container = document.getElementById('main-content');
  container.innerHTML = '';
  view.render(container, {
    currentUser,
    initialState: tab.filters,
    onMount: (liveState) => { tab.filters = liveState; },
  });
}

function activateTab(tabId) {
  if (tabId === activeTabId) return;
  activeTabId = tabId;
  renderTabBar();
  renderActiveTabContent();
}

function navigateActiveTab(viewKey) {
  const view = VIEWS[viewKey];
  if (!view) return;
  if (view.adminOnly && !currentUser?.isAdmin) return;

  const tab = tabs.find((t) => t.id === activeTabId);
  if (!tab || tab.viewKey === viewKey) return;
  tab.viewKey = viewKey;
  tab.filters = null;
  renderTabBar();
  renderActiveTabContent();
}

function addTab() {
  const tab = createTab('dashboard');
  activeTabId = tab.id;
  renderTabBar();
  renderActiveTabContent();
}

function closeTab(tabId) {
  const idx = tabs.findIndex((t) => t.id === tabId);
  if (idx === -1 || tabs.length <= 1) return;
  tabs.splice(idx, 1);
  if (activeTabId === tabId) {
    const next = tabs[idx] || tabs[idx - 1] || tabs[0];
    activeTabId = next.id;
    renderTabBar();
    renderActiveTabContent();
  } else {
    renderTabBar();
  }
}

document.getElementById('nav-menu').addEventListener('click', (e) => {
  const btn = e.target.closest('.nav-item[data-view]');
  if (!btn) return;
  navigateActiveTab(btn.dataset.view);
});

document.getElementById('tabbar').addEventListener('click', (e) => {
  const closeBtn = e.target.closest('[data-close-tab]');
  if (closeBtn) {
    e.stopPropagation();
    closeTab(Number(closeBtn.dataset.closeTab));
    return;
  }
  if (e.target.closest('#tab-add')) {
    addTab();
    return;
  }
  const chip = e.target.closest('.tab-chip');
  if (chip) {
    activateTab(Number(chip.dataset.tabId));
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await window.api.auth.logout();
  showLogin();
});

initLogin(showApp);
