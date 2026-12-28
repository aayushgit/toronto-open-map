/* Turns the map into a poster: title, legend, scale bar, north arrow and credits, as PDF or PNG. */
import { S, render, ready, text, station } from './render.js';
import { font, titleFont, BUILDINGS } from './styles.js';
import { CITY, north, P } from './projection.js';
import { icon, marker } from './icons.js';

export const SIZES = { '36x24': [36, 24], '24x18': [24, 18], '24x36': [24, 36], '18x24': [18, 24], '17x11': [17, 11], '11x8.5': [11, 8.5] };
const CREDIT = ['Contains information licensed under the Open Government Licences of Toronto, Ontario and Canada. Island shoreline © OpenStreetMap contributors.', 'Infrastructure lines are approximate. Not for dispatch or utility locates.'];
const paint = (g, m, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = m.paper; g.fill(); if (m.id == 'story') { g.strokeStyle = m.ink; g.lineWidth = 2; g.stroke(); g.beginPath(); g.roundRect(x + 5, y + 5, w - 10, h - 10, 3); g.strokeStyle = '#b98d5b'; g.lineWidth = 1; g.stroke(); } else { g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = .8; g.stroke(); } };

/* what the legend lists: only what is showing */
function entries() {
  const { m, on, mine } = S, l = m.line, L = [], line = f => (g, x, y) => { const s = (c, w, d = [], y1 = y) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d); g.beginPath(); g.moveTo(x, y1); g.lineTo(x + 30, y1); g.stroke(); g.setLineDash([]); }; g.lineCap = 'butt'; f(s); }, sym = (k, s = .52) => (g, x, y) => icon(g, m, k, x + 15, y, s);
  if (on.fire) L.push(['Fire station, number', (g, x, y) => station(g, m, x + 15, y, '332', { sym: .4 }, 0, font(m, 12, 1), 12)]);
  if (on.runs) L.push(['Station run area', line(s => s(m.run[0], m.run[1] * 1.2))]);
  for (const [k, t] of [['dc', 'District chief'], ['fp', 'Fire prevention office'], ['co', 'Division command'], ['pe', 'Public education office'], ['tr', 'Training site']]) if (on[k]) L.push([t, sym(k)]);
  if (on.w) L.push(['Ward boundary', line(s => s(m.ward[0], m.ward[1] * 1.15))]); if (on.n) L.push(['Neighbourhood boundary', line(s => s(...m.hood))]);
  L.push(['Highway', line(s => { s(m.hw[1], 5.4); s(m.hw[0], 3.6); })]);
  if (on.rail) L.push(['Railway', line(s => { s(l.rail, 4.2, [1.2, 4.4]); s(l.rail, 1.3); })]); if (on.hyd) L.push(['Hydro transmission line', line(s => { s(l.hyd, 1.6); s(l.hyd, 6, [1.3, 10]); })]); if (on.gas) L.push(['Oil or gas pipeline', line(s => { s(l.gasEdge, 4.6); s(l.gas, 2.8, [9, 4.5]); })]); if (on.t) L.push(['Subway and LRT', line(s => s('#1f8a4c', 4))]);
  for (const [k, t] of [['wat', 'Water or wastewater plant'], ['police', 'Police station'], ['ems', 'Paramedic station'], ['lib', 'Library']]) if (on[k]) L.push([t, sym(k)]);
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

