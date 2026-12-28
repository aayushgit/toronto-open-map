/* Reads layers people add: a zipped shapefile (or its .shp, .dbf and .prj parts), GeoJSON, or CSV.
   Everything ends up as { points, lines, rings, pr } in longitude and latitude. Nothing is uploaded. */
const RAD = Math.PI / 180;

export async function readFiles(files) {           // [{ name, buffer }] -> [{ name, f }]
  const parts = {}, out = [], add = (name, buffer) => {
    const m = /^(?:.*[\\/])?([^\\/]+)\.(\w+)$/.exec(name); if (!m || m[1].startsWith('.')) return; (parts[m[1]] ??= {})[m[2].toLowerCase()] = buffer; };
  for (const x of files) if (/\.zip$/i.test(x.name)) for (const e of await unzip(x.buffer)) add(e.name, e.buffer); else add(x.name, x.buffer);
  for (const n in parts) { const p = parts[n], txt = b => new TextDecoder().decode(b).replace(/^\uFEFF/, '');
    if (p.shp) out.push({ name: n, f: shapefile(p.shp, p.dbf, p.prj && txt(p.prj), p.cpg && txt(p.cpg)) });
    else if (p.geojson || p.json) out.push({ name: n, f: geojson(JSON.parse(txt(p.geojson || p.json))) });
    else if (p.csv) out.push({ name: n, f: table(txt(p.csv)) }); }
  if (!out.length) throw Error('No map file was found. Use a zipped shapefile, GeoJSON or CSV.');
  for (const l of out) { if (!l.f.length) throw Error(`${l.name} has no shapes in it.`); check(l); }
  return out;
}
function check(l) {
  const p = l.f.map(f => (f.points || f.lines || f.rings).flat(f.points ? 0 : 1)[0]).filter(Boolean), good = p.filter(([x, y]) => Math.abs(x) <= 180 && Math.abs(y) <= 90);
  if (good.length < p.length * .9) throw Error(`${l.name}: the coordinates are not longitude and latitude. Include the .prj file, or save it as WGS 84.`);
  if (!good.some(([x, y]) => x > -81.5 && x < -77.5 && y > 42.5 && y < 45)) throw Error(`${l.name}: nothing in this file is near Toronto. Check its coordinate system.`);
}

/* ---- GeoJSON */
export function geojson(j) {
  const crs = j.crs && j.crs.properties && String(j.crs.properties.name), code = crs && /(\d{4,5})$/.exec(crs), un = code && !/CRS84|4326|4269|4617/.test(crs) ? byCode(+code[1]) : null, q = p => un ? un(p[0], p[1]) : [p[0], p[1]], out = [];
  const one = (g, pr) => { if (!g) return; const c = g.coordinates, t = g.type;
    if (t == 'Point') out.push({ points: [q(c)], pr }); else if (t == 'MultiPoint') out.push({ points: c.map(q), pr });
    else if (t == 'LineString') out.push({ lines: [c.map(q)], pr }); else if (t == 'MultiLineString') out.push({ lines: c.map(l => l.map(q)), pr });
    else if (t == 'Polygon') out.push({ rings: c.map(l => l.map(q)), pr }); else if (t == 'MultiPolygon') out.push({ rings: c.flat().map(l => l.map(q)), pr });
    else if (t == 'GeometryCollection') g.geometries.forEach(x => one(x, pr)); };
  (j.type == 'FeatureCollection' ? j.features : [j]).forEach(f => f.type == 'Feature' ? one(f.geometry, f.properties || {}) : one(f, {})); return out;
}

