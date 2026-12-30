// Small software renderer for the checks: reads a GLB, skins it and draws it with the game camera.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, C = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, MAX = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
export async function load(path) {
  const b = readFileSync(path); if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  const jl = b.readUInt32LE(12), doc = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const read = i => {
    const a = doc.accessors[i], v = doc.bufferViews[a.bufferView], T = C[a.componentType], n = N[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0), raw = new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * T.BYTES_PER_ELEMENT));
    if (!a.normalized) return raw; const m = MAX[a.componentType]; return Float32Array.from(raw, x => Math.max(-1, x / m));
  };
  const skin = doc.skins[0], parent = new Array(doc.nodes.length).fill(-1); doc.nodes.forEach((n, i) => n.children?.forEach(c => parent[c] = i));
  const meshes = doc.meshes.map(m => { const p = m.primitives[0], o = { name: m.name, idx: read(p.indices), attributes: Object.keys(p.attributes) }; for (const k in p.attributes) o[k] = read(p.attributes[k]); return o; });
  const clips = {}; for (const a of doc.animations || []) clips[a.name] = { extras: a.extras || {}, tracks: a.channels.map(c => { const s = a.samplers[c.sampler]; return { node: c.target.node, path: c.target.path, t: read(s.input), v: read(s.output) }; }) };
  for (const c of Object.values(clips)) { c.frames = Math.max(...c.tracks.map(t => t.t.length)); c.duration = Math.max(...c.tracks.map(t => t.t.at(-1))); }
  let tex = null; if (doc.images?.length && doc.bufferViews[doc.images[0].bufferView].byteLength) { const im = doc.images[0], v = doc.bufferViews[im.bufferView]; const r = await sharp(Buffer.from(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength))).removeAlpha().raw().toBuffer({ resolveWithObject: true }); tex = { w: r.info.width, h: r.info.height, d: r.data, bytes: v.byteLength }; }
  return { doc, meshes, clips, parent, joints: skin.joints, ibm: read(skin.inverseBindMatrices), tex, size: b.length };
}
const qmul = (q, r) => [q[3] * r[0] + q[0] * r[3] + q[1] * r[2] - q[2] * r[1], q[3] * r[1] - q[0] * r[2] + q[1] * r[3] + q[2] * r[0], q[3] * r[2] + q[0] * r[1] - q[1] * r[0] + q[2] * r[3], q[3] * r[3] - q[0] * r[0] - q[1] * r[1] - q[2] * r[2]];
export const turn = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
// World rotation and position of every node at time t (seconds).
export function pose(g, clip, t = 0) {
  const L = g.doc.nodes.map(n => ({ q: n.rotation || [0, 0, 0, 1], p: n.translation || [0, 0, 0] })), c = g.clips[clip];
  for (const k of c?.tracks || []) {
    let i = 0; while (i < k.t.length - 2 && k.t[i + 1] <= t) i++; const j = Math.min(i + 1, k.t.length - 1), u = j > i ? Math.min(1, Math.max(0, (t - k.t[i]) / (k.t[j] - k.t[i]))) : 0, n = k.path === 'rotation' ? 4 : 3, a = k.v.subarray(i * n, i * n + n), b = k.v.subarray(j * n, j * n + n);
    let s = 1; if (n === 4 && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) s = -1; const r = Array.from(a, (x, m) => x * (1 - u) + s * b[m] * u);
    if (n === 4) { const l = Math.hypot(...r); L[k.node].q = r.map(x => x / l); } else if (k.path === 'scale') L[k.node].s = r[0]; else L[k.node].p = r;
  }
  const W = []; const at = i => W[i] || (W[i] = g.parent[i] < 0 ? L[i] : (() => { const p = at(g.parent[i]), v = turn(p.q, L[i].p); return { q: qmul(p.q, L[i].q), s: L[i].s, p: [p.p[0] + v[0], p.p[1] + v[1], p.p[2] + v[2]] }; })());
  L.forEach((_, i) => at(i)); return W;
}
export function skin(g, m, W, yaw = 0, at = [0, 0, 0]) {
  const n = m.POSITION.length / 3, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const M = g.joints.map((j, k) => { const { q: [x, y, z, w], p, s = 1 } = W[j], r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)].map(v => v * s), o = g.ibm.subarray(k * 16 + 12, k * 16 + 15); return [...r, ...[0, 1, 2].map(i => p[i] + r[i * 3] * o[0] + r[i * 3 + 1] * o[1] + r[i * 3 + 2] * o[2])]; });
  for (let i = 0; i < n; i++) {
    const x = m.POSITION[i * 3], y = m.POSITION[i * 3 + 1], z = m.POSITION[i * 3 + 2], a = m.NORMAL[i * 3], b = m.NORMAL[i * 3 + 1], c = m.NORMAL[i * 3 + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, D = 0;
    for (let k = 0; k < 4; k++) { const w = m.WEIGHTS_0[i * 4 + k]; if (!w) continue; const r = M[m.JOINTS_0[i * 4 + k]]; X += w * (r[0] * x + r[1] * y + r[2] * z + r[9]); Y += w * (r[3] * x + r[4] * y + r[5] * z + r[10]); Z += w * (r[6] * x + r[7] * y + r[8] * z + r[11]); A += w * (r[0] * a + r[1] * b + r[2] * c); B += w * (r[3] * a + r[4] * b + r[5] * c); D += w * (r[6] * a + r[7] * b + r[8] * c); }
    P[i * 3] = X * cy + Z * sy + at[0]; P[i * 3 + 1] = Y + at[1]; P[i * 3 + 2] = -X * sy + Z * cy + at[2]; Q[i * 3] = A * cy + D * sy; Q[i * 3 + 1] = B; Q[i * 3 + 2] = -A * sy + D * cy;
  }
  return { P, Q };
}
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const VIEWS = { juego: { u: [0, .733, -.680], d: [0, .680, .733] }, frente: { u: [0, 1, 0], d: [0, 0, 1] }, alto: { u: [0, 0, -1], d: [0, 1, 0] } };
const SUN = norm([-25, 33, 17]);
function raster(tris, w, h, depth, each) { // tris: flat array x y z per corner
  for (let t = 0; t < tris.length; t += 9) {
    const ax = tris[t], ay = tris[t + 1], az = tris[t + 2], bx = tris[t + 3], by = tris[t + 4], bz = tris[t + 5], cx = tris[t + 6], cy = tris[t + 7], cz = tris[t + 8], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (!area) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue;
      const z = u * az + v * bz + q * cz, i = y * w + x; if (z <= depth[i]) continue; depth[i] = z; each?.(i, t / 9, u, v, q);
    }
  }
}
// items: [{g, mesh, P, Q, tint}]. Returns an sRGB buffer of w x h. scale = pixels per unit.
export function draw(items, { w, h, scale, cx = 0, cy = 0, view = 'juego', ss = 3, ground = [.115, .125, .05], floor = true, mode = '' }) {
  const V = typeof view === 'string' ? VIEWS[view] : view, r = cross(V.u, V.d), W = w * ss, H = h * ss, k = scale * ss, S = 1400, lr = norm(cross([0, 1, 0], SUN)), lu = cross(SUN, lr);
  let ext = 0; const pts = items.map(o => { const n = o.P.length / 3, a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = [o.P[i * 3], o.P[i * 3 + 1], o.P[i * 3 + 2]]; a[i * 3] = W / 2 + (dot(p, r) - cx) * k; a[i * 3 + 1] = H / 2 - (dot(p, V.u) - cy) * k; a[i * 3 + 2] = dot(p, V.d); b[i * 3] = dot(p, lr); b[i * 3 + 1] = dot(p, lu); b[i * 3 + 2] = dot(p, SUN); ext = Math.max(ext, Math.abs(b[i * 3]), Math.abs(b[i * 3 + 1])); } return { a, b }; });
  const sk = S / 2 / (ext * 1.02), sd = new Float32Array(S * S).fill(-1e9), depth = new Float32Array(W * H).fill(-1e9), buf = new Float32Array(W * H * 3);
  const flat = (p, idx) => { const o = new Float32Array(idx.length * 3); for (let i = 0; i < idx.length; i++) { o[i * 3] = p[idx[i] * 3]; o[i * 3 + 1] = p[idx[i] * 3 + 1]; o[i * 3 + 2] = p[idx[i] * 3 + 2]; } return o; };
  items.forEach((o, n) => { const b = pts[n].b; for (let i = 0; i < b.length; i += 3) { b[i] = S / 2 + b[i] * sk; b[i + 1] = S / 2 - b[i + 1] * sk; } raster(flat(b, o.mesh.idx), S, S, sd); });
  const lit = (x, y, z) => { let s = 0; const X = S / 2 + (x * lr[0] + y * lr[1] + z * lr[2]) * sk, Y = S / 2 - (x * lu[0] + y * lu[1] + z * lu[2]) * sk, D = x * SUN[0] + y * SUN[1] + z * SUN[2]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = (X + i * 1.5) | 0, b = (Y + j * 1.5) | 0; s += a < 0 || b < 0 || a >= S || b >= S || sd[b * S + a] < D + .016 ? 1 : 0; } return s / 9; };
  const sun = [2.5, 2.2, 1.75], sky = [.62, .72, .86];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3; let s = 1; if (floor && view === 'juego') { const gx = (x + .5 - W / 2) / k + cx, gz = -((H / 2 - y - .5) / k + cy) / .680; s = lit(gx, 0, gz); } const n = .9 + .1 * Math.sin(x * .013 + Math.sin(y * .021) * 3); for (let c = 0; c < 3; c++) buf[i + c] = ground[c] * n * (sun[c] * SUN[1] * s + sky[c]); }
  items.forEach((o, n) => { const m = o.mesh, T = o.g.tex, a = pts[n].a, tint = o.tint || [.62, .33, .07];
    raster(flat(a, m.idx), W, H, depth, (i, t, u, v, q) => {
      const I = m.idx[t * 3], J = m.idx[t * 3 + 1], K = m.idx[t * 3 + 2], mix = (A, n, c) => u * A[I * n + c] + v * A[J * n + c] + q * A[K * n + c]; let nx = mix(o.Q, 3, 0), ny = mix(o.Q, 3, 1), nz = mix(o.Q, 3, 2); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      if (nx * V.d[0] + ny * V.d[1] + nz * V.d[2] < -.15) { nx = -nx; ny = -ny; nz = -nz; }
      const px = mix(o.P, 3, 0), py = mix(o.P, 3, 1), pz = mix(o.P, 3, 2), R = mix(m.COLOR_0, 4, 0), Gc = mix(m.COLOR_0, 4, 1), ao = mix(m.COLOR_0, 4, 2);
      let al = [.6, .6, .6]; if (T && mode !== 'gris') { const fx = Math.min(T.w - 1.001, Math.max(0, mix(m.TEXCOORD_0, 2, 0) * T.w - .5)), fy = Math.min(T.h - 1.001, Math.max(0, mix(m.TEXCOORD_0, 2, 1) * T.h - .5)), X = fx | 0, Y = fy | 0, dx = fx - X, dy = fy - Y, at = (A, B, c) => (T.d[(B * T.w + A) * 3 + c] / 255) ** 2.2; al = [0, 1, 2].map(c => (at(X, Y, c) * (1 - dx) + at(X + 1, Y, c) * dx) * (1 - dy) + (at(X, Y + 1, c) * (1 - dx) + at(X + 1, Y + 1, c) * dx) * dy); }
      if (mode !== 'gris') al = al.map((x, c) => x * (1 + (tint[c] - 1) * R) * (1 + ((o.coat || [.75, .75, .75])[c] - 1) * Gc)); else if (mode === 'gris') al = [.5, .5, .5];
      const nl = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), sh = nl > 0 ? lit(px + nx * .006, py + ny * .006, pz + nz * .006) : 0, up = .5 + .5 * ny;
      for (let c = 0; c < 3; c++) buf[i * 3 + c] = al[c] * (sun[c] * nl * sh * (.6 + .4 * ao) + (sky[c] * up + [.22, .19, .12][c] * (1 - up)) * ao);
    }); });
  const out = Buffer.alloc(w * h * 3), f = ss * ss;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) { const e = buf[((y * ss + j) * W + x * ss + i) * 3 + c]; s += e / (1 + .25 * e); } s /= f; out[(y * w + x) * 3 + c] = Math.max(0, Math.min(255, 255 * Math.max(0, s * 1.02) ** (1 / 2.2))); }
  return out;
}