/* the table by ward. Add a column here and a matching tick box in index.html. */
const n0 = v => Math.round(v).toLocaleString('en-CA');
const COLS = {
  who: { t: ['Councillor'], w: 122, al: 'left', v: w => ((S.council || {})[w.i] || {}).name || 'Not listed' },
  p: { get t() { return ['Population', `${S.popYear || 2021}`]; }, w: 62, v: w => n0(w.p) }, pd: { t: ['People', 'per km²'], w: 52, v: w => n0(w.pd) }, bd: { t: ['Buildings', 'per km²'], w: 56, v: w => n0(w.bk) },
  cv: { t: ['Land', 'built on'], w: 48, v: w => w.cv + '%' }, hi: { t: ['High-', 'rises'], w: 40, v: w => n0(w.b[2] + w.b[3]) }, a: { t: ['Area', 'km²'], w: 38, v: w => w.a.toFixed(1) },
  fire: { t: ['Fire stations'], w: 120, bold: 1, v: (w, R) => (R[w.i] || []).join(' ') }
};
const TITLE = { who: 'Councillors', p: 'Population', pd: 'Population density', bd: 'Building density', cv: 'Land built on', hi: 'High-rises', a: 'Area', fire: 'Fire stations' };
/* how the table fits: two blocks or one, shrunk only if it must be */
function plan(cols, room, least) {
  const need = 172 + cols.reduce((a, c) => a + COLS[c].w + 8, 0);
  const w = 2 * need + 22, z = Math.min(1, room / w); return z >= least ? { n: 2, bw: need, w, z } : null;
}
function table(g, m, cols, x, y, p, room) {
  const { D } = S, R = {}, per = Math.ceil(25 / p.n), extra = Math.max(0, Math.min(80, (room - p.w) / p.n / cols.length)), bw = p.bw + extra * cols.length;
  for (const q of D.p) if (q.k == 'fire' && q.s) (R[q.w] ??= []).push(q.s); for (const i in R) R[i].sort((a, b) => a - b);
  g.save(); g.translate(x, y); g.scale(p.z, p.z); text(g, cols.length == 1 ? TITLE[cols[0]] + ' by ward' : 'Wards at a glance', 0, 6, titleFont(m, 16), m.id == 'story' ? '#7d2766' : m.ink, 0, 0, 'left');
  for (let b = 0; b < p.n; b++) {
    const X = b * (bw + 22); let c = X + 172; const at = cols.map(k => { const q = COLS[k], z = c; c += q.w + extra + 8; return q.al ? [z + 4, 'left'] : [z + q.w + extra, 'right']; });
    cols.forEach((k, i) => COLS[k].t.forEach((t, j, a) => text(g, t, at[i][0], 33 + (j - a.length + 1) * 11, font(m, 9.6, 1), m.soft, 0, 0, at[i][1])));
    for (let i = b * per; i < Math.min(25, (b + 1) * per); i++) {
      const w = D.w[i], Y = 48 + (i - b * per) * 15.5; if ((i - b * per) % 2 == 0) { g.fillStyle = m.id == 'story' ? 'rgba(125,39,102,.07)' : 'rgba(0,0,0,.04)'; g.fillRect(X - 3, Y - 8, bw + 3, 15.5); }
      text(g, '' + w.i, X + 15, Y, font(m, 11, 1), m.ward[0], 0, 0, 'right'); text(g, w.n.replace(/-/g, '–'), X + 21, Y, font(m, 11), m.ink, 0, 0, 'left');
      cols.forEach((k, j) => text(g, COLS[k].v(w, R), at[j][0], Y, font(m, 10.6, COLS[k].bold), COLS[k].bold ? m.num : m.ink, 0, 0, at[j][1]));
    }
  }
  g.restore();
}

