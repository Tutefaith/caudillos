// Skeletons without a graphics card: every clip is worked out once at thirty
// pictures per second, and drawing only mixes two of those pictures. Matrices
// are three rows of four, the way the shader reads them.
export const RATE = 30;
const FLAT = 38 / Math.hypot(38, 41),
  TALL = 41 / Math.hypot(38, 41);
export const WAYS = 12, // directions with a known outline
  BLOCK = 6; // pictures that share an outline

/** out = a · b, both three by four. */
export function times(a, i, b, j, out, k) {
  for (let r = 0; r < 12; r += 4) {
    const x = a[i + r],
      y = a[i + r + 1],
      z = a[i + r + 2],
      w = a[i + r + 3];
    out[k + r] = x * b[j] + y * b[j + 4] + z * b[j + 8];
    out[k + r + 1] = x * b[j + 1] + y * b[j + 5] + z * b[j + 9];
    out[k + r + 2] = x * b[j + 2] + y * b[j + 6] + z * b[j + 10];
    out[k + r + 3] = x * b[j + 3] + y * b[j + 7] + z * b[j + 11] + w;
  }
  return out;
}
/** Column-major glTF matrix to rows. */
const rows = (m, i = 0) => [
  m[i],
  m[i + 4],
  m[i + 8],
  m[i + 12],
  m[i + 1],
  m[i + 5],
  m[i + 9],
  m[i + 13],
  m[i + 2],
  m[i + 6],
  m[i + 10],
  m[i + 14],
];
function compose(t, r, s, out, k) {
  const [x, y, z, w] = r;
  out[k] = (1 - 2 * (y * y + z * z)) * s[0];
  out[k + 1] = 2 * (x * y - z * w) * s[1];
  out[k + 2] = 2 * (x * z + y * w) * s[2];
  out[k + 3] = t[0];
  out[k + 4] = 2 * (x * y + z * w) * s[0];
  out[k + 5] = (1 - 2 * (x * x + z * z)) * s[1];
  out[k + 6] = 2 * (y * z - x * w) * s[2];
  out[k + 7] = t[1];
  out[k + 8] = 2 * (x * z - y * w) * s[0];
  out[k + 9] = 2 * (y * z + x * w) * s[1];
  out[k + 10] = (1 - 2 * (x * x + y * y)) * s[2];
  out[k + 11] = t[2];
}
/** The inverse of a matrix that may turn, move and stretch. */
export function invert(m, i = 0) {
  const [a, b, c, x, d, e, f, y, g, h, j, z] = m.slice(i, i + 12);
  const A = e * j - f * h,
    B = f * g - d * j,
    C = d * h - e * g,
    D = 1 / (a * A + b * B + c * C);
  const n = [
    A * D,
    (c * h - b * j) * D,
    (b * f - c * e) * D,
    0,
    B * D,
    (a * j - c * g) * D,
    (c * d - a * f) * D,
    0,
    C * D,
    (b * g - a * h) * D,
    (a * e - b * d) * D,
    0,
  ];
  for (let r = 0; r < 12; r += 4)
    n[r + 3] = -(n[r] * x + n[r + 1] * y + n[r + 2] * z);
  return n;
}

