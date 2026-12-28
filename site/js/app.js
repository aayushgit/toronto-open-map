/* The page: loading, moving around, clicking, search, layers and export controls. */
import { S, render, prepare, shape, setRoads, visible, labels, text } from './render.js';
import { STYLES, LAYERS, BUILDINGS, KIND, font } from './styles.js';
import { icon, marker, SYMBOLS } from './icons.js';
import { CITY, WORLD, P, unP, flat, lift, metres, setHeights } from './projection.js';
import { readFiles, geojson } from './import.js';
import { compose, file } from './export.js';
import { areaOf, polygon, circle, shapeArea, km2, boundary } from './area.js';
import { TABLES, build, csv } from './tables.js';
import { SYMBOLS as IMS, LINES, WINDS, blank, clean, empty, number, outer, extent, mark } from './plan.js';

const $ = i => document.getElementById(i), cv = $('c'), ctx = cv.getContext('2d'), MAX = 14;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = n => n.toLocaleString('en-CA');
const keep = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const asOf = {}; let cfg = {}, council = null, duty = null, dutyBad = '', D = null, k = .1, tx = 0, ty = 0, vw = 0, vh = 0, dpr = 1, raf = 0, anim = 0, moving = false, settle = 0;
for (const l of LAYERS) if (l.length > 1) S.on[l[0]] = !!l[2];
{ const s = keep.get('toLayers5'); if (s) for (const l in S.on) if (l in s) S.on[l] = !!s[l]; }

/* ---- view */
const view = () => ({ k, tx, ty, w: vw, h: vh, q: dpr, moving });
S.plan = clean(keep.get('toPlan'));
let seen = null;
const draw = S.redraw = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const v = view(); render(ctx, v); seen = v.cells; }); };
const busy = () => { moving = true; clearTimeout(settle); settle = setTimeout(() => { moving = false; draw(); }, 140); };
const wide = () => vw > 760, shut = () => $('panel').classList.contains('shut');
/* Storybook is a painted sheet with edges. The others carry on past the city, so they only need the city kept in reach. */
function clamp() {
  if (S.m.id == 'story') { const h = 8171, lo = Math.max(vw / WORLD.w, vh / h); k = Math.min(MAX, Math.max(lo, k)); tx = Math.min(0, Math.max(vw - WORLD.w * k, tx)); ty = Math.min(0, Math.max(vh - h * k, ty)); return; }
  k = Math.min(MAX, Math.max(Math.min(vw / 9000, vh / 5000) * .8, k)); const b = cityBox(); tx = Math.min(vw * .6 - b[0] * k, Math.max(vw * .4 - b[2] * k, tx)); ty = Math.min(vh * .6 - b[1] * k, Math.max(vh * .4 - b[3] * k, ty));
}
const cityBox = () => [CITY[0] - 20, CITY[1] * S.m.F - (S.m.lift ? 95 : 8), CITY[2] + 20, CITY[3] * S.m.F + 30];
function fit(b = cityBox(), slow) {
  const card = S.sel && wide() ? 330 : 0, L = wide() ? (shut() ? 24 : 332) : 12, T = wide() ? 26 : shut() ? 120 : 130, R = (wide() ? 24 : 12) + card, B = wide() ? 34 : S.sel ? vh * .5 : 40; let K = Math.min((vw - L - R) / (b[2] - b[0]), (vh - T - B) / (b[3] - b[1])); K = Math.min(MAX, Math.max(S.m.id == 'story' ? Math.max(vw / WORLD.w, vh / 8171) : .02, K));
  const X = L + (vw - L - R) / 2 - (b[0] + b[2]) / 2 * K, Y = T + (vh - T - B) / 2 - (b[1] + b[3]) / 2 * K; cancelAnimationFrame(anim);
  if (!slow || matchMedia('(prefers-reduced-motion:reduce)').matches) { k = K; tx = X; ty = Y; clamp(); moving = false; draw(); return; }
  const k0 = k, cx = (vw / 2 - tx) / k, cy = (vh / 2 - ty) / k, ex = (vw / 2 - X) / K, ey = (vh / 2 - Y) / K, t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / 420), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; k = k0 * (K / k0) ** e; const w = Math.abs(K / k0 - 1) < .01 ? e : (1 / k0 - 1 / k) / (1 / k0 - 1 / K); tx = vw / 2 - (cx + (ex - cx) * w) * k; ty = vh / 2 - (cy + (ey - cy) * w) * k; clamp(); moving = p < 1; draw(); if (p < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step);
}
function zoom(f, x = vw / 2, y = vh / 2) { cancelAnimationFrame(anim); const o = k; k *= f; const a = (x - tx) / o, b = (y - ty) / o; clamp(); tx = x - a * k; ty = y - b * k; clamp(); busy(); draw(); }
let first = true; const ro = new ResizeObserver(() => { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = vw * dpr; cv.height = vh * dpr; labels.key = ''; if (first) { first = false; fit(); } else { clamp(); draw(); } }); ro.observe(cv);

/* ---- the three styles */
function setStyle(id, start) {
  const old = S.m, X = (vw / 2 - tx) / k, Y = (vh / 2 - ty) / k, c = unP(old, X, Y); S.m = STYLES[id]; document.body.dataset.style = id; for (const r of document.querySelectorAll('[name=st]')) r.checked = r.value == id; keep.set('toStyle', id);
  labels.key = ''; if (D) prepare(); swatches(); if (start) return; if (k < .17) fit(); else { const [a, b] = P(S.m, ...c); tx = vw / 2 - a * k; ty = vh / 2 - b * k; clamp(); }
  $('read').style.display = 'none'; if (S.sel) show(S.sel); draw(); fonts().then(() => { labels.key = ''; swatches(); draw(); });
}
const fonts = () => Promise.all(['16px Fond', '16px Hand', '500 16px Inter', '700 16px Inter', '400 16px Noto', '700 16px Noto'].map(f => document.fonts.load(f))).catch(() => {});
$('styles').onchange = e => setStyle(e.target.value);

