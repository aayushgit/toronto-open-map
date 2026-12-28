/* Draws the map: the same code paints the screen and the exported poster. */
import { P, unP, lift, metres, trace, pieces, unpack, flat, WORLD } from './projection.js';
import { STYLES, HIGHWAYS, PLACES, KIND, font, titleFont } from './styles.js';
import { icon, marker, tree } from './icons.js';
import { shapeArea, codes } from './area.js';

export const S = { m: STYLES.story, on: {}, D: null, sel: null, hover: null, mine: [], area: null, draft: null, redraw: () => {} };
const FO = .76, CELL = 400, Q = 20;                      // street files were cut on the 0.76 sheet
const img = s => { const i = new Image(); i.onload = () => S.redraw(); i.src = s; return i; }, ok = i => i && i.complete && i.naturalWidth;
const pics = {}, pic = s => pics[s] ??= img(s);

/* ---- shapes, prepared once for each style */
export function prepare() {
  const { D, m } = S; if (!D || D.ready == m.id) return; D.ready = m.id;
  for (const q of [...D.n, ...D.w]) { q.path = trace(m, q.r, 4, 1); [q.lx, q.ly] = P(m, ...q.l); q.sbb = sheetBox(q.bb); }
  for (const i in D.run) { const q = D.run[i]; if (q.r) { q.path = trace(m, q.r, 4, 1); q.sbb = sheetBox(q.bb); } }
  for (const q of D.inf) q.path = trace(m, q.r, 4, 0); D.wardLines = trace(m, D.wbl, 4, 0); D.hwLines = roads ? trace(m, roads.hw, 3, 0) : new Path2D;
  for (const p of D.p) [p.sx, p.sy] = P(m, p.x, p.y);
  for (const t of D.t) t.path = trace(m, [t.p.flat()], 1, 0);
  D.city = trace(m, D.cityr, 4, 1); D.land = new Path2D; for (const r of D.landr) { r.forEach((v, i) => i % 2 || (i ? D.land.lineTo(v / 4, r[i + 1] / 4 * m.F) : D.land.moveTo(v / 4, r[i + 1] / 4 * m.F))); D.land.closePath(); }
  for (const l of S.mine) shape(l); if (S.area) shapeArea(S.area);
  for (const c in cells) delete cells[c]; squares.clear(); labels.key = '';
  // which ward is where, on a coarse grid, for placing names
  const c = document.createElement('canvas'); c.width = WORLD.w / 10; c.height = Math.ceil(WORLD.h * m.F / 10); const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.scale(.1, .1);
  for (const w of D.w) { g.fillStyle = `rgb(${w.i * 10},0,0)`; g.fill(w.path); }
  const d = g.getImageData(0, 0, c.width, c.height).data; D.wardAt = (x, y) => { const i = x / 10 | 0, j = y / 10 | 0; return i < 0 || j < 0 || i >= c.width || j >= c.height ? 0 : d[(j * c.width + i) * 4] / 10; };
  for (const w of D.w) { w.spots = []; const [a, b, e, f] = w.sbb, st = Math.max(14, Math.sqrt((e - a) * (f - b) / 420)); const o = w.a < 25 ? .4 : 0, dx = (e - a) * o, dy = (f - b) * o; for (let y = b + st / 2 - dy; y < f + dy; y += st) for (let x = a + st / 2 - dx; x < e + dx; x += st) { const n = D.wardAt(x, y); if (n == w.i || o && !n) w.spots.push([x, y]); } }   // small wards may borrow the lake
}
function sheetBox(b) { const m = S.m; return [b[0], b[1] * m.F - (m.lift ? lift(m, (b[0] + b[2]) / 2, b[1] + 20) : 0), b[2], b[3] * m.F]; }
/* a layer that somebody added */
export function shape(l) {
  const m = S.m; for (const f of l.f) { f.pts = (f.points || []).map(p => P(m, ...flat(...p))); f.path = null;
    if (f.lines) f.path = trace(m, f.lines.map(r => r.flatMap(p => flat(...p))), 1, 0); if (f.rings) f.path = trace(m, f.rings.map(r => r.flatMap(p => flat(...p))), 1, 1); f.area = !!f.rings; }
}

/* ---- the base picture */
let roads = null; export const setRoads = r => { roads = {}; for (const k in r) roads[k] = k == 'riv' ? r[k].map(([w, b]) => [w, pieces(b)]) : pieces(r[k]); };
const DX = 2200, DY = 2150, DH = 4170;                  // where the Depth pictures sit
function pictures(g, v) {
  const { m, D } = S, s = v.k * v.q;
  if (m.id == 'story') {
    const o = pic('map-overview.webp');   // past the edge of the painting, mirror it
    if (ok(o) && (v.x0 < 0 || v.y0 < 0 || v.x1 > 10100 || v.y1 > 8172)) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) { g.save(); g.translate(i < 0 ? 0 : i ? 20200 : 0, j < 0 ? 0 : j ? 16344 : 0); g.scale(i ? -1 : 1, j ? -1 : 1); g.drawImage(o, 0, 0, 10100, 8172); g.restore(); }
    if (ok(pic('map-overview.webp'))) g.drawImage(pic('map-overview.webp'), 0, 0, 10100, 8172); else v.waiting = 1;
    if (s > .27) for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) put(`map-${r}-${c}.webp`, c * 2020, r * 2043, 2020, 2043);
  } else if (m.id == 'depth') {
    g.fillStyle = m.land; g.fill(D.land);
    if (!S.on.bld) { const o = pic('depth-bare.webp'); if (ok(o)) g.drawImage(o, DX, DY, 7400, DH); else v.waiting = 1; return; }
    const o = pic('depth-overview.webp'); if (ok(o)) g.drawImage(o, DX, DY, 7400, DH); else v.waiting = 1;
    if (s > .33) { const L = s > 1.15 ? 2 : 1, n = 1850 / L; for (let r = 0; r < (L == 2 ? 5 : 3); r++) for (let c = 0; c < 4 * L; c++) put(`depth-${L}-${r}-${c}.webp`, DX + c * n, DY + r * n, n, n, L); }
  }
  function put(f, x, y, w, h, L) { if (x > v.x1 || x + w < v.x0 || y > v.y1 || y + h < v.y0) return; const t = pic(f); if (ok(t)) L ? g.drawImage(t, x, y, t.naturalWidth / L, t.naturalHeight / L) : g.drawImage(t, x, y); else v.waiting = 1; }
}
/* Modern is drawn from lines, so it stays sharp at any size */
let plan = null;
function modern(g, v) {
  const { m, D } = S; if (!roads) { v.waiting = 1; return; }
  if (!plan) {
    plan = { loc: {} }; for (const k of ['hw', 'ma', 'mi', 'co', 'rail']) plan[k] = trace(m, roads[k], 3, 0); plan.park = trace(m, roads.park, 3, 1); plan.wat = trace(m, roads.wat, 3, 1); plan.riv = roads.riv.map(([w, r]) => [w, trace(m, r, 3, 0)]);
    for (const r of roads.lo) { const i = (r[0] / 3 / 800 | 0) + '-' + (r[1] / 3 / 800 | 0); trace(m, [r], 3, 0, plan.loc[i] ??= new Path2D); }
  }
  const u = 1 / v.k, k = v.k, st = (p, c, w) => { g.strokeStyle = c; g.lineWidth = w * u; g.stroke(p); };
  g.fillStyle = m.land; g.fill(D.land); g.fill(D.city); g.fillStyle = m.park; g.fill(plan.park);
  for (const [w, p] of plan.riv) st(p, m.water, Math.max(w > 5 ? 1.2 : .5, w * k * .8)); g.fillStyle = m.water; g.fill(plan.wat);
  g.lineCap = g.lineJoin = 'round'; const w = (a, b) => Math.max(a, b * k), L = [];
  if (k * v.q > .55 || v.hi && k > .09) { const lw = w(v.hi ? .45 : .6, 1.25), c = []; for (const i in plan.loc) { const [a, b] = i.split('-'); if (a * 800 < v.x1 + 100 && (+a + 1) * 800 > v.x0 - 100 && b * 800 < v.y1 + 100 && (+b + 1) * 800 > v.y0 - 100) c.push(plan.loc[i]); } if (k > .5) for (const p of c) st(p, m.roads.lo[1], lw + 1); for (const p of c) st(p, k > .5 ? m.roads.lo[0] : '#dcd5cb', lw); }
  if (k > .16 || v.hi) L.push(['co', w(.7, 2.3), k > .3]); L.push(['mi', w(1.1, 3), 1], ['ma', w(1.5, 3.8), 1], ['hw', w(2.4, 4.6), 1]);
  for (const [n, lw, e] of L) if (e) st(plan[n], m.roads[n][1], lw + 1.1); for (const [n, lw, e] of L) st(plan[n], !e ? '#d6cec3' : m.roads[n][0], lw);
}

