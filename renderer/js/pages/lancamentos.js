import { toast, openModal, closeModal, confirmDialog, formatCurrency, formatDate } from '../ui.js';

const FORMAS_LABEL = {
  cartao: 'Cartão',
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  ted: 'TED',
  debito_automatico: 'Débito automático',
};

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function rowHtml(l) {
  const meioDetalhe = l.cartao_nome || l.banco_nome || '-';
  const valorParcela = l.num_parcelas > 1 && l.valor_parcela_unitaria != null
    ? `${l.num_parcelas}x ${formatCurrency(l.valor_parcela_unitaria)}`
    : '-';
  return `
    <tr data-id="${l.id}">
      <td>${l.descricao}</td>
      <td>${l.categoria || '-'}</td>
      <td>${formatCurrency(l.valor_total)}</td>
      <td>${valorParcela}</td>
      <td>${formatDate(l.data_compra)}</td>
      <td>${FORMAS_LABEL[l.forma_pagamento] || l.forma_pagamento} — ${meioDetalhe}</td>
      <td>${l.envolvidos_nomes || '-'}</td>
      <td>${l.parcelas_pagas}/${l.num_parcelas}</td>
      <td class="row-actions">
        <button class="btn-icon" data-action="parcelas">Parcelas</button>
        <button class="btn-icon" data-action="edit">Editar</button>
        <button class="btn-icon" data-action="delete">Excluir</button>
      </td>
    </tr>
  `;
}

function distribuirValor(valorTotal, quantidade) {
  if (quantidade <= 0) return [];
  const base = Math.floor((valorTotal / quantidade) * 100) / 100;
  const partes = [];
  for (let i = 1; i <= quantidade; i++) {
    partes.push(i === quantidade ? Math.round((valorTotal - base * (quantidade - 1)) * 100) / 100 : base);
  }
  return partes;
}