/** Value of a track at a moment. The hint makes going forward cheap. */
export function sample(track, time, out) {
  const { times: T, values: V, mode } = track,
    width = track.path === "r" ? 4 : 3,
    last = T.length - 1;
  let k = track.hint ?? 0;
  if (k > last || T[k] > time) k = 0;
  while (k < last && T[k + 1] <= time) k++;
  track.hint = k;
  const cubic = mode === "CUBICSPLINE",
    at = (n) => (cubic ? (n * 3 + 1) * width : n * width);
  const u =
    k === last || mode === "STEP"
      ? 0
      : Math.max(0, Math.min(1, (time - T[k]) / (T[k + 1] - T[k])));
  const a = at(k),
    b = at(Math.min(last, k + 1));
  if (cubic && u) {
    const h = T[k + 1] - T[k],
      u2 = u * u,
      u3 = u2 * u;
    for (let n = 0; n < width; n++)
      out[n] =
        (2 * u3 - 3 * u2 + 1) * V[a + n] +
        (u3 - 2 * u2 + u) * h * V[a + width + n] +
        (3 * u2 - 2 * u3) * V[b + n] +
        (u3 - u2) * h * V[b - width + n];
  } else {
    let sign = 1;
    if (width === 4) {
      let dot = 0;
      for (let n = 0; n < 4; n++) dot += V[a + n] * V[b + n];
      if (dot < 0) sign = -1;
    }
    for (let n = 0; n < width; n++)
      out[n] = V[a + n] * (1 - u) + V[b + n] * u * sign;
  }
  if (width === 4) {
    const l = Math.hypot(...out) || 1;
    for (let n = 0; n < 4; n++) out[n] /= l;
  }
  return out;
}

