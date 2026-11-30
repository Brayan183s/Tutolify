import { getJson, showPageError } from './http.js';

try {
  const summary = await getJson('/api/inicio/resumen');
  document.querySelectorAll('[data-count]').forEach(element => { element.textContent = summary[element.dataset.count]; });
} catch (error) { showPageError(error); }