/* o: size, area ('city' or 'view'), title, subtitle, legend, scale, north, wards: list of columns. dpi 0 makes a small preview. */
export async function compose(o, dpi, screen, onProgress = () => {}) {
  const { m } = S, [iw, ih] = SIZES[o.size], tall = ih > iw, W = tall ? 1000 : 1500, H = W * ih / iw, q = dpi ? iw * dpi / W : o.previewWidth / W, c = document.createElement('canvas'); c.width = Math.round(W * q); c.height = Math.round(H * q);
  const g = c.getContext('2d'); if (!g || !c.width) throw Error('big');
  const L = o.legend ? entries() : [], cols = Object.keys(COLS).filter(k => o.wards.includes(k)), pad = 26, inner = W - 2 * pad - 36, cw = 186, hasRamp = m.id == 'depth' && o.legend, headCol = m.id == 'story' ? '#7d2766' : m.ink, r = m.id == 'depth' ? 14 : 5;
  /* the panel along the bottom: legend at the left, ward table beside it, or below it when there is no room */
  let lc = L.length ? Math.min(7, Math.floor(inner / cw)) : 0, tb = null, below = false;
  if (cols.length) {
    for (let n = Math.min(4, L.length); n >= (L.length ? 1 : 0) && !tb; n--) { const p = plan(cols, inner - n * cw - (n ? 26 : 0), n > 1 ? 1 : .85); if (p) { tb = p; lc = n; } }
    if (!tb) { const need = 172 + cols.reduce((a, c) => a + COLS[c].w + 8, 0); tb = plan(cols, inner, .8) || { n: 1, bw: need, w: need, z: Math.min(1, inner / need) }; below = L.length > 0; }
  }
  const rows = lc ? Math.ceil(L.length / lc) : 0, tableH = tb ? (Math.ceil(25 / tb.n) * 15.5 + 46) * tb.z : 0, rh = rows ? Math.max(19.5, Math.min(27, below || !tb ? 25 : Math.max(tableH - 40, 190) / rows)) : 0, legendH = rows ? rows * rh + 36 : 0;
  const ph = Math.max(46, (below ? legendH + 14 + tableH : Math.max(legendH, tableH)) + (L.length || tb ? 48 : 0)), py = H - pad - ph;
  /* the map fills the sheet behind the panel and the city sits in the clear part. Scale and north arrow sit on the lake. */
  const top = o.title || o.subtitle ? (m.id == 'story' ? 112 : 104) : 24, box = o.area == 'city' ? [CITY[0] - 60, CITY[1] - (m.lift ? 100 : 20), CITY[2] + 60, CITY[3] + (m.lift ? 80 : 40)] : [-screen.tx / screen.k, -screen.ty / screen.k, (screen.w - screen.tx) / screen.k, (screen.h - screen.ty) / screen.k];
  const k = Math.min((W - 2 * pad) / (box[2] - box[0]), (py - top - 12) / (box[3] - box[1])), v = { k, q, w: W, h: H, tx: W / 2 - (box[0] + box[2]) / 2 * k, ty: top + (py - top) / 2 - (box[1] + box[3]) / 2 * k, hi: 1, big: o.area == 'city' };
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
  if (tb) { const X = below || !lc ? x : x + lc * cw + 26; table(g, m, cols, X, below ? y + legendH + 14 : y, tb, (W - pad - 18 - X) / tb.z); }
  const credit = [CREDIT[0], CREDIT[1] + (cols.some(k => k == 'p' || k == 'pd') ? ' Population: Statistics Canada, ' + (S.popYear || 2021) + ' Census, from City Planning.' : '') + (cols.some(k => k == 'bd' || k == 'cv' || k == 'hi') ? ' Buildings: City of Toronto 3D massing, 2026.' : '')];
  credit.forEach((t, i) => text(g, t, pad + 18, py + ph - 22 + i * 11.5, font(m, 8.6), m.soft, 0, 0, 'left'));
  if (m.id == 'story') { g.strokeStyle = '#f7eed8'; g.lineWidth = 20; g.strokeRect(0, 0, W, H); g.strokeStyle = m.ink; g.lineWidth = 2; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 1; g.strokeRect(14, 14, W - 28, H - 28); }
  return c;
}
const blob = (c, t, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('big')), t, q));
export async function file(o, screen, onProgress) {
  const c = await compose(o, o.dpi, screen, onProgress); onProgress('Saving'); if (o.type == 'png') return blob(c, 'image/png');
  const j = await blob(c, 'image/jpeg', .93), [iw, ih] = SIZES[o.size], w = iw * 72, h = ih * 72, parts = [], at = []; let n = 0; const add = s => { parts.push(s); n += typeof s == 'string' ? s.length : s.size; }, obj = (i, s) => { at[i] = n; add(`${i} 0 obj\n${s}\nendobj\n`); }, draw = `q ${w} 0 0 ${h} 0 0 cm /M Do Q`;
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>'); obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</M 5 0 R>>>>/Contents 4 0 R>>`); obj(4, `<</Length ${draw.length}>>stream\n${draw}\nendstream`);
  at[5] = n; add(`5 0 obj\n<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.size}>>stream\n`); add(j); add('\nendstream\nendobj\n'); const x = n; add(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