/* ---- picking */
const raw = f => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const r = f(); ctx.restore(); return r; }, inPath = (p, x, y) => p && ctx.isPointInPath(p, x, y);
function pick(x, y, soft) {
  if (!D || D.ready != S.m.id) return null; const X = (x - tx) / k, Y = (y - ty) / k, z = labels.z || { sym: .4 };
  for (const p of [...S.plan.pts].reverse()) { const q = P(S.m, ...p.at); if (Math.hypot(q[0] - X, q[1] - Y) * k < 17) return (p.card ??= { ims: p }, p.card); }
  for (const t of labels.st) if (Math.abs(t.x + tx - x) < t.w / 2 + 3 && Math.abs(t.y + ty - y) < t.h / 2 + 3) return t.p;
  let b = null, bd = 14; for (const l of S.mine) if (l.on) for (const f of l.f) for (const p of f.pts || []) { const d = Math.hypot(p[0] - X, p[1] - Y) * k; if (d < bd) { bd = d; b = f; } }
  for (const p of D.p) if (p.k != 'fire' && S.on[p.k]) { const d = Math.hypot(p.sx - X, p.sy - Y) * k; if (d < bd) { bd = d; b = p; } } if (b) return b;
  for (const l of labels.wards) if (Math.abs(l.x + tx - x) < l.W / 2 && Math.abs(l.y + ty - y) < l.H / 2) return l.w;
  return raw(() => { const near = (p, w) => { ctx.lineWidth = w / k; return ctx.isPointInStroke(p, X, Y); };
    for (const l of S.mine) if (l.on) for (const f of l.f) if (f.path && (f.area ? inPath(f.path, X, Y) : near(f.path, 9))) return f;
    if (!soft) for (const q of [...D.inf].reverse()) if (S.on[q.k] && near(q.path, 9)) return q;
    if (!soft && k >= S.m.detail) { const q = building(X, Y); if (q) return q; }
    if (soft && k >= S.m.detail) return null; return (S.on.n && D.n.find(n => inPath(n.path, X, Y))) || (S.on.w && D.w.find(n => inPath(n.path, X, Y))) || null; });
}
function building(X, Y) {
  const c = seen; let best = null; if (!c) return null;
  for (const cell of c) for (const b of cell.at) { if (X < b.x0 || X > b.x1 || Y > b.y1 || Y < b.y0 - b.z) continue; const ins = y => { let r = false; for (let i = 0, j = b.n - 1; i < b.n; j = i++) { const yi = b.v[2 * i + 1], yj = b.v[2 * j + 1]; if ((yi > y) != (yj > y) && X < (b.v[2 * j] - b.v[2 * i]) * (y - yi) / (yj - yi) + b.v[2 * i]) r = !r; } return r; }; for (let h = 0; h <= 1; h += .2) if (ins(Y + b.z * h)) { if (!best || b.y1 > best.zz) { const [fx, fy] = unP(S.m, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2); best = { bd: 1, c: b.k, h: b.h, x: fx, y: fy, zz: b.y1 }; } break; } }
  return best;
}
const pt = new Map(); let moved = 0, pd = 0;
cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); moved = pt.size > 1 ? 99 : 0; pd = 0; cancelAnimationFrame(anim); };
cv.onpointermove = e => {
  const o = pt.get(e.pointerId); if (!o) { if (e.pointerType == 'mouse') { const h = S.mode ? null : pick(e.clientX, e.clientY, 1); readout(e.clientX, e.clientY); if (h != S.hover) { S.hover = h; cv.classList.toggle('hit', !!h); draw(); } } return; }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pt.size == 1) { if (moved > 5) { tx += dx; ty += dy; cv.classList.add('drag'); clamp(); busy(); draw(); } } else { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) zoom(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pd = d; } };
const up = e => { if (!pt.has(e.pointerId)) return; pt.delete(e.pointerId); pd = 0; cv.classList.remove('drag'); if (e.type == 'pointerup' && moved < 6) { if (S.mode) { step(unP(S.m, (e.clientX - tx) / k, (e.clientY - ty) / k)); return; } const o = pick(e.clientX, e.clientY); show(o); focus(o); } };
cv.onpointerup = up; cv.onpointercancel = up; cv.onpointerleave = () => { if (S.hover) { S.hover = null; draw(); } };
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.clientX, e.clientY); }, { passive: false });
cv.onkeydown = e => { const m = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key]; if (m) { tx += m[0]; ty += m[1]; clamp(); busy(); draw(); } else if (e.key == '+' || e.key == '=') zoom(1.4); else if (e.key == '-') zoom(1 / 1.4); else return; e.preventDefault(); };
$('zi').onclick = () => zoom(1.6); $('zo').onclick = () => zoom(1 / 1.6); $('zf').onclick = () => fit();
const inCity = (x, y) => raw(() => inPath(D.city, ...P(S.m, x, y)));
function readout(x, y) { const r = $('read'); if (S.m.id != 'depth' || !D || !D.city) { r.style.display = 'none'; return; } const f = unP(S.m, (x - tx) / k, (y - ty) / k), v = inCity(...f) ? metres(...f) : null; r.style.display = v == null ? 'none' : 'block'; if (v != null) r.textContent = `${Math.round(v)} m above sea level`; }

/* ---- the card */
const link = o => `<button data-r="${o.ref}">${esc(o.i ? `${o.i} ${o.n}` : o.n)}</button>`, dist = (a, x, y) => Math.hypot(a.x - x, a.y - y) * .006;
const near = (x, y) => D.p.filter(p => p.k == 'fire' && p.s).map(p => [dist(p, x, y), p]).sort((a, b) => a[0] - b[0])[0], who = i => (council && council.councillors[i]) || { name: 'not listed' };
const day = t => new Date(t + 'T12:00').toLocaleDateString('en-CA', { day: 'numeric', month: 'long', year: 'numeric' });
/* people on duty: only when config.json names a dutyApi, which the internal server does */
function crew(o) { if (!cfg.dutyApi) return ''; const L = duty && duty.stations[o.s] || []; return `<div class="crew"><b>On duty now</b>${duty && duty.platoon ? ` <small>Platoon ${esc(duty.platoon)}</small>` : ''}${L.length ? `<ul>${L.map(p => `<li>${esc(p.name)}<small>${esc([p.title, p.unit].filter(Boolean).join(', '))}</small></li>`).join('')}</ul>` : `<p>${duty ? 'No one is listed for this station.' : 'The roster is not available.'}</p>`}${dutyBad ? `<p class="bad">${esc(dutyBad)}</p>` : ''}</div>`; }
async function loadDuty() {
  if (!cfg.dutyApi) return; try { const r = await fetch(cfg.dutyApi, { cache: 'no-store', credentials: 'same-origin' }); if (!r.ok) throw 0; duty = await r.json(); dutyBad = '';
    const R = {}; for (const s in duty.stations) for (const p of duty.stations[s]) if (p.role == 'DISTRICT_CHIEF') R[s] = p;   // district chiefs move to wherever the roster puts them today
    if (Object.keys(R).length) for (const p of D.p) if (p.k == 'fire') { delete p.r.dc; delete p.dcName; if (R[p.s]) { p.r.dc = R[p.s].district || ''; p.dcName = R[p.s].name; } } labels.key = ''; counts();
  } catch { dutyBad = duty ? `Last updated ${new Date(duty.asOf).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}. The roster server is not answering.` : 'The roster server is not answering.'; } dutyList(); if (S.sel && S.sel.k == 'fire') show(S.sel); draw(); }
