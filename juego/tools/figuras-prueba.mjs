// Stand-in figures that follow docs/figuras.md, made of simple tubes. They let
// the renderer be tried without the real models:
//   node tools/figuras-prueba.mjs <empty folder> [names…]
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { TAU, mul, pack, qx, qy, qz } from "./tubos.mjs";

const { sin, cos, PI, hypot, acos, atan2, max, min, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => ((t = max(0, min(1, t))), t * t * (3 - 2 * t));

// A strip of flat colours is the whole texture.
const INK = {
  paño: [184, 184, 184],
  piel: [176, 122, 88],
  hilo: [212, 204, 184],
  cuero: [92, 60, 38],
  negro: [44, 40, 38],
  acero: [190, 192, 196],
  caña: [170, 134, 84],
  lana: [214, 204, 184],
};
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
  if (name === "peon") {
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
    // The same blow, at the pace of the pick.
    clips.pick = [1.6, clips.work[1]];
    clips.chop = clips.pick;
    for (const saw of ["saw", "above", "below"])
      clips[saw] = [1.6, clips.work[1]];
  }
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
  const parts = BEAST[name]
    ? beast(name)
    : name === "gallina" || name === "nandu"
      ? bird(name)
      : person(name);
  return pack(name, { ...parts, paint: INK });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [folder, ...names] = process.argv.slice(2);
  if (!folder) throw new Error("Falta la carpeta de salida");
  mkdirSync(folder, { recursive: true });
  for (const name of names.length ? names : NAMES)
    writeFileSync(`${folder}/${name}.glb`, figure(name));
}