/* ---- CSV with longitude and latitude columns */
function table(t) {
  const R = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x == '"') { if (t[i + 1] == '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x == '"') q = true; else if (x == ',') { r.push(c); c = ''; } else if (x == '\n') { r.push(c.replace(/\r$/, '')); R.push(r); r = []; c = ''; } else c += x; } if (c || r.length) { r.push(c.replace(/\r$/, '')); R.push(r); }
  const H = R.shift().map(s => s.trim()), at = re => H.findIndex(h => re.test(h)), x = at(/^(lon|lng|long|longitude|x)$/i), y = at(/^(lat|latitude|y)$/i); if (x < 0 || y < 0) throw Error('The CSV needs columns named longitude and latitude.');
  return R.filter(r => r[x] && r[y] && isFinite(r[x]) && isFinite(r[y])).map(r => ({ points: [[+r[x], +r[y]]], pr: Object.fromEntries(H.map((h, i) => [h, r[i]]).filter((_, i) => i != x && i != y)) }));
}

/* ---- shapefile */
function shapefile(shp, dbf, prj, cpg) {
  const v = new DataView(shp), un = prj ? byText(prj) : (x, y) => [x, y], rows = dbf ? dbase(dbf, cpg) : [], out = []; if (v.getInt32(0) != 9994) throw Error('The .shp file is damaged.');
  for (let o = 100, i = 0; o + 12 <= v.byteLength; i++) {
    const len = v.getInt32(o + 4) * 2, s = o + 8, t = v.getInt32(s, 1) % 10, pr = rows[i] || {}, pt = k => un(v.getFloat64(k, 1), v.getFloat64(k + 8, 1)); o = s + len; if (pr === dead) continue;
    if (t == 1) out.push({ points: [pt(s + 4)], pr });
    else if (t == 8) out.push({ points: Array.from({ length: v.getInt32(s + 36, 1) }, (_, k) => pt(s + 40 + 16 * k)), pr });
    else if (t == 3 || t == 5) { const np = v.getInt32(s + 36, 1), n = v.getInt32(s + 40, 1), st = Array.from({ length: np }, (_, k) => v.getInt32(s + 44 + 4 * k, 1)), b = s + 44 + 4 * np; out.push({ [t == 3 ? 'lines' : 'rings']: st.map((a, k) => { const L = []; for (let z = a; z < (st[k + 1] ?? n); z++) L.push(pt(b + 16 * z)); return L; }), pr }); }
  }
  return out;
}
const dead = {};
function dbase(b, cpg) {
  const v = new DataView(b), n = v.getUint32(4, 1), head = v.getUint16(8, 1), rec = v.getUint16(10, 1), F = []; let dec; try { dec = new TextDecoder(cpg && cpg.trim() ? (/^\d+$/.test(cpg.trim()) ? (cpg.trim() == '65001' ? 'utf-8' : 'windows-' + cpg.trim()) : cpg.trim()) : 'windows-1252'); } catch { dec = new TextDecoder('windows-1252'); }
  for (let o = 32, at = 1; v.getUint8(o) != 13 && o < head; o += 32) { const l = v.getUint8(o + 16); F.push({ n: dec.decode(new Uint8Array(b, o, 11)).replace(/\0.*$/, ''), t: String.fromCharCode(v.getUint8(o + 11)), at, l }); at += l; }
  return Array.from({ length: n }, (_, i) => { const o = head + i * rec; if (v.getUint8(o) == 42) return dead; const r = {}; for (const f of F) { const s = dec.decode(new Uint8Array(b, o + f.at, f.l)).replace(/\0/g, '').trim(); r[f.n] = !s ? null : 'NF'.includes(f.t) ? (isFinite(s) ? +s : null) : f.t == 'D' ? s.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3') : s; } return r; });
}

/* ---- coordinate systems. Returns a function from easting, northing to longitude, latitude */
const GRS = [6378137, 298.257222101], WGS = [6378137, 298.257223563];
function tm([a, rf], lon0, lat0, k0, fe, fn, unit = 1) {
  const f = 1 / rf, e2 = f * (2 - f), ep = e2 / (1 - e2), M = p => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - 35 * e2 ** 3 / 3072 * Math.sin(6 * p)), m0 = M(lat0 * RAD), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  return (x, y) => { x = x * unit - fe * unit; y = y * unit - fn * unit; const mu = (m0 + y / k0) / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), p = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + 151 * e1 ** 3 / 96 * Math.sin(6 * mu) + 1097 * e1 ** 4 / 512 * Math.sin(8 * mu), s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, C = ep * c * c, N = a / Math.sqrt(1 - e2 * s * s), R = a * (1 - e2) / (1 - e2 * s * s) ** 1.5, D = x / (N * k0);
    return [lon0 + (D - (1 + 2 * t + C) * D ** 3 / 6 + (5 - 2 * C + 28 * t - 3 * C * C + 8 * ep + 24 * t * t) * D ** 5 / 120) / c / RAD, (p - N * Math.tan(p) / R * (D * D / 2 - (5 + 3 * t + 10 * C - 4 * C * C - 9 * ep) * D ** 4 / 24 + (61 + 90 * t + 298 * C + 45 * t * t - 252 * ep - 3 * C * C) * D ** 6 / 720)) / RAD]; };
}
function lcc([a, rf], lon0, lat0, p1, p2, fe, fn, unit = 1, k0 = 1) {
  const f = 1 / rf, e = Math.sqrt(f * (2 - f)), m = p => Math.cos(p) / Math.sqrt(1 - (e * Math.sin(p)) ** 2), t = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2), a1 = p1 * RAD, a2 = p2 * RAD, n = Math.abs(a1 - a2) < 1e-9 ? Math.sin(a1) : Math.log(m(a1) / m(a2)) / Math.log(t(a1) / t(a2)), F = m(a1) / (n * t(a1) ** n), r0 = a * k0 * F * t(lat0 * RAD) ** n;
  return (x, y) => { x = (x - fe) * unit; y = r0 - (y - fn) * unit; const r = Math.sign(n) * Math.hypot(x, y), T = (r / (a * k0 * F)) ** (1 / n); let p = Math.PI / 2 - 2 * Math.atan(T); for (let i = 0; i < 8; i++) p = Math.PI / 2 - 2 * Math.atan(T * ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2)); return [Math.atan2(x, y) / n / RAD + lon0, p / RAD]; };
}
const mercator = (x, y) => [x / 6378137 / RAD, (2 * Math.atan(Math.exp(y / 6378137)) - Math.PI / 2) / RAD];
function byCode(c) {
  if (c == 3857 || c == 102100) return mercator; if ([26917, 2958, 32617, 3160].includes(c)) return tm(GRS, -81, 0, .9996, 500000, 0); if ([2952, 32190, 2019].includes(c)) return tm(GRS, -79.5, 0, .9999, 304800, 0);
  if (c == 3347) return lcc(GRS, -91.8666666666667, 63.390675, 49, 77, 6200000, 3000000); if ([3161, 3162].includes(c)) return lcc(GRS, -85, 0, 44.5, 53.5, 930000, 6430000);
  throw Error(`Coordinate system ${c} is not supported. Save the file as WGS 84 (EPSG:4326).`);
}
export function byText(w) {                        // the text of a .prj file
  if (!/PROJCS|PROJCRS/i.test(w)) return (x, y) => [x, y];
  const num = (n, d) => { const m = new RegExp(`"${n}"\\s*,\\s*(-?[\\d.eE+-]+)`, 'i').exec(w.replace(/_/g, ' ')); return m ? +m[1] : d; }, sp = /SPHEROID\s*\[\s*"[^"]*"\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(w), el = sp ? [+sp[1], +sp[2] || 1e12] : GRS, unit = +(/UNIT\s*\[\s*"[^"]*"\s*,\s*([\d.eE+-]+)(?![\s\S]*UNIT)/i.exec(w) || [0, 1])[1], t = (/PROJECTION\s*\[\s*"([^"]+)"/i.exec(w) || [])[1] || '';
  const lon0 = num('central meridian', 0), lat0 = num('latitude of origin', 0), fe = num('false easting', 0), fn = num('false northing', 0), k0 = num('scale factor', 1);
  if (/mercator_auxiliary|pseudo|popular/i.test(t + w.slice(0, 80)) || /Mercator_Auxiliary/i.test(w)) return mercator;
  if (/transverse|gauss/i.test(t)) return tm(el, lon0, lat0, k0, fe, fn, unit);
  if (/lambert_conformal/i.test(t)) return lcc(el, lon0, lat0, num('standard parallel 1', lat0), num('standard parallel 2', num('standard parallel 1', lat0)), fe, fn, unit, k0);
  throw Error('That coordinate system is not supported. Save the file as WGS 84 (EPSG:4326).');
}

/* ---- zip */
async function unzip(b) {
  const v = new DataView(b); let e = b.byteLength - 22; while (e >= 0 && v.getUint32(e, 1) != 0x06054b50) e--; if (e < 0) throw Error('That zip file could not be opened.'); const out = []; let o = v.getUint32(e + 16, 1);
  for (let i = 0; i < v.getUint16(e + 10, 1); i++) { const method = v.getUint16(o + 10, 1), size = v.getUint32(o + 20, 1), nl = v.getUint16(o + 28, 1), at = v.getUint32(o + 42, 1), name = new TextDecoder().decode(new Uint8Array(b, o + 46, nl)); o += 46 + nl + v.getUint16(o + 30, 1) + v.getUint16(o + 32, 1);
    if (name.endsWith('/') || name.startsWith('__MACOSX')) continue; const s = at + 30 + v.getUint16(at + 26, 1) + v.getUint16(at + 28, 1), raw = b.slice(s, s + size);
    out.push({ name, buffer: method ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : raw }); }
  return out;
}