function dutyList() { const b = $('gduty'); b.hidden = !cfg.dutyApi; if (b.hidden) return; const L = []; if (duty) for (const s in duty.stations) for (const p of duty.stations[s]) if (p.role != 'CAPTAIN') L.push([p, s]);
  $('dl').innerHTML = (dutyBad ? `<li class="bad">${esc(dutyBad)}</li>` : '') + (L.length ? L.sort((a, b) => (a[0].district || 0) - (b[0].district || 0)).map(([p, s]) => `<li><button data-r="${(D.p.find(q => q.k == 'fire' && q.s == s) || {}).ref || ''}">${esc(p.name)}<small>${esc(p.title)}${p.district ? ' ' + esc(p.district) : ''}, Station ${esc(s)}</small></button></li>`).join('') : dutyBad ? '' : '<li>No chiefs are listed right now.</li>'); }
function duties(o) { const r = o.r, L = []; if (r.dc !== undefined) L.push(['dc', `District chief ${r.dc}`, o.dcName || 'From a community list, not the City. Please confirm.']); if (r.fp !== undefined) L.push(['fp', 'Fire prevention office', r.fp == 'Office' ? '' : r.fp]); if (r.co) L.push(['co', 'Division commander and platoon chiefs', '']); if (r.pe) L.push(['pe', 'Public education office', r.pe]); if (r.tr) L.push(['tr', 'Training', r.tr]); if (r.xt) L.push(['', r.xt, '']);
  return L.length ? `<ul class="duty">${L.map(([i, a, b]) => `<li>${i ? `<canvas width="68" height="68" data-i="${i}"></canvas>` : '<span></span>'}<div>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</div></li>`).join('')}</ul>` : ''; }
function focus(o) { const q = o && (o.sbb ? o : o.k == 'fire' && D.run[o.s]); if (q && q.sbb) { const b = [...q.sbb]; if (o.k) { b[0] = Math.min(b[0], o.sx - 30); b[1] = Math.min(b[1], o.sy - 40); b[2] = Math.max(b[2], o.sx + 90); } fit(b, 1); } }
function show(o) {
  S.sel = o; document.body.classList.toggle('open', !!o); $('card').style.display = o ? 'block' : 'none'; draw(); if (!o) return;
  const row = (a, b) => `<dt>${a}</dt><dd>${b}</dd>`, cnt = (t, f) => D.p.filter(p => p.k == t && f(p)).length, hr = b => row('High-rises', `${num(b[2])} residential<br>${num(b[3])} other`) + row('Mid-rise homes', num(b[1])) + row('Houses, low-rise', num(b[0])); let h;
  if (o.ims) { const p = o.ims, n = number(p); $('cb').innerHTML = `<h2>${esc(IMS[p.t][0])}${n ? ' ' + n : ''}</h2><p>On the incident plan</p><label class="fld">Name<input type="text" id="pn" maxlength="60" value="${esc(p.n)}"></label><div class="acts"><button class="btn" data-do="move">Move it</button><button class="btn" data-do="drop">Remove it</button></div>`; $('pn').oninput = e => { p.n = e.target.value; savePlan(); }; return; }
  if (o.km != null) h = `<h2>${esc(o.n)}</h2><p>${esc(o.a)}</p><dl>${row('Within the city', o.km > 1 ? `${Math.round(o.km)} km` : 'Skirts the northwest edge')}</dl><p class="n">${o.k == 'gas' ? 'Approximate route, generalized by the Canada Energy Regulator. Local gas mains are not public. Call Ontario One Call before relying on any location.' : o.k == 'hyd' ? 'From Ontario’s Utility Line layer, which is dated. Underground lines may be missing.' : 'From City of Toronto data.'}</p>`;
  else if (o.layer) h = `<h2>${esc(o.pr[o.layer.label] || o.layer.name)}</h2><p>${esc(o.layer.name)}</p><dl>${Object.entries(o.pr || {}).filter(([, v]) => v != null && v !== '' && typeof v != 'object').slice(0, 16).map(([a, v]) => row(esc(a), esc(v))).join('') || '<dt>No details in the file</dt>'}</dl>`;
  else if (o.bd) { const [d, p] = near(o.x, o.y), nb = raw(() => D.n.find(n => inPath(n.path, ...P(S.m, o.x, o.y)))); h = `<h2>${['House or low-rise', 'Mid-rise home', 'Residential high-rise', 'High-rise', 'Other low-rise'][o.c]}</h2><p>${o.c == 3 ? 'Condo, office or mixed use' : o.c == 4 ? 'Shop, school, industry or mixed use' : 'Sorted by height and zoning'}</p><dl>${row('Height', o.h > 0 ? o.h.toFixed(o.h < 20 ? 1 : 0) + ' m' : 'Not recorded')}${row('Ground', Math.round(metres(o.x, o.y)) + ' m above sea level')}${row('Closest station', `${link(p)}<br>${d.toFixed(1)} km straight line`)}${nb ? row('Neighbourhood', link(nb)) : ''}</dl>`; }
  else if (o.k) h = `<h2>${esc(o.n)}</h2><p>${KIND[o.k] ? esc(KIND[o.k].one) + '<br>' : ''}${esc(o.a)}</p>${o.k == 'fire' ? crew(o) : ''}${o.r ? duties(o) : ''}<dl>${o.u && o.u.length ? row('Apparatus', esc(o.u.join(' ')) + '<br><small>Community list</small>') : ''}${o.q ? row('Details', esc(o.q)) : ''}${KIND[o.k] ? (([d, p]) => row('Closest station', `${link(p)}<br>${d.toFixed(1)} km straight line`))(near(o.x, o.y)) : ''}${row('Neighbourhood', link(D.n[o.h]))}${row('Ward', link(D.w[o.w - 1]))}${row('Ground', Math.round(o.e ?? metres(o.x, o.y)) + ' m above sea level')}${asOf[o.k] ? row('Data from', day(asOf[o.k])) : ''}</dl>` + (o.k == 'fire' && D.run[o.s] ? (q => `<p class="n">Run area ${o.s}, outlined on the map</p><dl>${q.a ? row('Area', q.a + ' km²') : ''}${q.b ? hr(q.b) : ''}${row('Covers', q.n.map(i => link(D.n[i])).join('<br>'))}</dl>`)(D.run[o.s]) : '');
  else { const f = o.i ? p => p.w == o.i : p => D.n[p.h] == o, F = D.p.filter(p => p.k == 'fire' && f(p));
    h = `<h2>${esc(o.n)}</h2><p>${o.i ? `Ward ${o.i} of 25` : `Neighbourhood ${o.c}`}</p>${o.i && council ? `<span class="who">Councillor ${esc(who(o.i).name)}<small>${[who(o.i).phone && esc(who(o.i).phone), who(o.i).email && `<a href="mailto:${esc(who(o.i).email)}">${esc(who(o.i).email)}</a>`, /^https:/.test(who(o.i).url || '') && `<a href="${esc(who(o.i).url)}">City page</a>`].filter(Boolean).join('<br>')}<br>City data, ${day(council.updated)}</small></span>` : ''}<dl>` + (o.i ? row('Community council', esc(o.cc)) : row('Ward', o.w.map(i => link(D.w[i - 1])).join('<br>'))) + (o.p ? row(`People (${o.i ? S.popYear || 2021 : 2021})`, num(o.p)) : '') + row('Area', `${o.a} km²`) + (o.pd ? row('People per km²', num(o.pd)) + row('Buildings', num(o.bn)) + row('Buildings per km²', num(o.bk)) : '') + row('Fire stations', F.length ? F.map(link).join('<br>') : 'None inside');
    if (!o.i && !F.length) { const [d, p] = near(...o.l); h += row('Closest', `${link(p)}<br>${d.toFixed(1)} km from centre`); } h += hr(o.b) + (o.i ? '' : row('Ground', `${o.e[0]} to ${o.e[1]} m`)) + row('Police', cnt('police', f)) + row('Paramedics', cnt('ems', f)) + row('Libraries', cnt('lib', f)) + (o.i ? row('Neighbourhoods', o.nb.map(i => link(D.n[i])).join('<br>')) : '') + '</dl>'; }
  const acts = []; if (areaOf(o)) acts.push(['export', 'Export this area'], ['inside', 'What is inside']); if ((o.bd || o.k && o.km == null) && o.x != null) acts.push(['here', 'Put the incident here']); if (acts.length) h += `<div class="acts">${acts.map(([a, b]) => `<button class="btn" data-do="${a}">${b}</button>`).join('')}</div>`;
  $('cb').innerHTML = h; $('card').scrollTop = 0; for (const c of $('cb').querySelectorAll('canvas')) { const g = c.getContext('2d'); g.translate(34, 34); icon(g, S.m, c.dataset.i, 0, 0, 1.5); }
}
$('x').onclick = () => show(null); addEventListener('keydown', e => { if (e.key == 'Escape' && !document.querySelector('dialog[open]')) S.mode ? endMode() : show(null); });
function visit(r) { const o = D[r[0]][+r.slice(1)]; if (!o) return; if (!wide() && !shut()) fold(true); const l = o.k || r[0]; if (o.k ? !visible(o) : !S.on[l]) layer(l, true); show(o); if (o.sbb || o.k == 'fire' && D.run[o.s]) focus(o); else fit([o.sx - 150, o.sy - 110, o.sx + 150, o.sy + 110], 1); }
$('cb').onclick = e => { const b = e.target.closest('[data-r]'); if (b) visit(b.dataset.r); const d = e.target.closest('[data-do]'); if (d) act(d.dataset.do, S.sel); }; $('dl').onclick = e => { const b = e.target.closest('[data-r]'); if (b && b.dataset.r) visit(b.dataset.r); };

