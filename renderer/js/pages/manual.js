import { MANUAL_GRUPOS, MANUAL_SECOES } from '../manual-content.js';

function stripAccents(str) {
  return str.normalize('NFD').replace(new RegExp('[\\u0300-\\u036f]', 'g'), '');
}

function normalize(str) {
  return stripAccents(String(str || '').toLowerCase());
}

function stripHtml(html) {
  return html.replace(/<[^>]+>/g, ' ');
}

function matches(secao, termo) {
  if (!termo) return true;
  const alvo = normalize(`${secao.titulo} ${secao.palavrasChave.join(' ')} ${stripHtml(secao.conteudoHtml)}`);
  return alvo.includes(termo);
}

function navItemHtml(secao, ativo) {
  return `
    <button class="manual-nav-item ${ativo ? 'active' : ''}" data-id="${secao.id}">
      ${secao.titulo}
    </button>
  `;
}

export function renderManual(container, { initialState, onMount } = {}) {
  const state = { termo: '', secaoId: MANUAL_SECOES[0].id, ...initialState };
  onMount?.(state);

  container.innerHTML = `
    <div class="field" style="max-width:420px;margin-bottom:18px;">
      <label>Pesquisar no manual</label>
      <input id="manual-search" type="text" placeholder="Ex: fatura, parcela, senha, saldo..." value="${state.termo}" />
    </div>
    <div class="manual-layout">
      <div class="card manual-nav" id="manual-nav"></div>
      <div class="card manual-content" id="manual-content"></div>
    </div>
  `;

  function renderNav() {
    const termo = normalize(state.termo);
    const nav = document.getElementById('manual-nav');
    const visiveis = MANUAL_SECOES.filter((s) => matches(s, termo));

    if (visiveis.length === 0) {
      nav.innerHTML = '<p class="text-muted" style="font-size:12.5px;padding:4px;">Nenhum resultado.</p>';
      return;
    }

    if (termo && !visiveis.some((s) => s.id === state.secaoId)) {
      state.secaoId = visiveis[0].id;
    }

    nav.innerHTML = MANUAL_GRUPOS.map((grupo) => {
      const doGrupo = visiveis.filter((s) => s.grupo === grupo);
      if (doGrupo.length === 0) return '';
      return `
        <div class="manual-grupo-titulo">${grupo}</div>
        ${doGrupo.map((s) => navItemHtml(s, s.id === state.secaoId)).join('')}
      `;
    }).join('');
  }

  function renderContent() {
    const secao = MANUAL_SECOES.find((s) => s.id === state.secaoId) || MANUAL_SECOES[0];
    document.getElementById('manual-content').innerHTML = `
      <h3>${secao.titulo}</h3>
      <div class="manual-body">${secao.conteudoHtml}</div>
    `;
  }

  function render() {
    renderNav();
    renderContent();
  }

  document.getElementById('manual-search').addEventListener('input', (e) => {
    state.termo = e.target.value;
    render();
  });

  document.getElementById('manual-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('.manual-nav-item');
    if (!btn) return;
    state.secaoId = btn.dataset.id;
    render();
  });

  render();
}
