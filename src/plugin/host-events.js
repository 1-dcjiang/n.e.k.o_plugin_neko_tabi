// Fire-and-forget host event bridge; game state stays local when not hosted.
let csrfPromise = null;

function inHost() {
  if (typeof window === 'undefined' || typeof location === 'undefined') return false;
  if (location.protocol === 'file:') return false;
  return location.pathname.includes('/plugin/neko_tabi/ui');
}

async function csrfHeaders() {
  if (!inHost()) return {};
  csrfPromise ??= fetch('/security/csrf-token', { credentials: 'same-origin' })
    .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
    .then((data) => (data?.csrf_token ? { 'X-CSRF-Token': String(data.csrf_token) } : {}))
    .catch(() => {
      csrfPromise = null;
      return {};
    });
  return csrfPromise;
}

export function reportHostEvent(kind, text = '', tags = []) {
  if (!inHost() || !kind) return;
  csrfHeaders()
    .then((headers) => fetch('/runs', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify({
        plugin_id: 'neko_tabi',
        entry_id: 'neko_tabi_event',
        args: { kind, text, tags },
      }),
      keepalive: true,
    }))
    .catch(() => {});
}