/* ---- search */
const norm = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' '); let list = [];
$('q').oninput = () => { const q = norm($('q').value).trim(); if (!D) return; const w = q.split(/\s+/), f = q ? list.filter(i => w.every(x => (' ' + i.s).includes(' ' + x))).map(i => [w.filter(x => !(' ' + norm(i.n) + ' ').includes(' ' + x + ' ')).length, i]).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, 6) : []; $('res').style.display = q ? 'block' : 'none'; for (const i of ['layers', 'styles', 'go', 'acts', 'ar']) $(i).style.display = q ? 'none' : ''; $('res').innerHTML = f.length ? f.map(i => `<li><button data-r="${i.r}">${esc(i.n)}<small>${esc(i.d)}</small></button></li>`).join('') : q ? '<li>Nothing by that name. Try a street, ward or station number.</li>' : ''; };
$('q').onkeydown = e => { if (e.key == 'Enter') $('res').querySelector('button')?.click(); };
$('res').onclick = e => { const b = e.target.closest('[data-r]'); if (b) { $('q').value = ''; $('q').oninput(); $('q').blur(); visit(b.dataset.r); } };

/* ---- layers */
const layer = (l, v) => { S.on[l] = v; $('L' + l).checked = v; keep.set('toLayers5', S.on); labels.key = ''; draw(); };
{ let h = ''; LAYERS.forEach((l, i) => { if (l.length < 2) h += (i ? '</details>' : '') + `<details id="g${i}"${i < 11 ? ' open' : ''}><summary>${l[0]}</summary>`; else h += `<label class="l"><input type="checkbox" id="L${l[0]}"${S.on[l[0]] ? ' checked' : ''}><canvas id="K${l[0]}" width="56" height="56"></canvas>${l[1]}<b id="C${l[0]}"></b></label>` + (l[0] == 'bld' ? '<ul id="key"></ul>' : ''); }); $('rows').innerHTML = h + '</details>'; $('layers').append($('gown')); $('layers').insertBefore($('gplan'), $('rows')); for (const l of LAYERS) if (l.length > 1) $('L' + l[0]).onchange = e => layer(l[0], e.target.checked); }
{ const m = keep.get('toGroups') || {}; for (const d of document.querySelectorAll('#layers details')) { if (d.id in m) d.open = m[d.id]; d.addEventListener('toggle', () => { m[d.id] = d.open; keep.set('toGroups', m); }); } }
function swatches() {
  const m = S.m; for (const [l, n] of LAYERS) { if (!n) continue; const c = $('K' + l), g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 56, 56); g.translate(28, 28); g.lineCap = 'butt'; g.setLineDash([]); const st = (c, w, d) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d || []); g.beginPath(); g.moveTo(-25, 0); g.lineTo(25, 0); g.stroke(); };
    if (l == 'w') st(m.ward[0], 6); else if (l == 'n') st(m.hood[0], 4, [9, 6]); else if (l == 'runs') st(m.run[0], 4); else if (l == 'rail') { st(m.line.rail, 13, [3, 8]); st(m.line.rail, 3.5); } else if (l == 'gas') { st(m.line.gasEdge, 13); st(m.line.gas, 8, [17, 8]); } else if (l == 'hyd') { st(m.line.hyd, 4); st(m.line.hyd, 16, [3, 14]); } else if (l == 't') st('#1f8a4c', 10); else if (l == 'bld') { for (const [x, h, c] of [[-23, 42, 2], [-7, 27, 1], [9, 16, 0]]) { g.fillStyle = m.build[c] == '#fbf8f2' ? '#ddd6c8' : m.build[c]; g.fillRect(x, 20 - h, 14, h); g.strokeStyle = m.ink; g.lineWidth = m.id == 'story' ? 3 : 1.4; g.strokeRect(x, 20 - h, 14, h); } }
    else if (l == 'hwl') { g.beginPath(); g.roundRect(-26, -14, 52, 28, m.id == 'modern' ? 4 : 10); g.fillStyle = m.hw[0]; g.fill(); g.strokeStyle = m.hw[1]; g.lineWidth = 2.5; g.stroke(); text(g, '401', 0, 1, font(m, 21, 1), m.hw[2]); } else icon(g, m, l, 0, l == 'fire' && m.id == 'story' ? 5 : 0, 1.35); } $('key').innerHTML = BUILDINGS.map((t, i) => `<li><i style="background:${m.build[i]}"></i>${t}</li>`).join('') + `<li class="tip">${m.id == 'depth' ? '' : 'High-rises show from far away. '}Zoom in for every building, then click one for its height.</li>`; ownList(); symbols();
}
const counts = () => { const c = (l, n) => $('C' + l).textContent = n; for (const t of ['police', 'ems', 'lib', 'wat', ...Object.keys(KIND)]) c(t, D.p.filter(p => p.k == t).length); c('fire', D.p.filter(p => p.k == 'fire' && p.s).length); for (const r of ['dc', 'fp', 'co', 'pe', 'tr']) c(r, D.p.filter(p => p.r && p.r[r] !== undefined).length); c('w', D.w.length); c('n', D.n.length); c('t', D.t.length); };
function fold(v) { $('panel').classList.toggle('shut', v); $('fold').textContent = v ? 'Show layers' : 'Hide'; $('fold').setAttribute('aria-expanded', !v); keep.set('toFold', v ? 1 : 0); }
$('fold').onclick = () => { const home = !S.sel && k < .25; fold(!shut()); if (home && wide()) fit(undefined, 1); }; fold(innerWidth <= 1000 ? true : keep.get('toFold') == 1);