function formHtml({ cartoes, bancos, envolvidos, lancamento }) {
  const isEdit = Boolean(lancamento);
  return `
    <div class="modal-header"><h3>${isEdit ? 'Editar lançamento' : 'Novo lançamento'}</h3></div>
    <form id="lancamento-form">
      <div class="field">
        <label>Descrição</label>
        <input name="descricao" required value="${lancamento?.descricao ?? ''}" />
      </div>
      <div class="field">
        <label>Categoria</label>
        <input name="categoria" placeholder="Ex: Mercado, Lazer, Saúde..." value="${lancamento?.categoria ?? ''}" />
      </div>
      <div class="field">
        <label id="valor-label">Valor total (R$)</label>
        <input name="valor_total" id="valor-total-input" type="number" step="0.01" min="0.01" required value="${lancamento?.valor_total ?? ''}" />
        <div class="hidden" id="modo-valor-toggle" style="display:flex;gap:8px;margin-top:8px;">
          <button type="button" class="btn btn-secondary active" id="modo-valor-total" data-modo="total">Valor total da compra</button>
          <button type="button" class="btn btn-secondary" id="modo-valor-parcela" data-modo="parcela">Valor de cada parcela</button>
        </div>
        <p class="text-muted hidden" id="valor-total-computado" style="font-size:12px;margin-top:6px;"></p>
      </div>
      <div class="field">
        <label>Data da compra</label>
        <input name="data_compra" type="date" required value="${lancamento?.data_compra ? String(lancamento.data_compra).slice(0, 10) : ''}" />
      </div>
      <div class="field">
        <label>Forma de pagamento</label>
        <select name="forma_pagamento" id="forma-select">
          <option value="cartao" ${(!lancamento || lancamento.forma_pagamento === 'cartao') ? 'selected' : ''}>Cartão</option>
          <option value="dinheiro" ${lancamento?.forma_pagamento === 'dinheiro' ? 'selected' : ''}>Dinheiro</option>
          <option value="pix" ${lancamento?.forma_pagamento === 'pix' ? 'selected' : ''}>Pix</option>
          <option value="ted" ${lancamento?.forma_pagamento === 'ted' ? 'selected' : ''}>TED</option>
        </select>
      </div>
      <div class="field" id="cartao-field">
        <label>Cartão</label>
        <select name="cartao_id">
          ${cartoes.map((c) => `<option value="${c.id}" ${lancamento?.cartao_id === c.id ? 'selected' : ''}>${c.nome}</option>`).join('')}
        </select>
      </div>
      <div class="field" id="num-parcelas-field">
        <label>Número de parcelas</label>
        <input name="num_parcelas" id="num-parcelas-input" type="number" min="1" value="${lancamento?.num_parcelas ?? 1}" />
      </div>
      <div class="field" id="fatura-inicial-field">
        <label>Entra na fatura de (1ª parcela)</label>
        <div style="display:flex;gap:8px;">
          <select name="mes_fatura_inicial" id="mes-fatura-input" style="flex:1;">
            ${MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}
          </select>
          <input name="ano_fatura_inicial" id="ano-fatura-input" type="number" style="width:110px;" />
        </div>
        <p class="text-muted" style="font-size:12px;margin-top:4px;">Calculado automaticamente pela data de fechamento do cartão — altere se a compra cair na fatura anterior ou seguinte.</p>
      </div>
      <div class="field hidden" id="banco-field">
        <label>Conta (de onde saiu)</label>
        <select name="banco_id">
          ${bancos.map((b) => `<option value="${b.id}" ${lancamento?.banco_id === b.id ? 'selected' : ''}>${b.nome}</option>`).join('')}
        </select>
      </div>

      <div class="field">
        <label>Divisão do gasto</label>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <button type="button" class="btn btn-secondary ${isEdit ? '' : 'active'}" id="modo-automatico" data-modo="auto">Divisão automática</button>
          <button type="button" class="btn btn-secondary ${isEdit ? 'active' : ''}" id="modo-manual" data-modo="manual">Rateio manual</button>
        </div>
        <div id="participantes-list"></div>
        <p class="text-muted" id="soma-rateio-info" style="font-size:12px;margin-top:6px;"></p>
      </div>

      <p class="error-text" id="lancamento-form-error"></p>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="lancamento-cancel">Cancelar</button>
        <button type="submit" class="btn btn-primary">Salvar</button>
      </div>
    </form>
  `;
}

