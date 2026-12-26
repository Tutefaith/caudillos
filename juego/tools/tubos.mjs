// Simple shapes with bones, packed as docs/figuras.md asks. The stand-in
// figures and the ox cart are made with this, without any other program.
import { deflateSync } from "node:zlib";

const { sin, cos, PI, hypot, max, min } = Math;
export const TAU = PI * 2;
const CELL = 64;
const noise = (x, y) => {
  const n = sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return n - Math.floor(n);
};
// The whole texture is a strip with a cell for each colour.
function png(colors, grain) {
  const crc = (b) => {
    let c = -1;
    for (const n of b) {
      c ^= n;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return ~c >>> 0;
  };
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]),
      out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const W = colors.length * CELL,
    H = grain ? CELL : 16,
    raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      // Fibres run along the piece, with a knot here and there.
      const n =
        1 +
        grain *
          (noise(x, 7) * 0.6 +
            noise(x, y >> 3) * 0.55 +
            noise(x >> 2, y >> 2) * 0.45 -
            0.8);
      raw.set(
        colors[(x / CELL) | 0].map((c) => max(0, min(255, c * n))),
        y * (W * 3 + 1) + 1 + x * 3,
      );
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => {
  const l = hypot(...v) || 1;
  return v.map((n) => n / l);
};
/** Shapes with a colour and what they take from the dyes:
 * path: a tube along [x, y, z, radius, joint, other radius]. flat gives it
 * edges, turn rolls it and sides fixes how many it has.
 * sheet: rows of [x, y, z, joint], a cloth or a hide. */
function mesh(shapes, detail, inks) {
  const out = { pos: [], nrm: [], uv: [], col: [], jnt: [], wgt: [], idx: [] };
  const put = (p, n, u, v, joint, { team = 0, coat = 0, ao }) => {
    out.pos.push(...p);
    out.nrm.push(...unit(n));
    out.uv.push(u, v);
    out.col.push(team, coat, ao ?? min(1, 0.55 + p[1] * 0.35), 1);
    out.jnt.push(joint, 0, 0, 0);
    out.wgt.push(1, 0, 0, 0);
  };
  for (const shape of shapes) {
    const base = out.pos.length / 3,
      at = (u) => (inks.indexOf(shape.ink) + 0.08 + 0.84 * u) / inks.length;
    if (shape.sheet) {
      const rows = shape.sheet,
        wide = rows[0].length;
      rows.forEach((row, i) =>
        row.forEach((p, k) => {
          const [a, b] = [
              rows[max(0, i - 1)][k],
              rows[min(rows.length - 1, i + 1)][k],
            ],
            [c, d] = [row[max(0, k - 1)], row[min(wide - 1, k + 1)]],
            less = (p, q) => [0, 1, 2].map((n) => p[n] - q[n]);
          put(
            p.slice(0, 3),
            cross(less(b, a), less(d, c)),
            at(k / (wide - 1)),
            i * 0.3,
            p[3],
            shape,
          );
          if (i && k) {
            const v = base + i * wide + k;
            out.idx.push(v, v - 1, v - wide, v - 1, v - wide - 1, v - wide);
          }
        }),
      );
      continue;
    }
    const { path, flat, turn = 0 } = shape,
      sides = shape.sides ?? detail;
    const rings = [[...path[0]], ...path, [...path.at(-1)]];
    for (const r of [rings[0], rings.at(-1)]) {
      r[3] = 0.001;
      if (r.length > 5) r[5] = 0.001;
    }
    // With edges every side has its own two columns.
    const columns = flat
      ? Array.from({ length: sides * 2 }, (_, k) => [
          ((k + 1) >> 1) + 0.5,
          (k >> 1) + 1,
        ])
      : Array.from({ length: sides }, (_, k) => [k, k]);
    let along = 0;
    rings.forEach((p, i) => {
      const a = rings[i < 2 ? 0 : i - 1],
        b = rings[i < 2 ? 2 : min(rings.length - 1, i + 1)];
      const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const e = unit(cross(Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], d)),
        f = cross(d, e);
      if (i) along += hypot(...[0, 1, 2].map((n) => p[n] - rings[i - 1][n]));
      const cap = i === 0 ? -1 : i === rings.length - 1 ? 1 : 0,
        r2 = p[5] ?? p[3];
      columns.forEach(([k, face], n) => {
        const t = (k / sides) * TAU + turn,
          s = (face / sides) * TAU + turn;
        put(
          [0, 1, 2].map(
            (n) => p[n] + e[n] * cos(t) * p[3] + f[n] * sin(t) * r2,
          ),
          [0, 1, 2].map((n) =>
            cap ? d[n] * cap : e[n] * cos(s) * r2 + f[n] * sin(s) * p[3],
          ),
          at(Math.abs((2 * n) / columns.length - 1)),
          along,
          p[4],
          shape,
        );
      });
    });
    const wide = columns.length;
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < wide; k += flat ? 2 : 1) {
        const a = base + i * wide + k,
          b = base + i * wide + ((k + 1) % wide);
        out.idx.push(a, b, a + wide, b, b + wide, a + wide);
      }
  }
  return out;
}