/* ---- areas: pick one, export it, list it */
function setArea(a) { S.area = shapeArea(a); $('ar').hidden = !a; if (a) $('arn').textContent = `${a.t}, ${km2(a).toFixed(1)} km²`; $('ea').querySelector('[value=sel]').disabled = !a; if (!a && $('ea').value == 'sel') $('ea').value = 'city'; draw(); }
function act(d, o) {
  if (d == 'clear') return setArea(null); if (d == 'here') { S.plan.at = [o.x, o.y]; savePlan(); openPlan(); show(null); return; }
  if (d == 'move') { const p = o.ims; show(null); return begin({ t: 'move', p, say: `Click where the ${IMS[p.t][0].toLowerCase()} should go.` }); } if (d == 'drop') { S.plan.pts = S.plan.pts.filter(p => p != o.ims); savePlan(); return show(null); }
  if (o) setArea(areaOf(o)); if (!S.area) return; if (d == 'export') { $('ea').value = 'sel'; $('es').value = S.area.t; openExport(); } if (d == 'inside') openLists('inside');
}
$('ar').onclick = e => { const b = e.target.closest('[data-do]'); if (b) act(b.dataset.do); };
$('dab').onclick = () => { if (!D) return; if ($('paw').length < 2) { const fill = (i, L) => $(i).insertAdjacentHTML('beforeend', L.map(([r, t]) => `<option value="${r}">${esc(t)}</option>`).join('')); fill('paw', D.w.map(w => [w.ref, `${w.i} ${w.n}`])); fill('pan', [...D.n].sort((a, b) => a.n < b.n ? -1 : 1).map(n => [n.ref, n.n])); fill('par', D.p.filter(p => p.k == 'fire' && p.s && D.run[p.s]).sort((a, b) => a.s - b.s).map(p => [p.ref, 'Station ' + p.s])); } for (const i of ['paw', 'pan', 'par']) $(i).value = ''; $('pa').showModal(); };
for (const i of ['paw', 'pan', 'par']) $(i).onchange = e => { const r = e.target.value; if (!r) return; $('pa').close(); const o = D[r[0]][+r.slice(1)]; show(null); setArea(areaOf(o)); const b = o.sbb || D.run[o.s].sbb; if (!wide() && !shut()) fold(true); fit(b, 1); };
$('pax').onclick = () => $('pa').close(); $('pad').onclick = () => { $('pa').close(); begin({ t: 'draw', kind: 'area', close: true, say: 'Click the corners of your area.' }); }; $('pac').onclick = () => { $('pa').close(); begin({ t: 'circle', say: 'Click the centre.' }); };

/* ---- drawing and placing: the next clicks on the map belong to S.mode */
function begin(q) { S.mode = q; S.draft = q.t == 'draw' ? { r: [], close: q.close } : null; show(null); if (!wide() && !shut()) fold(true); document.body.classList.add('aim'); $('mode').hidden = false; $('mot').textContent = q.say; $('mrl').hidden = q.t != 'circle'; $('mu').hidden = $('mf').hidden = q.t != 'draw'; $('mf').disabled = $('mu').disabled = true; draw(); }
function endMode() { S.mode = S.draft = null; $('mode').hidden = true; document.body.classList.remove('aim'); draw(); }
function step(p) {
  const q = S.mode; if (q.t == 'draw') { S.draft.r.push(p); $('mu').disabled = false; $('mf').disabled = S.draft.r.length < (q.close ? 3 : 2); draw(); return; }
  if (q.t == 'circle') { endMode(); setArea(circle(...p, +$('mr').value)); return; }
  if (q.t == 'at') S.plan.at = p; if (q.t == 'move') q.p.at = p; if (q.t == 'put') S.plan.pts.push({ t: q.k, at: p, n: '' }); savePlan(); endMode();
}
$('mu').onclick = () => { S.draft.r.pop(); $('mu').disabled = !S.draft.r.length; $('mf').disabled = S.draft.r.length < (S.mode.close ? 3 : 2); draw(); }; $('mx').onclick = endMode;
$('mf').onclick = () => { const r = S.draft.r, q = S.mode; endMode(); if (q.kind == 'area') setArea(polygon(r)); else { S.plan.lines.push({ t: q.kind, r, n: '' }); savePlan(); } };

