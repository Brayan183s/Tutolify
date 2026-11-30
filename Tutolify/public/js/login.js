const input = document.querySelector('#contrasena');
const toggle = document.querySelector('#toggle-password');
toggle.addEventListener('click', () => {
  const visible = input.type === 'password';
  input.type = visible ? 'text' : 'password';
  toggle.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
  toggle.setAttribute('aria-pressed', String(visible));
});
const form = document.querySelector('#login-form');
const username = document.querySelector('#usuario');
const submit = form.querySelector('[type=submit]');
const alert = document.querySelector('#login-error');

function showErrors(campos = {}) {
  for (const [name, field] of [['usuario', username], ['contrasena', input]]) {
    const message = document.querySelector(`#${name}-error`);
    message.textContent = campos[name] || '';
    message.hidden = !campos[name];
    field.setAttribute('aria-invalid', String(Boolean(campos[name])));
  }
  if (campos.usuario) username.focus();
  else if (campos.contrasena) input.focus();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  alert.hidden = true;
  const campos = {};
  if (!username.value.trim()) campos.usuario = 'Ingresa tu usuario.';
  if (!input.value.trim()) campos.contrasena = 'Ingresa tu contraseña.';
  showErrors(campos);
  if (Object.keys(campos).length) return;
  submit.disabled = true;
  submit.textContent = 'Iniciando sesión…';
  try {
    const csrfResponse = await fetch('/api/csrf', { cache: 'no-store' });
    if (!csrfResponse.ok) throw new Error('No se pudo iniciar sesión. Intenta de nuevo.');
    const { token } = await csrfResponse.json();
    const response = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
      body: JSON.stringify({ usuario: username.value, contrasena: input.value }),
    });
    const result = await response.json();
    if (!response.ok) {
      showErrors(result.campos);
      throw new Error(result.error || 'No se pudo iniciar sesión. Intenta de nuevo.');
    }
    input.value = '';
    location.replace('/inicio');
  } catch (error) {
    alert.textContent = error instanceof TypeError ? 'No hay conexión con el servidor. Intenta de nuevo.' : error.message;
    alert.hidden = false;
  } finally {
    submit.disabled = false;
    submit.textContent = 'Iniciar sesión';
  }
});