export const qx = (a) => [sin(a / 2), 0, 0, cos(a / 2)],
  qy = (a) => [0, sin(a / 2), 0, cos(a / 2)],
  qz = (a) => [0, 0, sin(a / 2), cos(a / 2)];
export const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

/** The bytes of a figure.
 * bones: [name, parent, place from the parent].
 * clips: { name: [seconds, share => { R, T }, stride] }, with the turns and
 * places of the bones by name. */
export function pack(
  name,
  { bones, tubes, clips, paint, grain = 0, sides = [14, 6] },
) {
  const parts = [],
    json = {
      asset: { version: "2.0", generator: "Caudillos" },
      scene: 0,
      accessors: [],
      bufferViews: [],
    };
  let size = 0;
  const view = (bytes) => {
    json.bufferViews.push({
      buffer: 0,
      byteOffset: size,
      byteLength: bytes.length,
    });
    const pad = (4 - (bytes.length % 4)) % 4;
    parts.push(bytes, Buffer.alloc(pad));
    size += bytes.length + pad;
    return json.bufferViews.length - 1;
  };
  const put = (array, type, componentType, extra = {}) => {
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
    json.accessors.push({
      bufferView: view(Buffer.from(array.buffer)),
      componentType,
      count: array.length / width,
      type,
      ...extra,
    });
    return json.accessors.length - 1;
  };
  const F = (list, type, extra) =>
    put(new Float32Array(list), type, 5126, extra);
  // Only turns and shifts, so the resting place of a joint is a sum.
  const at = [];
  bones.forEach(
    ([, parent, t], n) => (at[n] = t.map((v, k) => v + (at[parent]?.[k] ?? 0))),
  );
  json.nodes = bones.map(([name, , t], n) => {
    const children = bones.flatMap((b, i) => (b[1] === n ? [i] : []));
    return { name, translation: t, ...(children.length ? { children } : {}) };
  });
  json.meshes = [];
  const skin = {
    joints: bones.map((_, n) => n),
    inverseBindMatrices: F(
      at.flatMap(([x, y, z]) => [
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1,
        0,
        -x,
        -y,
        -z,
        1,
      ]),
      "MAT4",
    ),
  };
  sides.forEach((sides, level) => {
    const m = mesh(tubes, sides, Object.keys(paint)),
      bound = (f) =>
        [0, 1, 2].map((k) =>
          m.pos.reduce(
            (s, v, n) => (n % 3 === k ? f(s, v) : s),
            k * 0 + (f === min ? 1e9 : -1e9),
          ),
        );
    json.meshes.push({
      name: `${name}_${level}`,
      primitives: [
        {
          attributes: {
            POSITION: F(m.pos, "VEC3", { min: bound(min), max: bound(max) }),
            NORMAL: F(m.nrm, "VEC3"),
            TEXCOORD_0: F(m.uv, "VEC2"),
            COLOR_0: put(
              new Uint8Array(m.col.map((v) => Math.round(v * 255))),
              "VEC4",
              5121,
              { normalized: true },
            ),
            JOINTS_0: put(new Uint8Array(m.jnt), "VEC4", 5121),
            WEIGHTS_0: F(m.wgt, "VEC4"),
          },
          indices: put(new Uint16Array(m.idx), "SCALAR", 5123),
          material: 0,
        },
      ],
    });
    json.nodes.push({ name: `${name}_${level}`, mesh: level, skin: 0 });
  });
  json.skins = [skin];
  json.scenes = [{ nodes: [0, bones.length, bones.length + 1] }];
  json.materials = [
    { pbrMetallicRoughness: { baseColorTexture: { index: 0 } } },
  ];
  json.textures = [{ source: 0 }];
  json.images = [
    {
      mimeType: "image/png",
      bufferView: view(png(Object.values(paint), grain)),
    },
  ];
  json.animations = Object.entries(clips).map(
    ([clip, [duration, pose, stride]]) => {
      const frames = Math.round(duration * 30),
        times = F(
          Array.from({ length: frames + 1 }, (_, n) => (n / frames) * duration),
          "SCALAR",
        );
      const seen = Array.from({ length: frames + 1 }, (_, n) =>
          pose(n / frames),
        ),
        samplers = [],
        channels = [];
      const track = (node, path, list, type) => {
        samplers.push({ input: times, output: F(list.flat(), type) });
        channels.push({ sampler: samplers.length - 1, target: { node, path } });
      };
      bones.forEach(([bone], node) => {
        if (seen[0].R[bone])
          track(
            node,
            "rotation",
            seen.map((s) => s.R[bone]),
            "VEC4",
          );
        if (seen[0].T[bone])
          track(
            node,
            "translation",
            seen.map((s) => s.T[bone]),
            "VEC3",
          );
      });
      return {
        name: clip,
        samplers,
        channels,
        ...(stride ? { extras: { stride } } : {}),
      };
    },
  );
  json.buffers = [{ byteLength: size }];
  let text = Buffer.from(JSON.stringify(json));
  text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20),
    mid = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + text.length + size, 8);
  head.writeUInt32LE(text.length, 12);
  head.writeUInt32LE(0x4e4f534a, 16);
  mid.writeUInt32LE(size, 0);
  mid.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, text, mid, ...parts]);
}