/* ---- incident plan */
const openPlan = () => { if (shut()) fold(false); $('gplan').open = true; $('gplan').scrollIntoView({ block: 'nearest' }); };
function savePlan() { keep.set('toPlan', { ...S.plan, pts: S.plan.pts.map(({ t, at, n }) => ({ t, at, n })) }); planList(); draw(); }
function planList() {
  const q = S.plan; $('pl').innerHTML = [...(q.at ? [['Incident', 'at', 0]] : []), ...q.pts.map((p, i) => [`${IMS[p.t][0]}${number(p) ? ' ' + number(p) : ''}${p.n ? ': ' + p.n : ''}`, 'pts', i]), ...q.lines.map((l, i) => [LINES[l.t][0], 'lines', i])].map(([t, a, i]) => `<li>${esc(t)}<button class="plain" data-k="${a}" data-i="${i}">Remove</button></li>`).join('');
  $('plan').querySelector('[data-set=at]').textContent = q.at ? 'Move the incident' : 'Place the incident on the map'; $('eil').hidden = empty(q); $('pnear').disabled = !q.at; $('pin').disabled = !outer(q); $('pex').disabled = $('ea').querySelector('[value=plan]').disabled = !extent(q); if ($('ea').value == 'plan' && !extent(q)) $('ea').value = 'city';
}
function planForm() { for (const e of $('plan').querySelectorAll('[data-p]')) e.value = S.plan[e.dataset.p] || ''; for (const e of $('plan').querySelectorAll('[data-z]')) e.value = S.plan.zones[e.dataset.z] || ''; planList(); }
$('plan').querySelector('[data-p=wind]').insertAdjacentHTML('beforeend', WINDS.map(w => `<option>${w}</option>`).join('')); $('sym').innerHTML = Object.entries(IMS).map(([t, [n]]) => `<button class="btn" data-s="${t}" title="${n}" aria-label="${n}"><canvas width="100" height="72"></canvas><span>${n.replace('telecommunications', 'telecommuni&shy;cations')}</span></button>`).join(''); $('lin').innerHTML = Object.entries(LINES).map(([t, [n]]) => `<button class="btn" data-l="${t}">${n}</button>`).join('');
const symbols = () => { for (const b of $('sym').children) { const g = b.firstChild.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 100, 72); g.translate(50, 36); mark(g, S.m, b.dataset.s, 0, 0, 0, 1.75); } };
$('plan').oninput = e => { const { p, z } = e.target.dataset, v = e.target.value; if (z) S.plan.zones[z] = Math.min(20000, Math.max(0, +v || 0)); else if (p) S.plan[p] = p == 'down' ? Math.min(20000, Math.max(0, +v || 0)) : v; else return; savePlan(); };
$('plan').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { set, s, l, k: a, i } = b.dataset; if (set) begin({ t: 'at', say: 'Click where the incident is.' }); if (s) begin({ t: 'put', k: s, say: `Click to place the ${IMS[s][0].toLowerCase()}.` }); if (l) begin({ t: 'draw', kind: l, close: l == 'evac', say: l == 'evac' ? 'Click the corners of the evacuation area.' : `Click along the ${LINES[l][0].toLowerCase()}.` }); if (a) { if (a == 'at') S.plan.at = null; else S.plan[a].splice(+i, 1); savePlan(); if (S.sel && S.sel.ims) show(null); } };
$('pex').onclick = () => { $('ea').value = 'plan'; $('eq').checked = $('ei').checked = true; $('es').value = S.plan.name || 'Incident map'; $('tk').value = 'near'; if (!S.plan.at) $('tk').value = 'none'; openExport(); };
$('pnear').onclick = () => openLists('near'); $('pin').onclick = () => { setArea(outer(S.plan)); openLists('inside'); };
$('psave').onclick = () => saveFile(new Blob([JSON.stringify({ kind: 'toronto-incident-plan', ...S.plan, pts: S.plan.pts.map(({ t, at, n }) => ({ t, at, n })) }, null, 1)], { type: 'application/json' }), `${plain(S.plan.name || 'Incident plan')}.json`).catch(() => {});
$('popen').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.kind != 'toronto-incident-plan') throw 0; S.plan = clean(j); savePlan(); planForm(); if (S.plan.at) { const q = P(S.m, ...S.plan.at), r = Math.max(120, ...S.plan.zones.map(z => z / 6 * 1.3)); fit([q[0] - r, q[1] - r, q[0] + r, q[1] + r], 1); } } catch { say('That is not a plan saved from this map.', 1); $('gown').open = true; } };
$('pclear').onclick = () => { S.plan = blank(); savePlan(); planForm(); show(null); };

/* ---- lists */
const ls = $('ls'), plain = t => String(t).replace(/[^\w -]+/g, '').trim() || 'Toronto'; let shown = null, asked = 0; $('lk').innerHTML = Object.entries(TABLES).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join(''); $('tk').insertAdjacentHTML('beforeend', Object.entries(TABLES).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('') + '<option value="none">No table</option>');
function openLists(id) { if (!D) return; if (id) $('lk').value = id; $('la').checked = !!S.area; ls.open || ls.showModal(); drawList(); }
async function drawList() {
  const n = ++asked, id = $('lk').value, a = S.area; $('lal').hidden = !a || id == 'inside' || id == 'near'; if (a) $('lan').textContent = `Only inside ${a.t}`; $('lg').hidden = !a;
  const q = await build(id, id == 'inside' || $('la').checked && !$('lal').hidden ? a : null); if (n != asked) return; shown = q; $('ld').disabled = $('lp').disabled = !q.r.length;
  $('lt').innerHTML = q.r.length ? `<table><thead><tr>${q.h.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${q.r.slice(0, 400).map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>` : q.h.length ? '<p>Nothing of this kind is here.</p>' : ''; $('ln').textContent = (q.r.length > 400 ? `Showing 400 of ${num(q.r.length)}. The download has all of them. ` : '') + (q.note || ''); $('lt').scrollTop = 0;
}
$('lsb').onclick = () => openLists(); $('lsx').onclick = () => ls.close(); $('lk').onchange = $('la').onchange = drawList;
$('ld').onclick = () => shown && saveFile(new Blob([csv(shown)], { type: 'text/csv' }), `${plain(shown.t)}.csv`).catch(() => {}); $('lg').onclick = () => S.area && saveFile(new Blob([JSON.stringify({ type: 'FeatureCollection', features: [boundary(S.area)] })], { type: 'application/geo+json' }), `${plain(S.area.t)} boundary.geojson`).catch(() => {});
$('lp').onclick = () => { $('tk').value = $('lk').value; if (S.area && ($('la').checked || $('lk').value == 'inside')) { $('ea').value = 'sel'; $('es').value = S.area.t; } ls.close(); openExport(); };