/* ---- street level: parks, streets and every building, from t/ */
const packs = {}, cells = {}, RW = [3.4, 3.1, 2.4, 1.7, 1.25, .6, .28];
function cell(x, y) {
  const id = x + '-' + y; if (cells[id]) return cells[id]; if (!S.D.has.has(id)) return null;
  const c = cells[id] = { ready: false }, bk = (x >> 1) + '-' + (y >> 1), m = S.m;
  (packs[bk] ??= fetch(`t/${bk}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete packs[bk]; throw e; })).then(j => { if (cells[id] == c && S.m == m) { build(c, j[id], x * CELL, y * CELL, m); c.ready = true; S.redraw(); } }).catch(() => { delete cells[id]; });
  return c;
}
function build(c, j, ox, oy, m) {
  const pt = (x, y) => P(m, x, y / FO);
  const run = (p, a, i, e, close) => { const s = i; for (; i < e; i += 2) { const q = pt(ox + a[i] / Q, oy + a[i + 1] / Q); i == s ? p.moveTo(...q) : p.lineTo(...q); } if (close) p.closePath(); };
  const recs = (b, f) => { const a = unpack(b); for (let i = 0; i < a.length; i += a[i] + 1) f(a, i + 1, i + 1 + a[i]); };
  c.park = new Path2D; c.water = new Path2D; c.rail = new Path2D; c.riv = [0, 0, 0, 0].map(() => new Path2D); c.road = RW.map(() => new Path2D); c.names = []; c.trees = [];
  recs(j.p, (a, i, e) => { run(c.park, a, i, e, 1); if (m.id != 'story') return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let k = i; k < e; k += 2) { x0 = Math.min(x0, a[k]); x1 = Math.max(x1, a[k]); y0 = Math.min(y0, a[k + 1]); y1 = Math.max(y1, a[k + 1]); }
    for (let y = y0 + 30; y < y1; y += 74) for (let x = x0 + 30; x < x1; x += 74) { const h = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758) % 1, X = x + h * 50 - 25, Y = y + (h * 7 % 1) * 50 - 25; if (h < .62 && within(a, i, e, X, Y)) c.trees.push(...pt(ox + X / Q, oy + Y / Q), 1.6 + h * 2.2); } });
  recs(j.w, (a, i, e) => run(c.water, a, i, e, 1)); recs(j.r, (a, i, e) => run(c.rail, a, i, e)); recs(j.v, (a, i, e) => run(c.riv[a[i]], a, i + 1, e));
  recs(j.s, (a, i, e) => { const k = a[i], n = S.D.names[a[i + 1]]; run(c.road[k], a, i + 2, e); if (!n || k > 4) return; let b = 0, q = 0; for (let z = i + 2; z + 3 < e; z += 2) { const l = Math.hypot(a[z + 2] - a[z], a[z + 3] - a[z + 1]); if (l > b) { b = l; q = z; } }
    if (b) { const A = pt(ox + a[q] / Q, oy + a[q + 1] / Q), B = pt(ox + a[q + 2] / Q, oy + a[q + 3] / Q); let t = Math.atan2(B[1] - A[1], B[0] - A[0]); if (t > Math.PI / 2) t -= Math.PI; if (t <= -Math.PI / 2) t += Math.PI; c.names.push([n, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, t, Math.hypot(B[0] - A[0], B[1] - A[1]), k]); } });
  c.names.sort((a, b) => a[5] - b[5] || b[4] - a[4]);
  /* buildings: v holds sheet x, y for each corner. The whole footprint is lifted together so walls stay upright. */
  const a = unpack(j.b), L = [];
  for (let i = 0; i < a.length;) {
    const k = a[i], h = a[i + 1] / 10, n = a[i + 2], v = new Float32Array(2 * n); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, cx = 0, cy = 0;
    for (let z = 0; z < n; z++) { const X = ox + a[i + 3 + 2 * z] / Q, Y = (oy + a[i + 4 + 2 * z] / Q) * m.F / FO; v[2 * z] = X; v[2 * z + 1] = Y; cx += X / n; cy += Y / n; }
    const up = m.lift ? lift(m, cx, cy / m.F) : 0;
    for (let z = 0; z < n; z++) { const X = v[2 * z], Y = v[2 * z + 1] -= up; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    L.push({ k, h, v, n, x0, y0, x1, y1, z: rise(m, k, h) }); i += 3 + 2 * n;
  }
  c.at = L.sort((p, q) => p.y1 - q.y1);
}
/* drawn height of a building, in sheet units */
function rise(m, k, h) {
  if (m.id == 'modern') return 0; if (h > 500) h = 8;
  if (m.id == 'depth') { const H = Math.max(3, Math.min(h, 320)); return k == 0 ? Math.min(H, 9) * .139 : k == 4 ? H * .139 : H * .2313; }
  return k == 0 ? Math.min(1.9, Math.max(.55, h / 6 * .95)) : Math.max(.5, h / 6 * .78);
}
function within(a, i, e, x, y) { let r = false; for (let k = i, j = e - 2; k < e; j = k, k += 2) if ((a[k + 1] > y) != (a[j + 1] > y) && x < (a[j] - a[k]) * (y - a[k + 1]) / (a[j + 1] - a[k + 1]) + a[k]) r = !r; return r; }
const INK = '#22202a', WALL = [['#f1e6cd', '#cfc09d'], ['#f6dc9c', '#cfae5c'], ['#f3b083', '#c06a30'], ['#a9aec0', '#6d7186'], ['#ebe2cb', '#beb291']], ROOF = [['#5b9ae0', '#356fb3'], ['#f2c14e', '#d9a634'], ['#e07a2c', '#c4641d'], ['#575a6b', '#474a59'], ['#d2c6a8', '#c2b592']];
const DW = [['#e9e3d8', '#d2cabc'], ['#ecd08c', '#cfb06a'], ['#e59f7b', '#c47f5c'], ['#bcc7db', '#9caac3'], ['#dcd5c8', '#c3bbac']], DR = [['#fbf8f2', '#eee8dc'], ['#f7dc9c', '#ecca80'], ['#f2b08c', '#e39c76'], ['#dde4f0', '#ccd5e4'], ['#f0ebe1', '#e2dbce']];
function solid(g, b, L) {
  const { v, n, k, z } = b, story = S.m.id == 'story', X = j => v[2 * (j % n)], Y = j => v[2 * (j % n) + 1], F = S.m.F, W = (story ? WALL : DW)[k], R = (story ? ROOF : DR)[k];
  const edge = w => { if (story) { g.strokeStyle = INK; g.lineWidth = w / L; } else { g.strokeStyle = 'rgba(90,82,72,.35)'; g.lineWidth = .7 / L; } g.stroke(); };
  let A = 0; for (let j = 0; j < n; j++) A += X(j) * Y(j + 1) - X(j + 1) * Y(j); const sg = A > 0 ? 1 : -1, E = [];
  for (let j = 0; j < n; j++) { const dx = (X(j + 1) - X(j)) * sg, dy = (Y(j + 1) - Y(j)) * sg; if (dx < -.01) E.push([Y(j) + Y(j + 1), j, dy > 0 ? 0 : 1]); }
  E.sort((p, q) => p[0] - q[0]);
  for (const [, j, d] of E) { const x0 = X(j), y0 = Y(j), x1 = X(j + 1), y1 = Y(j + 1); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1, y1 - z); g.lineTo(x0, y0 - z); g.closePath(); g.fillStyle = W[d]; g.fill(); edge(k == 0 ? .8 : 1.1);
    if (k && k < 4 && L >= 4) { const st = Math.max(story ? .42 : .7, 5 / L); g.beginPath(); for (let q = st; q < z - .15; q += st) { g.moveTo(x0, y0 - q); g.lineTo(x1, y1 - q); } g.strokeStyle = story ? 'rgba(34,32,42,.34)' : 'rgba(70,74,90,.2)'; g.lineWidth = .8 / L; g.stroke(); }
    else if (story && !k && L >= 8) { const l = Math.hypot(x1 - x0, y1 - y0); if (l > .7) { g.fillStyle = '#3a3a48'; for (const t of [.3, .7]) g.fillRect(x0 + (x1 - x0) * t - .1, y0 + (y1 - y0) * t - z * .62, .2, .24); } } }
  g.beginPath(); for (let j = 0; j < n; j++) j ? g.lineTo(X(j), Y(j) - z) : g.moveTo(X(j), Y(j) - z); g.closePath(); g.fillStyle = R[0]; g.fill(); g.lineJoin = 'round'; edge(k == 2 || k == 3 ? 1.4 : .9);
  if (!k && n == 4 && L >= 4) { const l0 = Math.hypot(X(1) - X(0), (Y(1) - Y(0)) / F), l1 = Math.hypot(X(2) - X(1), (Y(2) - Y(1)) / F), o = l0 >= l1 ? 0 : 1, up = Math.min(l0, l1) * .3, m = j => [(X(j) + X(j + 1)) / 2, (Y(j) + Y(j + 1)) / 2 - z - up], p = m(o + 1), q = m(o + 3), T = [[o, o + 1, p, q], [o + 2, o + 3, q, p]].sort((u, w) => Y(u[0]) + Y(u[1]) - Y(w[0]) - Y(w[1]));
    for (const [e, j] of [[p, o + 1], [q, o + 3]]) if (Y(j) + Y(j + 1) > Y(j + 2) + Y(j + 3)) { g.beginPath(); g.moveTo(X(j), Y(j) - z); g.lineTo(X(j + 1), Y(j + 1) - z); g.lineTo(...e); g.closePath(); g.fillStyle = W[0]; g.fill(); edge(.8); }
    T.forEach(([u, w, e, f], t) => { g.beginPath(); g.moveTo(X(u), Y(u) - z); g.lineTo(X(w), Y(w) - z); g.lineTo(...e); g.lineTo(...f); g.closePath(); g.fillStyle = R[t ? 1 : 0]; g.fill(); edge(.8); }); }
}
/* every building in a box, back to front, with soft shadows. false if some are still loading */
function town(g, L, x0, y0, x1, y1) {
  const B = [], { D, m } = S, pad = m.lift ? 110 : 0; const cy = y => y / m.F * FO / CELL;
  for (let x = Math.floor((x0 - 20) / CELL); x <= (x1 + 20) / CELL; x++) for (let y = Math.floor(cy(y0 - 20)); y <= cy(y1 + 75 + pad); y++) { if (!D.has.has(x + '-' + y)) continue; const c = cell(x, y); if (!c || !c.ready) return false; for (const b of c.at) if (b.x1 > x0 - 1 && b.x0 - b.z * .7 < x1 + b.z && b.y1 + b.z * .3 > y0 - 1 && b.y0 - b.z - 1 < y1) B.push(b); }
  B.sort((p, q) => p.y1 - q.y1);
  if (m.id == 'modern') { for (const b of B) { g.beginPath(); for (let j = 0; j < b.n; j++) j ? g.lineTo(b.v[2 * j], b.v[2 * j + 1]) : g.moveTo(b.v[0], b.v[1]); g.closePath(); g.fillStyle = m.build[b.k]; g.fill(); if (L > 2) { g.strokeStyle = 'rgba(120,100,85,.55)'; g.lineWidth = .7 / L; g.stroke(); } } return true; }
  const story = m.id == 'story'; g.beginPath();
  for (const b of B) { const { v, n, z } = b, sx = story ? -z * .62 : z * .62, sy = z * .26; for (let j = 0; j < n; j++) { const ax = v[2 * j], ay = v[2 * j + 1], q = (j + 1) % n, bx = v[2 * q], by = v[2 * q + 1], t = (bx - ax) * sy - (by - ay) * sx; if (t > 0) { g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx + sx, by + sy); g.lineTo(ax + sx, ay + sy); } else { g.moveTo(ax, ay); g.lineTo(ax + sx, ay + sy); g.lineTo(bx + sx, by + sy); g.lineTo(bx, by); } g.closePath(); } }
  g.fillStyle = story ? 'rgba(30,34,38,.3)' : 'rgba(58,72,96,.24)'; g.fill(); for (const b of B) solid(g, b, L); return true;
}
/* on screen, buildings are painted into squares and kept, so moving stays quick */
const SQ = 512, squares = new Map();
function townSquares(g, v) {
  const L = 2 ** Math.max(1, Math.min(5, Math.ceil(Math.log2(v.k * v.q) - .35))), sp = SQ / L, t0 = performance.now(), I = [], id = (l, i, j) => l + '/' + i + '/' + j; let more = false;
  for (let i = Math.floor(v.x0 / sp); i <= v.x1 / sp; i++) for (let j = Math.floor(v.y0 / sp); j <= v.y1 / sp; j++) I.push([i, j]);
  const mx = (v.x0 + v.x1) / 2 / sp - .5, my = (v.y0 + v.y1) / 2 / sp - .5; I.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
  for (const [i, j] of I) {
    let c = squares.get(id(L, i, j));
    if (!c && !v.moving && performance.now() - t0 < 40) { const q = document.createElement('canvas'); q.width = q.height = SQ; const h = q.getContext('2d'); h.setTransform(L, 0, 0, L, -i * SQ, -j * SQ); if (!town(h, L, i * sp, j * sp, (i + 1) * sp, (j + 1) * sp)) continue; c = q; }
    if (c) { squares.delete(id(L, i, j)); squares.set(id(L, i, j), c); g.drawImage(c, i * sp, j * sp, sp, sp); }
    else { more = true; for (let u = 1; u < 4; u++) { const q = squares.get(id(L / 2 ** u, i >> u, j >> u)); if (q) { const f = 2 ** u, w = SQ / f; g.drawImage(q, (i - (i >> u) * f) * w, (j - (j >> u) * f) * w, w, w, i * sp, j * sp, sp, sp); break; } } }
  }
  const cap = v.w < 761 ? 70 : 150; while (squares.size > cap) squares.delete(squares.keys().next().value); if (more && !v.moving) setTimeout(S.redraw, 0);
}
let woods = null;
function street(g, v) {
  const { D, m } = S, V = [], u = 1 / v.k, s = v.k, story = m.id == 'story', mod = m.id == 'modern', pad = m.lift ? 110 : 0;
  for (let x = Math.floor(v.x0 / CELL); x <= v.x1 / CELL; x++) for (let y = Math.floor(v.y0 / m.F * FO / CELL); y <= (v.y1 + pad) / m.F * FO / CELL; y++) { const c = cell(x, y); if (c && c.ready) V.push(c); else if (c) v.waiting = 1; }
  const all = f => V.forEach(f); g.save(); g.lineJoin = 'round';
  if (story) {
    const o = pic('map-overview.webp'); if (ok(o)) { woods ??= (() => { const c = document.createElement('canvas'); c.width = 600; c.height = 760; const q = c.getContext('2d'); for (const [a, b, x, y] of [[1, 1, 0, 0], [-1, 1, -600, 0], [1, -1, 0, -760], [-1, -1, -600, -760]]) { q.save(); q.scale(a, b); q.drawImage(o, 0, 0, 150, 190, x, y, 300, 380); q.restore(); } return g.createPattern(c, 'repeat'); })(); woods.setTransform(new DOMMatrix([u, 0, 0, u, 0, 0])); g.fillStyle = woods; g.fill(D.land); }
    g.fillStyle = g.strokeStyle = m.city; g.lineWidth = 2 * u; g.fill(D.city); g.stroke(D.city);
  } else if (!mod) { const o = pic('depth-ground.webp'); if (ok(o)) g.drawImage(o, DX, DY, 7400, DH); else v.waiting = 1; }
  g.fillStyle = m.park; all(c => g.fill(c.park));
  if (story) { g.strokeStyle = INK; all(c => { g.lineWidth = 2.4 * u; g.stroke(c.water); [0, .7, 1.5, 3.6].forEach((w, i) => { if (i) { g.lineWidth = w + 2.4 * u; g.stroke(c.riv[i]); } }); }); }
  g.fillStyle = g.strokeStyle = m.water; all(c => { g.fill(c.water); [0, .7, 1.5, 3.6].forEach((w, i) => { if (i) { g.lineWidth = w; g.stroke(c.riv[i]); } }); });
  g.lineCap = 'butt'; all(c => { g.strokeStyle = m.line.rail; g.globalAlpha = story ? 1 : .6; g.lineWidth = Math.max(.16, 1.2 * u); g.stroke(c.rail); if (s > 3) { g.setLineDash([.15, .55]); g.lineWidth = .55; g.stroke(c.rail); g.setLineDash([]); } }); g.globalAlpha = 1; g.lineCap = 'round';
  g.strokeStyle = story ? '#c9b98f' : '#cfc6b8'; g.setLineDash([.6, .7]); g.lineWidth = RW[6]; if (s > 2.5) all(c => g.stroke(c.road[6])); g.setLineDash([]);
  const NM = ['hw', 'ma', 'mi', 'co', 'lo', 'lo'];
  for (const e of [1, 0]) for (let k = 5; k >= 0; k--) { if (k == 5 && s < 2.4) continue; g.strokeStyle = mod ? m.roads[NM[k]][e] : e ? (story ? '#7d6c50' : k ? '#d3cdc2' : '#dda044') : (story ? '#f5edd9' : k ? '#ffffff' : '#ffd27a'); g.lineWidth = RW[k] + (e ? (story ? 1.7 : 1.3) * u : 0); all(c => g.stroke(c.road[k])); }
  if (story) all(c => { for (let i = 0; i < c.trees.length; i += 3) { const x = c.trees[i], y = c.trees[i + 1], r = c.trees[i + 2]; if (x > v.x0 - 4 && x < v.x1 + 4 && y > v.y0 - 4 && y < v.y1 + 4) g.drawImage(tree, x - r, y - r, r * 2, r * 2); } });
  g.restore(); utilities(g, v); g.save();
  if (!S.on.bld) { g.restore(); return V; }
  if (v.hi) {   // posters: block by block, because one enormous shadow shape takes minutes
    const L = v.k * v.q, n = Math.min(1024, Math.ceil(200 * L)), sp = n / L, t = document.createElement('canvas'); t.width = t.height = n; const h = t.getContext('2d');
    for (let x = v.x0; x < v.x1; x += sp) for (let y = v.y0; y < v.y1; y += sp) { h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, n, n); h.setTransform(L, 0, 0, L, -x * L, -y * L); if (!town(h, L, x, y, x + sp, y + sp)) v.waiting = 1; g.drawImage(t, x, y, sp, sp); }
  } else townSquares(g, v);
  g.restore(); return V;
}
/* from far away, Storybook and Modern show each high-rise as a small block */
function towers(g, v) {
  const { D, m } = S, u = 1 / v.k, story = m.id == 'story'; D.tows ??= [...D.tow].sort((a, b) => a[1] - b[1]); const q = Math.min(5, Math.max(2.2, 1.5 + v.k * 4)) * u; g.lineWidth = .7 * u; g.lineJoin = 'round';
  for (const [x, y, h, c] of D.tows) { if (x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1 + 40) continue;
    if (!story) { g.fillStyle = '#fff'; g.fillRect(x - q * .62, y - q * .62, q * 1.24, q * 1.24); g.fillStyle = m.build[c]; g.fillRect(x - q / 2, y - q / 2, q, q); continue; }
    const t = q * (.9 + Math.min(h, 260) / 34), e = q * .5, box = (f, p) => { g.beginPath(); p.forEach((a, i) => i ? g.lineTo(...a) : g.moveTo(...a)); g.closePath(); g.fillStyle = f; g.fill(); g.stroke(); }; g.strokeStyle = INK;
    box(WALL[c][0], [[x - q / 2, y], [x + q / 2, y], [x + q / 2, y - t], [x - q / 2, y - t]]); box(WALL[c][1], [[x + q / 2, y], [x + q / 2 + e, y - e * .7], [x + q / 2 + e, y - t - e * .7], [x + q / 2, y - t]]); box(ROOF[c][0], [[x - q / 2, y - t], [x + q / 2, y - t], [x + q / 2 + e, y - t - e * .7], [x - q / 2 + e, y - t - e * .7]]); }
}
/* the CN Tower is far slimmer than its footprint, so it is drawn by hand */
function tower(g) {
  const m = S.m, [x, y] = P(m, 5134.7, 5350.3), t = h => y - h * .2313, part = (a, h0, b, h1, L, R) => { for (const [s, c] of [[-1, L], [1, R]]) { g.beginPath(); g.moveTo(x, t(h0)); g.lineTo(x + s * a, t(h0)); g.lineTo(x + s * b, t(h1)); g.lineTo(x, t(h1)); g.closePath(); g.fillStyle = c; g.fill(); } }, a = '#aab0bb', b = '#eef0f4', d = '#8d94a3', e = '#c9ced8';
  part(4.4, 0, 1.9, 335, a, b); part(1.9, 330, 4.6, 341, a, b); part(4.6, 341, 4.6, 353, d, e); part(4.6, 353, 1.8, 363, a, b); part(1.5, 363, 1.2, 447, a, b); part(2, 442, 2, 452, d, e); part(.6, 452, .3, 553, a, b);
}

/* the shape somebody is drawing */
function sketch(g, v) { const r = S.draft.r, u = 1 / v.k; if (r.length < 2) return; const p = trace(S.m, [r.flat()], 1, r.length > 2); g.fillStyle = 'rgba(20,90,200,.14)'; g.fill(p); for (const [c, w, d] of [['#fff', 5, []], ['#1450c8', 2.8, [7, 5]]]) { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash(d.map(x => x * u)); g.stroke(p); } g.setLineDash([]); }
/* ---- lines drawn over the base */
function utilities(g, v) {
  const { D, m, on } = S, u = 1 / v.k, l = m.line; g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const q of D.inf) { if (!on[q.k]) continue; const st = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash((d || []).map(x => x * u)); g.stroke(q.path); };
    if (q.k == 'rail') { st(l.edge, 4.2); st(l.rail, 4.2, [1.2, 4.4]); st(l.rail, 1.3); }
    if (q.k == 'gas') { st(l.gasEdge, 4.6); st(l.gas, 2.7, [9, 4.5]); }
    if (q.k == 'hyd') { st(l.edge, 3.4); st(l.hyd, 1.6); st(l.hyd, 6, [1.3, 13]); } }
  g.setLineDash([]); g.lineCap = 'round';
}
function lines(g, v) {
  const { D, m, on, sel, hover } = S, u = 1 / v.k, st = (p, c, w, d) => { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash((d || []).map(x => x * u)); g.stroke(p); };
  const ar = v.area || (!v.hi && (sel && (sel.sbb ? sel : sel.k == 'fire' && D.run[sel.s]) || S.area)); if (v.area) shapeArea(ar);
  if (S.draft && !v.hi) sketch(g, v);
  if (ar && ar.path) { const p = new Path2D; p.rect(v.x0 - 50, v.y0 - 50, v.x1 - v.x0 + 100, v.y1 - v.y0 + 100); p.addPath(ar.path); v.shade = p; if (v.area ? v.outside == 'fade' : ar != S.area) { g.fillStyle = v.area ? 'rgba(255,255,255,.66)' : 'rgba(24,34,40,.34)'; g.fill(p, 'evenodd'); } }
  if (!v.hi && hover && hover.path && hover.sbb && hover != sel && v.k < m.detail) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fill(hover.path); }
  if (on.n) for (const n of D.n) st(n.path, ...m.hood);
  if (on.runs) { for (const i in D.run) if (D.run[i].path) st(D.run[i].path, m.run[3], m.run[1] + 1.6); for (const i in D.run) if (D.run[i].path) st(D.run[i].path, m.run[0], m.run[1]); }
  if (on.w) { st(D.wardLines, m.ward[2], m.ward[3]); st(D.wardLines, m.ward[0], m.ward[1]); }
  if (v.k < m.detail) { const w = Math.max(v.k < .1 ? 1.4 : 2.2, 2.6 * v.k); st(D.hwLines, on.w ? m.ward[0] : m.hw[1], w + 2.2); st(D.hwLines, m.hw[0], w); }   // highways stay in view where a ward follows one
  if (on.t) for (const [wd, c] of [[7, '#fff'], [4.4, 0]]) for (const t of D.t) st(t.path, c || t.c, wd);
  if (ar && ar.path) { st(ar.path, '#fff', 7); st(ar.path, ar.run || sel && sel.k == 'fire' && !v.area && ar != S.area ? m.fire : m.accent, 3.6); }
  for (const l of S.mine) if (l.on) for (const f of l.f) if (f.path) { if (f.area) { g.fillStyle = l.color + '38'; g.fill(f.path); } st(f.path, '#fff', 4.4); st(f.path, l.color, f == sel ? 4 : 2.2); }
  g.setLineDash([]);
  if (v.area && v.outside == 'hide') { g.fillStyle = m.paper; g.fill(v.shade, 'evenodd'); st(ar.path, m.ink, 2.6); }
}

/* ---- names and symbols, placed in screen pixels so they never overlap */
export const labels = { key: '', st: [], wards: [], shields: [] };
const roles = p => p.r ? ['dc', 'fp', 'co', 'pe', 'tr'].filter(q => S.on[q] && p.r[q] !== undefined) : [];
export const visible = p => S.on[p.k] || roles(p).length > 0;
const wrap = n => { n = n.replace(/-/g, '–'); if (n.includes('–')) { const a = n.split('–'), h = a.length > 2 ? a.length >> 1 : 1; return [a.slice(0, h).join('–') + '–', a.slice(h).join('–')]; } const w = n.split(' '); return w.length < 2 ? [n] : w.length == 2 ? w : w[w.length - 1].length > 3 ? [w.slice(0, -1).join(' '), w[w.length - 1]] : [w[0], w.slice(1).join(' ')]; };
/* text sizes grow a little as you zoom in; v.big is for posters */
const size = v => { const z = Math.min(1, Math.max(0, Math.log2(v.k / .1) / 4)); return { num: (v.big ? 14.6 : 14 + 6 * z) * (v.k < .085 ? .82 : 1), sym: (v.big ? .36 : .34 + .26 * z), ward: (v.big ? 13.6 : 11.8 + 6 * z) * (v.k < .085 ? .85 : 1) }; };
function place(g, v) {
  const { D, m, on } = S, k = v.k, z = size(v), key = [m.id, k.toFixed(4), v.big, on.fire, on.trk, on.cn, on.dc, on.fp, on.co, on.pe, on.tr, on.w, on.hwl, Object.keys(KIND).filter(q => on[q]).join(''), S.mine.filter(l => l.on).length, k > .33 && !v.hi ? Math.round(v.tx / 160) + ':' + Math.round(v.ty / 160) + v.w : ''].join('|');
  if (labels.key == key || v.moving && labels.key) return; labels.key = key;
  const box = [], tw = (t, f) => { g.font = f; return g.measureText(t).width; }, F1 = font(m, z.num, 1), F2 = m.id == 'story' ? titleFont(m, z.ward * 1.06) : font(m, z.ward, 1), nh = z.num * m.scale, sy = 26 * z.sym;
  const T = D.p.filter(p => p.k == 'fire' && (p.s ? visible(p) : S.on.tr)).map(p => ({ p, ax: p.sx * k, ay: p.sy * k, w: Math.max(tw(p.s ? '444' : 'OTC', F1), sy) + 3, h: sy + nh * .92 + (on.trk && p.s ? nh * .62 : 0), c: on.trk && p.s ? codes(p) : '', r: k > .24 || v.hi ? roles(p) : [] })); for (const t of T) { t.x = t.ax; t.y = t.ay; if (t.c) t.w = Math.max(t.w, tw(t.c, font(m, z.num * .66, 1)) + 4); }
  for (let it = 0, mv = 1; it < 200 && mv; it++) { mv = 0; for (let i = 0; i < T.length; i++) for (let j = 0; j < i; j++) { const a = T[i], b = T[j], dx = a.x - b.x, dy = a.y - b.y, ox = (a.w + b.w) / 2 + 1 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy); if (ox > 0 && oy > 0) { mv = 1; if (ox < oy) { const q = ox / 4 * (dx >= 0 ? 1 : -1); a.x += q; b.x -= q; } else { const q = oy / 4 * (dy >= 0 ? 1 : -1); a.y += q; b.y -= q; } } } }
  for (const t of T) box.push([t.x - t.w / 2, t.y - t.h / 2, t.x + t.w / 2 + t.r.length * 30 * z.sym, t.y + t.h / 2]); labels.st = T;
  const over = b => { let s = 0; for (const q of box) { const a = Math.min(b[2], q[2]) - Math.max(b[0], q[0]), c = Math.min(b[3], q[3]) - Math.max(b[1], q[1]); if (a > 0 && c > 0) s += a * c; } return s; };
  for (const p of D.p) if (on[p.k] && p.k != 'fire' && !(KIND[p.k] && KIND[p.k].busy)) { const e = 15 * Math.max(.42, z.sym * .92); box.push([p.sx * k - e, p.sy * k - e, p.sx * k + e, p.sy * k + e]); }
  labels.wards = [];
  for (const l of S.mine) if (l.on) for (const f of l.f) for (const p of f.pts || []) box.push([p[0] * k - 10, p[1] * k - 10, p[0] * k + 10, p[1] * k + 10]);
  if (on.w) { const vb = v.hi ? null : [-v.tx, -v.ty, v.w - v.tx, v.h - v.ty], lh = z.ward * (m.id == 'story' ? 1.12 : 1.1);
    for (const w of [...D.w].sort((a, b) => a.a - b.a)) { let best = null; const big = vb && (w.sbb[2] - w.sbb[0]) * k > v.w * .55, cx = w.lx * k, cy = w.ly * k;
      for (const e of [1, .84, .72]) for (const L of [wrap(w.n), ...(w.n.length < 17 ? [[w.n.replace(/-/g, '–')]] : [])]) { const C = on.cn && S.council && S.council[w.i] ? S.council[w.i].name : '', FC = font(m, z.ward * .92 * e, 1), W = Math.max(...L.map(t => tw(t, F2) * e), C ? tw(C, FC) : 0) + 4, H = lh * e * (L.length + (C ? 1.9 : .98));
        for (const [sx, sy_] of w.spots) { const x = sx * k, y = sy_ * k, b = [x - W / 2, y - H / 2, x + W / 2, y + H / 2]; if (big && (b[0] < vb[0] + 8 || b[1] < vb[1] + 8 || b[2] > vb[2] - 8 || b[3] > vb[3] - 8)) continue; let out = 0; for (const [a, c] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [b[0], y], [b[2], y]]) if (D.wardAt(a / k, c / k) != w.i) out++;
          const c = over(b) * 90 + out * W * H * .45 + (1 - e) * W * H * 4 + Math.hypot(x - (big ? (vb[0] + vb[2]) / 2 : cx), (y - (big ? (vb[1] + vb[3]) / 2 : cy)) * 1.3) * W * .1; if (!best || c < best.c) best = { c, x, y, L, W, H, w, lh: lh * e, b, e, C, FC }; } }
      if (best) { labels.wards.push(best); box.push(best.b); } } }
  labels.shields = [];
  if (on.hwl && k > .085) for (const [t, n, at] of HIGHWAYS) { let left = v.w < 761 && !v.hi ? 1 : n; const seen = []; const f = font(m, z.ward * .74, 1), W = tw(t, f) + z.ward * .8, H = z.ward * 1.22;
    for (const q of at) { if (!left) break; const [sx, sy_] = P(m, ...flat(...q)); for (const [dx, dy] of [[0, 0], [0, -1], [0, 1], [.7, 0], [-.7, 0], [.7, 1], [-.7, -1]]) { const x = sx * k + dx * W, y = sy_ * k + dy * H, b = [x - W / 2 - 1, y - H / 2 - 1, x + W / 2 + 1, y + H / 2 + 1]; if (over(b) || seen.some(e => Math.hypot(e[0] - x, e[1] - y) < 110)) continue; box.push(b); seen.push([x, y]); labels.shields.push({ t, x, y, W, H, f }); left--; break; } } }
  labels.box = box; labels.over = over; labels.z = z; labels.F1 = F1; labels.F2 = F2; labels.nh = nh; labels.symh = sy;
}
export function text(g, t, x, y, f, col, halo, lw, al = 'center') { g.font = f; g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (halo) { g.strokeStyle = halo; g.lineWidth = lw; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); }
/* station: a small symbol with its number underneath */
export function station(g, m, x, y, n, z, hot, F1, nh) {
  const s = z.sym * (m.id == 'story' ? .92 : .8), h = 26 * z.sym; icon(g, m, 'fire', x, y - nh * .46, s, hot);
  text(g, n, x, y + h / 2 - nh * .02 + (m.id == 'story' ? .5 : 0), F1, m.num, m.halo, nh * .3);
}
function overlay(g, v) {
  const { D, m, on, sel, hover } = S; g.setTransform(v.q, 0, 0, v.q, v.ox * v.q, v.oy * v.q); place(g, v);
  const { z, F1, F2, nh } = labels, ox = v.tx, oy = v.ty, cut = v.area && v.outside != 'show' && v.area.path, inn = (x, y, p = 90) => x > -p && x < v.w + p && y > -p && y < v.h + p && (!cut || on1(cut, (x - ox) / v.k, (y - oy) / v.k));
  function on1(p, x, y) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const r = g.isPointInPath(p, x, y); g.restore(); return r; }
  const base = labels.key.split('|')[1] / v.k, at = (o, a, b) => v.moving ? [a / base + ox, b / base + oy] : [a + ox, b + oy];
  for (let [t, X, Y, a] of PLACES) { if (v.big && t[0] == 'L') { X = 8480; Y = 5560; a = -.42; }
    if (v.avoid) { const bad = (p, q) => v.avoid.some(r => p > r[0] - 70 && p < r[2] + 70 && q > r[1] - 26 && q < r[3] + 26); if (bad(X * v.k + v.tx, Y * v.k + v.ty)) { if (t[0] != 'L') continue; const w = [[7300, 5950, -.3], [6700, 6500, 0], [8900, 6200, 0], [4300, 6500, 0]].find(c => !bad(c[0] * v.k + v.tx, c[1] * v.k + v.ty)); if (!w) continue; [X, Y, a] = w; } } const x = X * v.k + ox, y = Y * m.F * v.k + oy; if (!inn(x, y, 300)) continue; g.save(); g.translate(x, y); g.rotate(a); const f = Math.max(14, Math.min(40, 150 * v.k)), lake = t[0] == 'L'; text(g, t, 0, 0, titleFont(m, lake ? f * 1.25 : f), lake ? m.lake : m.town, lake ? 0 : m.townHalo, f * .16); g.restore(); }
  const small = Math.max(.42, z.sym * .92), named = [];
  /* places: the many small ones go under the names as dots, the rest on top as symbols */
  function spots(dots) { for (const p of D.p) { const q = KIND[p.k], dot = q && q.busy && v.k < .34; if (p.k == 'fire' || !on[p.k] || !!dot != !!dots) continue; const x = p.sx * v.k + ox, y = p.sy * v.k + oy; if (!(x > -20 && x < v.w + 20 && y > -20 && y < v.h + 20) || !inn(x, y)) continue; const hot = p == sel || p == hover;
    if (dot && !hot) { g.beginPath(); g.arc(x, y, v.k < .13 ? 2.5 : 3.6, 0, 7); g.fillStyle = q.c; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = .9; g.stroke(); } else { icon(g, m, p.k, x, y, small, hot); if (!v.moving && v.k > (q && q.busy ? 2.2 : v.hi ? .5 : .62)) { const f = font(m, 11.8, 1), t = p.n.length > 34 ? p.n.slice(0, 32).trimEnd() + '…' : p.n; g.font = f; const w = g.measureText(t).width / 2 + 3, Y = y + 17 * small + 9, b = [x - w - v.tx, Y - 7 - v.ty, x + w - v.tx, Y + 7 - v.ty]; if (labels.over(b) < 40 && !named.some(e => b[0] < e[2] && b[2] > e[0] && b[1] < e[3] && b[3] > e[1])) { named.push(b); text(g, t, x, Y, f, q ? q.c : m.ink, m.halo, 3.6); } } } } }
  spots(1); if ((v.k >= m.detail || v.hi && v.k > .9) && v.cells) names(g, v, inn);
  if (on.w) for (const l of labels.wards) { const [x, y] = at(0, l.x, l.y); if (!inn(x, y, 150)) continue; const t = '' + l.w.i, zw = z.ward * l.e, top = y - l.H / 2 + l.lh * .46, f = font(m, zw * .72, 1); g.font = f; const w = Math.max(zw * 1.15, g.measureText(t).width + zw * .62), h = zw * .98, F = m.id == 'story' ? titleFont(m, zw * 1.06) : font(m, zw, 1);
    g.beginPath(); g.roundRect(x - w / 2, top - h / 2, w, h, m.id == 'modern' ? 3 : h / 2); g.strokeStyle = m.halo; g.lineWidth = 3; g.stroke(); g.fillStyle = m.ward[0]; g.fill(); text(g, t, x, top + h * .05, f, '#fff');
    l.L.forEach((s, i) => text(g, s, x, y - l.H / 2 + l.lh * (1.5 + i), F, m.wardName, m.halo, z.ward * .32)); if (l.C) text(g, l.C, x, y - l.H / 2 + l.lh * (1.5 + l.L.length), l.FC, m.ink, m.halo, z.ward * .3); }
  for (const s of labels.shields) { const [x, y] = at(0, s.x, s.y); if (!inn(x, y)) continue; g.beginPath(); g.roundRect(x - s.W / 2, y - s.H / 2, s.W, s.H, m.id == 'modern' ? 2 : s.H * .32); g.fillStyle = m.hw[0]; g.strokeStyle = m.hw[1]; g.lineWidth = 1.2; g.fill(); g.stroke(); text(g, s.t, x, y + s.H * .04, s.f, m.hw[2]); }
  if (on.t) for (const t of D.t) for (const q of [t.p[0], t.p[t.p.length - 1]]) { const e = P(m, ...q), x = e[0] * v.k + ox, y = e[1] * v.k + oy; if (!inn(x, y)) continue; g.beginPath(); g.arc(x, y, 8.5, 0, 7); g.fillStyle = t.c; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); text(g, t.s, x, y + .5, font(m, 11, 1), t.s == '1' ? '#222' : '#fff'); }
  spots(0);
  own(g, v, inn, small);
  for (const t of labels.st) { const [x, y] = at(0, t.x, t.y); if (!inn(x, y)) continue; const hot = t.p == sel || t.p == hover, d = Math.hypot(t.x - t.ax, t.y - t.ay);
    if (d > 9) { const [a, b] = at(0, t.ax, t.ay); g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.strokeStyle = m.fire; g.lineWidth = 1.3; g.stroke(); g.beginPath(); g.arc(a, b, 2.6, 0, 7); g.fillStyle = m.fire; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); } }
  for (const t of labels.st) { const [x, y] = at(0, t.x, t.y); if (!inn(x, y)) continue; const hot = t.p == sel || t.p == hover; if (on.fire || !t.p.s) { station(g, m, x, y - (t.c ? nh * .31 : 0), t.p.s ? '' + t.p.s : 'OTC', z, hot, F1, nh); if (t.c) text(g, t.c, x, y + t.h / 2 - nh * .26, font(m, z.num * .66, 1), m.ink, m.halo, nh * .24); } t.r.forEach((q, i) => icon(g, m, q, x + (on.fire ? t.w / 2 + (15 + i * 29) * z.sym * .9 : i * 30 * z.sym), y - nh * .4, z.sym * .82, hot && !on.fire)); }
  if (S.draft && !v.hi) for (const p of S.draft.r) { const [x, y] = P(m, ...p), X = x * v.k + ox, Y = y * v.k + oy; g.beginPath(); g.arc(X, Y, 5.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#1450c8'; g.lineWidth = 2.6; g.stroke(); }
}
function own(g, v, inn, s) {
  const { m, sel } = S, hits = [];
  for (const l of S.mine) if (l.on) for (const f of l.f) for (const p of f.pts || []) { const x = p[0] * v.k + v.tx, y = p[1] * v.k + v.ty; if (!inn(x, y)) continue; marker(g, m, l.icon || 'dot', l.color, x, y, s * 1.05, f == sel);
    const t = l.label && f.pr ? f.pr[l.label] : ''; if (t && v.k > .28 && !v.moving) { const q = String(t).slice(0, 40), F = font(m, 11.5, 1); g.font = F; const w = g.measureText(q).width, y1 = y + 17 * s + 8, b = [x - w / 2 - v.tx, y1 - 7 - v.ty, x + w / 2 - v.tx, y1 + 7 - v.ty]; if (labels.over(b) < 1 && !hits.some(h => b[0] < h[2] && b[2] > h[0] && b[1] < h[3] && b[3] > h[1])) { hits.push(b); text(g, q, x, y1, F, l.color, m.halo, 3.4); } } }
}
function names(g, v, inn) {
  const { m } = S, B = []; if (v.moving) return;
  for (const c of v.cells) for (const [n, X, Y, a, l, k] of c.names) { const s = v.k; if (k == 4 && s < 4 || k == 3 && s < 2.8) continue; const x = X * s + v.tx, y = Y * s + v.ty; if (!inn(x, y, 0)) continue; const f = font(m, k < 3 ? 13 : 11.5, k < 2); g.font = f; const w = g.measureText(n).width; if (l * s < w * .7) continue; const bw = Math.abs(Math.cos(a)) * w / 2 + 7, bh = Math.abs(Math.sin(a)) * w / 2 + 7, b = [x - bw - v.tx, y - bh - v.ty, x + bw - v.tx, y + bh - v.ty]; if (labels.over(b) > 0 || B.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) continue; B.push(b); g.save(); g.translate(x, y); g.rotate(a); text(g, n, 0, 0, f, m.street, m.streetHalo, 3.4); g.restore(); }
}

/* wait for every picture and street square a view needs, without drawing it again and again */
const box = v => { v.x0 = -v.tx / v.k; v.y0 = -v.ty / v.k; v.x1 = v.x0 + v.w / v.k; v.y1 = v.y0 + v.h / v.k; }, close = v => v.k >= S.m.detail || v.hi && (v.k * v.q > 2.9 || v.k > .5);
export async function ready(v, progress = () => {}) {
  prepare(); box(v); const m = S.m, blank = new Proxy({}, { get: () => () => {}, set: () => true }), cy = y => y / m.F * FO / CELL, t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    v.waiting = 0; let n = 0, all = 0; if (m.id != 'modern') pictures(blank, v); else if (!roads) v.waiting = 1;
    if (close(v)) { if (m.id == 'story' && !ok(pic('map-overview.webp')) || m.id == 'depth' && !ok(pic('depth-ground.webp'))) v.waiting = 1; for (let x = Math.floor((v.x0 - 20) / CELL); x <= (v.x1 + 20) / CELL; x++) for (let y = Math.floor(cy(v.y0 - 20)); y <= cy(v.y1 + 190); y++) { const c = cell(x, y); if (c) { all++; if (c.ready) n++; } } }
    if (!v.waiting && n == all) return; progress(all ? `Loading map detail, ${n} of ${all}` : 'Loading the map'); await new Promise(r => setTimeout(r, 120));
  }
  throw Error('load');
}

/* v: k (px per unit), tx, ty, w, h in css px; q output pixels per css px; ox, oy where the map starts; hi: poster */
export function render(g, v) {
  const { D, m } = S; v.q ??= 1; v.ox ??= 0; v.oy ??= 0; v.waiting = 0; box(v);
  const s = v.k * v.q; g.setTransform(v.q, 0, 0, v.q, v.ox * v.q, v.oy * v.q); g.fillStyle = m.water; g.fillRect(0, 0, v.w, v.h); if (!D) return; prepare();
  g.setTransform(s, 0, 0, s, (v.tx + v.ox) * v.q, (v.ty + v.oy) * v.q); g.imageSmoothingQuality = 'high'; g.lineJoin = g.lineCap = 'round';
  const near = close(v); v.cells = null;
  if (m.id == 'modern') modern(g, v); else pictures(g, v);
  if (near) v.cells = street(g, v); else utilities(g, v);
  if (S.on.bld && m.id != 'depth' && !near) towers(g, v);
  if (m.id == 'depth' && S.on.bld) tower(g);
  lines(g, v); overlay(g, v);
}
