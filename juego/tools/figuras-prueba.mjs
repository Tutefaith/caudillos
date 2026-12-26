// Stand-in figures that follow docs/figuras.md, made of simple tubes. They let
// the renderer be tried without the real models:
//   node tools/figuras-prueba.mjs <empty folder> [names…]
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const { sin, cos, PI, hypot, acos, atan2, max, min, sqrt } = Math;
const TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));

// A strip of flat colours is the whole texture.
const INK = {
  paño: [205, 205, 205],
  piel: [176, 122, 88],
  hilo: [212, 204, 184],
  cuero: [92, 60, 38],
  negro: [44, 40, 38],
  acero: [190, 192, 196],
  caña: [170, 134, 84],
  lana: [214, 204, 184],
};
const inks = Object.keys(INK);
function png(colors) {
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
  const W = colors.length * 16,
    H = 16,
    raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      raw.set(colors[x >> 4], y * (W * 3 + 1) + 1 + x * 3);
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

/** Tubes along lists of [x, y, z, radius, joint, radius z]. */
function mesh(tubes, sides) {
  const out = { pos: [], nrm: [], uv: [], col: [], jnt: [], wgt: [], idx: [] };
  for (const { ink, team = 0, coat = 0, path } of tubes) {
    const u = (inks.indexOf(ink) + 0.5) / inks.length;
    const first = path[0],
      last = path.at(-1);
    const rings = [[...first], ...path, [...last]];
    rings[0][3] = rings.at(-1)[3] = 0.001;
    if (rings[0].length > 5) rings[0][5] = rings.at(-1)[5] = 0.001;
    const base = out.pos.length / 3;
    rings.forEach((p, i) => {
      const a = rings[i < 2 ? 0 : i - 1],
        b = rings[i < 2 ? 2 : min(rings.length - 1, i + 1)];
      let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = hypot(...d) || 1;
      d = d.map((v) => v / l);
      const side = Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
      const cross = (a, b) => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
      let e = cross(side, d);
      const el = hypot(...e);
      e = e.map((v) => v / el);
      const f = cross(d, e);
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * TAU,
          c = cos(t),
          s = sin(t),
          r2 = p[5] ?? p[3];
        for (let n = 0; n < 3; n++)
          out.pos.push(p[n] + e[n] * c * p[3] + f[n] * s * r2);
        const cap = i === 0 ? -1 : i === rings.length - 1 ? 1 : 0;
        const n = [0, 1, 2].map((n) =>
          cap ? d[n] * cap : e[n] * c * r2 + f[n] * s * p[3],
        );
        const nl = hypot(...n) || 1;
        out.nrm.push(...n.map((v) => v / nl));
        out.uv.push(u, 0.5);
        out.col.push(team, coat, min(1, 0.55 + p[1] * 0.35), 1);
        out.jnt.push(p[4], 0, 0, 0);
        out.wgt.push(1, 0, 0, 0);
      }
    });
    for (let i = 0; i < rings.length - 1; i++)
      for (let k = 0; k < sides; k++) {
        const a = base + i * sides + k,
          b = base + i * sides + ((k + 1) % sides);
        out.idx.push(a, b, a + sides, b, b + sides, a + sides);
      }
  }
  return out;
}

const qx = (a) => [sin(a / 2), 0, 0, cos(a / 2)],
  qy = (a) => [0, sin(a / 2), 0, cos(a / 2)],
  qz = (a) => [0, 0, sin(a / 2), cos(a / 2)];
const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
/** Angles of hip and knee that put a foot at (y, z) from the hip. */
function leg(y, z, a, b, bend) {
  const d = min(a + b - 1e-4, hypot(y, z)),
    k = acos((a * a + d * d - b * b) / (2 * a * d)),
    n = acos((a * a + b * b - d * d) / (2 * a * b)),
    lean = atan2(-z, -y);
  return [lean - k * bend, (PI - n) * bend];
}
/** Where a foot goes: forward from the hip and above the ground. */
function pace(phase, stride, stance, lift) {
  const p = ((phase % 1) + 1) % 1;
  if (p < stance) return [stride * (stance / 2 - p), 0];
  const q = (p - stance) / (1 - stance);
  return [stride * stance * (ease(q) - 0.5), lift * sin(q * PI)];
}

// ---------------------------------------------------------------- people
const HIP = 0.86,
  THIGH = 0.42,
  SHIN = 0.4;