/* ---- layers people add. Shared ones come from layers/layers.json and are the same for everyone. */
const COL = ['#0f7d8c', '#8a3ffc', '#3f7d20', '#a15c00', '#4338a8', '#a12670'];
function addLayer(o, f, shared) { const l = { name: o.name, color: /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : COL[S.mine.length % COL.length], icon: o.icon in SYMBOLS ? o.icon : 'dot', label: o.label ?? '', on: o.on !== false, shared, f }; const K = [...new Set(f.slice(0, 50).flatMap(x => Object.keys(x.pr || {})))]; l.fields = K.slice(0, 40); if (!l.label) l.label = K.find(x => /^(name|title|label|facility.*|.*_name|.*name)$/i.test(x)) || ''; f.forEach(x => { x.layer = l; x.pr ||= {}; }); S.mine.push(l); if (D) shape(l); ownList(); draw(); return l; }
function ownList() {
  $('own').innerHTML = S.mine.map((l, i) => `<div class="own"><label class="l"><input type="checkbox" data-a="on" data-i="${i}"${l.on ? ' checked' : ''}><canvas width="56" height="56" data-c="${i}"></canvas><span>${esc(l.name)}</span><b>${num(l.f.length)}</b></label>${l.shared ? '' : `<div class="set"><input type="text" data-a="name" data-i="${i}" value="${esc(l.name)}" maxlength="40" aria-label="Layer name"><input type="color" data-a="color" data-i="${i}" value="${l.color}" aria-label="Colour of ${esc(l.name)}">${l.f.some(f => f.points) ? `<select data-a="icon" data-i="${i}" aria-label="Symbol for ${esc(l.name)}">${Object.entries(SYMBOLS).map(([a, b]) => `<option value="${a}"${a == l.icon ? ' selected' : ''}>${b}</option>`).join('')}</select><select data-a="label" data-i="${i}" aria-label="Names shown for ${esc(l.name)}"><option value="">No names</option>${l.fields.map(x => `<option${x == l.label ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : ''}<button class="plain" data-a="del" data-i="${i}">Remove</button></div>`}</div>`).join('');
  for (const c of $('own').querySelectorAll('canvas')) { const l = S.mine[c.dataset.c], g = c.getContext('2d'); g.translate(28, 28); if (l.f.some(f => f.points)) marker(g, S.m, l.icon, l.color, 0, 0, 1.4); else if (l.f.some(f => f.rings)) { g.fillStyle = l.color + '40'; g.fillRect(-20, -15, 40, 30); g.strokeStyle = l.color; g.lineWidth = 4; g.strokeRect(-20, -15, 40, 30); } else { g.strokeStyle = l.color; g.lineWidth = 6; g.beginPath(); g.moveTo(-24, 0); g.lineTo(24, 0); g.stroke(); } }
}
const saveOwn = () => keep.set('toOwn', S.mine.filter(l => !l.shared).map(({ name, color, icon, label, on, f }) => ({ name, color, icon, label, on, f: f.map(({ points, lines, rings, pr }) => ({ points, lines, rings, pr })) })));
$('own').oninput = e => { const { a, i } = e.target.dataset, l = S.mine[i]; if (!l) return; l[a] = a == 'on' ? e.target.checked : a == 'name' ? e.target.value.trim() || l.name : e.target.value; labels.key = ''; draw(); };
$('own').onchange = () => { saveOwn(); ownList(); };
$('own').onclick = e => { if (e.target.dataset.a == 'del') { const l = S.mine.splice(+e.target.dataset.i, 1)[0]; if (S.sel && S.sel.layer == l) show(null); labels.key = ''; saveOwn(); ownList(); draw(); } };
const say = (t, bad) => { $('msg').textContent = t; $('msg').classList.toggle('bad', !!bad); };
async function take(files) { if (!files.length) return; say('Reading the file.'); try { const L = await readFiles(await Promise.all([...files].map(async f => ({ name: f.name, buffer: await f.arrayBuffer() })))); for (const l of L) addLayer(l, l.f); say(`Added ${L.map(l => `${l.name} (${num(l.f.length)})`).join(', ')}.` + (saveOwn() ? '' : ' It is too large to remember, so add it again next time.')); $('gown').open = true; } catch (e) { say(e.message || 'That file could not be read.', 1); } $('file').value = ''; }
$('file').onchange = e => take(e.target.files); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) { if (shut()) fold(false); $('gown').open = true; take(e.dataTransfer.files); } });
async function shared() {
  try { const u = cfg.layers || 'layers/layers.json', r = await fetch(u, { cache: 'no-cache', credentials: 'same-origin' }); if (!r.ok) return; const base = new URL(u, location.href), bad = [];
    for (const o of (await r.json()).layers || []) try { const q = await fetch(new URL(o.file, base), { credentials: 'same-origin' }); if (!q.ok) throw 0; const [l] = await readFiles([{ name: o.file, buffer: await q.arrayBuffer() }]); addLayer({ ...o, name: o.name || l.name }, l.f, true); } catch (e) { bad.push(o.name || o.file); }
    if (bad.length) say(`Could not load: ${bad.join(', ')}.`, 1); if (S.mine.length) $('gown').open = true; } catch {} }

