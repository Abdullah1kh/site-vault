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

let sites = [], type = 'mine', cat = null, tag = null, limit = PAGE, current = null;

function chips(container, values, active, onPick) {
  container.replaceChildren(...values.map(([v, label]) => {
    const b = el('button', { className: 'tag', textContent: label });
    b.setAttribute('aria-pressed', v === active);
    b.onclick = () => onPick(v === active ? null : v);
    return b;
  }));
}

function shot(s) {
  const img = el('img', { src: imgOf(s), alt: s.name, loading: 'lazy' });
  img.onerror = () => img.replaceWith(el('div', { className: 'noshot' }, 'No screenshot yet'));
  return img;
}

function render() {
  const q = $('#q').value.trim().toLowerCase();
  const inType = sites.filter((s) => s.type === type);

  const counts = {};
  inType.forEach((s) => s.category && (counts[s.category] = (counts[s.category] || 0) + 1));
  if (!counts[cat]) cat = null;
  chips($('#cats'), [[null, `All ${inType.length}`], ...Object.keys(counts).sort().map((c) => [c, `${c} ${counts[c]}`])],
    cat, (v) => { cat = v; limit = PAGE; render(); });

  const inCat = inType.filter((s) => !cat || s.category === cat);
  const allTags = [...new Set(inCat.flatMap((s) => s.tags || []))].sort();
  if (!allTags.includes(tag)) tag = null;
  chips($('#tags'), allTags.map((t) => [t, `#${t}`]), tag, (v) => { tag = v; limit = PAGE; render(); });

  const shown = inCat
    .filter((s) => !tag || s.tags?.includes(tag))
    .filter((s) => !q || [s.name, s.url, s.likes, s.category, ...(s.tags || [])].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.added || '').localeCompare(a.added || ''));

  $('#grid').replaceChildren(...(shown.length ? shown.slice(0, limit).map((s) => {
    const card = el('button', { className: 'card' }, shot(s),
      el('div', { className: 'meta' }, el('h3', { textContent: s.name }),
        el('p', { textContent: s.likes || s.category || '' })));
    card.onclick = () => open(s);
    return card;
  }) : [el('p', { className: 'empty', textContent: 'Nothing here yet.' })]));
  $('#more').hidden = shown.length <= limit;
  $('#more').textContent = `Show more (${shown.length - limit} left)`;
}

function open(s) {
  current = s;
  $('#d-img').src = imgOf(s);
  $('#d-img').alt = s.name;
  $('#d-name').textContent = s.name;
  $('#d-url').hidden = !s.url;
  if (s.url) {
    $('#d-url').href = s.url;
    $('#d-url').textContent = s.url.replace(/^https?:\/\//, '') + ' ↗';
  }
  $('#d-likes').textContent = s.likes || '';
  $('#d-tags').replaceChildren(...[s.category, ...(s.tags || [])].filter(Boolean)
    .map((t) => el('span', { className: 'tag', textContent: t })));
  $('#copy').textContent = 'Copy prompt';
  $('#detail').showModal();
}

// Text to paste into Codex / Claude Code so they see the reference and what you like about it.
function promptFor(s) {
  return [
    `Use this as a design reference${s.category ? ` for ${s.category.toLowerCase()}` : ''}:`,
    `Screenshot: ${new URL(imgOf(s), location.href).href}`,
    s.url && `Live site: ${s.url}`,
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
  limit = PAGE;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
});
$('#q').oninput = () => { limit = PAGE; render(); };
$('#detail').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

fetch('sites.json').then((r) => r.json()).then((d) => { sites = d; render(); })
  .catch(() => $('#grid').replaceChildren(el('p', { className: 'empty', textContent: 'Could not load sites.json.' })));
