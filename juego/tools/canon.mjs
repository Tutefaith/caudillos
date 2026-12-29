// The field gun, with the pole that its mules pull:
//   node tools/canon.mjs            (writes the .glb of the game)
import { writeFileSync } from "node:fs";
import { TAU, pack, qx, qy } from "./tubos.mjs";

const { sin, cos, SQRT2 } = Math;
const PAINT = {
  tirante: [112, 84, 58],
  viejo: [84, 64, 48],
  bronce: [176, 122, 52],
  sombra: [30, 24, 18],
  hierro: [62, 60, 62],
};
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
// Bones: the ground it stands on, the whole gun, its wheels, the tube that
// jumps back, and the pole of the team, which goes away once it settles.
const BODY = 1,
  WHEELS = 2,
  TUBE = 3,
  SHAFT = 4;
const R = 0.6,
  SPOKES = 10,
  TILT = 0.07; // the tube looks a little up

function gun() {
  const T = [];
  for (const s of [-1, 1]) {
    const x = s * 0.5,
      rim = (a, r) => [x, R + r * cos(a), r * sin(a)],
      turns = 20;
    for (let k = 0; k < turns; k++) {
      const [a, b] = [(k / turns) * TAU, ((k + 1.03) / turns) * TAU];
      T.push(
        beam(
          "tirante",
          rim(a, R - 0.07),
          rim(b, R - 0.07),
          0.1,
          0.1,
          WHEELS,
          0.8,
        ),
        beam(
          "hierro",
          rim(a, R - 0.012),
          rim(b, R - 0.012),
          0.104,
          0.03,
          WHEELS,
          0.9,
        ),
      );
    }
    for (let k = 0; k < SPOKES; k++)
      T.push(
        pole(
          "tirante",
          rim((k / SPOKES) * TAU, 0.07),
          rim((k / SPOKES) * TAU, R - 0.09),
          [0.038, 0.03],
          WHEELS,
          5,
          0.8,
        ),
      );
    T.push(
      pole(
        "viejo",
        [x - 0.13, R, 0],
        [x + 0.13, R, 0],
        [0.09, 0.08],
        WHEELS,
        10,
        0.8,
      ),
      pole("hierro", [x - 0.16, R, 0], [x + 0.16, R, 0], 0.04, WHEELS, 7, 0.8),
      // Cheeks that hold the tube.
      beam(
        "tirante",
        [s * 0.17, R + 0.03, -0.42],
        [s * 0.17, R + 0.16, 0.3],
        0.08,
        0.26,
        BODY,
        0.8,
      ),
      beam(
        "hierro",
        [s * 0.215, R + 0.1, 0.02],
        [s * 0.215, R + 0.24, 0.05],
        0.02,
        0.1,
        BODY,
      ),
    );
  }
  T.push(
    beam("viejo", [-0.5, R, 0], [0.5, R, 0], 0.11, 0.11, BODY, 0.6),
    // The trail, down to the ground behind.
    beam(
      "tirante",
      [0, R + 0.03, -0.3],
      [0, 0.12, -1.62],
      0.2,
      0.17,
      BODY,
      0.75,
    ),
    beam("hierro", [0, 0.16, -1.5], [0, 0.07, -1.72], 0.22, 0.12, BODY, 0.75),
    pole("tirante", [0, 0.24, -1.45], [0, 0.5, -1.95], [0.026, 0.02], BODY, 5),
    // Bucket and rammer that travel with it.
    pole(
      "viejo",
      [-0.3, 0.32, -0.32],
      [-0.3, 0.52, -0.32],
      [0.08, 0.1],
      BODY,
      9,
      0.7,
    ),
    pole("tirante", [0.13, 0.5, -1.2], [0.27, 0.72, 0.5], 0.018, BODY, 5),
    pole("sombra", [0.26, 0.71, 0.42], [0.275, 0.73, 0.6], 0.045, BODY, 7),
  );
  // The tube: breech, two rings, a long taper and the swell of the muzzle.
  const at = (z) => [0, R + 0.27 + sin(TILT) * z, cos(TILT) * z];
  T.push(
    {
      ink: "bronce",
      sides: 14,
      ao: 1,
      path: [
        [-0.62, 0.03],
        [-0.57, 0.05],
        [-0.53, 0.03],
        [-0.5, 0.13],
        [-0.45, 0.145],
        [-0.42, 0.125],
        [-0.1, 0.12],
        [-0.09, 0.132],
        [-0.04, 0.132],
        [-0.03, 0.112],
        [0.3, 0.1],
        [0.31, 0.111],
        [0.35, 0.111],
        [0.36, 0.088],
        [0.84, 0.076],
        [0.92, 0.108],
        [0.98, 0.1],
      ].map(([z, r]) => [...at(z), r, TUBE]),
    },
    {
      ink: "sombra",
      sides: 10,
      path: [at(0.975), at(0.99)].map((p) => [...p, 0.058, TUBE]),
    },
    pole(
      "bronce",
      [-0.24, R + 0.27, 0.02],
      [0.24, R + 0.27, 0.02],
      0.045,
      TUBE,
      9,
    ),
  );
  // The pole of the team, from the end of the trail.
  T.push(
    pole("tirante", [0, 0.42, -1.5], [0, 0.72, -3.9], [0.045, 0.034], SHAFT, 6),
    beam("viejo", [-0.46, 0.55, -2.35], [0.46, 0.55, -2.35], 0.06, 0.06, SHAFT),
    beam("viejo", [-0.46, 0.72, -3.8], [0.46, 0.72, -3.8], 0.05, 0.05, SHAFT),
  );
  const still = { suelo: qy(0), pieza: qx(0), ruedas: qx(0), eje: qx(0) },
    // Under way the trail goes in front, lifted by the team.
    towed = { ...still, pieza: qy(TAU / 2) };
  const FAR = [0, -40, 0]; // out of sight, below the field
  return {
    bones: [
      ["suelo", -1, [0, 0, 0]],
      ["pieza", 0, [0, 0, 0]],
      ["ruedas", 1, [0, R, 0]],
      ["tubo", 1, [0, 0, 0]],
      ["eje", 1, [0, 0, 0]],
    ],
    tubes: T,
    clips: {
      idle: [
        1,
        () => ({
          R: still,
          T: { tubo: [0, 0, 0], pieza: [0, 0, 0], eje: FAR },
        }),
      ],
      // It jumps back and is rolled to its place again.
      shoot: [
        1.5,
        (t) => {
          const s = t * 1.5,
            back =
              s < 0.1
                ? 0
                : s < 0.22
                  ? (s - 0.1) / 0.12
                  : Math.max(0, 1 - (s - 0.22) / 1.2),
            kick = s < 0.1 ? 0 : Math.max(0, 1 - Math.abs(s - 0.17) / 0.12);
          return {
            R: {
              ...still,
              pieza: qx(-0.05 * kick),
              ruedas: qx((-0.5 * back) / R),
            },
            T: {
              tubo: [0, 0, -0.06 * kick],
              pieza: [0, 0, -0.5 * back],
              eje: FAR,
            },
          };
        },
      ],
      walk: [
        0.4,
        (t) => ({
          R: { ...towed, ruedas: qx((-t * TAU) / SPOKES) },
          T: { tubo: [0, 0, 0], pieza: [0, 0, 0], eje: [0, 0, 0] },
        }),
        (TAU * R) / SPOKES,
      ],
    },
  };
}
const file = new URL("../public/caudillos/figuras/canon.glb", import.meta.url);
const bytes = pack("canon", { ...gun(), paint: PAINT, grain: 0.4, sides: [8] });
writeFileSync(file, bytes);
console.log("canon", (bytes.length / 1024).toFixed(0) + " kB");
