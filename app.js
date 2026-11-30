// Same slug rule as shoot.mjs, so cards find their screenshot.
const slug = (url) => new URL(url).hostname.replace(/^www\./, '').replace(/\W+/g, '-');
const imgOf = (s) => s.image || `shots/${slug(s.url)}.jpg`;
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const PAGE = 60; // cards per batch, keeps thousands of entries fast
const KIND_LABEL = { site: 'Full sites', section: 'Sections' };

let sites = [], type = 'mine', kind = null, cat = null, limit = PAGE, current = null;

function chips(container, values, active, onPick) {
  container.replaceChildren(...values.map(([v, label]) => {
    const b = el('button', { className: 'tag', textContent: label });
    b.setAttribute('aria-pressed', v === active);
    b.onclick = () => onPick(v === active ? null : v);
    return b;
  }));
  container.hidden = values.length < 2;
}

function select(sel, values, label) {
  const keep = sel.value;
  sel.replaceChildren(el('option', { value: '', textContent: label }), ...values.map((v) => el('option', { value: v, textContent: v })));
  sel.value = values.includes(keep) ? keep : '';
  sel.hidden = !values.length;
}

const count = (xs, key) => xs.reduce((m, s) => (s[key] && (m[s[key]] = (m[s[key]] || 0) + 1), m), {});
const reset = () => { limit = PAGE; render(); };

function shot(s) {
  const img = el('img', { src: imgOf(s), alt: s.name, loading: 'lazy' });
  img.onerror = () => img.replaceWith(el('div', { className: 'noshot' }, 'No screenshot yet'));
  return img;
}

function render() {
  const q = $('#q').value.trim().toLowerCase();
  const inType = sites.filter((s) => s.type === type);

  // Layered filters: kind → type (category) → industry / style.
  const kinds = count(inType.map((s) => ({ kind: s.kind || 'site' })), 'kind');
  if (!kinds[kind]) kind = null;
  chips($('#kinds'), [[null, `All ${inType.length}`], ...Object.keys(kinds).sort().map((k) => [k, `${KIND_LABEL[k]} ${kinds[k]}`])],
    kind, (v) => { kind = v; cat = null; reset(); });

  const inKind = inType.filter((s) => !kind || (s.kind || 'site') === kind);
  const cats = count(inKind, 'category');
  if (!cats[cat]) cat = null;
  chips($('#cats'), [[null, 'All types'], ...Object.keys(cats).sort().map((c) => [c, `${c} ${cats[c]}`])], cat, (v) => { cat = v; reset(); });

  const inCat = inKind.filter((s) => !cat || s.category === cat);
  select($('#industry'), Object.keys(count(inCat, 'industry')).sort(), 'Any industry');
  select($('#style'), [...new Set(inCat.flatMap((s) => s.tags || []))].sort(), 'Any style');
  const ind = $('#industry').value, sty = $('#style').value;

  const shown = inCat
    .filter((s) => !ind || s.industry === ind)
    .filter((s) => !sty || s.tags?.includes(sty))
    .filter((s) => !q || [s.name, s.url, s.category, s.industry, s.what, s.useWhen, s.likes, ...(s.tags || [])]
      .join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.added || '').localeCompare(a.added || ''));

  $('#grid').replaceChildren(...(shown.length ? shown.slice(0, limit).map((s) => {
    const card = el('button', { className: 'card' }, shot(s),
      el('div', { className: 'meta' },
        el('span', { className: 'kicker', textContent: [s.category, s.industry].filter(Boolean).join(' · ') }),
        el('h3', { textContent: s.name }),
        el('p', { textContent: s.what || s.likes || '' })));
    card.onclick = () => open(s);
    return card;
  }) : [el('p', { className: 'empty', textContent: 'Nothing matches. Try clearing a filter.' })]));
  $('#more').hidden = shown.length <= limit;
  $('#more').textContent = `Show more (${shown.length - limit} left)`;
}

function open(s) {
  current = s;
  $('#d-img').src = imgOf(s);
  $('#d-img').alt = s.name;
  $('#d-kicker').textContent = [KIND_LABEL[s.kind || 'site']?.replace(/s$/, ''), s.category, s.industry].filter(Boolean).join(' · ');
  $('#d-name').textContent = s.name;
  $('#d-url').hidden = !s.url;
  if (s.url) {
    $('#d-url').href = s.url;
    $('#d-url').textContent = s.url.replace(/^https?:\/\//, '') + ' ↗';
  }
  $('#d-notes').replaceChildren(...[['What it is', s.what], ['Use it when', s.useWhen], ['Why I like it', s.likes]]
    .filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  $('#d-tags').replaceChildren(...(s.tags || []).map((t) => el('span', { className: 'tag', textContent: t })));
  $('#copy').textContent = 'Copy prompt';
  $('#detail').showModal();
}

// Text to paste into Codex / Claude Code so they see the reference and what you like about it.
function promptFor(s) {
  const what = s.kind === 'section' ? `${(s.category || 'section').toLowerCase()} section` : (s.category || 'website').toLowerCase();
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
document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => {
  type = b.dataset.type;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  reset();
});
$('#q').oninput = reset;
$('#industry').onchange = reset;
$('#style').onchange = reset;
$('#detail').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

fetch('sites.json').then((r) => r.json()).then((d) => { sites = d; render(); })
  .catch(() => $('#grid').replaceChildren(el('p', { className: 'empty', textContent: 'Could not load sites.json.' })));
