export async function getJson(path, options = {}) {
  const response = await fetch(path, { cache: 'no-store', ...options });
  if (response.status === 401) {
    location.replace('/login');
    throw new Error('La sesión terminó. Inicia sesión de nuevo.');
  }
  if (response.status === 204) return null;
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la solicitud.');
  return result;
}

export function showPageError(error) {
  const element = document.querySelector('#page-error');
  element.textContent = error instanceof TypeError ? 'No hay conexión con el servidor. Intenta de nuevo.' : error.message;
  element.hidden = false;
}
