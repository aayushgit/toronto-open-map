/* Turns the map into a poster: title, legend, scale bar, north arrow and credits, as PDF or PNG. */
import { S, render, ready, text, station } from './render.js';
import { font, titleFont, BUILDINGS, KIND } from './styles.js';
import { CITY, north, P } from './projection.js';
import { icon, marker } from './icons.js';
import { inside } from './area.js';
import { build } from './tables.js';

export const SIZES = { '36x24': [36, 24], '24x18': [24, 18], '24x36': [24, 36], '18x24': [18, 24], '17x11': [17, 11], '11x8.5': [11, 8.5] };
const CREDIT = ['Contains information licensed under the Open Government Licences of Toronto, Ontario and Canada. Island shoreline © OpenStreetMap contributors.', 'Infrastructure lines are approximate. Not for dispatch or utility locates.'];
const paint = (g, m, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = m.paper; g.fill(); if (m.id == 'story') { g.strokeStyle = m.ink; g.lineWidth = 2; g.stroke(); g.beginPath(); g.roundRect(x + 5, y + 5, w - 10, h - 10, 3); g.strokeStyle = '#b98d5b'; g.lineWidth = 1; g.stroke(); } else { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .8; g.stroke(); } };

/* what the legend lists: only what is showing */
function entries(area) {
  const { m, on, mine } = S, l = m.line, L = [], line = f => (g, x, y) => { const s = (c, w, d = [], y1 = y) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d); g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 30, y1); g.stroke(); g.setLineDash([]); }; g.lineCap = 'butt'; f(s); }, sym = (k, s = .52) => (g, x, y) => icon(g, m, k, x + 15, y, s);
  if (on.trk) L.push(['Trucks: P pumper, A aerial', (g, x, y) => text(g, 'P R A', x + 15, y, font(m, 11, 1), m.ink)]);
  if (on.fire) L.push(['Fire station, number', (g, x, y) => station(g, m, x + 15, y, '332', { sym: .4 }, 0, font(m, 12, 1), 12)]);
  if (area && area.run) L.push([area.t, line(s => s(m.fire, 3.4))]); else if (area) L.push([area.t, line(s => s(m.accent, 3.4))]);
  if (on.runs) L.push(['Station run area', line(s => s(m.run[0], m.run[1] * 1.2))]);
  for (const [k, t] of [['dc', 'District chief'], ['fp', 'Fire prevention office'], ['co', 'Division command'], ['pe', 'Public education office'], ['tr', 'Training site']]) if (on[k]) L.push([t, sym(k)]);
  if (on.w) L.push(['Ward boundary', line(s => s(m.ward[0], m.ward[1] * 1.15))]); if (on.n) L.push(['Neighbourhood boundary', line(s => s(...m.hood))]);
  L.push(['Highway', line(s => { s(m.hw[1], 5.4); s(m.hw[0], 3.6); })]);
  if (on.rail) L.push(['Railway', line(s => { s(l.rail, 4.2, [1.2, 4.4]); s(l.rail, 1.3); })]); if (on.hyd) L.push(['Hydro transmission line', line(s => { s(l.hyd, 1.6); s(l.hyd, 6, [1.3, 10]); })]); if (on.gas) L.push(['Oil or gas pipeline', line(s => { s(l.gasEdge, 4.6); s(l.gas, 2.8, [9, 4.5]); })]); if (on.t) L.push(['Subway and LRT', line(s => s('#1f8a4c', 4))]);
  for (const [k, t] of [['wat', 'Water or wastewater plant'], ['police', 'Police station'], ['ems', 'Paramedic station'], ['lib', 'Library']]) if (on[k]) L.push([t, sym(k)]);
  for (const k in KIND) if (on[k]) { const n = inside(area, k).length; if (n) L.push([`${n == 1 ? KIND[k].one : KIND[k].many} (${n})`, sym(k, .56)]); }
  L.push(['Park', (g, x, y) => { g.fillStyle = m.id == 'depth' ? '#b7e1a4' : m.park; g.fillRect(x + 3, y - 6, 24, 12); }]);
  if (on.bld) for (const i of [0, 1, 2, 3]) L.push([BUILDINGS[i], (g, x, y) => {
    const c = m.build[i], h = [7, 9, 15, 15][i], b = y + 7; g.fillStyle = c; g.fillRect(x + 7, b - h, 11, h);
    if (m.id != 'modern') { g.beginPath(); g.moveTo(x + 18, b - h); g.lineTo(x + 23, b - h - 3); g.lineTo(x + 23, b - 3); g.lineTo(x + 18, b); g.closePath(); g.fill(); g.fillStyle = 'rgba(40,40,60,.28)'; g.fill(); }
    g.strokeStyle = m.id == 'story' ? m.ink : 'rgba(70,60,50,.6)'; g.lineWidth = .8; g.strokeRect(x + 7, b - h, 11, h); }]);
  for (const q of mine) if (q.on) { const pt = q.f.some(f => f.points), a = q.f.some(f => f.rings); L.push([q.name, pt ? (g, x, y) => marker(g, m, q.icon || 'dot', q.color, x + 15, y, .5) : a ? (g, x, y) => { g.fillStyle = q.color + '38'; g.fillRect(x + 3, y - 6, 24, 12); g.strokeStyle = q.color; g.lineWidth = 1.8; g.strokeRect(x + 3, y - 6, 24, 12); } : line(s => s(q.color, 2.6))]); }
  return L;
}
function arrow(g, m, x, y, r) {
  const a = north(m); g.save(); g.translate(x, y);
  if (m.id == 'story') { g.beginPath(); g.arc(0, 0, r * .74, 0, 7); g.fillStyle = 'rgba(255,248,230,.6)'; g.fill(); g.strokeStyle = m.ink; g.lineWidth = 1.4; g.stroke();
    for (const i of [1, 3, 5, 7, 2, 4, 6, 0]) { const t = i * Math.PI / 4 + a, L = r * (i % 2 ? .6 : 1); for (const [s, c] of [[-1, '#f7eed8'], [1, i ? '#2d5fa8' : '#d4472a']]) { const b = t + s * Math.PI / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(t) * L, -Math.cos(t) * L); g.lineTo(Math.sin(b) * r * .2, -Math.cos(b) * r * .2); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = .9; g.stroke(); } } }
  else { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = m.paper; g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = .8; g.stroke(); g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -r * .62); g.lineTo(r * .3, r * .5); g.lineTo(0, r * .28); g.lineTo(-r * .3, r * .5); g.closePath(); g.fillStyle = m.accent; g.fill(); g.restore(); }
  const n = r * (m.id == 'story' ? 1.26 : 1.3); text(g, 'N', Math.sin(a) * n, -Math.cos(a) * n, titleFont(m, r * .52), m.ink, m.halo, 3); g.restore();
}
function scaleBar(g, m, x, y, k, max) {
  const km = [20, 10, 5, 2, 1, .5, .2, .1].find(d => d * 1000 / 6 * k <= max) || .05, w = km * 1000 / 6 * k; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : m.ink; g.fillRect(x + i * w / 4, y, w / 4, 6); } g.strokeStyle = m.ink; g.lineWidth = 1; g.strokeRect(x, y, w, 6);
  const f = font(m, 11), u = km < 1 ? ' m' : ' km', q = v => km < 1 ? v * 1000 : v; text(g, '0', x, y + 15, f, m.ink); text(g, '' + q(km / 2), x + w / 2, y + 15, f, m.ink); text(g, q(km) + u, x + w, y + 15, f, m.ink); return w;
}
/* a small height key for Depth */
function ramp(g, m, x, y, w) { const q = g.createLinearGradient(x, 0, x + w, 0); for (const [e, c] of m.ramp) q.addColorStop(Math.min(1, Math.max(0, (e - 74) / 138)), c); g.fillStyle = q; g.fillRect(x, y, w, 8); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = .7; g.strokeRect(x, y, w, 8); for (const e of [75, 125, 175, 210]) text(g, e + (e == 210 ? ' m' : ''), x + (e - 74) / 138 * w, y + 18, font(m, 10.5), m.ink); text(g, 'Land height above sea level', x, y - 9, font(m, 11), m.soft, 0, 0, 'left'); }

