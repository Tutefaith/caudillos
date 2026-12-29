import { clamp, random } from "./game.js";
// The woods of a battlefield, as they are seen. Where they are is a rule (see
// monte.blood). They must not be taken for the loose trees of the country, that
// change nothing: here the trees are thick and dark, over a floor in shadow,
// and they fade where they would hide somebody.
/** How far one sees among the trees. A test compares it with the rules. */
export const SCREEN = 5;
const GAP = 1.45; // between two trunks
const KINDS = [
  ["arbol5", "arbol4", "arbol5", "arbol4"],
  ["arbol2", "arbol4", "arbol6", "arbol2", "arbol5"],
  ["arbol5", "arbol6", "arbol4", "arbol5"],
  ["arbol4", "arbol2", "arbol6", "arbol4"],
];
/** How tall each one is drawn, so that a wood has an even top. */
const SIZE = { arbol2: 0.56, arbol4: 0.62, arbol5: 0.82, arbol6: 0.6 };

const deep = (woods, x, z) =>
  Math.max(-99, ...woods.map(([a, b, r]) => r - Math.hypot(x - a, z - b)));

/** Takes away the loose trees where there is a wood, and around it, so that its
 * edge is clear; and plants those of the wood. */
export function plantWoods(props, { map, woods }) {
  if (!woods.length) return props;
  const out = props.filter(
    (p) => p.flat || deep(woods, p.x, p.z) < (p.low ? 0.4 : -1.8),
  );
  const r = random(97 + map),
    trunks = [];
  for (const [a, b, wide] of woods)
    for (let n = 0; n < 420; n++) {
      const turn = r() * Math.PI * 2,
        far = Math.sqrt(r()) * wide,
        x = a + Math.cos(turn) * far,
        z = b + Math.sin(turn) * far,
        q = r(),
        inside = deep(woods, x, z);
      if (inside < 0.15) continue;
      if (trunks.some((p) => Math.hypot(p.x - x, p.z - z) < GAP)) continue;
      const name = KINDS[map][Math.floor(q * KINDS[map].length)];
      const tree = {
        name,
        x,
        z,
        scale: SIZE[name] * (0.88 + r() * 0.24) * (inside < 0.9 ? 0.86 : 1),
        flat: false,
        low: false,
        hidden: false,
        wood: 1,
      };
      trunks.push(tree);
      out.push(tree);
      // Undergrowth at its foot, so that no light goes through.
      if (r() < 0.5)
        out.push({
          ...tree,
          name: "mata" + (1 + Math.floor(r() * 3)),
          x: x + (r() - 0.5) * 1.1,
          z: z + 0.35 + r() * 0.3,
          scale: 0.6 + r() * 0.3,
        });
    }
  return out.sort((a, b) => a.z - b.z);
}

const COLS = 82,
  ROWS = 66,
  spot = (x, z) =>
    clamp(Math.floor(z + ROWS / 2), 0, ROWS - 1) * COLS +
    clamp(Math.floor(x + COLS / 2), 0, COLS - 1);
/** Fades the trees that stand before somebody one can see. */
export class Glade {
  constructor(props) {
    this.busy = new Uint8Array(COLS * ROWS);
    this.trees = props.filter((p) => p.wood);
    for (const p of this.trees) {
      // What the tree covers on the picture: a little to each side, and behind.
      p.hides = [];
      const back = p.name.startsWith("mata") ? 1 : 4;
      for (const side of [-1, 0, 1])
        for (let far = 0; far <= back; far++)
          p.hides.push(spot(p.x + side, p.z + 0.4 - far));
    }
  }
  /** `people` are the soldiers in the picture. */
  step(people, dt) {
    if (!this.trees.length) return;
    this.busy.fill(0);
    for (const { x, z, k } of people) if (k <= 4) this.busy[spot(x, z)] = 1;
    const pace = clamp(dt * 6, 0, 1);
    for (const p of this.trees) {
      const want = p.hides.some((n) => this.busy[n]) ? 0.3 : 1;
      p.wood += (want - p.wood) * pace;
    }
  }
}

/** The woods on the chart, over its colours. */
export function chartWoods(canvas, woods) {
  if (!woods.length) return canvas;
  const c = canvas.getContext("2d"),
    blob = (grow) => {
      c.beginPath();
      for (const [x, z, r] of woods) {
        c.moveTo(200 + x * 5 + r * 5 + grow, 160 + z * 5);
        c.arc(200 + x * 5, 160 + z * 5, r * 5 + grow, 0, Math.PI * 2);
      }
      c.fill();
    };
  c.fillStyle = "#1d2716";
  blob(1.5);
  c.fillStyle = "#38502a";
  blob(-1);
  // Crowns of trees, so that it is not taken for water.
  const r = random(5);
  for (const [x, z, wide] of woods)
    for (let n = 0; n < wide * 7; n++) {
      const turn = r() * Math.PI * 2,
        far = Math.sqrt(r()) * (wide * 5 - 3);
      c.fillStyle = n % 2 ? "#4d6b38" : "#29391e";
      c.beginPath();
      c.arc(
        200 + x * 5 + Math.cos(turn) * far,
        160 + z * 5 + Math.sin(turn) * far,
        2.2,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  return canvas;
}
