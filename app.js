'use strict';
// The list comes from Complexity Group's "Worldwide Database of Climate Action Plans" Google Sheet.
// The sheet is read live, so it must stay viewable by anyone with the link. If it can't be read, the saved copy is used.
const LIVE_CSV = 'https://docs.google.com/spreadsheets/d/1WPhG3RhsqLI_gF92wrfnA4-otBluKeudzkTijYJ2VNw/export?format=csv&gid=86603214';
const SAVED_CSV = 'data/climate_action_plans.csv';
const SAVED_ON = 'December 26, 2026';
const SOURCES = [[LIVE_CSV, true], [SAVED_CSV, false]];
// Spelling variants in the sheet, merged so that each tag appears once in the filters
const SAME = { mountainous: 'Mountain Communities', wui: 'Wildland-Urban Interface', wetlands: 'Wetland', floodplains: 'Floodplain', coasta: 'Coastal', watshoe: 'Washoe', mountains: 'Mountain', grasslands: 'Grassland', 'food systems': 'Food' };

const $ = (q) => document.querySelector(q);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const tags = (...cells) => [...new Set(cells.flatMap((c) => clean(c).split(',')).map((t) => t.trim()).filter(Boolean)
  .map((t) => SAME[t.toLowerCase()] || t[0].toUpperCase() + t.slice(1)))].sort();

// CSV with quoted cells that can hold commas and line breaks
function parse(text) {
  const rows = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map(clean);
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] || ''])));
}
function toPlan(r) {
  const full = clean(r['Plan Name']), tribe = clean(r.Tribe), city = clean(r.City), state = clean(r['US State']);
  const county = clean(r.County).replace(/ County$/i, '');
  const country = (clean(r.Country).match(/\(([^)]+)\)$/) || [])[1] || clean(r.Country).replace(/^(Turkiye) Republic of$/, 'Türkiye').replace(/^(.+), ((?:Democratic )?Republic of(?: the)?)$/, '$2 $1');
  const level = city ? 'City' : county ? 'County' : tribe ? 'Tribe' : state ? 'State' : 'Country or territory';
  const year = clean(r['Publication Date']) || (full.match(/\((\d{4})\)$/) || [])[1] || '';
  // Names look like "Document name - place"; some are only the document name
  const doc = full.split(' - ')[0].replace(/\s*\(\d{4}\)$/, '');
  const p = { level, country, state, doc, year, link: clean(r['PDF Link']),
    title: { City: city, County: `${county} County`, Tribe: `${tribe} Tribe`, State: state, 'Country or territory': country }[level],
    place: [level === 'City' && county && `${county} County`, level !== 'State' && state, level !== 'Country or territory' && country].filter(Boolean).join(', '),
    tribes: tags(r.Tribe), eco: tags(r['Terrestrial Ecosystem'], r['Aquatic Ecosystem']), land: tags(r['Human Landscape']), sectors: tags(r.Sectors), topics: tags(r['Challenges and Responses'] || r.Topics) };
  p.text = [full, r.Continent, country, state, county, city, p.title, p.level, year, ...p.tribes, ...p.eco, ...p.land, ...p.sectors, ...p.topics].join(' ').toLowerCase();
  return p;
}

const FIRST = 8; // plans shown before "Show all"
let plans = [], hits = [];
const FILTERS = { level: (p) => [p.level], country: (p) => [p.country], state: (p) => [p.state], eco: (p) => p.eco, sector: (p) => p.sectors, topic: (p) => p.topics };