function person(name) {
  const rider = name === "jinete" || name === "caudillo",
    armed = { lancero: 1, fusilero: 1, jinete: 1, caudillo: 1 }[name],
    y0 = rider ? 0.06 : HIP;
  const B = [
    ["cadera", -1, [0, y0, 0]],
    ["pecho", 0, [0, 0.24, 0]],
    ["cabeza", 1, [0, 0.34, 0]],
    ["brazo.I", 1, [0.2, 0.22, 0]],
    ["codo.I", 3, [0, -0.27, 0]],
    ["brazo.D", 1, [-0.2, 0.22, 0]],
    ["codo.D", 5, [0, -0.27, 0]],
    ["pierna.I", 0, [0.09, -0.02, 0]],
    ["rodilla.I", 7, [0, -THIGH, 0]],
    ["pierna.D", 0, [-0.09, -0.02, 0]],
    ["rodilla.D", 9, [0, -SHIN, 0]],
    ["arma", 6, [0, -0.25, 0]],
  ];
  const h = y0,
    dress = name === "mujer" || name === "cura",
    tint = { team: 1 },
    cloth = { coat: 1 };
  const limb = (x, n) => [
    {
      ink: "hilo",
      ...cloth,
      path: [
        [x, h - 0.02, 0, 0.09, n],
        [x, h - 0.44, 0, 0.065, n],
      ],
    },
    {
      ink: "negro",
      path: [
        [x, h - 0.44, 0, 0.066, n + 1],
        [x, h - 0.8, 0, 0.05, n + 1],
        [x, h - 0.82, 0.12, 0.04, n + 1],
      ],
    },
  ];
  const sleeve = (x, n) => [
    {
      ink: "hilo",
      path: [
        [x, h + 0.46, 0, 0.065, n],
        [x, h + 0.19, 0, 0.052, n],
      ],
    },
    {
      ink: "piel",
      path: [
        [x, h + 0.19, 0, 0.05, n + 1],
        [x, h - 0.06, 0, 0.045, n + 1],
      ],
    },
  ];
  const T = [
    ...limb(0.09, 7),
    ...limb(-0.09, 9),
    ...sleeve(0.2, 3),
    ...sleeve(-0.2, 5),
    {
      ink: "piel",
      path: [
        [0, h + 0.5, 0, 0.05, 1],
        [0, h + 0.6, 0.01, 0.08, 2],
        [0, h + 0.7, 0.01, 0.095, 2],
        [0, h + 0.78, 0, 0.07, 2],
      ],
    },
    {
      ink: "negro",
      path: [
        [0, h + 0.71, 0, 0.2, 2],
        [0, h + 0.725, 0, 0.19, 2],
        [0, h + 0.73, 0, 0.11, 2],
        [0, h + 0.84, 0, 0.09, 2],
      ],
    },
    dress
      ? {
          ink: "paño",
          ...cloth,
          path: [
            [0, h + 0.16, 0, 0.13, 0],
            [0, h - 0.2, 0, 0.21, 0],
            [0, h - 0.76, 0, 0.28, 0],
          ],
        }
      : {
          ink: "paño",
          ...cloth,
          path: [
            [0, h + 0.06, 0, 0.16, 0, 0.12],
            [0, h - 0.16, 0, 0.18, 0, 0.14],
          ],
        },
    {
      ink: "paño",
      ...tint,
      path: [
        [0, h + 0.54, 0, 0.09, 1, 0.08],
        [0, h + 0.46, 0, 0.24, 1, 0.15],
        [0, h + 0.2, 0, 0.27, 1, 0.19],
        [0, h + 0.02, 0, 0.27, 1, 0.21],
      ],
    },
  ];
  // The weapon is upright in the hand while the arm hangs.
  const g = h - 0.05;
  if (name === "lancero")
    T.push(
      {
        ink: "caña",
        path: [
          [-0.2, g - 0.75, 0, 0.016, 11],
          [-0.2, g + 1.1, 0, 0.014, 11],
        ],
      },
      {
        ink: "acero",
        path: [
          [-0.2, g + 1.1, 0, 0.025, 11],
          [-0.2, g + 1.3, 0, 0.004, 11],
        ],
      },
      {
        ink: "paño",
        ...tint,
        path: [
          [-0.2, g + 1.06, -0.02, 0.1, 11, 0.01],
          [-0.2, g + 0.94, -0.28, 0.05, 11, 0.01],
        ],
      },
    );
  if (name === "fusilero")
    T.push(
      {
        ink: "cuero",
        path: [
          [-0.2, g - 0.3, 0, 0.035, 11],
          [-0.2, g + 0.6, 0, 0.022, 11],
        ],
      },
      {
        ink: "acero",
        path: [
          [-0.2, g + 0.5, 0, 0.014, 11],
          [-0.2, g + 1.1, 0, 0.008, 11],
        ],
      },
    );
  if (rider)
    T.push({
      ink: "acero",
      path: [
        [-0.2, g, 0, 0.02, 11],
        [-0.2, g + 0.4, 0.03, 0.02, 11, 0.006],
        [-0.2, g + 0.8, -0.06, 0.004, 11],
      ],
    });
  if (name === "peon")
    T.push(
      {
        ink: "cuero",
        path: [
          [-0.2, g - 0.3, 0, 0.016, 11],
          [-0.2, g + 0.6, 0, 0.016, 11],
        ],
      },
      {
        ink: "acero",
        path: [
          [-0.2, g + 0.56, -0.02, 0.05, 11],
          [-0.2, g + 0.54, 0.2, 0.02, 11],
        ],
      },
    );
  /** All angles of a moment. Arms: [shoulder x, shoulder z, elbow]. */
  const still = {
    y: 0,
    x: 0,
    lean: 0,
    turn: 0,
    tip: 0,
    head: [0, 0],
    feet: [
      [0.03, 0],
      [-0.03, 0],
    ],
    left: [0.05, 0.1, -0.15],
    right: armed || name === "peon" ? [-0.2, -0.12, -0.9] : [0.05, -0.1, -0.15],
    arm: armed || name === "peon" ? 1.1 : 0,
  };
  const pose = (o) => {
    const p = { ...still, ...o },
      R = {};
    R.cadera = mul(qx(p.tip), qy(p.turn * -0.4));
    R.pecho = mul(qy(p.turn), qx(p.lean));
    R.cabeza = mul(qy(p.head[0]), qx(p.head[1] - p.lean * 0.7));
    [
      ["I", p.left, 1],
      ["D", p.right, 1],
    ].forEach(([s, a]) => {
      R["brazo." + s] = mul(qz(a[1]), qx(a[0]));
      R["codo." + s] = qx(a[2]);
    });
    if (rider)
      for (const [s, k] of [
        ["I", 1],
        ["D", -1],
      ]) {
        R["pierna." + s] = mul(qz(k * 0.55), qx(-1.1));
        R["rodilla." + s] = qx(1.15);
      }
    else
      p.feet.forEach(([z, y], n) => {
        const s = "ID"[n],
          [a, b] = leg(0.04 + y - (HIP - 0.02 + p.y), z, THIGH, SHIN, 1);
        R["pierna." + s] = p.fall ? qx(p.fall[0] * (n ? 1 : 0.6)) : qx(a);
        R["rodilla." + s] = p.fall ? qx(p.fall[1]) : qx(b);
      });
    R.arma = qx(p.arm);
    return { R, T: { cadera: [p.x, y0 + p.y, p.z ?? 0] } };
  };
  const cycle = (stride, stance, lift, swing, bob, lean) => (t) => {
    const p = t * TAU;
    return pose({
      y: rider ? bob * sin(p * 2) : -0.03 - bob * cos(p * 2),
      lean: lean + 0.02 * cos(p * 2),
      turn: 0.12 * sin(p),
      feet: [
        pace(t, stride, stance, lift),
        pace(t + 0.5, stride, stance, lift),
      ],
      left: [swing * cos(p), 0.1, -0.2 - swing * 0.8],
      ...(armed || name === "peon"
        ? { right: [-0.2 - swing * 0.2 * cos(p), -0.12, -0.9] }
        : { right: [-swing * cos(p), -0.1, -0.2 - swing * 0.8] }),
    });
  };
  const clips = {
    idle: [
      4,
      (t) => {
        const b = sin(t * TAU * 2),
          w = sin(t * TAU);
        return pose({
          y: -0.012 + 0.006 * b,
          x: 0.015 * w,
          lean: 0.015 * b,
          head: [
            0.5 * ease(sin(t * TAU) * 1.5) - 0.3 * ease(-sin(t * TAU) * 1.5),
            0.03 * b,
          ],
          left: [0.05 + 0.03 * b, 0.1, -0.15],
        });
      },
    ],
    walk: [1, cycle(1.12, 0.6, 0.09, 0.45, 0.018, 0.04), 1.12],
    run: [0.7, cycle(2.1, 0.36, 0.2, 0.8, 0.035, 0.2), 2.1],
  };
  const strike = (t, hit) =>
    t < hit * 0.6
      ? -ease(t / (hit * 0.6))
      : t < hit
        ? mix(-1, 1, ease((t - hit * 0.6) / (hit * 0.4)))
        : 1 - ease((t - hit) / 0.45);
  if (armed) {
    clips.attack = [
      0.9,
      (u) => {
        const k = strike(u * 0.9, 0.35);
        if (rider)
          return pose({
            lean: 0.1 + 0.2 * k,
            turn: -0.35 * k,
            right: [-1.6 - 1.1 * -k, -0.3, -0.4 + 0.3 * k],
            arm: 0.6 + k * 0.6,
          });
        return pose({
          y: -0.05,
          z: 0.1 * k,
          lean: 0.15 + 0.2 * k,
          turn: -0.5 + 0.5 * k,
          feet: [
            [0.2, 0],
            [-0.22, 0],
          ],
          right: [-0.5 - 0.6 * k, -0.1, -0.9 + 0.5 * k],
          left: [-1.1, -0.2, -0.5],
          arm: mix(1.4 + 1.5, 1.1 + 1.57, k * 0.5 + 0.5),
        });
      },
    ];
    clips.cheer = [
      1.6,
      (t) =>
        pose({
          y: 0.02 * Math.abs(sin(t * TAU * 2)),
          right: [
            -2.7 * sin(t * PI) ** 0.5 - 0.2,
            -0.2,
            -0.9 + 0.7 * sin(t * PI),
          ],
          head: [0, -0.2 * sin(t * PI)],
        }),
    ];
  }
  if (name === "fusilero") {
    const aim = {
      turn: -0.5,
      right: [-1.2, -0.4, -1.1],
      left: [-1.35, -0.3, -0.35],
      arm: 2.3 + 1.57,
      feet: [
        [0.18, 0],
        [-0.18, 0],
      ],
      y: -0.03,
    };
    clips.shoot = [
      0.6,
      (u) => {
        const t = u * 0.6,
          k =
            t < 0.1
              ? 0
              : (1 - ease((t - 0.13) / 0.35)) * ease((t - 0.1) / 0.03);
        return pose({ ...aim, lean: -0.12 * k, z: -0.04 * k });
      },
    ];
    clips.reload = [
      1.1,
      (t) =>
        pose({
          lean: 0.12,
          head: [0, 0.3],
          right: [-0.7 - 0.4 * sin(t * TAU * 3), -0.1, -1.2],
          left: [-0.5, -0.1, -0.9],
          arm: 1.9,
        }),
    ];
  }
  if (name === "peon")
    clips.work = [
      1.1,
      (t) => {
        const k =
          t < 0.55
            ? -ease(t / 0.55)
            : t < 0.7
              ? mix(-1, 1, (t - 0.55) / 0.15)
              : 1 - ease((t - 0.7) / 0.3);
        return pose({
          y: -0.05,
          lean: 0.25 + 0.3 * k,
          feet: [
            [0.18, 0],
            [-0.16, 0],
          ],
          right: [-1.6 + 0.9 * k, -0.05, -0.5],
          left: [-1.5 + 0.9 * k, -0.25, -0.5],
          arm: 1.9,
        });
      },
    ];
  if (armed || name === "peon") {
    clips.hurt = [
      0.35,
      (t) =>
        pose({
          lean: -0.3 * sin(t * PI),
          turn: 0.35 * sin(t * PI),
          y: -0.03 * sin(t * PI),
        }),
    ];
    clips.die = [
      1.2,
      (u) => {
        const t = u * 1.2,
          k = ease(t / 0.35),
          f = ease((t - 0.2) / 0.55) ** 1.4,
          low = rider ? -1.25 : -HIP + 0.16;
        return pose({
          y: mix(-0.1 * k, low, f),
          z: -0.35 * f,
          lean: -0.25 * k * (1 - f),
          tip: -1.45 * f,
          left: [0.4 * f, 0.1 + 1.1 * f, -0.3],
          right: [-0.2, -0.12 - 0.9 * f, -0.4],
          fall: rider
            ? null
            : [-0.5 * k * (1 - f * 0.6), 0.9 * k * (1 - f * 0.5)],
        });
      },
    ];
  }
  return { bones: B, tubes: T, clips };
}

