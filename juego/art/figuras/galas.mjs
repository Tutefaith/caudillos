// What each level of the smithy, and the pride of a faction, adds to a figure: node galas.mjs <figures dir>
// For every figure of GALAS it writes gala-<figure>.glb, meshes that hang from the same bones. Each piece says when it is
// worn: { kind: 'armas' | 'ropa', min, max, own }, where own is for the troop of the faction (1), the others (0) or both.
// The pieces are laid over the published figure, so this goes after estampa.mjs, and again whenever its mesh changes.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { load } from './raster.mjs';
const DIR = process.argv[2];
// Name: colour, dyed with the faction, metal.
const DYES = { bando: ['d8d5cf', 1, 0], marfil: ['ebe5d6', 0, 0], oro: ['d6a02c', 0, 1], acero: ['a3aeb8', 0, 1], plata: ['ccd5dd', 0, 1], rojo: ['b3221f', 0, 0], suela: ['4a3022', 0, 0], negro: ['211c1b', 0, 0], blanco: ['f3efe6', 0, 0] }, KEYS = Object.keys(DYES);
const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, mix = (a, b, t) => a + (b - a) * t, line = (a, b, n) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));

class Bench {
  constructor(g) { this.g = g; this.names = g.joints.map(j => g.doc.nodes[j].name); this.pieces = []; }
  j(n) { const i = this.names.indexOf(n); if (i < 0) throw new Error('no bone ' + n); return i; }
  /** Triangles of the figure whose main bone passes the test. */
  part(test, lod = 0) {
    const m = this.g.meshes[lod], at = i => [0, 1, 2].map(k => m.POSITION[i * 3 + k]), out = [];
    const main = i => { let b = 0; for (let k = 1; k < 4; k++) if (m.WEIGHTS_0[i * 4 + k] > m.WEIGHTS_0[i * 4 + b]) b = k; return this.names[m.JOINTS_0[i * 4 + b]]; };
    for (let t = 0; t < m.idx.length; t += 3) { const v = [m.idx[t], m.idx[t + 1], m.idx[t + 2]]; if (v.every(i => test.test(main(i)))) out.push({ v, p: v.map(at), m }); }
    return out;
  }
  /** First thing that a ray meets, with the weights of that place. */
  hit(part, o, d) {
    let best = null, far = 9;
    for (const q of part) {
      const [a, b, c] = q.p, e = sub(b, a), f = sub(c, a), h = cross(d, f), det = dot(e, h); if (Math.abs(det) < 1e-10) continue;
      const s = sub(o, a), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const k = cross(s, e), v = dot(d, k) / det; if (v < 0 || u + v > 1) continue;
      const t = dot(f, k) / det; if (t > 1e-4 && t < far) { far = t; best = [q, [1 - u - v, u, v]]; }
    }
    if (!best) return null; const [q, bary] = best, w = {};
    q.v.forEach((i, n) => { for (let k = 0; k < 4; k++) if (q.m.WEIGHTS_0[i * 4 + k]) { const j = q.m.JOINTS_0[i * 4 + k]; w[j] = (w[j] || 0) + q.m.WEIGHTS_0[i * 4 + k] * bary[n]; } });
    return { p: add(o, d, far), w };
  }
  /** Bridges what a ray did not meet, in a straight line between its neighbours. */
  fill(row, whole) {
    const n = row.length; if (!row.some(Boolean)) return row;
    return row.map((q, i) => { if (q) return q; const look = s => { for (let k = 1; k < n; k++) { const e = i + s * k; if (!whole && (e < 0 || e >= n)) return null; const h = row[(e + n * n) % n]; if (h) return [h, k]; } return null; }, a = look(-1), b = look(1); if (!a || !b) return null; const u = a[1] / (a[1] + b[1]); return { p: a[0].p.map((v, k) => mix(v, b[0].p[k], u)), w: u < .5 ? a[0].w : b[0].w }; });
  }
  /** A sheet of points [row][column] of { p, w }, coloured by dye(row, column) for each square. */
  sheet(rows, dye, closed = false) {
    const cols = rows[0].length, tris = [];
    for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + (closed ? 0 : 1) < cols; c++) { const e = (c + 1) % cols, q = [rows[r][c], rows[r][e], rows[r + 1][e], rows[r + 1][c]], k = typeof dye === 'function' ? dye(r, c) : dye; if (!k || q.includes(null)) continue; tris.push([q[0], q[1], q[2], k], [q[0], q[2], q[3], k]); }
    return tris;
  }
  /** Rings around a line of points: [[point, radius, flat]...]. */
  tube(path, sides, w, dye) {
    const rows = path.map(([p, r, flat = 1], i) => { const d = unit(sub(path[Math.min(i + 1, path.length - 1)][0], path[Math.max(i - 1, 0)][0])), a = unit(cross(d, Math.abs(d[0]) < .9 ? [1, 0, 0] : [0, 0, 1])), b = cross(d, a); return Array.from({ length: sides }, (_, k) => { const t = k / sides * 2 * Math.PI; return { p: add(add(p, a, Math.cos(t) * r), b, Math.sin(t) * r * flat), w }; }); });
    return this.sheet(rows, dye, true);
  }
  /** Ribbon where a plane cuts a part, seen from a centre inside. */
  belt(part, centre, normal, width, lift, n, dye, arc = [0, 2 * Math.PI]) {
    const N = unit(normal), a = unit(cross(N, Math.abs(N[1]) < .8 ? [0, 1, 0] : [0, 0, 1])), b = cross(N, a), whole = arc[1] - arc[0] > 6.28, rows = [-1, 1].map(s => Array.from({ length: n }, (_, i) => { const t = mix(arc[0], arc[1], i / (whole ? n : n - 1)), d = add(a.map(v => v * Math.cos(t)), b, Math.sin(t)), h = this.hit(part, add(add(centre, d, 1.2), N, s * width / 2), d.map(v => -v)); return h && dot(sub(h.p, centre), d) > .03 ? { p: add(h.p, d, lift), w: h.w } : null; })).map((row, side) => {
      // Pulled tight: no strap goes into a hollow.
      row = this.fill(row, whole); if (row.includes(null)) return row; const o = add(centre, N, (side ? 1 : -1) * width / 2), far = row.map(q => Math.hypot(...sub(q.p, o))), way = row.map((q, i) => unit(sub(q.p, o)));
      for (let k = 0; k < 60; k++) for (let i = whole ? 0 : 1; i < n - (whole ? 0 : 1); i++) { const e = (i + n - 1) % n, f = (i + 1) % n, x = add(o, way[e], far[e]), y = add(o, way[f], far[f]), m = [0, 1, 2].map(v => (x[v] + y[v]) / 2); far[i] = Math.max(far[i], dot(sub(m, o), way[i])); }
      return row.map((q, i) => ({ p: add(o, way[i], far[i]), w: q.w }));
    });
    return this.sheet(rows, dye, whole);
  }
  /** The same triangles, thicker around the line from c along d. */
  swell(test, k, dye, keep = () => true) {
    return [0, 1].map(lod => { const part = this.part(test, lod), out = []; let c = [0, 0, 0], n = 0; for (const q of part) for (const p of q.p) { c = add(c, p); n++; } c = c.map(v => v / n); let d = [0, 0, 0]; for (const q of part) for (const p of q.p) { const e = sub(p, c); d = add(d, e, Math.sign(e[2]) || 1); } d = unit(d); let hi = -9, lo = 9; for (const q of part) for (const p of q.p) { const t = dot(sub(p, c), d); hi = Math.max(hi, t); lo = Math.min(lo, t); }
      for (const q of part) { const t = q.p.map(p => (dot(sub(p, c), d) - lo) / (hi - lo)); if (!keep((t[0] + t[1] + t[2]) / 3)) continue; out.push([...q.p.map((p, i) => { const f = add(c, d, dot(sub(p, c), d)), w = {}; for (let e = 0; e < 4; e++) if (q.m.WEIGHTS_0[q.v[i] * 4 + e]) w[q.m.JOINTS_0[q.v[i] * 4 + e]] = q.m.WEIGHTS_0[q.v[i] * 4 + e]; return { p: add(f, sub(p, f), k), w }; }), dye]); } return out; });
  }
  /** make(fine) gives the triangles of a level of detail. */
  wear(when, make) { const both = typeof make === 'function' ? [make(true), make(false)] : make; this.pieces.push({ min: 0, max: 3, own: -1, ...when, lods: both }); }
}
const bone = (b, ...list) => Object.fromEntries(list.length ? list.map(([n, w]) => [b.j(n), w]) : []);

