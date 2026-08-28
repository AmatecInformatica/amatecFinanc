export function initLogin(onSuccess) {
  const form = document.getElementById('login-form');
  const errorEl = document.getElementById('login-error');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorEl.textContent = '';
    const usuario = document.getElementById('login-usuario').value.trim();
    const senha = document.getElementById('login-senha').value;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    try {
      const result = await window.api.auth.login({ usuario, senha });
      if (!result.ok) {
        errorEl.textContent = result.message;
        return;
      }
      form.reset();
      onSuccess(result.user);
    } catch (err) {
      errorEl.textContent = 'Não foi possível conectar. Tente novamente.';
    } finally {
      submitBtn.disabled = false;
    }
  });
}
