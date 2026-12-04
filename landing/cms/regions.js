// Keeps the "Region" choice on destinations in step with the Regions screen.
const { all } = require('./db');
const S = require('./schema');
async function refresh() {
  try {
    const names = (await all("SELECT name FROM cms_regions WHERE status = 'published' ORDER BY sort, id")).map(r => r.name);
    const f = S.destinations.fields.find(x => x.k === 'region');
    if (names.length && f) f.o.splice(0, f.o.length, ...names);
  } catch { /* regions table not ready yet */ }
}
module.exports = { refresh };
