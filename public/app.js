const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const ICON = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/>',
  out: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
};
const icon = (name) => {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;
  return t.content.firstChild;
};
// Signature: every item has a catalogue number, like an index card in an archive drawer.
const no = (s) => `No. ${String(s.id).padStart(3, '0')}`;
const PAGE = 60; // cards per batch, keeps thousands of entries fast
const KIND_LABEL = { site: 'Full site', section: 'Section' };
const SORTS = {
  new: (a, b) => (b.added || '').localeCompare(a.added || '') || b.id - a.id,
  old: (a, b) => (a.added || '').localeCompare(b.added || '') || a.id - b.id,
  az: (a, b) => a.name.localeCompare(b.name),
};

let items = [], cats = { section: [], site: [] }, admin = false;
let type = 'inspiration', kind = '', cat = null, limit = PAGE, current = null;

// ---------- data ----------
async function api(path, opts = {}) {
  const r = await fetch(path, { ...opts, headers: { 'x-ak': '1', ...(opts.headers || {}) } });
  const body = r.headers.get('content-type')?.includes('json') ? await r.json() : await r.blob();
  if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`);
  return body;
}
async function load() {
  const d = await api('/api/items', { cache: 'no-store' });
  items = d.items; cats = d.categories; admin = d.admin;
  $('#add').hidden = $('#settings-btn').hidden = $('#logout').hidden = !admin;
  $('#login-btn').hidden = admin;
  render();
}

// ---------- browsing ----------
function select(sel, values, label) {
  const keep = sel.value;
  sel.replaceChildren(el('option', { value: '', textContent: label }), ...values.map((v) => el('option', { value: v, textContent: v })));
  sel.value = values.includes(keep) ? keep : '';
  sel.hidden = !values.length;
}
const reset = () => { limit = PAGE; render(); };

function card(s) {
  const media = s.image
    ? el('img', { src: s.image, alt: s.name, loading: 'lazy', ...(s.w && s.h ? { width: s.w, height: s.h } : {}) })
    : el('div', { className: 'noshot', textContent: 'No image yet' });
  const c = el('button', { className: 'card' }, media,
    s.category ? el('span', { className: 'badge', textContent: s.category }) : '',
    el('div', { className: 'info' }, el('span', { className: 'no mono', textContent: no(s) }), el('h3', { textContent: s.name }), el('p', { textContent: s.what || s.likes || '' })));
  c.onclick = () => open(s);
  return c;
}

function render() {
  const q = $('#q').value.trim().toLowerCase();
  $$('.nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.type === type && b.dataset.kind === kind));
  const inView = items.filter((s) => s.type === type && (!kind || s.kind === kind));

  const counts = {};
  inView.forEach((s) => s.category && (counts[s.category] = (counts[s.category] || 0) + 1));
  if (!counts[cat]) cat = null;
  const chip = (v, label, n) => {
    const b = el('button', { className: 'chip' }, label, n ? el('small', { textContent: n }) : '');
    b.setAttribute('aria-pressed', v === cat);
    b.onclick = () => { cat = v === cat ? null : v; reset(); };
    return b;
  };
  $('#cats').replaceChildren(chip(null, 'All', inView.length),
    ...Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c, n]) => chip(c, c, n)));

  const inCat = inView.filter((s) => !cat || s.category === cat);
  select($('#industry'), [...new Set(inCat.map((s) => s.industry).filter(Boolean))].sort(), 'Any industry');
  select($('#style'), [...new Set(inCat.flatMap((s) => s.tags))].sort(), 'Any style');
  const ind = $('#industry').value, sty = $('#style').value;

  const shown = inCat
    .filter((s) => !ind || s.industry === ind)
    .filter((s) => !sty || s.tags.includes(sty))
    .filter((s) => !q || [s.name, s.url, s.category, s.industry, s.what, s.useWhen, s.likes, ...s.tags].join(' ').toLowerCase().includes(q))
    .sort(SORTS[$('#sort').value]);

  const empty = items.length ? 'Nothing matches. Try clearing a filter.'
    : admin ? 'Your archive is empty. Drop or paste an image anywhere to add the first item.' : 'Nothing here yet.';
  $('#grid').replaceChildren(...(shown.length ? shown.slice(0, limit).map(card) : [el('p', { className: 'empty', textContent: empty })]));
  $('#more').hidden = shown.length <= limit;
  $('#more').textContent = `Show more (${shown.length - limit} left)`;
  $('#count').textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
  $('#count').classList.add('mono');
}

function open(s) {
  current = s;
  $('#d-img').hidden = !s.image;
  $('#d-img').src = s.image || '';
  $('#d-img').alt = s.name;
  $('#d-kicker').textContent = [no(s), s.type === 'mine' ? 'My work' : KIND_LABEL[s.kind], s.category, s.industry].filter(Boolean).join(' · ');
  $('#d-kicker').classList.add('mono');
  $('#d-name').textContent = s.name;
  $('#d-url').hidden = !s.url;
  if (s.url) {
    $('#d-url').href = s.url;
    $('#d-url').replaceChildren(s.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), icon('out'));
  }
  $('#d-notes').replaceChildren(...[['What it is', s.what], ['Use it when', s.useWhen], ['Why I like it', s.likes]]
    .filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  $('#d-tags').replaceChildren(...s.tags.map((t) => el('span', { className: 'pill', textContent: t })));
  $('#copy').replaceChildren(icon('copy'), 'Copy prompt');
  $('#edit').hidden = !admin;
  $('#detail').showModal();
}

// Text to paste into Codex / Claude Code so they see the reference and what you like about it.
function promptFor(s) {
  const what = s.kind === 'section' ? `${(s.category || 'section').toLowerCase()} section` : (s.category || 'website').toLowerCase();
  return [
    `Use this as a design reference for a ${what} (AK's Archive ${no(s)}):`,
    s.image && `Screenshot: ${new URL(s.image, location.href).href}`,
    s.url && `Source: ${s.url}`,
    s.what && `What it is: ${s.what}`,
    s.useWhen && `Why it fits: ${s.useWhen}`,
    s.likes && `What I like about it: ${s.likes}`,
    s.tags.length && `Style keywords: ${s.tags.join(', ')}`,
    'Match the feel of this reference (layout, spacing, type, colour), not its exact content.',
  ].filter(Boolean).join('\n');
}

