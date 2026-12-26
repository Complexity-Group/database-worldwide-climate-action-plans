'use strict';
const SOURCES = [
  ['https://docs.google.com/spreadsheets/d/e/2PACX-1vQWpu3UTDV3N7H6nSoZz8WKvNOlyOvs68csPa0yfGz5iekIOESFQKxakPDKXTkNLS6JyokAiFrMUeah/pub?gid=1929672315&single=true&output=csv', true],
  ['data/climate_action_plans.csv', false],
];
// Spelling variants in the sheet, merged so that each tag appears once in the filters
const SAME = { wetlands: 'Wetland', floodplains: 'Floodplain', coasta: 'Coastal', watshoe: 'Washoe' };
const LEVELS = { country: 'Country', state: 'State', county: 'County', city: 'City', tribe: 'Tribe' };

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
  const full = clean(r['Plan Name']), name = full.replace(/^Climate Action Plan\s*-\s*/i, '');
  const level = LEVELS[(name.match(/^(country|state|county|city|tribe) of/i) || [])[1]?.toLowerCase()] || 'Other';
  const country = clean(r.Country), state = clean(r['US State']), county = clean(r.County).replace(/ County$/i, '');
  const p = { level, country, state, link: clean(r['PDF Link']),
    title: level === 'Country' ? country : level === 'Tribe' && clean(r.Tribe) ? `${clean(r.Tribe)} Tribe` : name.split(',')[0],
    place: [level === 'City' && county && `${county} County`, level !== 'State' && state, level !== 'Country' && country].filter(Boolean).join(', '),
    tribes: tags(r.Tribe), eco: tags(r['Terrestrial Ecosystem'], r['Aquatic Ecosystem']), land: tags(r['Human Landscape']), sectors: tags(r.Sectors), topics: tags(r.Topics) };
  p.text = [full, r.Continent, country, state, county, clean(r.City), p.level, ...p.tribes, ...p.eco, ...p.land, ...p.sectors, ...p.topics].join(' ').toLowerCase();
  return p;
}

const FIRST = 8; // plans shown before "Show all"
let plans = [], hits = [];
const FILTERS = { level: (p) => [p.level], country: (p) => [p.country], state: (p) => [p.state], eco: (p) => p.eco, sector: (p) => p.sectors, topic: (p) => p.topics };

function item(p) {
  const li = el('li');
  li.append(el('h3', p.title), el('p', [p.level, p.place].filter(Boolean).join(' · '), 'pl'));
  if (/^https:\/\//.test(p.link)) {
    const a = el('a', 'Open PDF ↗'); a.href = p.link; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `Open PDF: ${p.title} (opens in a new tab)`); li.append(a);
  }
  const dl = el('dl');
  for (const [k, v] of [['Topics', p.topics], ['Sectors', p.sectors], ['Ecosystems', p.eco], ['Landscape', p.land], ['Tribes', p.level === 'Tribe' ? [] : p.tribes]]) if (v.length) dl.append(el('dt', k), el('dd', v.join(', ')));
  li.append(dl.children.length ? dl : el('p', 'Not tagged yet', 'pl'));
  return li;
}
function search() {
  const terms = $('#q').value.toLowerCase().split(/\s+/).filter(Boolean);
  const on = Object.entries(FILTERS).filter(([id]) => $('#' + id).value);
  hits = plans.filter((p) => terms.every((t) => p.text.includes(t)) && on.every(([id, get]) => get(p).includes($('#' + id).value)));
  $('#count').textContent = hits.length === plans.length ? `All ${plans.length} plans` : hits.length ? `${plural(hits.length, 'plan')} found` : 'No plans found';
  $('#clear').hidden = !(terms.length || on.length);
  show(FIRST);
}
function show(n) {
  $('#list').replaceChildren(...(hits.length ? hits.slice(0, n).map(item) : [el('li', 'Try fewer words or clear a filter.', 'none')]));
  $('#more').hidden = hits.length <= n;
  $('#more').textContent = `Show all ${hits.length} plans`;
}
function bars(id, get) {
  const n = new Map(); for (const p of plans) for (const t of get(p)) n.set(t, (n.get(t) || 0) + 1);
  const rows = [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), max = rows[0]?.[1];
  $(id).replaceChildren(...rows.map(([t, v]) => {
    const row = el('div', null, 'row'), b = el('div', null, 'b'), bar = el('i'), wrap = el('div', null, 'bars');
    bar.style.cssText = `width:calc((100% - 34px)*${v / max});background:var(--new)`; b.append(bar, el('em', v)); wrap.append(b); row.append(el('div', t, 'name'), wrap); return row;
  }));
  return rows;
}
function start(live) {
  const order = ['Country', 'State', 'County', 'City', 'Tribe', 'Other'];
  plans.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.title.localeCompare(b.title));
  for (const [id, get] of Object.entries(FILTERS)) {
    const v = [...new Set(plans.flatMap(get).filter(Boolean))];
    v.sort(id === 'level' ? (a, b) => order.indexOf(a) - order.indexOf(b) : undefined);
    $('#' + id).append(...v.map((t) => new Option(t, t)));
  }
  const topics = bars('#b-topics', (p) => p.topics); bars('#b-sectors', (p) => p.sectors);
  const countries = new Set(plans.map((p) => p.country).filter(Boolean)).size, count = (f) => plans.filter(f).length;
  const byState = [...plans.reduce((m, p) => (p.state ? m.set(p.state, (m.get(p.state) || 0) + 1) : m), new Map())].sort((a, b) => b[1] - a[1])[0];
  $('#headline').replaceChildren(el('mark', plural(plans.length, 'plan')), ` from ${plural(countries, 'country', 'countries')}, in one searchable place`);
  $('#lede').textContent = byState ? `So far, ${byState[1]} of the ${plans.length} are from ${byState[0]}. The database grows as plans are added.` : 'The database grows as plans are added.';
  $('#kpis').replaceChildren(...[['Plans', plans.length, 'with a link to each document'], ['National and state', count((p) => p.level === 'Country' || p.level === 'State'), 'plans for a whole country or state'],
    ['Local and tribal', count((p) => ['County', 'City', 'Tribe'].includes(p.level)), 'plans for counties, cities and tribes'], ['Most common topic', topics[0]?.[1] ?? '–', topics[0] ? `plans tagged “${topics[0][0]}”` : '']]
    .map(([l, v, n]) => { const k = el('div', null, 'kpi'); k.append(el('div', l, 'l'), el('div', v, 'v'), el('div', n, 'n')); return k; }));
  $('#status').textContent = live ? 'This page is showing the live list from a Google Sheet kept by Complexity Group.' : 'The Google Sheet could not be reached, so this page is showing a copy saved on December 26, 2026.';
  search();
}
$('#form').addEventListener('input', search);
$('#form').addEventListener('submit', (e) => { e.preventDefault(); search(); $('#results').scrollIntoView(); });
$('#more').addEventListener('click', () => { show(Infinity); $('#list').children[FIRST].querySelector('a')?.focus({ preventScroll: true }); });
$('#clear').addEventListener('click', () => { $('#form').reset(); search(); $('#q').focus(); });

(async () => {
  for (const [url, live] of SOURCES) {
    try {
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      plans = parse(await res.text()).filter((r) => clean(r['Plan Name'])).map(toPlan);
      if (plans.length) return start(live);
    } catch (e) { console.warn(e); }
  }
  $('#count').textContent = 'The plans could not be loaded. Please try again later.';
})();