/* any table from tables.js: columns as wide as their longest entry, in as many blocks side by side as fit */
function planList(g, m, T, room, tallest) {
  const all = T.r.length; if (all > 300) T = { ...T, r: T.r.slice(0, 300) };
  const f = font(m, 10.8), b = font(m, 10, 1), W = (t, q) => { g.font = q; return g.measureText('' + t).width; }, cap = [T.heads ? 206 : 230, 330, 300, 230, 250], w = T.h.map((h, i) => Math.min(cap[i], Math.max(W(h, b), ...T.r.map(r => W(r[i] ?? '', i ? f : font(m, 10.8, 1)))) + 14));
  let need = w.reduce((a, c) => a + c, 0); if (need > room) { const i = w.indexOf(Math.max(...w)); w[i] = Math.max(120, w[i] - (need - room)); need = w.reduce((a, c) => a + c, 0); } const z = Math.min(1, room / need);
  const wrap = (t, width, i) => { g.font = i ? f : font(m, 10.8, 1); const L = ['']; for (const s of ('' + t).split(' ')) { const q = L[L.length - 1], n = q ? q + ' ' + s : s; if (g.measureText(n).width > width - 12 && q) L.push(s); else L[L.length - 1] = n; } return L; };
  let rows = T.r.map((r, at) => { const c = T.h.map((_, i) => wrap(r[i] ?? '', w[i], i)); return { c, h: Math.max(...c.map(q => q.length)) * 12.6 + 3.4, head: T.heads && T.heads.has(at) }; }), cut = 0; const n = Math.max(1, Math.floor((room / z + 22) / (need + 22))), total = rows.reduce((a, r) => a + r.h, 0), most = tallest / z - 64;
  let H = Math.max(total / n, ...rows.map(r => r.h)); const flow = lim => { const B = [[]]; let h = 0; for (const r of rows) { if (h + r.h > lim && B[B.length - 1].length) { B.push([]); h = 0; } B[B.length - 1].push(r); h += r.h; } return B; };
  if (H > most) { H = most; const B = flow(H).slice(0, n), k = B.reduce((a, q) => a + q.length, 0); cut = all - k; rows = rows.slice(0, k); } let B = flow(H); while (B.length > n) { H += 6; B = flow(H); }
  const tall = Math.max(0, ...B.map(q => q.reduce((a, r) => a + r.h, 0))); return { T, w, B, z, need, cut, width: (B.length * (need + 22) - 22) * z, h: (tall + 52 + (T.note || cut ? 14 : 0) + (T.key ? 13 : 0)) * z };
}
function drawList(g, m, L, x, y) {
  g.save(); g.translate(x, y); g.scale(L.z, L.z); text(g, L.T.t, 0, 6, titleFont(m, 16), m.id == 'story' ? '#7d2766' : m.ink, 0, 0, 'left'); let low = 0;
  L.B.forEach((rows, b) => { let X = b * (L.need + 22), Y = 40; L.T.h.forEach((h, i) => { text(g, h, X + L.w.slice(0, i).reduce((a, c) => a + c, 0) + 4, 30, font(m, 10, 1), m.soft, 0, 0, 'left'); });
    rows.forEach((r, j) => { if (j % 2 == 0) { g.fillStyle = m.id == 'story' ? 'rgba(125,39,102,.07)' : 'rgba(0,0,0,.04)'; g.fillRect(X, Y, L.need, r.h); } let q = X + 4; r.c.forEach((c, i) => { c.forEach((t, k) => text(g, t, q, Y + 8.4 + k * 12.6, font(m, 10.8, L.T.heads ? r.head : i == 0), L.T.heads ? r.head ? m.num : m.ink : i == 0 ? m.num : m.ink, 0, 0, 'left')); q += L.w[i]; }); Y += r.h; }); low = Math.max(low, Y); });
  const n = [L.cut ? `${L.cut} more rows do not fit. Download the list to see all of them.` : '', L.T.note || ''].filter(Boolean).join(' '); if (L.T.key) { text(g, L.T.key, 0, low + 9, font(m, 9.4), m.ink, 0, 0, 'left', L.width / L.z); low += 13; } if (n) { g.font = font(m, 9); let t = n; const max = L.width / L.z; while (g.measureText(t).width > Math.max(max, 520) && t.length > 9) t = t.slice(0, -2).trimEnd() + '…'; text(g, t, 0, low + 9, font(m, 9), m.soft, 0, 0, 'left'); } g.restore();
}

