// Header and footer links from the CMS (Menu links screen). Cached for 10 seconds. With no links saved the built-in menus stay as they are.
const { all } = require('./db');
let cache = null, at = 0;
const invalidate = () => { cache = null; };
async function rows() {
  if (cache && Date.now() - at < 10000) return cache;
  try { cache = await all("SELECT menu, label, link AS url, parent FROM cms_menus WHERE status = 'published' ORDER BY sort, id"); } catch { cache = []; }
  at = Date.now(); return cache;
}
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pathOf = u => String(u).split(/[?#]/)[0] || '/';
const on = (url, p) => { const u = pathOf(url); return u === '/' ? p === '/' : (p === u || p.startsWith(u + '/')); };

// Rewrites the header navigation and the three footer link columns of a page.
async function apply(html, p) {
  const all_ = await rows(); if (!all_.length) return html;
  const head = all_.filter(r => r.menu === 'Header'), tops = head.filter(r => !r.parent);
  if (tops.length) {
    const nav = tops.map(t => {
      const kids = head.filter(r => r.parent && r.parent === t.label), active = on(t.url, p) || kids.some(k => pathOf(k.url) !== '/' && on(k.url, p));
      if (!kids.length) return `<a href="${esc(t.url)}" class="${active ? 'is-active' : ''}">${esc(t.label)}</a>`;
      return `<div class="nav__item"><a href="${esc(t.url)}" class="dd ${active ? 'is-active' : ''}">${esc(t.label)}</a><div class="submenu">${kids.map(k => `<a href="${esc(k.url)}">${esc(k.label)}</a>`).join('')}</div></div>`;
    }).join('\n      ');
    html = html.replace(/(<nav class="nav" id="nav"[^>]*>)[\s\S]*?(<\/nav>)/, (m, a, b) => a + '\n      ' + nav + '\n    ' + b);
  }
  for (const col of ['Explore', 'Support', 'Company']) {
    const links = all_.filter(r => r.menu === 'Footer: ' + col); if (!links.length) continue;
    html = html.replace(new RegExp('(<h4>' + col + '</h4>)(?:<a [^>]*>[^<]*</a>)+'), (m, h) => h + links.map(l => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join(''));
  }
  return html;
}
module.exports = { apply, invalidate };
