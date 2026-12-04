// Redirects table lookup (kept in memory for 15 seconds) and the log of addresses that returned "not found".
const { all, run } = require('./db');

let cache = null, at = 0;
const invalidate = () => { cache = null; };
async function load() {
  if (cache && Date.now() - at < 15000) return cache;
  const map = new Map();
  try { for (const r of await all('SELECT id, from_path, to_path, code FROM cms_redirects')) map.set(String(r.from_path).replace(/\/+$/, '').toLowerCase() || '/', r); } catch { /* table not ready yet */ }
  cache = map; at = Date.now(); return map;
}
// Returns { to, code } for an address that has a redirect, otherwise null. Only same-site paths and https addresses are followed.
async function match(pathname) {
  const r = (await load()).get(pathname.replace(/\/+$/, '').toLowerCase() || '/');
  if (!r || !/^(\/(?!\/)|https:\/\/)/.test(r.to_path)) return null;
  run('UPDATE cms_redirects SET hits = COALESCE(hits, 0) + 1 WHERE id = ?', r.id).catch(() => {});
  return { to: r.to_path, code: Number(r.code) === 302 ? 302 : 301 };
}
function log404(pathname) {
  if (!pathname || pathname.length > 200 || /^\/(cms|api)\b|\.(map|ico|png|jpe?g|webp|svg|gif|css|js|woff2?)$/i.test(pathname)) return;
  run('INSERT INTO cms_not_found (path, hits, last_seen) VALUES (?, 1, now()) ON CONFLICT (path) DO UPDATE SET hits = cms_not_found.hits + 1, last_seen = now()', pathname).catch(() => {});
}
module.exports = { match, log404, invalidate };