// ---------- admin: images ----------
// Shrinks any image to max 1200px wide JPEG (quality 0.6), so each item is ~50–150KB.
async function compress(blob) {
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, 1200 / bmp.width);
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs get a white background instead of black
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  const out = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.6));
  return { blob: out, w, h, name: blob.name || '', preview: URL.createObjectURL(out) };
}

// ---------- admin: editor ----------
const ed = $('#ed');
let editing = null, pending = [], seg = { type: 'inspiration', kind: 'section' };

function setSeg(key, val) {
  seg[key] = val;
  $$(`[data-set="${key}"]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.val === val));
  if (key === 'kind') $('#ed-cats').replaceChildren(...cats[val].map((c) => el('option', { value: c })));
}
$$('[data-set]').forEach((b) => (b.onclick = () => setSeg(b.dataset.set, b.dataset.val)));

const msg = (text, err = false) => { $('#ed-msg').textContent = text; $('#ed-msg').classList.toggle('err', err); };
const titleFrom = (file) => file.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/^(Screenshot|CleanShot|Screen Shot) .*/i, '').trim();

function showPreviews() {
  $('#previews').replaceChildren(...pending.map((p) => el('img', { src: p.preview, alt: '' })));
  if (!pending.length && editing?.image) $('#previews').replaceChildren(el('img', { src: editing.image, alt: '' }));
  $('#drop-hint').hidden = !!$('#previews').children.length;
  $('#ed-title').textContent = editing ? 'Edit item' : pending.length > 1 ? `Add ${pending.length} items` : 'Add to archive';
}

async function addFiles(files) {
  const imgs = [...files].filter((f) => f.type.startsWith('image/'));
  if (!imgs.length) return;
  msg('Compressing…');
  $('#save').disabled = true; // saving mid-compression would drop the image
  try {
    const done = await Promise.all(imgs.map(compress));
    pending = editing ? done.slice(0, 1) : [...pending, ...done];
    if (!ed.name.value && pending.length === 1) ed.name.value = titleFrom(pending[0].name);
    msg('');
  } catch {
    msg('Could not read that image. Try a PNG or JPG.', true);
  }
  $('#save').disabled = false;
  showPreviews();
}

function openEditor(item = null, files = []) {
  editing = item; pending = [];
  ed.reset();
  setSeg('type', item?.type || (type === 'mine' ? 'mine' : 'inspiration'));
  setSeg('kind', item?.kind || kind || 'section');
  if (item) {
    for (const k of ['category', 'name', 'what', 'useWhen', 'likes', 'industry', 'url']) ed[k].value = item[k] || '';
    ed.tags.value = item.tags.join(', ');
  } else if (cat) ed.category.value = cat;
  $('#ed-inds').replaceChildren(...[...new Set(items.map((s) => s.industry).filter(Boolean))].sort().map((v) => el('option', { value: v })));
  $('#delete').hidden = !item;
  msg('');
  showPreviews();
  $('#detail').close();
  if (!$('#editor').open) $('#editor').showModal();
  if (files.length) addFiles(files);
}

$('#drop').onclick = (e) => { if (e.target.id !== 'file') $('#file').click(); };
$('#drop').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#file').click(); } };
$('#file').onchange = (e) => { addFiles(e.target.files); e.target.value = ''; };

$('#grab').onclick = async () => {
  const url = ed.url.value.trim();
  if (!url) return msg('Paste the website link first.', true);
  msg('Taking a screenshot… (10–20 seconds)');
  $('#grab').disabled = true;
  try {
    const shot = await api('/api/screenshot', { method: 'POST', body: JSON.stringify({ url }) });
    pending = [await compress(shot)];
    if (!ed.name.value) ed.name.value = new URL(url).hostname.replace(/^www\./, '');
    setSeg('kind', 'site');
    msg('');
    showPreviews();
  } catch (e) {
    msg(e.message, true);
  } finally {
    $('#grab').disabled = false;
  }
};

ed.onsubmit = async (e) => {
  if (e.submitter?.value === 'cancel') return; // close button
  e.preventDefault();
  const data = { ...Object.fromEntries(new FormData(ed)), ...seg };
  if (!editing && !pending.length && !data.url) return msg('Add an image or a link first.', true);
  $('#save').disabled = true;
  try {
    const jobs = editing ? [pending[0] || null] : pending.length ? pending : [null];
    for (const [i, p] of jobs.entries()) {
      msg(jobs.length > 1 ? `Saving ${i + 1} of ${jobs.length}…` : 'Saving…');
      const fd = new FormData();
      // In bulk adds each image gets its own title from its file name when the title field is empty.
      fd.append('data', JSON.stringify({ ...data, name: data.name || (p && titleFrom(p.name)) || 'Untitled' }));
      if (p) { fd.append('image', p.blob, 'image.jpg'); fd.append('w', p.w); fd.append('h', p.h); }
      await api(editing ? `/api/items/${editing.id}` : '/api/items', { method: editing ? 'PUT' : 'POST', body: fd });
    }
    $('#editor').close();
    await load();
  } catch (err) {
    msg(err.message, true);
  } finally {
    $('#save').disabled = false;
  }
};

$('#delete').onclick = async () => {
  if (!confirm(`Delete "${editing.name}"? This can't be undone.`)) return;
  try {
    await api(`/api/items/${editing.id}`, { method: 'DELETE' });
    $('#editor').close();
    await load();
  } catch (err) { msg(err.message, true); }
};

// Paste or drop an image anywhere (admin only) to start adding.
document.addEventListener('paste', (e) => {
  const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
  if (!admin || !files.length) return;
  e.preventDefault();
  if ($('#editor').open) addFiles(files); else openEditor(null, files);
});
let dragDepth = 0;
const hasFiles = (e) => e.dataTransfer?.types.includes('Files');
document.addEventListener('dragenter', (e) => { if (admin && hasFiles(e) && !$('#editor').open) { dragDepth++; $('#dropzone').hidden = false; } });
document.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#dropzone').hidden = true; } });
document.addEventListener('dragover', (e) => { if (admin && hasFiles(e)) e.preventDefault(); });
document.addEventListener('drop', (e) => {
  if (!admin || !hasFiles(e)) return;
  e.preventDefault();
  dragDepth = 0; $('#dropzone').hidden = true;
  if ($('#editor').open) addFiles(e.dataTransfer.files); else openEditor(null, e.dataTransfer.files);
});

// ---------- admin: settings ----------
function renderSettings() {
  for (const k of ['section', 'site']) {
    $(`#cats-${k}`).replaceChildren(...cats[k].map((name) => {
      const n = items.filter((s) => s.kind === k && s.category === name).length;
      const input = el('input', { value: name, 'aria-label': `Rename ${name}` });
      input.onchange = () => catAction({ action: 'rename', kind: k, name, newName: input.value });
      const x = el('button', { className: 'x', title: 'Delete type', 'aria-label': `Delete ${name}` }, icon('x'));
      x.onclick = () => {
        if (n && !confirm(`Delete type "${name}"? Its ${n} item(s) stay in the archive, just without a type.`)) return;
        catAction({ action: 'delete', kind: k, name });
      };
      return el('li', {}, input, el('span', { className: 'n', textContent: n }), x);
    }));
  }
}
async function catAction(body) {
  try {
    const d = await api('/api/categories', { method: 'POST', body: JSON.stringify(body) });
    items = d.items; cats = d.categories;
    renderSettings(); render();
  } catch (e) { alert(e.message); }
}
$$('.cat-add').forEach((f) => (f.onsubmit = (e) => {
  e.preventDefault();
  const input = f.querySelector('input');
  catAction({ action: 'add', kind: f.dataset.kind, name: input.value });
  input.value = '';
}));

// ---------- admin: login ----------
$('#login-form').onsubmit = async (e) => {
  e.preventDefault();
  $('#login-msg').textContent = '';
  try {
    await api('/api/login', { method: 'POST', body: JSON.stringify({ password: e.target.password.value }) });
    $('#login').close();
    e.target.reset();
    await load();
  } catch (err) {
    $('#login-msg').textContent = err.message;
    $('#login-msg').classList.add('err');
  }
};

// ---------- wiring ----------
$('#copy').onclick = async () => {
  await navigator.clipboard.writeText(promptFor(current));
  $('#copy').replaceChildren(icon('check'), 'Copied');
};
$('#edit').onclick = () => openEditor(current);
$('#add').onclick = () => openEditor();
$('#settings-btn').onclick = () => { renderSettings(); $('#settings').showModal(); };
$('#login-btn').onclick = () => $('#login').showModal();
$('#logout').onclick = async () => { await api('/api/logout', { method: 'POST' }); await load(); };
$('#more').onclick = () => { limit += PAGE; render(); };
$$('.nav button').forEach((b) => b.onclick = () => { type = b.dataset.type; kind = b.dataset.kind; cat = null; reset(); });
$('#q').oninput = reset;
['#industry', '#style', '#sort'].forEach((id) => ($(id).onchange = reset));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
document.addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || $$('dialog').some((d) => d.open)) return;
  if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
  if (e.key === 'n' && admin) { e.preventDefault(); openEditor(); } // N = new item
});

load().catch(() => $('#grid').replaceChildren(el('p', { className: 'empty', textContent: 'Could not load the archive. Refresh to try again.' })));
