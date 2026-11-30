// Smoke test: public reads work, every change is refused without the admin login.
// Run against local dev (npm run dev) or live: node smoke.mjs [base-url]
import assert from 'node:assert';

const base = process.argv[2] || 'http://127.0.0.1:8787';
const call = (path, opts = {}) => fetch(base + path, { ...opts, headers: { 'x-ak': '1', ...(opts.headers || {}) } });

const list = await (await call('/api/items')).json();
assert.ok(Array.isArray(list.items) && list.categories.section && list.admin === false, 'public list works');
if (list.items[0]?.image) assert.equal((await call(list.items[0].image)).status, 200, 'images load');

for (const [method, path] of [['POST', '/api/items'], ['PUT', '/api/items/1'], ['DELETE', '/api/items/1'],
  ['POST', '/api/categories'], ['POST', '/api/screenshot'], ['GET', '/api/export']]) {
  assert.equal((await call(path, { method })).status, 401, `${method} ${path} needs login`);
}
const forged = `ak_admin=${Date.now() + 1e9}.${'a'.repeat(64)}`;
assert.equal((await call('/api/items/1', { method: 'DELETE', headers: { cookie: forged } })).status, 401, 'forged cookie refused');
assert.equal((await call('/api/login', { method: 'POST', body: '{"password":"definitely-wrong"}' })).ok, false, 'wrong password refused');
assert.equal((await (await call('/api/items')).json()).items.length, list.items.length, 'nothing changed');
console.log(`smoke ok (${list.items.length} items) at ${base}`);
