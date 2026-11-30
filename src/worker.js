// AK's Archive API. Static files come from public/; this Worker handles /api/* and /img/*.
// Data lives in the free D1 database (items, images, categories). Admin = one password (ADMIN_PASSWORD secret).
import puppeteer from '@cloudflare/puppeteer';

const MAX_IMAGE = 1_500_000; // bytes; the browser compresses to ~50–300KB before upload
const SESSION_DAYS = 30;
const enc = new TextEncoder();

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } });
const fail = (msg, status = 400) => json({ error: msg }, status);

// ---------- auth ----------
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function sameText(a, b) { // constant-time compare via hashing both sides
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))));
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function isAdmin(req, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)ak_admin=(\d+)\.([0-9a-f]{64})/);
  if (!m || Number(m[1]) < Date.now()) return false;
  return sameText(m[2], await hmac(env.ADMIN_PASSWORD, `admin.${m[1]}`));
}
const cookie = (value, maxAge) => `ak_admin=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function login(req, env) {
  if (!env.ADMIN_PASSWORD) return fail('No admin password set yet. Run: npx wrangler secret put ADMIN_PASSWORD', 503);
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  const since = Date.now() - 15 * 60_000;
  await env.DB.prepare('DELETE FROM login_fails WHERE at < ?').bind(since).run();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_fails WHERE ip = ?').bind(ip).first();
  if (n >= 10) return fail('Too many attempts. Try again in 15 minutes.', 429);
  const { password = '' } = await req.json().catch(() => ({}));
  if (!(await sameText(String(password), env.ADMIN_PASSWORD))) {
    await env.DB.prepare('INSERT INTO login_fails (ip, at) VALUES (?, ?)').bind(ip, Date.now()).run();
    return fail('Wrong password', 401);
  }
  const exp = Date.now() + SESSION_DAYS * 86_400_000;
  return json({ ok: true }, 200, { 'set-cookie': cookie(`${exp}.${await hmac(env.ADMIN_PASSWORD, `admin.${exp}`)}`, SESSION_DAYS * 86_400) });
}

// ---------- items ----------
const str = (v, max) => String(v ?? '').trim().slice(0, max);
function cleanItem(d) {
  const url = str(d.url, 500);
  return {
    type: d.type === 'mine' ? 'mine' : 'inspiration',
    kind: d.kind === 'site' ? 'site' : 'section',
    category: str(d.category, 60), name: str(d.name, 200) || 'Untitled', industry: str(d.industry, 60),
    url: /^https?:\/\//i.test(url) ? url : '',
    tags: JSON.stringify((Array.isArray(d.tags) ? d.tags : String(d.tags || '').split(','))
      .map((t) => str(t, 40).toLowerCase()).filter(Boolean).slice(0, 20)),
    what: str(d.what, 2000), use_when: str(d.useWhen, 2000), likes: str(d.likes, 2000),
  };
}
const toClient = (r) => ({
  id: r.id, type: r.type, kind: r.kind, category: r.category, name: r.name, url: r.url, industry: r.industry,
  tags: JSON.parse(r.tags || '[]'), what: r.what, useWhen: r.use_when, likes: r.likes, added: r.added,
  image: r.img_v ? `/img/${r.id}?v=${r.img_v}` : '', w: r.img_w, h: r.img_h,
});

async function readImage(form) {
  const file = form.get('image');
  if (!file || typeof file === 'string') return null;
  if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Unsupported image type');
  if (file.size > MAX_IMAGE) throw new Error('Image too large (max 1.5 MB after compression)');
  return { mime: file.type, data: await file.arrayBuffer(), w: Number(form.get('w')) || null, h: Number(form.get('h')) || null };
}

async function saveItem(env, form, id) {
  const it = cleanItem(JSON.parse(form.get('data') || '{}'));
  const img = await readImage(form);
  const stmts = [];
  if (id) {
    const exists = await env.DB.prepare('SELECT img_v FROM items WHERE id = ?').bind(id).first();
    if (!exists) throw new Error('Item not found');
    stmts.push(env.DB.prepare(`UPDATE items SET type=?, kind=?, category=?, name=?, url=?, industry=?, tags=?, what=?, use_when=?, likes=?
      ${img ? ', img_w=?, img_h=?, img_v=img_v+1' : ''} WHERE id=?`)
      .bind(it.type, it.kind, it.category, it.name, it.url, it.industry, it.tags, it.what, it.use_when, it.likes,
        ...(img ? [img.w, img.h] : []), id));
  } else {
    const r = await env.DB.prepare(`INSERT INTO items (type, kind, category, name, url, industry, tags, what, use_when, likes, added, img_w, img_h, img_v)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`)
      .bind(it.type, it.kind, it.category, it.name, it.url, it.industry, it.tags, it.what, it.use_when, it.likes,
        new Date().toISOString().slice(0, 10), img?.w ?? null, img?.h ?? null, img ? 1 : 0).first();
    id = r.id;
  }
  if (img) stmts.push(env.DB.prepare('INSERT OR REPLACE INTO images (item_id, mime, data) VALUES (?,?,?)').bind(id, img.mime, img.data));
  if (it.category) stmts.push(env.DB.prepare('INSERT OR IGNORE INTO categories (kind, name) VALUES (?,?)').bind(it.kind, it.category));
  if (stmts.length) await env.DB.batch(stmts);
  return toClient(await env.DB.prepare('SELECT * FROM items WHERE id = ?').bind(id).first());
}

async function categories(env, body) {
  const kind = body.kind === 'site' ? 'site' : 'section', name = str(body.name, 60), to = str(body.newName, 60);
  if (!name) throw new Error('Name required');
  if (body.action === 'add') {
    await env.DB.prepare('INSERT OR IGNORE INTO categories (kind, name) VALUES (?,?)').bind(kind, name).run();
  } else if (body.action === 'rename') {
    if (!to) throw new Error('New name required');
    await env.DB.batch([
      env.DB.prepare('DELETE FROM categories WHERE kind=? AND name=?').bind(kind, name),
      env.DB.prepare('INSERT OR IGNORE INTO categories (kind, name) VALUES (?,?)').bind(kind, to),
      env.DB.prepare('UPDATE items SET category=? WHERE kind=? AND category=?').bind(to, kind, name),
    ]);
  } else if (body.action === 'delete') {
    // Items keep existing; they just become "untyped".
    await env.DB.batch([
      env.DB.prepare('DELETE FROM categories WHERE kind=? AND name=?').bind(kind, name),
      env.DB.prepare("UPDATE items SET category='' WHERE kind=? AND category=?").bind(kind, name),
    ]);
  } else throw new Error('Unknown action');
}

async function screenshot(env, url) {
  if (!/^https?:\/\//i.test(url)) throw new Error('Enter a full URL starting with https://');
  if (!env.BROWSER) throw new Error('Screenshots are not available here. Paste a screenshot instead.');
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 25_000 }).catch(() => {}); // slow sites: shoot what loaded
    await new Promise((r) => setTimeout(r, 1500));
    return await page.screenshot({ type: 'jpeg', quality: 70 });
  } finally {
    await browser.close();
  }
}

async function listAll(env) {
  const [items, cats] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM items ORDER BY added DESC, id DESC'),
    env.DB.prepare('SELECT kind, name FROM categories ORDER BY name'),
  ]);
  const categories = { section: [], site: [] };
  cats.results.forEach((c) => categories[c.kind]?.push(c.name));
  return { items: items.results.map(toClient), categories };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    try {
      if (path.startsWith('/img/') && req.method === 'GET') {
        const row = await env.DB.prepare('SELECT mime, data FROM images WHERE item_id = ?').bind(Number(path.slice(5))).first();
        if (!row) return new Response('Not found', { status: 404 });
        // URLs carry ?v=<version>, so images can be cached forever.
        return new Response(new Uint8Array(row.data), { headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable' } });
      }
      if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);

      if (path === '/api/items' && req.method === 'GET') {
        return json({ ...(await listAll(env)), admin: await isAdmin(req, env) }, 200, { 'cache-control': 'no-store' });
      }
      if (path === '/api/login' && req.method === 'POST') return login(req, env);
      if (path === '/api/logout' && req.method === 'POST') return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });

      // Everything below changes data: admin only, and only from our own page (blocks cross-site form posts).
      if (!(await isAdmin(req, env))) return fail('Please log in', 401);
      if (req.method !== 'GET' && req.headers.get('x-ak') !== '1') return fail('Bad request', 403);

      const m = path.match(/^\/api\/items\/(\d+)$/);
      if (path === '/api/items' && req.method === 'POST') return json(await saveItem(env, await req.formData()));
      if (m && req.method === 'PUT') return json(await saveItem(env, await req.formData(), Number(m[1])));
      if (m && req.method === 'DELETE') {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM items WHERE id = ?').bind(Number(m[1])),
          env.DB.prepare('DELETE FROM images WHERE item_id = ?').bind(Number(m[1])),
        ]);
        return json({ ok: true });
      }
      if (path === '/api/categories' && req.method === 'POST') {
        await categories(env, await req.json());
        return json(await listAll(env));
      }
      if (path === '/api/screenshot' && req.method === 'POST') {
        const { url: target } = await req.json();
        return new Response(await screenshot(env, String(target || '')), { headers: { 'content-type': 'image/jpeg' } });
      }
      if (path === '/api/export' && req.method === 'GET') {
        return json((await listAll(env)).items, 200, { 'content-disposition': `attachment; filename="aks-archive-${new Date().toISOString().slice(0, 10)}.json"` });
      }
      return fail('Not found', 404);
    } catch (e) {
      return fail(e.message || 'Something went wrong', 500);
    }
  },
};