// The horse -----------------------------------------------------------------
function caballo(b) {
  const trunk = b.part(/^(cuerpo|pelvis|pecho|escapula|femur|humero|tibia|radio|cola1)/), neck = b.part(/^(pecho|cuello|cuerpo|escapula|humero|radio)/), head = b.part(/^(cabeza|mandibula|cuello3)/), still = h => { const w = {}; for (const [j, v] of Object.entries(h.w)) { const n = b.names[j], k = /^(femur|tibia|cola)/.test(n) ? 'pelvis' : /^(escapula|humero|radio)/.test(n) ? 'pecho' : n; w[b.j(k)] = (w[b.j(k)] || 0) + v; } return w; };
  /** Saddlecloth: from the withers to the rump, down to low(z). edge is the width of its border. */
  const cloth = (from, to, low, edge, dyes, lift) => fine => {
    if (!fine) lift += .022; const nz = fine ? 10 : 5, zs = [from, from + edge, ...line(from + edge, to - edge, nz - 2).slice(1, -1), to - edge, to], over = fine ? [0, .3, .6, .9, 1.15] : [0, .55, 1.1], down = fine ? [.12, .3, .5, .75, 1] : [.3, 1];
    const rows = zs.map(z => {
      const bottom = low((z - from) / (to - from)), side = s => {
        const pts = over.map(a => { const h = b.hit(trunk, [s * Math.sin(a) * .9, 1.05 + Math.cos(a) * .9, z], [-s * Math.sin(a), -Math.cos(a), 0]); return h && { p: add(h.p, [s * Math.sin(a), Math.cos(a), 0], lift), w: still(h) }; }), last = pts.at(-1); if (!last) return [...pts, ...down.map(() => null), null];
        let x = Math.abs(last.p[0]); for (const u of down) { const y = mix(last.p[1], bottom + edge, u), h = b.hit(trunk, [s * .9, y, z], [-s, 0, 0]); x = Math.max(x, h ? Math.abs(h.p[0]) + lift : 0); pts.push({ p: [s * x, y, z], w: h ? still(h) : last.w }); }
        return [...pts, { p: [s * x, bottom, z], w: pts.at(-1).w }];
      }, l = side(1), r = side(-1); return b.fill([...l.slice(1).reverse(), ...r]);
    });
    const last = rows.length - 2, wide = rows[0].length - 2; return b.sheet(rows, (r, c) => dyes[r === 0 || r === last || c === 0 || c === wide ? 1 : 0]);
  };
  const plain = u => .92 - .06 * Math.sin(u * Math.PI), pointed = u => u > .55 ? .93 - .03 : .9 - .2 * (1 - Math.abs(u - .2) / .35 > 0 ? 1 - Math.abs(u - .2) / .35 : 0), rich = u => u > .55 ? .88 : .88 - .24 * Math.max(0, 1 - Math.abs(u - .2) / .35);
  b.wear({ kind: 'ropa', own: 0, min: 1, max: 2 }, cloth(-.46, .26, plain, .05, ['bando', 'marfil'], .026)); b.wear({ kind: 'ropa', own: 0, min: 3 }, cloth(-.54, .26, pointed, .055, ['bando', 'plata'], .026));
  b.wear({ kind: 'ropa', own: 1, max: 1 }, cloth(-.6, .27, pointed, .055, ['bando', 'blanco'], .026)); b.wear({ kind: 'ropa', own: 1, min: 2 }, cloth(-.64, .28, rich, .07, ['bando', 'oro'], .026));
  const breast = (dye, w) => fine => b.belt(neck, [0, 1, .26], [0, 1, -.12], w, .02, fine ? 13 : 7, dye, [-Math.PI, 0]), stud = (dye, r, at) => fine => { const h = b.hit(neck, [0, at, 1.4], [0, 0, -1]); return b.tube([[add(h.p, [0, 0, .006]), r], [add(h.p, [0, 0, .03]), r * .7], [add(h.p, [0, 0, .034]), .004]], fine ? 8 : 5, h.w, dye); };
  const bridle = (dye, w) => fine => { const n = fine ? 12 : 6; return [...b.belt(head, [0, 1.33, 1.0], [0, -.62, .78], w, .012, n, dye), ...b.belt(head, [0, 1.42, .9], [0, -.35, .94], w, .012, n, dye)]; };
  for (const [own, min, max, dye, w] of [[0, 2, 2, 'suela', .035], [0, 3, 3, 'plata', .045], [1, 1, 1, 'blanco', .045], [1, 2, 3, 'oro', .055]]) { b.wear({ kind: 'ropa', own, min, max }, breast(dye, w)); b.wear({ kind: 'ropa', own, min, max }, stud(dye === 'suela' ? 'plata' : dye === 'blanco' ? 'oro' : dye, own ? .055 : .042, 1.0)); b.wear({ kind: 'ropa', own, min, max }, bridle(dye, w * .75)); }
  const top = [[0, 1.6, .86], [0, 1.72, .87], [0, 1.83, .84], [0, 1.9, .77], [0, 1.88, .7]], R = [.016, .045, .055, .045, .012]; b.wear({ kind: 'ropa', own: 1, min: 3 }, fine => [...b.tube(top.map((p, i) => [p, R[i]]), fine ? 7 : 4, bone(b, ['cabeza', 1]), 'rojo'), ...b.tube([[[0, 1.55, .87], .035], [[0, 1.62, .87], .03]], fine ? 7 : 4, bone(b, ['cabeza', 1]), 'oro')]);
}