/* o: size, area ('city', 'view' or 'sel' with shape and outside), title, subtitle, legend, scale, north, list: a table from tables.js. dpi 0 makes a small preview. */
export async function compose(o, dpi, screen, onProgress = () => {}) {
  const { m } = S, [iw, ih] = SIZES[o.size], tall = ih > iw, W = tall ? 1000 : 1500, H = W * ih / iw, q = dpi ? iw * dpi / W : o.previewWidth / W, c = document.createElement('canvas'); c.width = Math.round(W * q); c.height = Math.round(H * q);
  const g = c.getContext('2d'); if (!g || !c.width) throw Error('big');
  const sel = o.area == 'sel' && o.shape, L = o.legend ? entries(sel || null) : [], pad = 26, inner = W - 2 * pad - 36, cw = Math.min(236, Math.max(186, ...L.map(([t]) => (g.font = font(m, 12.2), g.measureText(t).width + 48)))), hasRamp = m.id == 'depth' && o.legend, headCol = m.id == 'story' ? '#7d2766' : m.ink, r = m.id == 'depth' ? 14 : 5;
  /* the panel along the bottom: legend at the left, ward table beside it, or below it when there is no room */
  let lc = L.length ? Math.min(7, Math.floor(inner / cw)) : 0, tb = null, below = false;
  let ls = null; if (o.list) { const T = await build(o.list, sel || null, !sel); if (T.r.length) { const few = Math.min(4, Math.max(1, Math.ceil(L.length / 11))), side = tall ? null : planList(g, m, T, inner - (L.length ? few * cw + 26 : 0), H * .4); if (side && !side.cut && side.z == 1) { ls = side; lc = L.length ? few : 0; } else { ls = planList(g, m, T, inner, H * (tall ? .4 : .32)); below = L.length > 0; } tb = ls; } }
  const rows = lc ? Math.ceil(L.length / lc) : 0, tableH = ls ? ls.h : tb ? (Math.ceil(25 / tb.n) * 15.5 + 46) * tb.z : 0, rh = rows ? Math.max(19.5, Math.min(27, below || !tb ? 25 : Math.max(tableH - 40, 190) / rows)) : 0, legendH = rows ? rows * rh + 36 : 0;
  const ph = Math.max(46, (below ? legendH + 14 + tableH : Math.max(legendH, tableH)) + (L.length || tb ? 48 : 0)), py = H - pad - ph;
  /* the map fills the sheet behind the panel and the city sits in the clear part. Scale and north arrow sit on the lake. */
  const top = o.title || o.subtitle ? (m.id == 'story' ? 112 : 104) : 24, box = sel ? sheetBox(sel) : o.area == 'city' ? [CITY[0] - 60, CITY[1] - (m.lift ? 100 : 20), CITY[2] + 60, CITY[3] + (m.lift ? 80 : 40)] : [-screen.tx / screen.k, -screen.ty / screen.k, (screen.w - screen.tx) / screen.k, (screen.h - screen.ty) / screen.k];
  const k = Math.min((W - 2 * pad) / (box[2] - box[0]), (py - top - 12) / (box[3] - box[1])), v = { k, q, w: W, h: H, tx: W / 2 - (box[0] + box[2]) / 2 * k, ty: top + (py - top) / 2 - (box[1] + box[3]) / 2 * k, hi: 1, big: o.area == 'city', area: sel || null, outside: sel ? o.outside : 'show' };
  const cardW = (o.scale || hasRamp ? 214 : 0) + (o.north ? 84 : 0) + 12, cardH = hasRamp && o.scale ? 104 : hasRamp || o.north ? 86 : 46; v.avoid = [[0, py - 6, W, H]]; if (o.scale || o.north || hasRamp) v.avoid.push([W - pad - cardW, py - cardH - 12, W, py]);
  if (o.title) { g.setTransform(1, 0, 0, 1, 0, 0); g.font = titleFont(m, 46); const w = g.measureText(o.title).width; v.avoid.push(m.id == 'story' ? [W / 2 - w / 2 - 90, 0, W / 2 + w / 2 + 90, 100] : [0, 0, w + 40, 96]); }
  await ready(v, onProgress); onProgress('Drawing'); await new Promise(r => setTimeout(r, 30)); render(g, v); g.setTransform(q, 0, 0, q, 0, 0);
  if (o.title) {
    const f = titleFont(m, 46);
    if (m.id == 'story') {
      g.font = f; const w = g.measureText(o.title).width + 90, x = W / 2 - w / 2;
      for (const s of [-1, 1]) { const e = s < 0 ? x : x + w; g.beginPath(); g.moveTo(e - s * 24, 36); g.lineTo(e + s * 40, 36); g.lineTo(e + s * 24, 63); g.lineTo(e + s * 40, 90); g.lineTo(e - s * 24, 90); g.closePath(); g.fillStyle = '#a8331c'; g.fill(); g.strokeStyle = m.ink; g.lineWidth = 1.8; g.stroke(); }
      g.beginPath(); g.roundRect(x, 22, w, 58, 3); g.fillStyle = '#d4472a'; g.fill(); g.stroke(); text(g, o.title, W / 2, 53, f, '#fff8e6'); if (o.subtitle) text(g, o.subtitle, W / 2, 98, font(m, 16), '#fff8e6', 'rgba(24,52,44,.8)', 4);
    } else { text(g, o.title, pad + 4, 48, f, m.ink, m.halo, 6, 'left'); if (o.subtitle) text(g, o.subtitle, pad + 7, 84, font(m, 17), m.soft, m.halo, 4, 'left'); }
  }
  if (o.scale || o.north || hasRamp) {
    const w = cardW, h = cardH, x = W - pad - w, y = py - h - 12; paint(g, m, x, y, w, h, r);
    if (o.scale) scaleBar(g, m, x + 16, y + (hasRamp ? 16 : h / 2 - 11), k, 172); if (hasRamp) ramp(g, m, x + 16, y + (o.scale ? 70 : 38), 172); if (o.north) arrow(g, m, x + w - 48, y + h / 2 + 8, h > 90 ? 28 : 25);
  }
  paint(g, m, pad, py, W - 2 * pad, ph, r); const x = pad + 18, y = py + 20;
  if (L.length) {
    text(g, 'Legend', x, y + 6, titleFont(m, 16), headCol, 0, 0, 'left'); const step = !tb || below ? inner / lc : cw;
    L.forEach(([t, f], i) => { const X = x + Math.floor(i / rows) * step, Y = y + 38 + (i % rows) * rh; g.save(); f(g, X, Y); g.restore(); let s = t; g.font = font(m, 12.2); while (g.measureText(s).width > step - 44 && s.length > 4) s = s.slice(0, -2).trimEnd() + '…'; text(g, s, X + 37, Y + .5, font(m, 12.2), m.ink, 0, 0, 'left'); });
  }
  if (ls) drawList(g, m, ls, below || !lc ? x : x + lc * cw + 26, below ? y + legendH + 14 : y);
  const credit = CREDIT;
  credit.forEach((t, i) => text(g, t, pad + 18, py + ph - 22 + i * 11.5, font(m, 8.6), m.soft, 0, 0, 'left'));
  if (m.id == 'story') { g.strokeStyle = '#f7eed8'; g.lineWidth = 20; g.strokeRect(0, 0, W, H); g.strokeStyle = m.ink; g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 1; g.strokeRect(14, 14, W - 28, H - 28); }
  return c;
}
function sheetBox(a) { const b = a.bb, m = S.m, p = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [(b[0] + b[2]) / 2, b[1]], [(b[0] + b[2]) / 2, b[3]]].map(q => P(m, ...q)), X = p.map(q => q[0]), Y = p.map(q => q[1]), e = Math.max(8, .06 * Math.max(b[2] - b[0], b[3] - b[1])); return [Math.min(...X) - e, Math.min(...Y) - e, Math.max(...X) + e, Math.max(...Y) + e]; }
const blob = (c, t, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('big')), t, q));
export async function file(o, screen, onProgress) {
  const c = await compose(o, o.dpi, screen, onProgress); onProgress('Saving'); if (o.type == 'png') return blob(c, 'image/png');
  const j = await blob(c, 'image/jpeg', .93), [iw, ih] = SIZES[o.size], w = iw * 72, h = ih * 72, parts = [], at = []; let n = 0; const add = s => { parts.push(s); n += typeof s == 'string' ? s.length : s.size; }, obj = (i, s) => { at[i] = n; add(`${i} 0 obj\n${s}\nendobj\n`); }, draw = `q ${w} 0 0 ${h} 0 0 cm /M Do Q`;
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</M 5 0 R>>>>/Contents 4 0 R>>`); obj(4, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  at[5] = n; add(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.size}>>stream\n`); add(j); add('\nendstream\nendobj\n'); const x = n; add(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
