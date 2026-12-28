/* Areas you can pick, draw or export, and what is inside them. Coordinates are flat units. Rings hold them times 4, like data.json. */
import { S } from './render.js';
import { trace, flat, lonlat, METRES } from './projection.js';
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
export const boundary = a => ({ type: 'Feature', properties: { name: a.t }, geometry: { type: 'MultiPolygon', coordinates: rings(a) } });
/* outer rings with their holes, as GeoJSON wants them */
function rings(a) { const L = a.r.map(g => { const p = []; for (let i = 0; i < g.length; i += 2) p.push(lonlat(g[i] / 4, g[i + 1] / 4).map(v => +v.toFixed(6))); p.push(p[0]); return { g, p }; }), depth = q => L.filter(o => o != q && contains({ r: [o.g], bb: bounds([o.g]) }, q.g[0] / 4, q.g[1] / 4)).length, out = L.filter(q => depth(q) % 2 == 0); return out.map(o => [o.p, ...L.filter(q => depth(q) % 2 && contains({ r: [o.g], bb: bounds([o.g]) }, q.g[0] / 4, q.g[1] / 4)).map(q => q.p)]); }

/* people by small census area: site/people.json. Each area counts where its middle falls inside. */
let folk = null;
export async function people(a) {
  folk ??= await fetch('people.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => ({ year: j.census, L: j.areas.map(([lo, la, n, u]) => [...flat(lo, la), n, u]) })).catch(() => null);
  if (!folk) return null; let n = 0, u = 0, c = 0; for (const p of folk.L) if (contains(a, p[0], p[1])) { n += p[2]; u += p[3]; c++; } const r = v => v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100; return { n: r(n), u: r(u), c, year: folk.year };
}
export const inside = (a, k) => S.D.p.filter(p => p.k == k && (k != 'fire' || p.s) && (!a || contains(a, p.x, p.y)));
export const highrises = a => S.D.tow.filter(q => contains(a, q[0], q[1])).length;
export const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) * METRES / 1000;
/* what each unit code means: P332 is Pumper 332 */
export const unitType = u => { const c = /^[A-Z]+/.exec(u)[0]; return STATION_TYPES[c] || c; };