// ---------------------------------------------------------------- animals
const BEAST = {
  caballo: {
    h: 0.98,
    len: 0.52,
    r: 0.25,
    neck: [0.42, 0.42],
    head: 0.36,
    leg: 0.045,
    wide: 0.13,
    stride: 1.7,
    run: 3.4,
    coat: 1,
    ink: "paño",
  },
  vaca: {
    h: 0.86,
    len: 0.52,
    r: 0.29,
    neck: [0.32, 0.1],
    head: 0.34,
    leg: 0.05,
    wide: 0.15,
    stride: 1.1,
    coat: 1,
    ink: "paño",
  },
  buey: {
    h: 0.9,
    len: 0.54,
    r: 0.31,
    neck: [0.32, 0.08],
    head: 0.34,
    leg: 0.055,
    wide: 0.16,
    stride: 1.2,
    coat: 1,
    ink: "paño",
  },
  oveja: {
    h: 0.4,
    len: 0.24,
    r: 0.2,
    neck: [0.18, 0.1],
    head: 0.17,
    leg: 0.028,
    wide: 0.08,
    stride: 0.6,
    ink: "lana",
  },
  perro: {
    h: 0.36,
    len: 0.2,
    r: 0.09,
    neck: [0.12, 0.13],
    head: 0.17,
    leg: 0.022,
    wide: 0.055,
    stride: 0.7,
    coat: 1,
    ink: "paño",
  },
};
function beast(name) {
  const o = BEAST[name],
    A = o.h * 0.5,
    C = o.h * 0.48;
  const B = [
    ["lomo", -1, [0, o.h, 0]],
    ["cuello", 0, [0, o.r * 0.4, o.len]],
    ["cabeza", 1, [0, o.neck[1], o.neck[0]]],
    ["cola", 0, [0, o.r * 0.6, -o.len * 1.35]],
  ];
  const feet = [
    ["DI", 1, 1],
    ["DD", -1, 1],
    ["TI", 1, -1],
    ["TD", -1, -1],
  ];
  for (const [s, x, z] of feet)
    B.push(
      ["pata." + s, 0, [x * o.wide, 0, z * o.len]],
      ["caña." + s, B.length, [0, -A, 0]],
    );
  B.push(["silla", 0, [0, o.r + 0.02, 0.06]]);
  const hide = { ink: o.ink, coat: o.coat ?? 0 },
    H = o.h,
    top = H + o.r * 0.4;
  const T = [
    {
      ...hide,
      path: [
        [0, H, -o.len * 1.35, o.r * 0.6, 0],
        [0, H + 0.02, -o.len, o.r * 0.95, 0],
        [0, H - 0.02, 0, o.r, 0],
        [0, H, o.len, o.r * 0.95, 0],
        [0, H + 0.05, o.len * 1.3, o.r * 0.6, 0],
      ],
    },
    {
      ...hide,
      path: [
        [0, top - 0.04, o.len * 0.9, o.r * 0.7, 0],
        [0, top, o.len, o.r * 0.62, 1],
        [0, top + o.neck[1], o.len + o.neck[0], o.r * 0.36, 1],
      ],
    },
    {
      ...hide,
      path: [
        [0, top + o.neck[1] + 0.03, o.len + o.neck[0] - 0.04, o.r * 0.38, 2],
        [
          0,
          top + o.neck[1] - o.head * 0.35,
          o.len + o.neck[0] + o.head * 0.8,
          o.r * 0.2,
          2,
        ],
      ],
    },
    {
      ink: "negro",
      path: [
        [0, H + o.r * 0.6, -o.len * 1.35, o.r * 0.14, 3],
        [0, H - o.r * 0.6, -o.len * 1.6, o.r * 0.2, 3],
        [0, H - o.r * 1.9, -o.len * 1.6, o.r * 0.06, 3],
      ],
    },
  ];
  feet.forEach(([, x, z], n) =>
    T.push(
      {
        ...hide,
        path: [
          [x * o.wide, H, z * o.len, o.leg * 2.2, 4 + n * 2],
          [x * o.wide, H - A, z * o.len, o.leg, 4 + n * 2],
        ],
      },
      {
        ...hide,
        path: [
          [x * o.wide, H - A, z * o.len, o.leg, 5 + n * 2],
          [x * o.wide, 0.08, z * o.len, o.leg * 0.8, 5 + n * 2],
        ],
      },
      {
        ink: "negro",
        path: [
          [x * o.wide, 0.08, z * o.len, o.leg, 5 + n * 2],
          [x * o.wide, 0, z * o.len, o.leg * 1.2, 5 + n * 2],
        ],
      },
    ),
  );
  if (name === "caballo")
    T.push({
      ink: "paño",
      team: 1,
      path: [
        [0, H + 0.01, -0.22, o.r + 0.02, 0],
        [0, H + 0.01, 0.28, o.r + 0.02, 0],
      ],
    });
  if (name === "buey" || name === "vaca")
    for (const s of [-1, 1])
      T.push({
        ink: "hilo",
        path: [
          [s * 0.06, top + o.neck[1] + 0.1, o.len + o.neck[0], 0.03, 2],
          [s * 0.3, top + o.neck[1] + 0.2, o.len + o.neck[0] + 0.05, 0.01, 2],
        ],
      });
  const pose = (p) => {
    const R = {
      lomo: mul(qz(p.roll ?? 0), qx(p.pitch ?? 0)),
      cuello: qx(p.neck ?? 0),
      cabeza: qx(p.head ?? 0),
      cola: mul(qz(p.tail ?? 0.06), qx(p.up ?? 0)),
    };
    feet.forEach(([s, , z], n) => {
      const [f, y] = p.feet?.[n] ?? [[0.03, -0.03, -0.04, 0.02][n] * H, 0];
      const [a, b] = p.fold
        ? [p.fold[0] * z, p.fold[1] * -z]
        : leg(
            y - H - (p.y ?? 0) + (H - A - C),
            f + sin(p.pitch ?? 0) * 0,
            A,
            C,
            z > 0 ? 1 : -1,
          );
      R["pata." + s] = qx(a);
      R["caña." + s] = qx(b);
    });
    return { R, T: { lomo: [0, H + (p.y ?? 0), 0] } };
  };
  const walk = (stride, stance, lift, beat, bob, pitch) => (t) => {
    const p = t * TAU;
    return pose({
      y: -0.03 * H - bob * cos(p * 2) * H,
      pitch: pitch * sin(p + 0.8),
      neck: 0.06 * sin(p * (pitch > 0.03 ? 1 : 2)),
      tail: 0.12 * sin(p),
      up: pitch * 8,
      feet: beat.map((b) => pace(t + b, stride, stance, lift * H)),
    });
  };
  const clips = {
    idle: [
      4,
      (t) =>
        pose({
          y: -0.004 * H * (1 + sin(t * TAU * 2)),
          neck: 0.1 + 0.08 * sin(t * TAU),
          head: 0.05 * sin(t * TAU * 2),
          tail: 0.3 * sin(t * TAU * 3) * ease(sin(t * TAU) * 2),
        }),
    ],
    walk: [
      1.1,
      walk(o.stride, 0.62, 0.14, [0, 0.5, 0.75, 0.25], 0.012, 0.015),
      o.stride,
    ],
  };
  if (o.run)
    clips.run = [
      0.62,
      walk(o.run, 0.3, 0.26, [0, 0.12, 0.5, 0.62], 0.03, 0.09),
      o.run,
    ];
  if (["caballo", "vaca", "oveja"].includes(name))
    clips.graze = [
      4,
      (t) =>
        pose({
          neck: 1.25 + 0.05 * sin(t * TAU * 2),
          head: -0.2 + 0.08 * sin(t * TAU * 6),
          tail: 0.3 * sin(t * TAU * 2),
        }),
    ];
  if (name === "vaca")
    clips.lie = [
      4,
      (t) =>
        pose({
          y: -0.56 * H + 0.004 * sin(t * TAU * 2),
          neck: 0.1 * sin(t * TAU),
          fold: [-1.3, -2.5],
        }),
    ];
  if (name === "caballo") {
    clips.hurt = [
      0.35,
      (t) => pose({ pitch: -0.12 * sin(t * PI), neck: -0.35 * sin(t * PI) }),
    ];
    clips.die = [
      1.4,
      (u) => {
        const t = u * 1.4,
          k = ease(t / 0.4),
          f = ease((t - 0.3) / 0.6) ** 1.3;
        return pose({
          y: mix(-0.25 * k * H, -H + o.r * 0.95, f),
          roll: 1.45 * f,
          pitch: 0.15 * k * (1 - f),
          neck: 0.5 * k + 0.4 * f,
          fold: [-0.6 * k, -1.2 * k + 0.6 * f],
        });
      },
    ];
  }
  return { bones: B, tubes: T, clips };
}
function bird(name) {
  const big = name === "nandu",
    k = big ? 1 : 0.23,
    H = 0.78 * k,
    stride = big ? 1.2 : 0.22;
  const B = [
    ["lomo", -1, [0, H, 0]],
    ["cuello", 0, [0, 0.1 * k, 0.28 * k]],
    ["pata.I", 0, [0.09 * k, 0, 0]],
    ["caña.I", 2, [0, -0.4 * k, 0]],
    ["pata.D", 0, [-0.09 * k, 0, 0]],
    ["caña.D", 4, [0, -0.38 * k, 0]],
  ];
  const T = [
    {
      ink: "paño",
      coat: 1,
      path: [
        [0, H, -0.42 * k, 0.1 * k, 0],
        [0, H + 0.06 * k, -0.1 * k, 0.25 * k, 0],
        [0, H + 0.05 * k, 0.28 * k, 0.12 * k, 0],
      ],
    },
    {
      ink: "paño",
      coat: 1,
      path: [
        [0, H + 0.1 * k, 0.26 * k, 0.09 * k, 1],
        [0, H + 0.4 * k, 0.4 * k, 0.05 * k, 1],
        [0, H + 0.62 * k, 0.42 * k, 0.05 * k, 1],
        [0, H + 0.6 * k, 0.56 * k, 0.015 * k, 1],
      ],
    },
  ];
  for (const [x, n] of [
    [0.09, 2],
    [-0.09, 4],
  ])
    T.push({
      ink: "caña",
      path: [
        [x * k, H, 0, 0.05 * k, n],
        [x * k, H - 0.39 * k, 0, 0.025 * k, n],
        [x * k, 0.02 * k, 0, 0.02 * k, n + 1],
        [x * k, 0.01 * k, 0.12 * k, 0.012 * k, n + 1],
      ],
    });
  const pose = (neck, feet, y = 0) => {
    const R = { cuello: qx(neck) };
    feet.forEach(([z, up], n) => {
      const [a, b] = leg(up - H - y + 0.01, z, 0.4 * k, 0.38 * k, -1);
      R["pata." + "ID"[n]] = qx(a);
      R["caña." + "ID"[n]] = qx(b);
    });
    return { R, T: { lomo: [0, H + y, 0] } };
  };
  const st = [
    [0.02 * k, 0],
    [-0.02 * k, 0],
  ];
  return {
    bones: B,
    tubes: T,
    clips: {
      idle: [3, (t) => pose(0.15 * sin(t * TAU), st)],
      walk: [
        0.8,
        (t) =>
          pose(
            0.12 * sin(t * TAU * 2),
            [
              pace(t, stride, 0.55, 0.14 * k),
              pace(t + 0.5, stride, 0.55, 0.14 * k),
            ],
            -0.02 * k,
          ),
        stride,
      ],
      graze: [2, (t) => pose(1.9 + 0.25 * sin(t * TAU * 3), st)],
    },
  };
}

export const NAMES = [
  "lancero",
  "fusilero",
  "peon",
  "jinete",
  "caudillo",
  "vecino",
  "paisano",
  "mujer",
  "cura",
  "caballo",
  "vaca",
  "buey",
  "oveja",
  "perro",
  "gallina",
  "nandu",
];
/** The bytes of a stand-in figure. */
export function figure(name) {
  const { bones, tubes, clips } = BEAST[name]
    ? beast(name)
    : name === "gallina" || name === "nandu"
      ? bird(name)
      : person(name);
  const parts = [],
    json = {
      asset: { version: "2.0", generator: "Caudillos, figuras de prueba" },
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
  [14, 6].forEach((sides, level) => {
    const m = mesh(tubes, sides),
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
    { mimeType: "image/png", bufferView: view(png(Object.values(INK))) },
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [folder, ...names] = process.argv.slice(2);
  if (!folder) throw new Error("Falta la carpeta de salida");
  mkdirSync(folder, { recursive: true });
  for (const name of names.length ? names : NAMES)
    writeFileSync(`${folder}/${name}.glb`, figure(name));
}