function participanteRowHtml(env, p) {
  return `
    <div class="card" style="padding:12px 14px;margin-bottom:8px;" data-envolvido-id="${env.id}">
      <div style="display:flex;align-items:center;gap:10px;">
        <input type="checkbox" class="chk-participa" data-id="${env.id}" ${p.selecionado ? 'checked' : ''} style="width:auto;" />
        <span style="flex:1;">${env.nome}</span>
        ${p.selecionado ? `
          <input type="number" class="input-valor" data-id="${env.id}" step="0.01" min="0" value="${p.valor.toFixed(2)}"
            style="width:110px;padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-surface-inset);color:var(--color-text);"
            ${p.modoManual ? '' : 'readonly'} />
        ` : ''}
      </div>
      ${p.selecionado ? `
        <div style="margin-top:8px;padding-left:28px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--color-text-muted);">
            <input type="checkbox" class="chk-reembolso" data-id="${env.id}" ${p.temReembolso ? 'checked' : ''} style="width:auto;" />
            Tem reembolso
          </label>
          ${p.temReembolso ? `
            <input type="number" class="input-reembolso" data-id="${env.id}" step="0.01" min="0" max="${p.valor}" value="${p.valorReembolsavel.toFixed(2)}"
              style="width:110px;padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-surface-inset);color:var(--color-text);" />
          ` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

function parcelasModalHtml(lancamento, parcelas) {
  const rows = parcelas.map((p) => `
    <tr>
      <td>${p.numero_parcela}/${lancamento.num_parcelas}</td>
      <td>${formatCurrency(p.valor_parcela)}</td>
      <td>${String(p.mes_referencia).padStart(2, '0')}/${p.ano_referencia}</td>
      <td>${formatDate(p.data_vencimento)}</td>
      <td>${p.status === 'paga' ? '<span class="badge badge-success">Paga</span>' : '<span class="badge badge-warning">Aberta</span>'}</td>
      <td>
        <button class="btn-icon" data-parcela-id="${p.id}" data-paga="${p.status !== 'paga'}">
          ${p.status === 'paga' ? 'Reabrir' : 'Marcar paga'}
        </button>
      </td>
    </tr>
  `).join('');

  const rateiosHtml = (lancamento.rateios || []).map((r) => `
    <tr>
      <td>${r.envolvido_nome}</td>
      <td>${formatCurrency(r.valor)}</td>
      <td>${r.valor_reembolsavel > 0 ? formatCurrency(r.valor_reembolsavel) : '-'}</td>
    </tr>
  `).join('');

  return `
    <div class="modal-header"><h3>Parcelas — ${lancamento.descricao}</h3></div>
    <div class="table-scroll">
      <table class="data-table">
        <thead><tr><th>Envolvido</th><th>Valor do rateio</th><th>Reembolsável</th></tr></thead>
        <tbody>${rateiosHtml}</tbody>
      </table>
    </div>
    <div class="table-scroll">
      <table class="data-table">
        <thead><tr><th>Nº</th><th>Valor</th><th>Ref.</th><th>Vencimento</th><th>Status</th><th></th></tr></thead>
        <tbody id="parcelas-tbody">${rows}</tbody>
      </table>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary" id="parcelas-close">Fechar</button>
    </div>
  `;
}

export function renderLancamentos(container, { initialState, onMount } = {}) {
  const today = new Date();
  const state = {
    busca: '', envolvido_id: '', mes: '', ano: '', cartao_id: '', forma_pagamento: '', ordenar: 'lancamento_desc',
    ...initialState,
  };
  onMount?.(state);

  container.innerHTML = `
    <div class="filters-bar">
      <div class="field" style="flex:1;min-width:180px;">
        <label>Buscar</label>
        <input id="f-busca" type="text" placeholder="Descrição ou categoria..." value="${state.busca}" />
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
        <input id="f-ano" type="number" placeholder="Todos" value="${state.ano || ''}" />
      </div>
      <div class="field">
        <label>Cartão</label>
        <select id="f-cartao"><option value="">Todos</option></select>
      </div>
      <div class="field field-sm">
        <label>Forma de pagamento</label>
        <select id="f-forma">
          <option value="">Todas</option>
          <option value="cartao">Cartão</option>
          <option value="dinheiro">Dinheiro</option>
          <option value="pix">Pix</option>
          <option value="ted">TED</option>
          <option value="debito_automatico">Débito automático</option>
        </select>
      </div>
      <div class="field field-lg">
        <label>Ordenar por</label>
        <select id="f-ordenar">
          <option value="lancamento_desc">Ordem de lançamento (últimos primeiro)</option>
          <option value="lancamento_asc">Ordem de lançamento (primeiros primeiro)</option>
          <option value="data_desc">Data da compra (mais recente)</option>
          <option value="data_asc">Data da compra (mais antiga)</option>
          <option value="valor_desc">Valor (maior primeiro)</option>
          <option value="valor_asc">Valor (menor primeiro)</option>
          <option value="descricao_asc">Descrição (A-Z)</option>
        </select>
      </div>
      <button class="btn btn-primary" id="btn-novo-lancamento" style="margin-left:auto;">+ Novo lançamento</button>
    </div>
    <div class="card">
      <table class="data-table">
        <thead>
          <tr><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Parcela</th><th>Data</th><th>Forma de pagamento</th><th>Envolvido(s)</th><th>Parcelas</th><th></th></tr>
        </thead>
        <tbody id="lancamentos-tbody"></tbody>
      </table>
      <div id="lancamentos-empty" class="empty-state hidden">Nenhum lançamento encontrado com esses filtros.</div>
    </div>
  `;

  const mesSelect = document.getElementById('f-mes');
  mesSelect.innerHTML = '<option value="">Todos os meses</option>' + MESES.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  mesSelect.value = String(state.mes || '');
  document.getElementById('f-forma').value = state.forma_pagamento;
  document.getElementById('f-ordenar').value = state.ordenar;

  async function loadFiltrosAuxiliares() {
    const [envolvidos, cartoes] = await Promise.all([
      window.api.envolvidos.list(),
      window.api.cartoes.list(),
    ]);
    const envolvidoSelect = document.getElementById('f-envolvido');
    if (!envolvidoSelect) return;
    envolvidoSelect.innerHTML = '<option value="">Todos</option>' + envolvidos
      .map((e) => `<option value="${e.id}">${e.nome}</option>`).join('');
    envolvidoSelect.value = state.envolvido_id;
    const cartaoSelect = document.getElementById('f-cartao');
    cartaoSelect.innerHTML = '<option value="">Todos</option>' + cartoes
      .map((c) => `<option value="${c.id}">${c.nome}</option>`).join('');
    cartaoSelect.value = state.cartao_id;
  }

  async function load() {
    const filtros = {
      busca: state.busca || undefined,
      envolvido_id: state.envolvido_id || undefined,
      mes: state.mes || undefined,
      ano: state.ano || undefined,
      cartao_id: state.cartao_id || undefined,
      forma_pagamento: state.forma_pagamento || undefined,
      ordenar: state.ordenar || undefined,
    };
    const items = await window.api.lancamentos.list(filtros);
    const tbody = document.getElementById('lancamentos-tbody');
    if (!tbody) return;
    tbody.innerHTML = items.map(rowHtml).join('');
    document.getElementById('lancamentos-empty').classList.toggle('hidden', items.length > 0);
  }

  let buscaTimeout;
  document.getElementById('f-busca').addEventListener('input', (e) => {
    clearTimeout(buscaTimeout);
    buscaTimeout = setTimeout(() => { state.busca = e.target.value.trim(); load(); }, 300);
  });
  document.getElementById('f-envolvido').addEventListener('change', (e) => { state.envolvido_id = e.target.value; load(); });
  mesSelect.addEventListener('change', (e) => { state.mes = e.target.value; load(); });
  document.getElementById('f-ano').addEventListener('change', (e) => { state.ano = e.target.value; load(); });
  document.getElementById('f-cartao').addEventListener('change', (e) => { state.cartao_id = e.target.value; load(); });
  document.getElementById('f-forma').addEventListener('change', (e) => { state.forma_pagamento = e.target.value; load(); });
  document.getElementById('f-ordenar').addEventListener('change', (e) => { state.ordenar = e.target.value; load(); });

  async function openForm(lancamentoExistente, parcelaInicialExistente) {
    const isEdit = Boolean(lancamentoExistente);
    const [cartoes, bancos, envolvidos] = await Promise.all([
      window.api.cartoes.list(),
      window.api.bancos.list(),
      window.api.envolvidos.list(),
    ]);

    if (cartoes.length === 0 && bancos.length === 0) {
      toast('Cadastre ao menos um Cartão ou uma Conta (Bancos) antes de lançar.', 'error');
      return;
    }
    const rateiosExistentes = lancamentoExistente?.rateios || [];
    const envolvidosParaForm = envolvidos.filter(
      (e) => e.ativo || rateiosExistentes.some((r) => r.envolvido_id === e.id)
    );
    if (envolvidosParaForm.length === 0) {
      toast('Cadastre ao menos um Envolvido antes de lançar.', 'error');
      return;
    }

    const overlay = openModal(formHtml({ cartoes, bancos, envolvidos: envolvidosParaForm, lancamento: lancamentoExistente }));
    overlay.querySelector('#lancamento-cancel').addEventListener('click', closeModal);

    const state = {
      modoManual: isEdit,
      faturaManual: isEdit,
      modoValor: 'total',
      participantes: new Map(envolvidosParaForm.map((e) => {
        const r = rateiosExistentes.find((x) => x.envolvido_id === e.id);
        return [e.id, r
          ? { selecionado: true, valor: r.valor, modoManual: true, temReembolso: r.valor_reembolsavel > 0, valorReembolsavel: r.valor_reembolsavel }
          : { selecionado: false, valor: 0, modoManual: false, temReembolso: false, valorReembolsavel: 0 }];
      })),
    };

    const mesFaturaInput = overlay.querySelector('#mes-fatura-input');
    const anoFaturaInput = overlay.querySelector('#ano-fatura-input');
    if (isEdit && parcelaInicialExistente) {
      mesFaturaInput.value = String(parcelaInicialExistente.mes_referencia);
      anoFaturaInput.value = String(parcelaInicialExistente.ano_referencia);
    }

    async function atualizarFaturaPadrao() {
      if (state.faturaManual) return;
      const cartaoId = Number(overlay.querySelector('select[name="cartao_id"]').value);
      const dataCompra = overlay.querySelector('input[name="data_compra"]').value;
      if (!cartaoId || !dataCompra) return;
      const padrao = await window.api.lancamentos.faturaPadrao({ cartao_id: cartaoId, data_compra: dataCompra });
      if (padrao && !state.faturaManual) {
        mesFaturaInput.value = String(padrao.mes);
        anoFaturaInput.value = String(padrao.ano);
      }
    }

    [mesFaturaInput, anoFaturaInput].forEach((el) => {
      el.addEventListener('change', () => { state.faturaManual = true; });
    });

    function valorTotalAtual() {
      const raw = Number(overlay.querySelector('#valor-total-input').value) || 0;
      if (state.modoValor === 'parcela') {
        const numParcelas = Number(overlay.querySelector('#num-parcelas-input')?.value) || 1;
        return Math.round(raw * numParcelas * 100) / 100;
      }
      return raw;
    }

    function recalcularAutomatico() {
      const selecionados = [...state.participantes.entries()].filter(([, p]) => p.selecionado);
      const valores = distribuirValor(valorTotalAtual(), selecionados.length);
      selecionados.forEach(([id], i) => {
        const p = state.participantes.get(id);
        p.valor = valores[i] || 0;
        if (p.temReembolso) p.valorReembolsavel = Math.min(p.valorReembolsavel, p.valor);
      });
    }

    function renderParticipantes() {
      const listEl = overlay.querySelector('#participantes-list');
      listEl.innerHTML = envolvidosParaForm
        .map((env) => participanteRowHtml(env, { ...state.participantes.get(env.id), modoManual: state.modoManual }))
        .join('');

      const selecionados = [...state.participantes.values()].filter((p) => p.selecionado);
      const soma = selecionados.reduce((acc, p) => acc + p.valor, 0);
      const total = valorTotalAtual();
      const infoEl = overlay.querySelector('#soma-rateio-info');
      if (selecionados.length === 0) {
        infoEl.textContent = 'Selecione ao menos um envolvido.';
      } else if (state.modoManual) {
        const diff = Math.round((total - soma) * 100) / 100;
        infoEl.textContent = diff === 0
          ? `Soma do rateio: ${formatCurrency(soma)} — confere com o valor total.`
          : `Soma do rateio: ${formatCurrency(soma)} — faltam ${formatCurrency(diff)} para bater com o valor total.`;
        infoEl.style.color = diff === 0 ? 'var(--color-success)' : 'var(--color-danger)';
      } else {
        infoEl.textContent = `Dividido automaticamente entre ${selecionados.length} pessoa(s).`;
        infoEl.style.color = '';
      }
    }

    function atualizarValorComputado() {
      const el = overlay.querySelector('#valor-total-computado');
      if (state.modoValor === 'parcela') {
        el.textContent = `Valor total da compra: ${formatCurrency(valorTotalAtual())}`;
        el.classList.remove('hidden');
      } else {
        el.classList.add('hidden');
      }
    }

    function render() {
      if (!state.modoManual) recalcularAutomatico();
      renderParticipantes();
      atualizarValorComputado();
    }

    overlay.querySelector('#participantes-list').addEventListener('change', (e) => {
      const id = Number(e.target.dataset.id);
      const p = state.participantes.get(id);
      if (e.target.classList.contains('chk-participa')) {
        p.selecionado = e.target.checked;
        if (!p.selecionado) { p.temReembolso = false; p.valorReembolsavel = 0; p.valor = 0; }
      } else if (e.target.classList.contains('input-valor')) {
        p.valor = Number(e.target.value) || 0;
        if (p.valorReembolsavel > p.valor) p.valorReembolsavel = p.valor;
      } else if (e.target.classList.contains('chk-reembolso')) {
        p.temReembolso = e.target.checked;
        p.valorReembolsavel = p.temReembolso ? p.valor : 0;
      } else if (e.target.classList.contains('input-reembolso')) {
        p.valorReembolsavel = Math.min(Number(e.target.value) || 0, p.valor);
      }
      render();
    });

    overlay.querySelector('#modo-automatico').addEventListener('click', () => {
      state.modoManual = false;
      overlay.querySelector('#modo-automatico').classList.add('active');
      overlay.querySelector('#modo-manual').classList.remove('active');
      render();
    });
    overlay.querySelector('#modo-manual').addEventListener('click', () => {
      state.modoManual = true;
      overlay.querySelector('#modo-manual').classList.add('active');
      overlay.querySelector('#modo-automatico').classList.remove('active');
      render();
    });
    overlay.querySelector('#valor-total-input').addEventListener('input', render);
    overlay.querySelector('#num-parcelas-input').addEventListener('input', render);

    overlay.querySelector('#modo-valor-total').addEventListener('click', () => {
      if (state.modoValor === 'total') return;
      const totalAtual = valorTotalAtual();
      state.modoValor = 'total';
      overlay.querySelector('#valor-total-input').value = totalAtual.toFixed(2);
      overlay.querySelector('#valor-label').textContent = 'Valor total (R$)';
      overlay.querySelector('#modo-valor-total').classList.add('active');
      overlay.querySelector('#modo-valor-parcela').classList.remove('active');
      render();
    });
    overlay.querySelector('#modo-valor-parcela').addEventListener('click', () => {
      if (state.modoValor === 'parcela') return;
      const numParcelas = Number(overlay.querySelector('#num-parcelas-input').value) || 1;
      const totalAtual = valorTotalAtual();
      state.modoValor = 'parcela';
      overlay.querySelector('#valor-total-input').value = (totalAtual / numParcelas).toFixed(2);
      overlay.querySelector('#valor-label').textContent = 'Valor de cada parcela (R$)';
      overlay.querySelector('#modo-valor-parcela').classList.add('active');
      overlay.querySelector('#modo-valor-total').classList.remove('active');
      render();
    });

    const formaSelect = overlay.querySelector('#forma-select');
    const cartaoField = overlay.querySelector('#cartao-field');
    const numParcelasField = overlay.querySelector('#num-parcelas-field');
    const bancoField = overlay.querySelector('#banco-field');
    const faturaInicialField = overlay.querySelector('#fatura-inicial-field');
    const modoValorToggle = overlay.querySelector('#modo-valor-toggle');
    if (cartoes.length === 0) formaSelect.value = 'pix';
    const applyForma = () => {
      const isCartao = formaSelect.value === 'cartao';
      cartaoField.classList.toggle('hidden', !isCartao);
      numParcelasField.classList.toggle('hidden', !isCartao);
      bancoField.classList.toggle('hidden', isCartao);
      faturaInicialField.classList.toggle('hidden', !isCartao);
      modoValorToggle.classList.toggle('hidden', !isCartao);
      if (!isCartao && state.modoValor === 'parcela') {
        overlay.querySelector('#modo-valor-total').click();
      }
      if (isCartao) atualizarFaturaPadrao();
    };
    applyForma();
    formaSelect.addEventListener('change', applyForma);
    overlay.querySelector('select[name="cartao_id"]').addEventListener('change', atualizarFaturaPadrao);
    overlay.querySelector('input[name="data_compra"]').addEventListener('change', atualizarFaturaPadrao);

    render();

    overlay.querySelector('#lancamento-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const formaPagamento = fd.get('forma_pagamento');
      const isCartao = formaPagamento === 'cartao';
      const valorTotal = valorTotalAtual();

      const selecionados = [...state.participantes.entries()].filter(([, p]) => p.selecionado);
      const errorEl = document.getElementById('lancamento-form-error');
      if (selecionados.length === 0) {
        errorEl.textContent = 'Selecione ao menos um envolvido pra dividir o gasto.';
        return;
      }
      const somaRateio = selecionados.reduce((acc, [, p]) => acc + p.valor, 0);
      if (Math.abs(somaRateio - valorTotal) > 0.01) {
        errorEl.textContent = 'A soma do rateio precisa bater com o valor total.';
        return;
      }

      const payload = {
        descricao: fd.get('descricao')?.toString().trim(),
        categoria: fd.get('categoria')?.toString().trim() || null,
        valor_total: valorTotal,
        data_compra: fd.get('data_compra'),
        forma_pagamento: formaPagamento,
        num_parcelas: isCartao ? Number(fd.get('num_parcelas')) : 1,
        cartao_id: isCartao ? Number(fd.get('cartao_id')) : null,
        banco_id: isCartao ? null : Number(fd.get('banco_id')),
        mes_fatura_inicial: isCartao ? Number(fd.get('mes_fatura_inicial')) : null,
        ano_fatura_inicial: isCartao ? Number(fd.get('ano_fatura_inicial')) : null,
        rateios: selecionados.map(([id, p]) => ({
          envolvido_id: id,
          valor: p.valor,
          valor_reembolsavel: p.temReembolso ? p.valorReembolsavel : 0,
        })),
      };

      try {
        if (isEdit) {
          await window.api.lancamentos.update({ id: lancamentoExistente.id, ...payload });
          toast('Lançamento atualizado.', 'success');
        } else {
          await window.api.lancamentos.create(payload);
          toast('Lançamento criado.', 'success');
        }
        closeModal();
        load();
      } catch (err) {
        errorEl.textContent = err?.message?.includes('LANCAMENTO_COM_PAGAMENTO')
          ? 'Não é possível editar: já há parcela paga ou reembolso recebido neste lançamento. Exclua e lance novamente se precisar corrigir.'
          : 'Erro ao salvar o lançamento.';
      }
    });
  }

  document.getElementById('btn-novo-lancamento').addEventListener('click', () => openForm());

  document.getElementById('lancamentos-tbody').addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const tr = btn.closest('tr');
    const id = Number(tr.dataset.id);

    if (btn.dataset.action === 'edit') {
      const parcelas = await window.api.lancamentos.parcelas(id);
      if (parcelas.some((p) => p.status === 'paga')) {
        toast('Não é possível editar: já há parcela paga neste lançamento. Exclua e lance novamente se precisar corrigir.', 'error');
        return;
      }
      const lancamento = await window.api.lancamentos.detalhe(id);
      const primeiraParcela = parcelas.find((p) => p.numero_parcela === 1);
      openForm(lancamento, primeiraParcela);
    } else if (btn.dataset.action === 'parcelas') {
      const lancamento = await window.api.lancamentos.detalhe(id);
      const parcelas = await window.api.lancamentos.parcelas(id);
      const overlay = openModal(parcelasModalHtml(lancamento, parcelas), { wide: true });
      overlay.querySelector('#parcelas-close').addEventListener('click', closeModal);
      overlay.querySelector('#parcelas-tbody').addEventListener('click', async (ev) => {
        const pbtn = ev.target.closest('button[data-parcela-id]');
        if (!pbtn) return;
        await window.api.lancamentos.marcarParcela({
          parcelaId: Number(pbtn.dataset.parcelaId),
          paga: pbtn.dataset.paga === 'true',
        });
        closeModal();
        load();
      });
    } else if (btn.dataset.action === 'delete') {
      const confirmed = await confirmDialog('Excluir este lançamento e todas as parcelas geradas?');
      if (!confirmed) return;
      await window.api.lancamentos.remove(id);
      toast('Lançamento excluído.', 'success');
      load();
    }
  });

  loadFiltrosAuxiliares().then(load);
}
