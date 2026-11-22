// Same slug rule as shoot.mjs, so cards find their screenshot.
const slug = (url) => new URL(url).hostname.replace(/^www\./, '').replace(/\W+/g, '-');
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};

let sites = [], type = 'mine', tag = null;

function shot(s) {
  const img = el('img', { src: `shots/${slug(s.url)}.jpg`, alt: `Screenshot of ${s.name}`, loading: 'lazy' });
  img.onerror = () => img.replaceWith(el('div', { className: 'noshot' }, 'No screenshot yet'));
  return img;
}

function render() {
  const q = $('#q').value.trim().toLowerCase();
  const inType = sites.filter((s) => s.type === type);

  const allTags = [...new Set(inType.flatMap((s) => s.tags || []))].sort();
  if (!allTags.includes(tag)) tag = null;
  $('#tags').replaceChildren(...allTags.map((t) => {
    const b = el('button', { className: 'tag', textContent: t });
    b.setAttribute('aria-pressed', t === tag);
    b.onclick = () => { tag = t === tag ? null : t; render(); };
    return b;
  }));

  const shown = inType
    .filter((s) => !tag || s.tags?.includes(tag))
    .filter((s) => !q || [s.name, s.url, s.likes, ...(s.tags || [])].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.added || '').localeCompare(a.added || ''));

  $('#grid').replaceChildren(...(shown.length ? shown.map((s) => {
    const card = el('button', { className: 'card' }, shot(s),
      el('div', { className: 'meta' }, el('h3', { textContent: s.name }), el('p', { textContent: s.likes || '' })));
    card.onclick = () => open(s);
    return card;
  }) : [el('p', { className: 'empty', textContent: 'Nothing here yet.' })]));
}

function open(s) {
  $('#d-img').src = `shots/${slug(s.url)}.jpg`;
  $('#d-img').alt = `Screenshot of ${s.name}`;
  $('#d-name').textContent = s.name;
  $('#d-url').href = s.url;
  $('#d-url').textContent = s.url.replace(/^https?:\/\//, '') + ' ↗';
  $('#d-likes').textContent = s.likes || '';
  $('#d-tags').replaceChildren(...(s.tags || []).map((t) => el('span', { className: 'tag', textContent: t })));
  $('#detail').showModal();
}

document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => {
  type = b.dataset.type;
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  render();
});
$('#q').oninput = render;
$('#detail').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };

fetch('sites.json').then((r) => r.json()).then((d) => { sites = d; render(); })
  .catch(() => $('#grid').replaceChildren(el('p', { className: 'empty', textContent: 'Could not load sites.json.' })));
