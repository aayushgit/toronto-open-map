/* Areas you can pick, draw or export, and what is inside them. Coordinates are flat units. Rings hold them times 4, like data.json. */
import { S } from './render.js';
import { trace, METRES } from './projection.js';
import { STATION_TYPES } from './styles.js';

const bounds = r => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const g of r) for (let i = 0; i < g.length; i += 2) { a = Math.min(a, g[i]); c = Math.max(c, g[i]); b = Math.min(b, g[i + 1]); d = Math.max(d, g[i + 1]); } return [a / 4, b / 4, c / 4, d / 4]; };
const make = (t, sub, r, x = {}) => ({ t, sub, r, bb: bounds(r), ...x });
/* from a ward, a neighbourhood or a station's run area */
export function areaOf(o) {
  if (!o) return null; if (o.area) return o.area; if (o.k == 'fire') { const q = S.D.run[o.s]; return q && q.r ? make(`Station ${o.s} run area`, 'Run area', q.r, { run: o.s }) : null; }
  return o.r && o.bb ? o.i ? make(`Ward ${o.i}, ${o.n}`, 'Ward', o.r, { ward: o.i }) : make(o.n, 'Neighbourhood', o.r) : null;
}
export const polygon = (pts, t = 'Drawn area') => make(t, 'Drawn on the map', [pts.flat().map(v => v * 4)]);
export const circle = (x, y, metres, t) => { const p = []; for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36; p.push([x + Math.cos(a) * metres / METRES, y + Math.sin(a) * metres / METRES]); } return make(t || `Within ${distance(metres)}`, 'Circle', [p.flat().map(v => v * 4)]); };
export const distance = m => m >= 1000 ? `${+(m / 1000).toFixed(m % 1000 ? 1 : 0)} km` : `${Math.round(m)} m`;
export const shapeArea = a => { if (a) a.path = trace(S.m, a.r, 4, 1); return a; };
export function contains(a, x, y) {
  const b = a.bb; if (x < b[0] || y < b[1] || x > b[2] || y > b[3]) return false; x *= 4; y *= 4; let r = false;
  for (const g of a.r) for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) if ((g[i + 1] > y) != (g[j + 1] > y) && x < (g[j] - g[i]) * (y - g[i + 1]) / (g[j + 1] - g[i + 1]) + g[i]) r = !r;
  return r;
}
export const km2 = a => Math.abs(a.r.reduce((s, g) => { let t = 0; for (let i = 0, j = g.length - 2; i < g.length; j = i, i += 2) t += g[j] * g[i + 1] - g[i] * g[j + 1]; return s + t; }, 0)) / 32 * METRES * METRES / 1e6;
export const inside = (a, k) => S.D.p.filter(p => p.k == k && (k != 'fire' || p.s) && (!a || contains(a, p.x, p.y)));
/* P332 is Pumper 332. Chiefs' cars are left out: the map marks district chiefs itself. */
const type = u => { const c = /^[A-Z]+/.exec(u)[0]; return STATION_TYPES[c] || c; };
export function trucks(p) { const n = {}; for (const u of p.u || []) if (!/^C\d/.test(u)) n[type(u)] = (n[type(u)] || 0) + 1; const O = Object.values(STATION_TYPES), L = Object.entries(n).sort((a, b) => O.indexOf(a[0]) - O.indexOf(b[0])).map(([t, k]) => k > 1 ? `${t} ×${k}` : t); return L.map((t, i) => i ? t[0].toLowerCase() + t.slice(1) : t).join(', '); }
/* the short form for the map and big posters: P A HR */
export const code = u => /^[A-Z]+/.exec(u)[0];
export function codes(p) { const n = {}, O = Object.keys(STATION_TYPES); for (const u of p.u || []) if (!/^C\d/.test(u)) n[code(u)] = (n[code(u)] || 0) + 1; return Object.entries(n).sort((a, b) => O.indexOf(a[0]) - O.indexOf(b[0])).map(([c, k]) => k > 1 ? `${c}×${k}` : c).join(' '); }
