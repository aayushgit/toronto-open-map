/* Where things go on the sheet.
   Flat units are 6 m. The city is turned 17.212 degrees so Steeles Avenue is level.
   North to south is drawn at true length (F = 1). Depth adds a lift for high ground, so height shows without squeezing the city. */
const ROT = 17.212 * Math.PI / 180, CA = Math.cos(ROT), SA = Math.sin(ROT);
export const WORLD = { w: 10100, h: 8171 };                 // flat units
export const CITY = [2310, 2430, 9460, 6070];               // the city inside them
export const METRES = 6;

/* longitude, latitude -> flat x, y. Use this to place your own data. */
export function flat(lon, lat) {
  const x = ((lon + 79.4) * 80480.70268 + 21600) / 6 - 3900, y = (19400 - (lat - 43.7) * 111132) / 6 - 2966;
  return [x * CA - y * SA + 5650, x * SA + y * CA + 2966 + 1153];
}
/* flat x, y -> longitude, latitude */
export function lonlat(X, Y) {
  const u = X - 5650, v = Y - 1153 - 2966, x = u * CA + v * SA + 3900, y = -u * SA + v * CA + 2966;
  return [(x * 6 - 21600) / 80480.70268 - 79.4, (19400 - y * 6) / 111132 + 43.7];
}

/* ground height in metres, from height.png: 4 units a cell, value * 0.6 + 70 */
const G = { x: 2200, y: 2300, w: 1840, h: 980, d: null };
export function setHeights(img) {
  const c = document.createElement('canvas'); c.width = G.w; c.height = G.h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const p = g.getImageData(0, 0, G.w, G.h).data; G.d = new Float32Array(G.w * G.h);
  for (let i = 0; i < G.d.length; i++) G.d[i] = p[i * 4] * .6 + 70;
}
export function metres(X, Y) {
  if (!G.d) return 74;
  let u = (X - G.x) / 4 - .5, v = (Y - G.y) / 4 - .5;
  u = Math.max(0, Math.min(G.w - 1.001, u)); v = Math.max(0, Math.min(G.h - 1.001, v));
  const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * G.w + i, d = G.d;
  return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + G.w] * (1 - a) + d[o + G.w + 1] * a) * b;
}
/* flat -> sheet, for style m */
export const lift = (m, X, Y) => m.lift ? m.lift * Math.max(0, metres(X, Y) - 74) : 0;
export const P = (m, X, Y) => [X, Y * m.F - lift(m, X, Y)];
/* sheet -> flat */
export function unP(m, x, y) { let Y = y / m.F; if (m.lift) for (let i = 0; i < 12; i++) Y = (Y + (y + lift(m, x, Y)) / m.F) / 2; return [x, Y]; }
/* direction of true north on the sheet, as an angle clockwise from up */
export const north = m => Math.atan2(SA, CA * m.F);

/* rings or lines [x,y,x,y...] in flat units * scale -> Path2D on the sheet */
export function trace(m, list, scale, close, path = new Path2D()) {
  const step = m.lift ? 14 : 1e9;
  for (const r of list) {
    const n = r.length, end = close ? n + 2 : n; let px, py;
    for (let i = 0; i < end; i += 2) {
      const X = r[i % n] / scale, Y = r[(i + 1) % n] / scale;
      if (!i) path.moveTo(...P(m, X, Y));
      else { const k = Math.ceil(Math.hypot(X - px, Y - py) / step) || 1; for (let t = 1; t <= k; t++) path.lineTo(...P(m, px + (X - px) * t / k, py + (Y - py) * t / k)); }
      px = X; py = Y;
    }
    if (close) path.closePath();
  }
  return path;
}
export const unpack = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Int16Array(u.buffer); };
export function pieces(b) { const a = unpack(b), L = []; for (let i = 0; i < a.length; i += a[i] + 1) L.push(a.subarray(i + 1, i + 1 + a[i])); return L; }
