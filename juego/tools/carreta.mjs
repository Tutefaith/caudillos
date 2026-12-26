// The ox cart of Tucumán and the wooden plough, without their animals:
//   node tools/carreta.mjs            (writes the two .glb of the game)
import { writeFileSync } from "node:fs";
import { TAU, pack, qx } from "./tubos.mjs";

const { sin, cos, PI, SQRT2 } = Math;
const PAINT = {
  tirante: [104, 76, 52],
  viejo: [82, 62, 46],
  tabla: [124, 96, 68],
  caña: [150, 120, 78],
  cuero: [128, 98, 66],
  hierro: [66, 64, 64],
};
/** A beam between two points, w by h. */
const beam = (ink, a, b, w, h = w, joint = 0, ao) => ({
  ink,
  flat: true,
  sides: 4,
  ao,
  path: [a, b].map((p) => [...p, w / SQRT2, joint, h / SQRT2]),
});
const pole = (ink, a, b, r, joint = 0, sides = 6, ao) => ({
  ink,
  sides,
  ao,
  path: [a, b].map((p, n) => [...p, Array.isArray(r) ? r[n] : r, joint]),
});

const R = 0.68, // wheels as tall as a man's chest
  SPOKES = 8;
function cart() {
  const T = [];
  for (const s of [-1, 1]) {
    const x = s * 0.56,
      rim = (a, r) => [x, R + r * cos(a), r * sin(a)];
    const turns = 16;
    // The rim is made of thick curved pieces, each a little uneven.
    for (let k = 0; k < turns; k++)
      T.push(
        beam(
          k % 2 ? "tirante" : "viejo",
          rim((k / turns) * TAU, R - 0.055),
          rim(((k + 1.02) / turns) * TAU, R - 0.055),
          0.1,
          0.085,
          1,
          0.8,
        ),
      );
    for (let k = 0; k < SPOKES; k++)
      T.push(
        pole(
          "tirante",
          rim((k / SPOKES) * TAU, 0.08),
          rim((k / SPOKES) * TAU, R - 0.08),
          [0.034, 0.026],
          1,
          5,
          0.8,
        ),
      );
    T.push({
      ink: "viejo",
      sides: 10,
      ao: 0.8,
      path: [
        [x - 0.13, R, 0, 0.085, 1],
        [x - 0.03, R, 0, 0.12, 1],
        [x + 0.03, R, 0, 0.12, 1],
        [x + 0.13, R, 0, 0.08, 1],
      ],
    });
  }
  T.push(pole("tirante", [-0.7, R, 0], [0.7, R, 0], 0.045, 1));
  // Bed, the long shaft and the yoke at its end.
  for (let k = 0; k < 6; k++)
    T.push(
      beam(
        k % 2 ? "tabla" : "tirante",
        [-0.36 + k * 0.144, 0.84, -1.05],
        [-0.36 + k * 0.144, 0.84, 1.05],
        0.135,
        0.05,
        0,
        0.85,
      ),
    );
  for (const z of [-0.9, 0, 0.9])
    T.push(
      beam("viejo", [-0.44, 0.79, z], [0.44, 0.79, z], 0.07, 0.07, 0, 0.6),
    );
  T.push(
    {
      ink: "tirante",
      sides: 7,
      path: [
        [0, 0.76, -0.6, 0.05, 0],
        [0, 0.78, 1.0, 0.05, 0],
        [0, 1.02, 2.2, 0.042, 0],
        [0, 1.2, 2.8, 0.036, 0],
      ],
    },
    {
      ink: "viejo",
      sides: 7,
      path: [
        [-0.72, 1.2, 2.72, 0.035, 0],
        [-0.4, 1.27, 2.72, 0.05, 0],
        [0, 1.22, 2.72, 0.045, 0],
        [0.4, 1.27, 2.72, 0.05, 0],
        [0.72, 1.2, 2.72, 0.035, 0],
      ],
    },
  );
  // Reed sides under a hide stretched over hoops.
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 13; k++) {
      const z = -1 + k * 0.154;
      T.push(
        pole(
          "caña",
          [s * 0.42, 0.84, z],
          [s * (0.44 + 0.01 * sin(k * 5)), 1.36, z],
          0.02,
          0,
          5,
          0.9,
        ),
      );
    }
    for (const y of [1.0, 1.32])
      T.push(
        pole("tirante", [s * 0.45, y, -1.05], [s * 0.45, y, 1.05], 0.022, 0, 5),
      );
    T.push({
      ink: "caña",
      ao: 0.75,
      sheet: [0, 1, 2, 3, 4].map((n) =>
        [0.86, 1.34].map((y) => [s * 0.415, y, -1 + n * 0.5, 0]),
      ),
    });
  }
  const arch = (z, n, r) => {
    const a = PI * (0.02 + 0.96 * (n / 12));
    return [
      -(0.46 + r) * cos(a),
      1.3 + (0.5 + r) * sin(a) - 0.014 * sin(z * 9 + n),
      z,
      0,
    ];
  };
  T.push({
    ink: "cuero",
    ao: 1,
    sheet: Array.from({ length: 9 }, (_, i) =>
      Array.from({ length: 13 }, (_, n) =>
        arch(-1.14 + i * 0.285, n, 0.012 * (i % 2)),
      ),
    ),
  });
  for (const z of [-1.12, 0, 1.12])
    T.push({
      ink: "caña",
      sides: 5,
      path: Array.from({ length: 13 }, (_, n) => [
        ...arch(z, n, 0.012).slice(0, 3),
        0.02,
        0,
      ]),
    });
  return {
    bones: [
      ["caja", -1, [0, 0, 0]],
      ["ruedas", -1, [0, R, 0]],
    ],
    tubes: T,
    // One spoke takes the place of the next: that is a whole cycle.
    clips: {
      walk: [
        0.4,
        (t) => ({ R: { ruedas: qx((t * TAU) / SPOKES), caja: qx(0) }, T: {} }),
        (TAU * R) / SPOKES,
      ],
    },
  };
}
function plough() {
  return {
    bones: [["timón", -1, [0, 0, 0]]],
    tubes: [
      {
        ink: "tirante",
        sides: 7,
        path: [
          [0, 0.34, -0.1, 0.045, 0],
          [0, 0.7, 1.2, 0.042, 0],
          [0, 1.2, 2.5, 0.034, 0],
        ],
      },
      {
        ink: "viejo",
        sides: 7,
        path: [
          [-0.72, 1.2, 2.42, 0.035, 0],
          [-0.4, 1.27, 2.42, 0.05, 0],
          [0, 1.22, 2.42, 0.045, 0],
          [0.4, 1.27, 2.42, 0.05, 0],
          [0.72, 1.2, 2.42, 0.035, 0],
        ],
      },
      {
        ink: "viejo",
        sides: 7,
        path: [
          [0, 0.02, 0.32, 0.03, 0],
          [0, 0.08, 0, 0.055, 0],
          [0, 0.45, -0.32, 0.036, 0],
          [0, 0.96, -0.62, 0.028, 0],
        ],
      },
      pole("tirante", [-0.13, 0.95, -0.6], [0.13, 0.95, -0.6], 0.02),
      beam("hierro", [0, 0, 0.36], [0, 0.09, 0], 0.15, 0.03),
    ],
    clips: {
      walk: [
        0.8,
        (t) => ({ R: { timón: qx(0.012 * sin(t * TAU)) }, T: {} }),
        1.2,
      ],
    },
  };
}
for (const [name, parts] of [
  ["carreta", cart()],
  ["arado", plough()],
]) {
  const file = new URL(
    `../public/caudillos/figuras/${name}.glb`,
    import.meta.url,
  );
  const bytes = pack(name, { ...parts, paint: PAINT, grain: 0.42, sides: [8] });
  writeFileSync(file, bytes);
  console.log(name, (bytes.length / 1024).toFixed(0) + " kB");
}