function item(p) {
  const li = el('li');
  li.append(el('h3', p.title), el('p', p.doc + (p.year ? ` (${p.year})` : ''), 'doc'), el('p', [p.level, p.place].filter(Boolean).join(' · '), 'pl'));
  if (/^https:\/\//.test(p.link)) {
    const a = el('a', 'Open PDF ↗'); a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `Open PDF: ${p.title}, ${p.doc} (opens in a new tab)`); li.append(a);
  }
  const dl = el('dl');
  for (const [k, v] of [['Challenges and responses', p.topics], ['Sectors', p.sectors], ['Ecosystems', p.eco], ['Human landscapes', p.land], ['Tribes', p.level === 'Tribe' ? [] : p.tribes]]) if (v.length) dl.append(el('dt', k), el('dd', v.join(', ')));
  li.append(dl.children.length ? dl : el('p', 'Not tagged yet', 'pl'));
  return li;
}
function search() {
  const terms = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean);
  const on = Object.entries(FILTERS).filter(([id]) => $('#' + id).value);
  hits = plans.filter((p) => terms.every((t) => p.text.includes(t)) && on.every(([id, get]) => get(p).includes($('#' + id).value)));
  // Nothing is listed until the visitor types a word or picks a filter
  $('#results').hidden = !(terms.length || on.length);
  if ($('#results').hidden) return $('#list').replaceChildren();
  $('#count').textContent = hits.length === plans.length ? `All ${plans.length} plans` : hits.length ? `${plural(hits.length, 'plan')} found` : 'No plans found';
  show(FIRST);
}
function show(n) {
  $('#list').replaceChildren(...(hits.length ? hits.slice(0, n).map(item) : [el('li', 'Try fewer words or clear a filter.', 'none')]));
  $('#more').hidden = hits.length <= n;
  $('#more').textContent = `Show all ${hits.length} plans`;
}
function bars(id, get) {
  const n = new Map(); for (const p of plans) for (const t of get(p)) n.set(t, (n.get(t) || 0) + 1);
  const all = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), rows = all.slice(0, 10), max = rows[0]?.[1];
  $(id).replaceChildren(...rows.map(([t, v]) => {
    const row = el('div', null, 'row'), b = el('div', null, 'b'), bar = el('i'), wrap = el('div', null, 'bars');
    bar.style.cssText = `width:calc((100% - 34px)*${v / max});background:var(--new)`; b.append(bar, el('em', v)); wrap.append(b); row.append(el('div', t, 'name'), wrap); return row;
  }));
  if (all.length > rows.length) $(id).append(el('p', `Also: ${all.slice(10).map(([t, v]) => `${t} (${v})`).join(', ')}.`, 'also'));
  return rows;
}
function start(live) {
  const order = ['Country or territory', 'State', 'County', 'City', 'Tribe'];
  plans.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.title.localeCompare(b.title) || a.doc.localeCompare(b.doc));
  for (const [id, get] of Object.entries(FILTERS)) {
    const v = [...new Set(plans.flatMap(get).filter(Boolean))];
    v.sort(id === 'level' ? (a, b) => order.indexOf(a) - order.indexOf(b) : undefined);
    $('#' + id).append(...v.map((t) => new Option(t, t)));
  }
  const topics = bars('#b-topics', (p) => p.topics); bars('#b-sectors', (p) => p.sectors);
  const countries = new Set(plans.map((p) => p.country).filter(Boolean)).size, count = (f) => plans.filter(f).length;
  $('#headline').replaceChildren(el('mark', plural(plans.length, 'climate plan')), ` from ${plural(countries, 'country or territory', 'countries and territories')}`);
  $('#lede').textContent = 'Search by place, subject or any other word below, or pick a filter.';
  $('#kpis').replaceChildren(...[['Plans', plans.length, 'with a link to each document'], ['National and state', count((p) => p.level === 'Country or territory' || p.level === 'State'), 'for a whole country, territory or state'],
    ['Local and tribal', count((p) => ['County', 'City', 'Tribe'].includes(p.level)), 'for counties, cities and tribes'], ['Most common challenge or response', topics[0]?.[1] ?? '–', topics[0] ? `plans tagged “${topics[0][0]}”` : '']]
    .map(([l, v, n]) => { const k = el('div', null, 'kpi'); k.append(el('div', l, 'l'), el('div', v, 'v'), el('div', n, 'n')); return k; }));
  $('#status').textContent = live ? `This page shows the live list from Complexity Group\'s Google Sheet, last updated on ${SAVED_ON}.` : `This page shows Complexity Group\'s list as of ${SAVED_ON}.`;
  const counties = new Set(plans.filter((p) => p.state === 'California' && p.level === 'County').map((p) => p.title)).size;
  $('#coverage').textContent = `The database links to ${plans.length} plans. They cover ${plural(countries, 'country or territory', 'countries and territories')} and ${counties} of California\'s 58 counties.`;
  search();
}
$('#form').addEventListener('input', search);
$('#form').addEventListener('submit', (e) => { e.preventDefault(); search(); if (!$('#results').hidden) $('#results').scrollIntoView(); });
$('#more').addEventListener('click', () => { show(Infinity); $('#list').children[FIRST].querySelector('a')?.focus({ preventScroll: true }); });
$('#clear').addEventListener('click', () => { $('#form').reset(); search(); $('#q').focus(); });

(async () => {
  for (const [url, live] of SOURCES) {
    try {
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const rows = parse(await res.text()).filter((r) => clean(r['Plan Name']));
      plans = rows.filter((r) => /^https:/.test(clean(r['PDF Link']))).map(toPlan);
      if (plans.length) return start(live);
    } catch (e) { console.warn(e); }
  }
  $('#lede').textContent = 'The plans could not be loaded. Please try again later.';
})();

// Introduction text: four lines or fewer stay in the first column; longer text runs in two.
function fitIntro(c){c.classList.add('one');let n=0;for(const p of c.children)n+=Math.round(p.offsetHeight/parseFloat(getComputedStyle(p).lineHeight));c.classList.toggle('one',n<=4)}
const introSizes=new ResizeObserver(es=>requestAnimationFrame(()=>es.forEach(e=>fitIntro(e.target))));
document.querySelectorAll('.intro .cols').forEach(c=>introSizes.observe(c));