// The riders ----------------------------------------------------------------
const blade = (b, own, sizes) => { for (const [min, k, dye, hilt] of sizes) { b.wear({ kind: 'armas', own, min, max: min === 3 ? 3 : min }, b.swell(/^arma$/, k, dye, t => t > .28)); b.wear({ kind: 'armas', own, min, max: min }, b.swell(/^arma$/, 1.12 + min * .1, hilt, t => t <= .28)); } };
const plume = (b, at, tall, r, dye) => fine => b.tube([[at, r * .4], [add(at, [0, tall * .3, -.004]), r], [add(at, [0, tall * .7, -.012]), r * 1.1], [add(at, [0, tall * .93, -.035]), r * .8], [add(at, [0, tall, -.05]), .006]], fine ? 7 : 4, bone(b, ['head', 1]), dye);
/** Fringed shoulder pieces. */
const shoulders = (b, size, dye, drop) => fine => ['L', 'R'].flatMap(S => { const s = S === 'L' ? 1 : -1, c = add(b.at('arm' + S), [s * .012, .075, 0]), n = fine ? 9 : 5, w = bone(b, ['arm' + S, .5], ['clav' + S, .5]), ring = (r, y) => Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI; return { p: add(c, [Math.sin(t) * r * size, y - s * Math.sin(t) * r * size * .35, Math.cos(t) * r * size]), w }; }); return b.sheet([ring(.004, .026), ring(.05, .018), ring(.07, -.004), ring(.076, -drop)], dye, true); });
const sash = (b, trunk, dye, width, lift, tilt = 1) => fine => b.belt(trunk, [0, .4, .02], [.62 * tilt, .78, 0], width, lift, fine ? 22 : 11, dye);
/** Short cape that hangs from the shoulders over the back. */
const cape = (b, dye, edge) => fine => { const n = fine ? 9 : 5, m = fine ? 7 : 4, w = bone(b, ['chest', 1]), low = bone(b, ['chest', .55], ['spine1', .45]); return b.sheet(line(0, 1, m).map(v => line(-1, 1, n).map(u => ({ p: [u * mix(.17, .4, v ** .8), mix(.6, -.02, v) - .03 * u * u * (1 - v), mix(-.13, -.5, v ** .9) + .07 * u * u + .018 * Math.cos(u * 9) * v], w: v < .3 ? w : low }))), (r, c) => c === 0 || c === n - 2 || r === m - 2 ? edge : dye); };
function jinete(b) {
  const trunk = b.part(/^(chest|spine|hips|pon|clav)/); blade(b, -1, [[1, 1.25, 'plata', 'acero'], [2, 1.5, 'plata', 'oro'], [3, 1.85, 'plata', 'oro']]);
  b.wear({ kind: 'armas', min: 2 }, fine => { const w = bone(b, ['chest', 1]), a = [.2, .06, -.24], c = [-.2, .78, -.2], at = t => a.map((v, i) => mix(v, c[i], t)); return [...b.tube([[at(0), .034, .5], [at(.28), .026, .7], [at(.5), .019]], fine ? 6 : 4, w, 'suela'), ...b.tube([[at(.46), .015], [at(1), .012]], fine ? 6 : 3, w, 'acero')]; });
  b.wear({ kind: 'ropa', min: 1, max: 2 }, plume(b, [.09, .95, .04], .2, .026, 'blanco')); b.wear({ kind: 'ropa', min: 3 }, plume(b, [.09, .95, .04], .3, .036, 'blanco'));
  b.wear({ kind: 'ropa', min: 2 }, sash(b, trunk, 'blanco', .06, .034)); b.wear({ kind: 'ropa', min: 3 }, shoulders(b, 1.5, 'plata', .06));
}
function coracero(b) {
  const trunk = b.part(/^(chest|spine|hips|clav|fal)/); blade(b, -1, [[1, 1.3, 'plata', 'oro'], [2, 1.6, 'plata', 'oro'], [3, 2, 'plata', 'oro']]);
  const sun = (r, rays) => fine => { const n = fine ? rays * 2 : rays, out = [], mid = b.hit(trunk, [0, .43, 1], [0, 0, -1]), ring = Array.from({ length: n }, (_, k) => { const t = k / n * 2 * Math.PI, q = r * (fine && k % 2 ? .58 : 1), h = b.hit(trunk, [Math.sin(t) * q, .43 + Math.cos(t) * q, 1], [0, 0, -1]); return h && { p: add(h.p, [0, 0, .014]), w: h.w }; }), c = { p: add(mid.p, [0, 0, .032]), w: mid.w }; ring.forEach((p, k) => p && ring[(k + 1) % n] && out.push([c, ring[(k + 1) % n], p, 'oro'])); return out; };
  b.wear({ kind: 'armas', min: 2 }, sun(.105, 9)); b.wear({ kind: 'armas', min: 3 }, fine => [...b.belt(trunk, [0, .24, .02], [0, 1, 0], .05, .014, fine ? 20 : 10, 'oro'), ...b.belt(trunk, [0, .565, .02], [0, 1, -.12], .045, .012, fine ? 20 : 10, 'oro')]);
  b.wear({ kind: 'ropa', min: 1, max: 1 }, plume(b, [.11, .93, .03], .24, .03, 'blanco')); b.wear({ kind: 'ropa', min: 2 }, plume(b, [.11, .93, .03], .34, .04, 'blanco'));
  b.wear({ kind: 'ropa', min: 1 }, sash(b, trunk, 'blanco', .06, .034)); b.wear({ kind: 'ropa', min: 2 }, shoulders(b, 1.45, 'oro', .062)); b.wear({ kind: 'ropa', min: 3 }, cape(b, 'bando', 'oro'));
}
const GALAS = { caballo, jinete, coracero };

