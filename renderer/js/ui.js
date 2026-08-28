// Usado depois de um `await` dentro de load()/renderX(), quando a tela pode
// já ter sido trocada (o usuário navegou pra outra view) — sem isso, o
// `document.getElementById(id).textContent = ...` direto quebra com
// "Cannot set properties of null" porque o elemento já não existe mais.
export function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

export function setHTML(id, value) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = value;
}

export function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

export function formatCurrency(value) {
  const n = Number(value || 0);
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatDate(value) {
  if (!value) return '';
  const [y, m, d] = String(value).split('T')[0].split('-');
  return `${d}/${m}/${y}`;
}

export function formatDateTime(value) {
  if (!value) return '';
  const [datePart, timePart] = String(value).replace('T', ' ').split(' ');
  const [y, m, d] = datePart.split('-');
  const hora = (timePart || '').slice(0, 5);
  return `${d}/${m}/${y} ${hora}`;
}

export function openModal(innerHtml, { wide = false } = {}) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal-overlay';
  overlay.innerHTML = `<div class="modal${wide ? ' modal-wide' : ''}">${innerHtml}</div>`;
  // Clicar fora do modal não fecha mais — evita perder o que já foi
  // digitado num clique sem querer. Fechar é só pelos botões (Cancelar/Fechar).
  document.body.appendChild(overlay);
  return overlay;
}

export function closeModal() {
  const existing = document.getElementById('active-modal-overlay');
  if (existing) existing.remove();
}

export function confirmDialog(message) {
  return new Promise((resolve) => {
    const overlay = openModal(`
      <div class="modal-header"><h3>Confirmar</h3></div>
      <p>${message}</p>
      <div class="modal-actions">
        <button class="btn btn-secondary" id="confirm-cancel">Cancelar</button>
        <button class="btn btn-danger" id="confirm-ok">Confirmar</button>
      </div>
    `);
    overlay.querySelector('#confirm-cancel').addEventListener('click', () => {
      closeModal();
      resolve(false);
    });
    overlay.querySelector('#confirm-ok').addEventListener('click', () => {
      closeModal();
      resolve(true);
    });
  });
}
