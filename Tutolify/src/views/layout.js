export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

// body solo recibe marcado escrito por el servidor; los valores del dominio se escapan antes.
export function renderShell({ title, tutorName, active = '/inicio', body = '', scripts = [], notice = '' }) {
  const links = [['/inicio', 'Inicio'], ['/alumnos', 'Mis alumnos'], ['/expedientes', 'Expedientes'], ['/tutorias', 'Tutorías'], ['/canalizaciones', 'Canalizaciones']];
  return `<!doctype html><html lang="es"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light"><title>${escapeHtml(title)} · Tutolify</title>
    <link rel="icon" href="/img/logo.svg" type="image/svg+xml">
    <link rel="stylesheet" href="/css/tokens.css"><link rel="stylesheet" href="/css/components.css"><link rel="stylesheet" href="/css/layout.css">
    <script type="module" src="/js/shell.js"></script>
    ${scripts.map(src => `<script type="module" src="${escapeHtml(src)}"></script>`).join('')}
    </head><body>
    <a class="button skip-link" href="#contenido">Saltar al contenido</a>
    <header class="app-header"><div class="header-brand">
      <button class="icon-button mobile-menu" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu-lateral"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      <a href="/inicio" class="brand">TUTOLIFY</a></div>
      <details class="profile-menu"><summary><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 22v-2a8 8 0 0 1 16 0v2"/></svg><span class="profile-name">${escapeHtml(tutorName)}</span></summary><button type="button" class="button secondary" data-logout>Cerrar sesión</button></details>
    </header><div class="app-shell"><aside id="menu-lateral" class="sidebar"><p class="eyebrow">Menú</p><nav aria-label="Navegación principal">
      ${links.map(([url, label]) => `<a href="${url}"${active === url ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
      <div class="logout"><button type="button" data-logout>Cerrar sesión</button></div>
    </nav></aside><main class="content" id="contenido">${body}</main></div>
    <div id="toast" class="toast" role="status"${notice ? '' : ' hidden'}>${escapeHtml(notice)}</div>
    </body></html>`;
}