/** Same skeleton as the figure, two meshes and a strip of colours. */
async function write(b, name) {
  const { doc } = b.g, chunks = [], views = [], acc = []; let size = 0;
  const view = (buf, target) => { const pad = Buffer.alloc((4 - buf.length % 4) % 4); views.push({ buffer: 0, byteOffset: size, byteLength: buf.length, ...(target && { target }) }); chunks.push(buf, pad); size += buf.length + pad.length; return views.length - 1; };
  const put = (data, componentType, type, count, extra = {}, target = 34962) => { acc.push({ bufferView: view(Buffer.from(data.buffer, data.byteOffset, data.byteLength), target), componentType, type, count, ...extra }); return acc.length - 1; };
  const rank = p => [p.kind, p.own, p.min, p.max].join(), pieces = b.pieces.sort((x, y) => rank(x) < rank(y) ? -1 : rank(x) > rank(y) ? 1 : 0), meshes = [], tally = [];
  for (const lod of [0, 1]) {
    const seen = new Map(), V = { p: [], n: [], u: [], c: [], j: [], w: [] }, index = [], ranges = [];
    for (const piece of pieces) {
      const tris = piece.lods[lod], smooth = new Map(), id = p => p.map(v => Math.round(v * 5e3)).join(); seen.clear();
      for (const [x, y, z] of tris) { const n = cross(sub(y.p, x.p), sub(z.p, x.p)); for (const q of [x, y, z]) smooth.set(id(q.p), add(smooth.get(id(q.p)) || [0, 0, 0], n)); }
      const from = index.length;
      for (const t of tris) for (const q of t.slice(0, 3)) { const k = id(q.p) + t[3]; if (!seen.has(k)) { seen.set(k, V.p.length / 3); const d = KEYS.indexOf(t[3]), n = unit(smooth.get(id(q.p))), top = Object.entries(q.w).sort((r, s) => s[1] - r[1]).slice(0, 4), sum = top.reduce((r, s) => r + s[1], 0), w = top.map(s => Math.round(s[1] / sum * 255)); w[0] += 255 - w.reduce((r, s) => r + s, 0); V.p.push(...q.p); V.n.push(...n); V.u.push((d + .5) / KEYS.length * 65535, 32767); V.c.push(DYES[t[3]][1] * 255, 0, 235, DYES[t[3]][2] ? 0 : 255); for (let e = 0; e < 4; e++) { V.j.push(top[e] ? +top[e][0] : 0); V.w.push(w[e] || 0); } } index.push(seen.get(k)); }
      const last = ranges.at(-1), when = { kind: piece.kind, own: piece.own, min: piece.min, max: piece.max }; if (last && rank(last) === rank(piece)) last.count += index.length - from; else ranges.push({ ...when, from, count: index.length - from });
    }
    const n = V.p.length / 3, P = new Float32Array(V.p), box = f => [0, 1, 2].map(k => { let m = P[k]; for (let i = k; i < P.length; i += 3) m = f(m, P[i]); return m; }), norm = { normalized: true };
    meshes.push({ name: `gala-${name}_${lod}`, extras: { galas: ranges }, primitives: [{ attributes: { POSITION: put(P, 5126, 'VEC3', n, { min: box(Math.min), max: box(Math.max) }), NORMAL: put(new Float32Array(V.n), 5126, 'VEC3', n), TEXCOORD_0: put(new Uint16Array(V.u), 5123, 'VEC2', n, norm), COLOR_0: put(new Uint8Array(V.c), 5121, 'VEC4', n, norm), JOINTS_0: put(new Uint8Array(V.j), 5121, 'VEC4', n), WEIGHTS_0: put(new Uint8Array(V.w), 5121, 'VEC4', n, norm) }, indices: put(new Uint16Array(index), 5123, 'SCALAR', index.length, {}, 34963), material: 0, mode: 4 }] }); tally.push(index.length / 3);
  }
  const strip = Buffer.alloc(KEYS.length * 8 * 8 * 3); KEYS.forEach((k, d) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) Buffer.from(DYES[k][0], 'hex').copy(strip, (y * KEYS.length * 8 + d * 8 + x) * 3); });
  const image = view(await sharp(strip, { raw: { width: KEYS.length * 8, height: 8, channels: 3 } }).webp({ lossless: true }).toBuffer()), ibm = put(new Float32Array(b.g.ibm), 5126, 'MAT4', b.g.joints.length, {}, null);
  const bones = doc.nodes.filter(n => n.mesh === undefined), nodes = [...bones, ...meshes.map((m, i) => ({ name: m.name, mesh: i, skin: 0 }))], out = { asset: { version: '2.0', generator: 'caudillos galas' }, scene: 0, scenes: [{ nodes: [0, bones.length, bones.length + 1] }], nodes, meshes, skins: [{ ...doc.skins[0], inverseBindMatrices: ibm }], materials: [{ name: 'gala', pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 }, doubleSided: true }], textures: [{ source: 0 }], images: [{ bufferView: image, mimeType: 'image/webp' }], accessors: acc, bufferViews: views, buffers: [{ byteLength: size }] };
  let text = Buffer.from(JSON.stringify(out)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]); const head = Buffer.alloc(20), tail = Buffer.alloc(8); [0x46546c67, 2, 28 + text.length + size, text.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4)); tail.writeUInt32LE(size, 0); tail.writeUInt32LE(0x004e4942, 4);
  writeFileSync(`${DIR}/gala-${name}.glb`, Buffer.concat([head, text, tail, ...chunks])); console.log(`gala-${name}`, Math.round((28 + text.length + size) / 1024), 'KB,', tally.join('/'), 'triangles in all');
}
for (const [name, dress] of Object.entries(GALAS)) {
  const g = await load(`${DIR}/${name}.glb`), b = new Bench(g); b.at = n => { let i = g.joints[b.j(n)], p = [0, 0, 0]; for (; i >= 0; i = g.parent[i]) p = add(p, g.doc.nodes[i].translation || [0, 0, 0]); return p; };
  dress(b); await write(b, name);
}