/* ---- export */
const ex = $('ex'), opt = () => ({ size: $('ez').value, area: $('ea').value, shape: S.area, outside: $('eo').value, list: ['ward', 'none'].includes($('tk').value) ? '' : $('tk').value, grid: $('eq').checked, incident: $('ei').checked, title: $('et').value.trim(), subtitle: $('es').value.trim(), legend: $('el').checked, scale: $('ec').checked, north: $('en').checked, wards: $('tk').value == 'ward' ? [...document.querySelectorAll('[name=wt]:checked')].map(e => e.value) : [], type: $('ef').value, dpi: +$('ed').value }); let turn = 0, saver;
const note = (t, bad) => { $('exmsg').textContent = t; $('exmsg').classList.toggle('bad', !!bad); };
async function preview() { const n = ++turn; note('Drawing the preview.'); try { await fonts(); const c = await compose({ ...opt(), previewWidth: Math.min(1100, vw * dpr) }, 0, view()); if (n != turn) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Preview of the poster'); $('pv').replaceChildren(c); note('The poster shows the style and layers you have on.'); } catch { note('The preview could not be drawn.', 1); } labels.key = ''; draw(); }
function openExport() { exRows(); ex.showModal(); preview(); } const exRows = () => { $('eol').hidden = $('ea').value != 'sel'; $('wf').hidden = $('tk').value != 'ward'; };
$('go').onclick = () => { if ($('ea').value == 'plan') { $('ea').value = 'city'; $('ei').checked = $('eq').checked = false; } openExport(); }; $('exx').onclick = () => ex.close();
let wait; ex.addEventListener('input', e => { exRows(); if (['ef', 'ed'].includes(e.target.id)) return; clearTimeout(wait); wait = setTimeout(preview, 350); });
async function saveFile(data, name) { saver ??= window.claude && window.claude.use ? await window.claude.use('downloads') : null; if (saver) await saver.save({ filename: name, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); } }
$('eg').onclick = async () => {
  const b = $('eg'), o = opt(); b.disabled = true; const name = `${(o.title || 'Toronto').replace(/[^\w -]+/g, '').trim() || 'Toronto'} ${S.m.name} ${o.size}.${o.type}`; note('Drawing at full size. This can take up to a minute.'); await new Promise(r => setTimeout(r, 60));
  try { const data = await file(o, view(), t => note(t + '…')); await saveFile(data, name);
    note(`Saved ${name}, ${(data.size / 1e6).toFixed(1)} MB.`);
  } catch (e) { note(e && e.message == 'big' ? 'This browser cannot make a file that large. Choose 150 dpi or a smaller paper size.' : e && e.message == 'load' ? 'Some of the map did not load. Check your connection and try again.' : 'The file was not saved. Try again.', 1); } b.disabled = false; labels.key = ''; draw(); };

/* ---- load */
const get = (u, o) => fetch(u, o).then(r => { if (!r.ok) throw Error(u); return r.json(); }), pic = u => new Promise((a, b) => { const i = new Image; i.onload = () => a(i); i.onerror = b; i.src = u; });
setStyle(STYLES[keep.get('toStyle')] ? keep.get('toStyle') : 'story', 1);
Promise.all([get('data.json'), get('live.json', { cache: 'no-cache' }).catch(() => null), get('population.json', { cache: 'no-cache' }).catch(() => null), get('places.json', { cache: 'no-cache' }).catch(() => null), get('config.json', { cache: 'no-cache' }).catch(() => ({})), pic('height.png'), get('roads.json'), fonts()]).then(([d, live, pop, pl, cf, hgt, rd]) => {
  setHeights(hgt); setRoads(rd); cfg = cf; d.has = new Set(d.tiles); if (cf.title) document.querySelector('h1').textContent = cf.title; if (cf.subtitle) $('sub').textContent = cf.subtitle;
  /* live.json is refreshed from the City by scripts/update_data.py and replaces the copies in data.json */
  if (live && live.councillors) { council = live; S.council = live.councillors; }
  if (live) { const at = (o, kind, n, extra) => { const [x, y] = flat(o.lon, o.lat); return { k: kind, n, a: o.a, x, y, ...extra }; }, swap = (kind, L) => { if (L && L.length) d.p = [...d.p.filter(p => p.k != kind), ...L]; };
    swap('fire', (live.fire || []).map(o => at(o, 'fire', o.s ? 'Station ' + o.s : 'Operations Training', { s: o.s, r: { ...o.r }, u: o.u, d: o.d }))); swap('police', (live.police || []).map(o => at(o, 'police', o.n))); swap('ems', (live.ems || []).map(o => at(o, 'ems', 'Paramedic station')));
    for (const i in live.runs || {}) { const r = live.runs[i].map(g => g.flatMap(p => flat(...p)).map(v => v * 4)), X = r.flat().filter((_, j) => !(j % 2)), Y = r.flat().filter((_, j) => j % 2); d.run[i] = { ...(d.run[i] || { n: [] }), r, bb: [Math.min(...X) / 4, Math.min(...Y) / 4, Math.max(...X) / 4, Math.max(...Y) / 4] }; } }
  /* population.json is written by scripts/update_population.py: census counts by ward, and the yearly estimate for the whole city */
  if (pop && pop.wards) { S.popYear = pop.census; for (const w of d.w) { const p = pop.wards[w.i]; if (p) { w.pd = Math.round(w.pd * p / w.p); w.p = p; } } }
  if (pop && pop.city) $('src').insertAdjacentHTML('beforebegin', `<p id="ppl">Toronto had about ${num(pop.city.n)} people in July ${esc(pop.city.year)} (<a href="https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710015501">Statistics Canada estimate</a>).</p>`);
  /* places.json is written by scripts/update_places.py */
  if (pl) { Object.assign(asOf, pl.asOf); for (const kind in KIND) for (const [n, a, lo, la, q] of pl.kinds[kind] || []) { const [x, y] = flat(lo, la); d.p.push({ k: kind, n, a, x: +x.toFixed(1), y: +y.toFixed(1), q }); } }
  for (const t of ['n', 'w', 'p']) d[t].forEach((o, i) => o.ref = t + i); D = S.D = d; prepare();
  /* which ward and neighbourhood each point is in */
  for (const p of D.p) { const [x, y] = [p.sx, p.sy], find = L => { const i = raw(() => L.findIndex(q => x >= q.sbb[0] - 9 && x <= q.sbb[2] + 9 && y >= q.sbb[1] - 60 && y <= q.sbb[3] + 9 && inPath(q.path, x, y))); return i >= 0 ? i : L.reduce((b, q, j) => { const e = Math.hypot(q.lx - x, q.ly - y); return e < b[0] ? [e, j] : b; }, [1e9, 0])[1]; }; p.h ??= find(D.n); p.w ??= find(D.w) + 1; }
  counts(); list = [...D.p.filter(p => p.k == 'fire' && p.s).map(p => ({ r: p.ref, n: p.n, d: p.a, s: norm(p.n + ' ' + p.a + ' fire') })), ...D.w.map(w => ({ r: w.ref, n: `${w.i} ${w.n}`, d: council ? `Councillor ${who(w.i).name}` : 'Ward', s: norm(`ward ${w.i} ${w.n} councillor ${council ? who(w.i).name : ''}`) })), ...D.n.map(n => ({ r: n.ref, n: n.n, d: 'Neighbourhood', s: norm(n.n) })), ...D.p.filter(p => p.k != 'fire').map(p => ({ r: p.ref, n: p.n, d: KIND[p.k] ? `${KIND[p.k].one}, ${p.a}` : p.a, s: norm(p.n + ' ' + p.a + ' ' + (KIND[p.k] ? KIND[p.k].one : '') + ({ ems: ' ambulance', police: ' police' }[p.k] || '')) }))];
  for (const o of keep.get('toOwn') || []) try { addLayer(o, o.f); } catch {}
  dutyList(); if (cfg.dutyApi) { loadDuty(); setInterval(loadDuty, Math.max(1, cfg.refreshMinutes || 5) * 60000); } fit(); swatches(); planForm(); shared();
}).catch(e => { console.error(e); $('sub').textContent = 'The map data did not load. Reload the page to try again.'; });
