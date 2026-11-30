// Local-only sorting page: label screenshots from inbox/_unsorted and fill missing notes.
// Run: npm run sort   → http://localhost:4322   (listens on 127.0.0.1 only, never published)
import { createServer } from 'node:http';
import { readFileSync, existsSync, readdirSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { join, resolve, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { IMG, addImage, readSites, writeSites } from './import.mjs';

const ROOT = fileURLToPath(new URL('.', import.meta.url)).replace(/\/$/, '');
const UNSORTED = join(ROOT, 'inbox/_unsorted');
const PORT = 4322;
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif',
};

const folders = (kindDir) => {
  const d = join(ROOT, 'inbox', kindDir);
  return existsSync(d) ? readdirSync(d).filter((f) => !f.startsWith('.') && statSync(join(d, f)).isDirectory()) : [];
};
// Unsorted file names come from the client: only accept plain names of images that really sit in _unsorted.
const unsortedPath = (name) => {
  const p = join(UNSORTED, basename(String(name)));
  if (!IMG.test(p) || !existsSync(p)) throw new Error('not in inbox/_unsorted');
  return p;
};
const clean = (b) => ({
  kind: b.kind === 'site' ? 'site' : 'section',
  category: String(b.category || '').trim(), name: String(b.name || '').trim(), url: String(b.url || '').trim(),
  industry: String(b.industry || '').trim(), what: String(b.what || '').trim(), useWhen: String(b.useWhen || '').trim(),
  likes: String(b.likes || '').trim(),
  tags: String(b.tags || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
});

function queue() {
  const sites = readSites(ROOT);
  const uniq = (xs) => [...new Set(xs.filter(Boolean))].sort();
  return {
    unsorted: existsSync(UNSORTED) ? readdirSync(UNSORTED).filter((f) => IMG.test(f)).sort() : [],
    needsNotes: sites.filter((s) => s.type === 'inspiration' && !s.what).map((s) => s.image || s.url),
    sites,
    categories: {
      section: uniq([...folders('sections'), ...sites.filter((s) => s.kind === 'section').map((s) => s.category)]),
      site: uniq([...folders('sites'), ...sites.filter((s) => s.kind !== 'section').map((s) => s.category)]),
    },
    industries: uniq(sites.map((s) => s.industry)),
    tags: uniq(sites.flatMap((s) => s.tags || [])),
  };
}

function act(action, body) {
  const sites = readSites(ROOT);
  if (action === 'add') {
    const entry = addImage(ROOT, unsortedPath(body.file), clean(body));
    sites.push(entry);
  } else if (action === 'update') {
    const s = sites.find((x) => (x.image || x.url) === body.key);
    if (!s) throw new Error('entry not found');
    Object.assign(s, clean({ ...s, ...body, tags: body.tags ?? (s.tags || []).join(',') }));
    if (!s.url) delete s.url;
  } else if (action === 'skip') {
    // "Not for the vault": moved aside, not deleted.
    mkdirSync(join(ROOT, 'inbox/.skipped'), { recursive: true });
    const p = unsortedPath(body.file);
    renameSync(p, join(ROOT, 'inbox/.skipped', basename(p)));
    return;
  } else throw new Error('unknown action');
  writeSites(ROOT, sites);
}

createServer((req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(body); };
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { act(url.pathname.slice(5), JSON.parse(raw)); send(200, '{"ok":true}'); }
      catch (e) { send(400, JSON.stringify({ error: e.message })); }
    });
    return;
  }
  if (url.pathname === '/api/queue') return send(200, JSON.stringify(queue()));
  if (url.pathname === '/') return send(200, readFileSync(join(ROOT, 'sort.html')), TYPES['.html']);
  // Static files from the project folder only (path traversal blocked).
  const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT + '/') || !existsSync(file) || statSync(file).isDirectory()) return send(404, 'not found', 'text/plain');
  send(200, readFileSync(file), TYPES[extname(file).toLowerCase()] || 'application/octet-stream');
}).listen(PORT, '127.0.0.1', () => console.log(`Sorting page: http://localhost:${PORT}`));