export class Skeleton {
  constructor({ nodes, joints, inverse, clips }) {
    this.nodes = nodes;
    this.count = joints.length;
    // Only what carries a joint, parents first.
    const need = new Set();
    for (let j of joints)
      for (; j >= 0 && !need.has(j); j = nodes[j].parent) need.add(j);
    const depth = (n) => (n < 0 ? 0 : 1 + depth(nodes[n].parent));
    this.order = [...need].sort((a, b) => depth(a) - depth(b));
    this.joints = joints;
    this.inverse = new Float64Array(this.count * 12);
    for (let j = 0; j < this.count; j++)
      this.inverse.set(
        inverse ? rows(inverse, j * 16) : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
        j * 12,
      );
    // Resting place of each joint, to turn matrices around it.
    this.rest = Array.from({ length: this.count }, (_, j) =>
      invert(this.inverse, j * 12),
    );
    this.world = new Float64Array(nodes.length * 12);
    this.local = new Float64Array(12);
    this.clips = {};
    for (const c of Object.values(clips))
      this.clips[c.name] = {
        name: c.name,
        duration: Math.max(c.duration, 1 / RATE),
        stride: c.stride,
        frames: Math.max(2, Math.round(c.duration * RATE) + 1),
        tracks: c.tracks,
      };
  }
  joint(name) {
    return this.joints.findIndex((n) => this.nodes[n].name === name);
  }
  /** Works out every picture of a clip. */
  bake(clip) {
    if (clip.data) return clip.data;
    const { nodes, order, world, local, joints, count } = this;
    const data = new Float32Array(clip.frames * count * 12);
    const live = new Map();
    for (const t of clip.tracks) {
      if (!live.has(t.node)) live.set(t.node, {});
      live.get(t.node)[t.path] = [t, []];
    }
    for (let f = 0; f < clip.frames; f++) {
      const time = (clip.duration * f) / (clip.frames - 1);
      for (const n of order) {
        const node = nodes[n],
          moving = live.get(n);
        if (node.matrix && !moving) local.set(rows(node.matrix));
        else {
          const of = (k) =>
            moving?.[k] ? sample(moving[k][0], time, moving[k][1]) : node[k];
          compose(of("t"), of("r"), of("s"), local, 0);
        }
        if (node.parent < 0) world.set(local, n * 12);
        else times(world, node.parent * 12, local, 0, world, n * 12);
      }
      for (let j = 0; j < count; j++)
        times(
          world,
          joints[j] * 12,
          this.inverse,
          j * 12,
          data,
          (f * count + j) * 12,
        );
    }
    clip.tracks = null;
    return (clip.data = data);
  }
  /** The outline on screen of each stretch of a clip, seen from every side:
   * left, right, bottom and top. */
  outline(clip, body) {
    if (clip.bounds) return clip.bounds;
    const data = this.bake(clip),
      blocks = Math.ceil(clip.frames / BLOCK),
      out = (clip.bounds = new Float32Array(blocks * WAYS * 4));
    for (let k = 0; k < out.length; k += 4) {
      out[k] = out[k + 2] = 1e9;
      out[k + 1] = out[k + 3] = -1e9;
    }
    const { list, heavy } = (body.edge ??= edge(body));
    const turns = Array.from({ length: WAYS }, (_, d) => {
      const a = (d / WAYS) * Math.PI * 2;
      return [Math.sin(a), Math.cos(a)];
    });
    const last = clip.frames - 1;
    for (let f = 0; f <= last; f = f < last ? Math.min(last, f + 3) : f + 1) {
      const b = Math.floor(f / BLOCK) * WAYS * 4;
      let floor = 1e9;
      for (const v of list) {
        const m = (f * this.count + heavy[v]) * 12,
          x = body.pos[v * 3],
          y = body.pos[v * 3 + 1],
          z = body.pos[v * 3 + 2];
        const X = data[m] * x + data[m + 1] * y + data[m + 2] * z + data[m + 3],
          Y = data[m + 4] * x + data[m + 5] * y + data[m + 6] * z + data[m + 7],
          Z =
            data[m + 8] * x + data[m + 9] * y + data[m + 10] * z + data[m + 11];
        if (Y < floor) floor = Y;
        for (let d = 0; d < WAYS; d++) {
          const [s, c] = turns[d],
            sx = c * X + s * Z,
            sy = TALL * Y - FLAT * (c * Z - s * X),
            k = b + d * 4;
          if (sx < out[k]) out[k] = sx;
          if (sx > out[k + 1]) out[k + 1] = sx;
          if (sy < out[k + 2]) out[k + 2] = sy;
          if (sy > out[k + 3]) out[k + 3] = sy;
        }
      }
      // Height of the lowest point once it is over.
      clip.ends = floor;
    }
    return out;
  }
  /** Widens a box with what a layer occupies, facing some way. */
  reach(layer, angle, box) {
    const { clip } = layer,
      blocks = clip.bounds.length / WAYS / 4,
      at = (this.frame(layer) / BLOCK) | 0,
      turn = (((angle / (Math.PI * 2)) % 1) + 1) * WAYS;
    for (const b of [at, at + 1])
      for (const d of [Math.floor(turn) % WAYS, Math.ceil(turn) % WAYS]) {
        const k = (Math.min(b, blocks - 1) * WAYS + d) * 4;
        box[0] = Math.min(box[0], clip.bounds[k]);
        box[1] = Math.max(box[1], clip.bounds[k + 1]);
        box[2] = Math.min(box[2], clip.bounds[k + 2]);
        box[3] = Math.max(box[3], clip.bounds[k + 3]);
      }
    return box;
  }
  /** Picture, with fraction, a layer is on. */
  frame({ clip, t, loop }) {
    let u = t / clip.duration;
    u = loop ? u - Math.floor(u) : Math.max(0, Math.min(1, u));
    return u * (clip.frames - 1);
  }
  /** Mixes the layers of a figure into its matrices. Each covers those below
   * by its weight. */
  pose(layers, out, k) {
    const size = this.count * 12;
    for (let n = 0; n < layers.length; n++) {
      const layer = layers[n],
        data = this.bake(layer.clip),
        at = this.frame(layer),
        f = Math.min(layer.clip.frames - 2, at | 0),
        u = at - f,
        a = f * size,
        b = a + size;
      if (!n)
        for (let i = 0; i < size; i++)
          out[k + i] = data[a + i] + (data[b + i] - data[a + i]) * u;
      else {
        const w = layer.w * layer.w * (3 - 2 * layer.w);
        for (let j = 0; j < this.count; j++)
          this.blend(data, a + j * 12, b + j * 12, u, w, j, out, k + j * 12);
      }
    }
  }
  /** Two poses far apart: joints travel straight and the rest turns around
   * them, so that no limb shrinks half way. */
  blend(data, a, b, u, w, joint, out, k) {
    const rest = this.rest[joint],
      px = rest[3],
      py = rest[7],
      pz = rest[11];
    for (let r = 0; r < 12; r += 4) {
      let from = out[k + r + 3],
        to = data[a + r + 3] + (data[b + r + 3] - data[a + r + 3]) * u;
      const i = k + r,
        m = a + r,
        n = b + r;
      const x = data[m] + (data[n] - data[m]) * u,
        y = data[m + 1] + (data[n + 1] - data[m + 1]) * u,
        z = data[m + 2] + (data[n + 2] - data[m + 2]) * u;
      from += out[i] * px + out[i + 1] * py + out[i + 2] * pz;
      to += x * px + y * py + z * pz;
      M[r] = out[i] + (x - out[i]) * w;
      M[r + 1] = out[i + 1] + (y - out[i + 1]) * w;
      M[r + 2] = out[i + 2] + (z - out[i + 2]) * w;
      M[r + 3] = from + (to - from) * w;
      // Lengths, to give back what mixing two turns takes away.
      L[r >> 2] =
        Math.sqrt(out[i] ** 2 + out[i + 1] ** 2 + out[i + 2] ** 2) * (1 - w) +
        Math.sqrt(x * x + y * y + z * z) * w;
    }
    const ax = M[0],
      ay = M[1],
      az = M[2],
      la = Math.sqrt(ax * ax + ay * ay + az * az) || 1,
      nx = ax / la,
      ny = ay / la,
      nz = az / la,
      d = M[4] * nx + M[5] * ny + M[6] * nz,
      bx = M[4] - nx * d,
      by = M[5] - ny * d,
      bz = M[6] - nz * d,
      lb = Math.sqrt(bx * bx + by * by + bz * bz) || 1,
      ox = bx / lb,
      oy = by / lb,
      oz = bz / lb;
    M[0] = nx * L[0];
    M[1] = ny * L[0];
    M[2] = nz * L[0];
    M[4] = ox * L[1];
    M[5] = oy * L[1];
    M[6] = oz * L[1];
    M[8] = (ny * oz - nz * oy) * L[2];
    M[9] = (nz * ox - nx * oz) * L[2];
    M[10] = (nx * oy - ny * ox) * L[2];
    for (let r = 0; r < 12; r += 4) {
      out[k + r] = M[r];
      out[k + r + 1] = M[r + 1];
      out[k + r + 2] = M[r + 2];
      out[k + r + 3] = M[r + 3] - (M[r] * px + M[r + 1] * py + M[r + 2] * pz);
    }
  }
  /** Where a joint stands, from the matrices of a pose. */
  place(joint, pose, k) {
    return times(pose, k + joint * 12, this.rest[joint], 0, new Array(12), 0);
  }
}
const M = new Float64Array(12),
  L = new Float64Array(3);

/** The joint that moves each vertex the most, and the few vertices of each
 * joint that can ever be on its outline. */
function edge({ count, pos, joints, weights }) {
  const heavy = strongest(count, joints, weights),
    far = new Map(); // by joint and direction: how far, and which vertex
  for (let v = 0; v < count; v++)
    for (let d = 0; d < 26; d++) {
      const n = d < 13 ? d : d + 1, // the thirteenth has no direction
        reach =
          pos[v * 3] * ((n % 3) - 1) +
          pos[v * 3 + 1] * ((((n / 3) | 0) % 3) - 1) +
          pos[v * 3 + 2] * (((n / 9) | 0) - 1),
        key = heavy[v] * 26 + d,
        best = far.get(key);
      if (!best || best[0] < reach) far.set(key, [reach, v]);
    }
  return { heavy, list: [...new Set([...far.values()].map(([, v]) => v))] };
}
function strongest(count, joints, weights) {
  const out = new Uint16Array(count);
  for (let v = 0; v < count; v++) {
    let best = 0;
    for (let k = 1; k < 4; k++)
      if (weights[v * 4 + k] > weights[v * 4 + best]) best = k;
    out[v] = joints[v * 4 + best];
  }
  return out;
}
