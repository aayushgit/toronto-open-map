/* Tables for the lists window, the CSV download and posters. Each one is { t: title, h: headings, r: rows, note }. */
import { S } from './render.js';
import { KIND } from './styles.js';
import { inside, people, highrises, km2, far, unitType, circle, contains, distance } from './area.js';

const n0 = v => Math.round(v).toLocaleString('en-CA'), COMMAND = { 1: 'North', 2: 'East', 3: 'South', 4: 'West' };
const stations = a => inside(a, 'fire').sort((p, q) => p.s - q.s), units = p => p.u || [], ofType = p => units(p).filter(u => !/^C\d/.test(u));
const COMMUNITY = 'Apparatus and district chief stations are from community lists, not the City. Confirm before use.';
const office = r => [r.dc !== undefined && `District chief ${r.dc}`, r.co && 'Division command', r.fp !== undefined && 'Fire prevention office', r.pe && 'Public education office', r.tr && 'Training', r.xt].filter(Boolean).join(', ');

export const TABLES = {
  apparatus: ['Stations by apparatus', a => { const T = {}; for (const p of stations(a)) for (const u of units(p)) (T[unitType(u)] ??= []).push(u);
    return { h: ['Apparatus', 'Units', 'Where they are'], r: Object.entries(T).sort((x, y) => y[1].length - x[1].length).map(([k, L]) => [k, L.length, L.join(' ')]), note: COMMUNITY + ' The number in each unit is its station.' }; }],
  stations: ['Every station', a => ({ h: ['Station', 'Address', 'District', 'Apparatus', 'Offices'], r: stations(a).map(p => [p.s, p.a, p.d || 'Not confirmed', units(p).join(' ') || 'Not listed', office(p.r)]), note: COMMUNITY })],
  chief: ['Stations by district chief', a => { const T = {}; for (const p of stations()) (T[p.d || 'Not confirmed'] ??= []).push(p);
    return { h: ['District', 'Command', 'Chief at', 'Stations', 'Units'], r: Object.entries(T).filter(([, L]) => !a || L.some(p => contains(a, p.x, p.y))).map(([d, L]) => { const c = L.find(p => p.r.dc !== undefined); return [d, COMMAND[('' + L[0].s)[0]], c ? 'Station ' + c.s : 'Not listed', L.map(p => p.s).join(' '), L.reduce((n, p) => n + ofType(p).length, 0)]; }), note: COMMUNITY + ' District 12 was closed, and where its stations went is not published.' }; }],
  prevention: ['Fire prevention offices', a => ({ h: ['Office at', 'Address', 'Command', 'Area the City lists', 'Also there'], r: stations(a).filter(p => p.r.fp !== undefined).map(p => ['Station ' + p.s, p.a, COMMAND[('' + p.s)[0]], p.r.fp == 'Office' ? 'Not stated' : p.r.fp, [p.r.dc !== undefined && `District chief ${p.r.dc}`, p.r.co && 'Division command', p.r.xt].filter(Boolean).join(', ')]), note: 'From the City’s fire station layer. It does not say which stations each office covers.' })],
  places: ['Infrastructure and gathering places', a => ({ h: ['Type', 'Name', 'Address', 'Details'], r: (Object.keys(KIND).some(k => S.on[k]) ? Object.keys(KIND).filter(k => S.on[k]) : Object.keys(KIND)).flatMap(k => inside(a, k).sort((p, q) => p.n < q.n ? -1 : 1).map(p => [KIND[k].one, p.n, p.a, p.q || ''])), note: Object.keys(KIND).some(k => S.on[k]) ? 'Lists the place types that are switched on in the layer list.' : 'Lists every place type. Switch some on in the layer list to see only those.' })],
  inside: ['What is inside', async a => { if (!a) return { h: [], r: [], note: 'Choose or draw an area first.' }; const f = await people(a), hosp = inside(a, 'hosp'), names = L => L.length && L.length <= 6 ? L.map(p => p.n).join('; ') : '', R = [['Area', km2(a).toFixed(km2(a) < 1 ? 2 : 1) + ' km²', '']];
    const wd = a.ward && S.D.w[a.ward - 1]; if (wd) { R.push([`People living here, ${S.popYear || 2021}`, n0(wd.p), '']); if (f && f.year == (S.popYear || 2021)) R.push(['Of them, under 18', 'About ' + n0(f.u), '']); }
    else if (f) R.push([`People living here, ${f.year}`, 'About ' + n0(f.n), f.c < 6 ? 'Rough: very few census areas fall inside' : ''], ['Of them, under 18', 'About ' + n0(f.u), '']);
    R.push(['High-rises', n0(highrises(a)), '']); const s = stations(a); R.push(['Fire stations', s.length, s.map(p => p.s).join(' ')]); const E = hosp.filter(p => /^Em/.test(p.q)); R.push(['Emergency departments', E.length, names(E)]);
    for (const [k, t] of [['police', 'Police stations'], ['ems', 'Paramedic stations']]) { const L = inside(a, k); R.push([t, L.length, k == 'police' ? names(L) : '']); }
    for (const k in KIND) { const L = inside(a, k); if (L.length) R.push([KIND[k].many, L.length, names(L)]); } const l = inside(a, 'lib'), w = inside(a, 'wat'); if (l.length) R.push(['Libraries', l.length, names(l)]); if (w.length) R.push(['Water and wastewater plants', w.length, names(w)]);
    return { h: ['What', 'How many', 'Names'], r: R, note: 'People are counted at home, from the census. Workdays downtown differ a lot.' }; }],
  near: ['Closest to the incident', () => { const q = S.plan && S.plan.at; if (!q) return { h: [], r: [], note: 'Place the incident on the map first, under Incident plan.' };
    const c = { x: q[0], y: q[1] }, out = Math.max(0, ...S.plan.zones), rank = (L, n) => L.map(p => [far(p, c), p]).sort((x, y) => x[0] - y[0]).slice(0, n), clear = L => L.filter(p => far(p, c) * 1000 > out), row = (t, L, f) => L.map(([d, p]) => [t, p.n, f ? f(p) : p.a, d.toFixed(1)]);
    return { h: ['For', 'Place', 'Details', 'km'], r: [...row('Response', rank(inside(0, 'fire'), 6), p => units(p).join(' ') || p.a), ...row('Emergency department', rank(inside(0, 'hosp').filter(p => /^Em/.test(p.q)), 3)), ...row('Reception centre option', rank(clear([...inside(0, 'cc'), ...inside(0, 'arena')]), 4)), ...row('Rapid transit', rank(inside(0, 'sta'), 2), p => p.a), ...row('TTC garage, for buses', rank(inside(0, 'ttcy').filter(p => /bus|Wheel/.test(p.n)), 1)), ...row('City yard', rank(inside(0, 'yard'), 1))],
      note: `Straight-line distance, not travel time.${out ? ` Reception centre options are outside the ${distance(out)} zone.` : ''} None of these sites has been asked or booked.` }; }]
};
export async function build(id, a) { const [t, f] = TABLES[id], q = await f(a); return { ...q, t: a && !['near'].includes(id) ? id == 'inside' ? `Inside ${a.t}` : `${t}, ${a.t}` : t }; }
/* Excel runs cells that start with these signs, so they get a leading apostrophe */
const cell = v => { v = '' + v; if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
export const csv = q => '\uFEFF' + [q.h, ...q.r].map(r => r.map(cell).join(',')).join('\r\n') + (q.note ? `\r\n\r\n${cell(q.note)}` : '') + '\r\n';
