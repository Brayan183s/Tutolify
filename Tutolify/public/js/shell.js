const button = document.querySelector('.mobile-menu');
const sidebar = document.querySelector('#menu-lateral');
const notification = document.querySelector('#toast');
if (notification && !notification.hidden && notification.getAttribute('role') === 'status') {
  setTimeout(() => { notification.hidden = true; }, 4000);
}
button?.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  sidebar.classList.toggle('is-open', open);
});
document.querySelectorAll('[data-logout]').forEach(control => control.addEventListener('click', async () => {
  const controls = document.querySelectorAll('[data-logout]');
  controls.forEach(item => { item.disabled = true; });
  try {
    const response = await fetch('/api/csrf', { cache: 'no-store' });
    if (!response.ok) throw new Error('No se pudo cerrar sesión. Intenta de nuevo.');
    const { token } = await response.json();
    const logout = await fetch('/api/logout', { method: 'POST', headers: { 'X-CSRF-Token': token } });
    if (!logout.ok && logout.status !== 401) throw new Error('No se pudo cerrar sesión. Intenta de nuevo.');
    location.replace('/login');
  } catch (error) {
    const toast = document.querySelector('#toast');
    toast.setAttribute('role', 'alert');
    toast.textContent = error.message;
    toast.hidden = false;
    controls.forEach(item => { item.disabled = false; });
  }
}));
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && sidebar?.classList.contains('is-open')) {
    sidebar.classList.remove('is-open');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Abrir menú');
    button.focus();
  }
});
