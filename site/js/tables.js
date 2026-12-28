/* The three look-up lists, used beside the map, as CSV and on posters.
   Each is { t: title, h: headings, r: rows, note, go: what each row points at, kind: type of each row }. */
import { S } from './render.js';
import { KIND, STATION_TYPES } from './styles.js';
import { inside, trucks, codes, code, contains } from './area.js';

/* true when a ward covers part of an area, checked on a grid of points across the area */
function overlaps(a, w) { const [x0, y0, x1, y1] = a.bb, n = 24; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + .5) / n * (x1 - x0), y = y0 + (j + .5) / n * (y1 - y0); if (contains(a, x, y) && contains(w, x, y)) return true; } return false; }
const MEET = ['ven', 'arena', 'mall', 'cc', 'lib', 'wor'], one = k => k == 'lib' ? 'Library' : KIND[k].one;
export const TABLES = {
  who: ['Councillors', a => { const L = S.D.w.filter(w => !a || (a.ward ? a.ward == w.i : overlaps(a, w))), c = i => (S.council || {})[i] || {};
    return { h: ['Ward', 'Name', 'Councillor'], r: L.map(w => [w.i, w.n, c(w.i).name || 'Not listed']), x: { h: ['Phone', 'Email'], r: L.map(w => [c(w.i).phone || '', c(w.i).email || '']) }, go: L, note: 'From the City of Toronto, checked every morning.' }; }],
  trucks: ['Trucks at each station', (a, big) => { const L = inside(a, 'fire').sort((p, q) => p.s - q.s);
    return { h: ['Station', 'Trucks'], r: L.map(p => [p.s, (big ? codes : trucks)(p) || 'Not listed']), x: { h: ['Address', 'Unit codes'], r: L.map(p => [p.a, (p.u || []).join(' ')]) }, go: L, key: big ? Object.entries(STATION_TYPES).filter(([c]) => c != 'C' && L.some(p => (p.u || []).some(u => code(u) == c))).map(([c, t]) => `${c} ${t[0].toLowerCase() + t.slice(1)}`).join(', ') : '', note: 'Trucks are from a community list, not the City. Please confirm.' }; }],
  meet: ['Meeting places', (a, big) => { const of = k => inside(a, k).sort((p, q) => p.n.localeCompare(q.n));
    /* a poster of the whole city has room for the biggest places only, in one column under a heading for each type */
    if (big) { const heads = new Set, r = []; for (const k of MEET.slice(0, 3)) { heads.add(r.length); r.push([KIND[k].many]); for (const p of of(k)) r.push([p.n]); } return { h: ['Place'], r, heads, note: 'Community centres, libraries and places of worship are left off for space. Pick an area or download the list to see them.' }; }
    const L = MEET.flatMap(of);
    return { h: ['Place', 'Type'], r: L.map(p => [p.n, one(p.k)]), x: { h: ['Address', 'Details'], r: L.map(p => [p.a, p.q || '']) }, go: L, kind: L.map(p => p.k), note: 'From Toronto Open Data and City address points.' }; }]
};
/* big: a poster of the whole city, where only the larger places fit */
export async function build(id, a, big) { const [t, f] = TABLES[id], q = await f(a, big); return { ...q, id, t: a ? `${t}, ${a.t}` : t }; }
/* Excel runs cells that start with these signs, so they get a leading apostrophe */
const cell = v => { v = '' + v; if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
export const csv = q => '\uFEFF' + [[...q.h, ...q.x.h], ...q.r.map((r, i) => [...r, ...q.x.r[i]])].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
