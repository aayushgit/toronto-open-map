/* Incident plan: IMS symbols, zones and lines on the map. It is kept in this browser only. */
import { S, text } from './render.js';
import { P, trace, METRES } from './projection.js';
import { font } from './styles.js';
import { circle, polygon, distance } from './area.js';

/* Shapes follow Ontario's IMS Guidance 2.0, appendix B. The last three are not IMS symbols. */
export const SYMBOLS = {
  ICP: ['Incident command post', 'split'], S: ['Staging area', 'ring'], B: ['Base', 'ring'], C: ['Camp', 'ring'], EOC: ['Emergency operations centre', 'box'], EIC: ['Emergency information centre', 'box', '?'], ITC: ['Incident telecommunications centre', 'box'], FFAC: ['Family and friends assistance centre', 'box'],
  H: ['Helibase', 'ring'], HS: ['Helispot', 'solid', 'H'], A: ['Air base', 'ring'], M: ['Marine base', 'ring'], AC: ['Area command post', 'half', 'Area'], RC: ['Reception or evacuation centre', 'tag'], TR: ['Triage and treatment', 'tag'], X: ['Road closed', 'cross']
};
export const ZONES = [['Hot zone', '#d4281a'], ['Warm zone', '#f0a500'], ['Cold zone', '#2e8b3d']], WINDS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const LINES = { closed: ['Road closure line', '#d4281a'], evac: ['Evacuation area', '#7a1fa2'], control: ['Control line', '#1c1c1e'] };
export const blank = () => ({ name: '', op: '', by: '', at: null, zones: [0, 0, 0], wind: '', down: 0, pts: [], lines: [] });
/* a saved plan can come from someone else's file, so nothing in it is trusted */
export function clean(j) {
  const q = blank(), s = (v, n) => typeof v == 'string' ? v.slice(0, n) : '', xy = v => Array.isArray(v) && v.length == 2 && v.every(n => Number.isFinite(n) && Math.abs(n) < 2e4) ? [+v[0], +v[1]] : null, m = v => Math.min(20000, Math.max(0, Math.round(+v || 0)));
  if (!j || typeof j != 'object') return q; q.name = s(j.name, 80); q.op = s(j.op, 80); q.by = s(j.by, 60); q.at = xy(j.at); q.zones = [0, 1, 2].map(i => m((j.zones || [])[i])); q.wind = WINDS.includes(j.wind) ? j.wind : ''; q.down = m(j.down);
  for (const p of (Array.isArray(j.pts) ? j.pts : []).slice(0, 200)) { const at = xy(p && p.at); if (at && Object.hasOwn(SYMBOLS, p.t)) q.pts.push({ t: p.t, at, n: s(p.n, 60) }); }
  for (const l of (Array.isArray(j.lines) ? j.lines : []).slice(0, 100)) { const r = (Array.isArray(l && l.r) ? l.r : []).slice(0, 500).map(xy).filter(Boolean); if (r.length > 1 && Object.hasOwn(LINES, l.t)) q.lines.push({ t: l.t, r, n: s(l.n, 60) }); } return q;
}
export const empty = q => !q || !q.name && !q.at && !q.pts.length && !q.lines.length;
export const number = p => { const L = S.plan.pts.filter(q => q.t == p.t); return L.length > 1 || p.t == 'HS' ? L.indexOf(p) + 1 : 0; };
/* everything on the plan, as a box in flat units */
export function extent(q) { const L = [...q.pts.map(p => p.at), ...q.lines.flatMap(l => l.r)], add = a => a && L.push([a.bb[0], a.bb[1]], [a.bb[2], a.bb[3]]); if (q.at) L.push(q.at); add(outer(q)); add(downwind(q)); if (!L.length) return null; const X = L.map(p => p[0]), Y = L.map(p => p[1]), b = [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], g = Math.max(0, 90 - (b[2] - b[0])) / 2; return [b[0] - g, b[1] - g, b[2] + g, b[3] + g]; }
export const outer = q => q.at && Math.max(...q.zones) ? circle(...q.at, Math.max(...q.zones), `${distance(Math.max(...q.zones))} around ${q.name || 'the incident'}`) : null;
/* Downwind box as in the Emergency Response Guidebook: as wide as it is long, starting at the incident. */
const NORTH = 17.212 * Math.PI / 180;
export function downwind(q) { if (!q.at || !q.wind || !q.down) return null; const a = WINDS.indexOf(q.wind) * Math.PI / 8 + Math.PI + NORTH, f = [Math.sin(a), -Math.cos(a)], s = [-f[1], f[0]], d = q.down / METRES, c = (u, w) => [q.at[0] + f[0] * u + s[0] * w, q.at[1] + f[1] * u + s[1] * w]; return polygon([c(0, -d / 2), c(d, -d / 2), c(d, d / 2), c(0, d / 2)], `Downwind of ${q.name || 'the incident'}`); }

