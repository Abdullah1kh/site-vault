// Same slug rule as shoot.mjs, so cards find their screenshot.
const slug = (url) => new URL(url).hostname.replace(/^www\./, '').replace(/\W+/g, '-');
const imgOf = (s) => s.image || `shots/${slug(s.url)}.jpg`;
const kindOf = (s) => s.kind || 'site';
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const PAGE = 60; // cards per batch, keeps thousands of entries fast
const KIND_LABEL = { site: 'Full site', section: 'Section' };
const SORTS = {
  new: (a, b) => (b.added || '').localeCompare(a.added || ''),
  old: (a, b) => (a.added || '').localeCompare(b.added || ''),
  az: (a, b) => a.name.localeCompare(b.name),
};

let sites = [], type = 'inspiration', kind = '', cat = null, limit = PAGE, current = null;

function select(sel, values, label) {
  const keep = sel.value;
  sel.replaceChildren(el('option', { value: '', textContent: label }), ...values.map((v) => el('option', { value: v, textContent: v })));
  sel.value = values.includes(keep) ? keep : '';
  sel.hidden = !values.length;
}

const reset = () => { limit = PAGE; render(); };

function card(s) {
  const img = el('img', { src: imgOf(s), alt: s.name, loading: 'lazy' });
  img.onerror = () => img.replaceWith(el('div', { className: 'noshot' }, 'No screenshot yet'));
  const c = el('button', { className: 'card' }, img,
    s.category ? el('span', { className: 'badge', textContent: s.category }) : '',
    el('div', { className: 'info' }, el('h3', { textContent: s.name }), el('p', { textContent: s.what || s.likes || '' })));
  c.onclick = () => open(s);
  return c;
}

function render() {
  const q = $('#q').value.trim().toLowerCase();
  document.querySelectorAll('.nav button').forEach((b) =>
    b.setAttribute('aria-current', b.dataset.type === type && b.dataset.kind === kind));

  const inView = sites.filter((s) => s.type === type && (!kind || kindOf(s) === kind));

  // Chip bar: types (Footer, Hero, Ecommerce…) in the current view, biggest first.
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
  select($('#style'), [...new Set(inCat.flatMap((s) => s.tags || []))].sort(), 'Any style');
  const ind = $('#industry').value, sty = $('#style').value;

  const shown = inCat
    .filter((s) => !ind || s.industry === ind)
    .filter((s) => !sty || s.tags?.includes(sty))
    .filter((s) => !q || [s.name, s.url, s.category, s.industry, s.what, s.useWhen, s.likes, ...(s.tags || [])]
      .join(' ').toLowerCase().includes(q))
    .sort(SORTS[$('#sort').value]);

  $('#grid').replaceChildren(...(shown.length ? shown.slice(0, limit).map(card)
    : [el('p', { className: 'empty', textContent: 'Nothing matches. Try clearing a filter.' })]));
  $('#more').hidden = shown.length <= limit;
  $('#more').textContent = `Show more (${shown.length - limit} left)`;
  $('#count').textContent = `${sites.length} items in the archive`;
}

function open(s) {
  current = s;
  $('#d-img').src = imgOf(s);
  $('#d-img').alt = s.name;
  $('#d-kicker').textContent = [KIND_LABEL[kindOf(s)], s.category, s.industry].filter(Boolean).join(' · ');
  $('#d-name').textContent = s.name;
  $('#d-url').hidden = !s.url;
  if (s.url) {
    $('#d-url').href = s.url;
    $('#d-url').textContent = s.url.replace(/^https?:\/\//, '') + ' ↗';
  }
  $('#d-notes').replaceChildren(...[['What it is', s.what], ['Use it when', s.useWhen], ['Why I like it', s.likes]]
    .filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  $('#d-tags').replaceChildren(...(s.tags || []).map((t) => el('span', { className: 'pill', textContent: t })));
  $('#copy').textContent = 'Copy prompt';
  $('#detail').showModal();
}

// Text to paste into Codex / Claude Code so they see the reference and what you like about it.
function promptFor(s) {
  const what = kindOf(s) === 'section' ? `${(s.category || 'section').toLowerCase()} section` : (s.category || 'website').toLowerCase();
  return [
    `Use this as a design reference for a ${what}:`,
    `Screenshot: ${new URL(imgOf(s), location.href).href}`,
    s.url && `Source: ${s.url}`,
    s.what && `What it is: ${s.what}`,
    s.useWhen && `Why it fits: ${s.useWhen}`,
    s.likes && `What I like about it: ${s.likes}`,
    s.tags?.length && `Style keywords: ${s.tags.join(', ')}`,
    'Match the feel of this reference (layout, spacing, type, colour), not its exact content.',
  ].filter(Boolean).join('\n');
}

$('#copy').onclick = async () => {
  await navigator.clipboard.writeText(promptFor(current));
  $('#copy').textContent = 'Copied ✓';
};
$('#more').onclick = () => { limit += PAGE; render(); };
document.querySelectorAll('.nav button').forEach((b) => b.onclick = () => {
  type = b.dataset.type;
  kind = b.dataset.kind;
  cat = null;
  reset();
});
$('#q').oninput = reset;
['#industry', '#style', '#sort'].forEach((id) => ($(id).onchange = reset));
$('#detail').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    $('#q').focus();
  }
});

// no-cache: revalidate so new items show right after publishing
fetch('sites.json', { cache: 'no-cache' }).then((r) => r.json()).then((d) => { sites = d; render(); })
  .catch(() => $('#grid').replaceChildren(el('p', { className: 'empty', textContent: 'Could not load sites.json.' })));