export function mark(g, m, t, n, x, y, s, hot) {
  const [, k, w] = SYMBOLS[t], L = (w || t) + (k == 'solid' ? '-' + (n || 1) : k == 'tag' || k == 'cross' || t == 'EIC' ? '' : n || ''); g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'butt';
  const f = z => { g.font = `700 ${z}px ${m.body}`; g.textAlign = 'center'; g.textBaseline = 'middle'; }, halo = hot ? '#ffd60a' : '#fff'; f(13); const W = Math.max(26, g.measureText(L).width + 10);
  if (k == 'ring' || k == 'solid') { g.beginPath(); g.arc(0, 0, 15.5, 0, 7); g.fillStyle = halo; g.fill(); g.beginPath(); g.arc(0, 0, 12.6, 0, 7); g.fillStyle = k == 'solid' ? '#111' : '#fff'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2.6; g.stroke(); f(L.length > 2 ? 10.5 : L.length > 1 ? 12.5 : 16); g.fillStyle = k == 'solid' ? '#fff' : '#111'; g.fillText(L, 0, 1); }
  else if (k == 'split' || k == 'half') { g.fillStyle = halo; g.fillRect(-16, -16, 32, 32); g.fillStyle = '#fff'; g.fillRect(-13, -13, 26, 26); g.beginPath(); g.moveTo(-13, 13); if (k == 'split') { g.lineTo(13, 13); g.lineTo(13, -13); g.closePath(); g.fillStyle = '#111'; g.fill(); } else g.lineTo(13, -13); g.strokeStyle = '#111'; g.lineWidth = 2.2; g.stroke(); g.strokeRect(-13, -13, 26, 26); if (k == 'half') { f(8); g.fillStyle = '#111'; g.fillText('Area', -3, -7); } }
  else if (k == 'cross') { for (const [c, z] of [[halo, 9], ['#d4281a', 5]]) { g.strokeStyle = c; g.lineWidth = z; g.lineCap = 'round'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, 8); g.moveTo(8, -8); g.lineTo(-8, 8); g.stroke(); } }
  else { const r = k == 'tag' ? 11 : 0; g.beginPath(); g.roundRect(-W / 2 - 3, -14, W + 6, 28, r + 2); g.fillStyle = halo; g.fill(); g.beginPath(); g.roundRect(-W / 2, -11, W, 22, r); g.fillStyle = k == 'tag' ? (t == 'TR' ? '#b3261e' : '#5b2a86') : '#fff'; g.fill(); g.strokeStyle = '#111'; g.lineWidth = k == 'tag' ? 1.2 : 2.2; g.stroke(); g.fillStyle = k == 'tag' ? '#fff' : '#111'; f(t == 'EIC' ? 17 : 13); g.fillText(L, 0, 1); }
  g.restore();
}
/* zones and lines go under the names, in sheet units */
export function under(g, v) {
  const q = v.noPlan ? null : S.plan, u = 1 / v.k, m = S.m; if (!q) return; const st = (p, c, w, d) => { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash((d || []).map(x => x * u)); g.stroke(p); };
  if (q.at) { [...ZONES.keys()].filter(i => q.zones[i]).sort((a, b) => q.zones[b] - q.zones[a]).forEach(i => { const p = trace(m, circle(...q.at, q.zones[i]).r, 4, 1); g.fillStyle = ZONES[i][1] + '1f'; g.fill(p); st(p, '#fff', 4.6); st(p, ZONES[i][1], 2.6); }); const d = downwind(q); if (d) { const p = trace(m, d.r, 4, 1); g.fillStyle = 'rgba(230,110,0,.13)'; g.fill(p); st(p, '#fff', 4.4); st(p, '#d95f00', 2.4, [10, 6]); } }
  for (const l of q.lines) { const c = LINES[l.t][1], p = trace(m, [l.r.flat()], 1, l.t == 'evac'); if (l.t == 'evac') { g.fillStyle = c + '26'; g.fill(p); } st(p, '#fff', l.t == 'closed' ? 8 : 5.4); st(p, c, l.t == 'closed' ? 5 : 3, l.t == 'evac' ? [12, 5] : l.t == 'control' ? [3, 5] : null); }
  const d = S.draft; if (d && d.r.length) { const p = trace(m, [d.r.flat()], 1, d.close && d.r.length > 2); if (d.close) { g.fillStyle = 'rgba(20,90,200,.14)'; g.fill(p); } st(p, '#fff', 5); st(p, '#1450c8', 2.8, [7, 5]); } g.setLineDash([]);
}
export function over(g, v, inn) {
  const q = v.noPlan ? null : S.plan, m = S.m, at = p => { const [x, y] = P(m, ...p); return [x * v.k + v.tx, y * v.k + v.ty]; };
  if (q) {
    if (q.at) { for (const i of [0, 1, 2]) if (q.zones[i] && q.zones[i] / METRES * v.k > 50) { const [x, y] = at([q.at[0], q.at[1] + q.zones[i] / METRES]); if (inn(x, y)) text(g, `${ZONES[i][0]} ${distance(q.zones[i])}`, x, y, font(m, 12, 1), ZONES[i][1], '#fff', 4); }
      const [x, y] = at(q.at); if (inn(x, y)) { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 8 : 16; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath(); g.fillStyle = '#ffd400'; g.fill(); g.strokeStyle = '#b3120a'; g.lineWidth = 2.6; g.stroke(); } }
    for (const p of q.pts) { const [x, y] = at(p.at); if (!inn(x, y)) continue; mark(g, m, p.t, number(p), x, y, v.hi ? .92 : 1, S.sel && S.sel.ims == p); if (p.n) text(g, p.n, x, y + 23, font(m, 12, 1), '#111', '#fff', 4); }
    if (q.at && q.name) { const [x, y] = at(q.at); if (inn(x, y)) text(g, q.name, x, y + 27, font(m, 13.5, 1), '#8f1008', '#fff', 4.5); }
  }
  if (S.draft) for (const p of S.draft.r) { const [x, y] = at(p); g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#1450c8'; g.lineWidth = 2.6; g.stroke(); }
}
