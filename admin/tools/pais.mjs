// Draws the outline of the country for the map of the panel, from the same
// table of cells the game uses:  node admin/tools/pais.mjs
import { readFileSync, writeFileSync } from "node:fs";

const { instance } = await WebAssembly.instantiate(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const { rule } = instance.exports,
  STEP = 2,
  COLS = rule(23, 0, 0, 0, 0, 0),
  ROWS = rule(23, 1, 0, 0, 0, 0),
  // Up to here are the provinces where people found their towns.
  EMPIRE = 24;
const kind = (x, y) => {
  if (x < 0 || y < 0 || x * STEP >= COLS || y * STEP >= ROWS) return 0;
  return rule(13, x * STEP, y * STEP, 0, 0, 0) % 32;
};
/** The border of the cells that pass, with its corners cut. */
function outline(inside) {
  const next = new Map();
  const edge = (a, b) => next.set(a, [...(next.get(a) ?? []), b]);
  for (let y = 0; y * STEP < ROWS; y++)
    for (let x = 0; x * STEP < COLS; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) edge(`${x},${y}`, `${x + 1},${y}`);
      if (!inside(x + 1, y)) edge(`${x + 1},${y}`, `${x + 1},${y + 1}`);
      if (!inside(x, y + 1)) edge(`${x + 1},${y + 1}`, `${x},${y + 1}`);
      if (!inside(x - 1, y)) edge(`${x},${y + 1}`, `${x},${y}`);
    }
  let path = "";
  for (const start of next.keys()) {
    const loop = [];
    for (let at = start; next.get(at)?.length;) {
      loop.push(at.split(",").map((n) => n * STEP));
      at = next.get(at).pop();
    }
    // Specks of land say nothing at this size.
    if (loop.length < 12) continue;
    const turns = loop.filter((p, i) => {
      const [a, b] = [loop.at(i - 1), loop[(i + 1) % loop.length]];
      return a[0] - p[0] !== p[0] - b[0] || a[1] - p[1] !== p[1] - b[1];
    });
    turns.forEach((p, i) => {
      const [a, b] = [turns.at(i - 1), turns[(i + 1) % turns.length]],
        // Half a step before each corner and half a step after it.
        cut = (o) =>
          [0, 1].map((k) => p[k] + (Math.sign(o[k] - p[k]) * STEP) / 2);
      path += `${i ? "L" : "M"}${cut(a).join(" ")}Q${p.join(" ")} ${cut(b).join(" ")}`;
    });
    path += "Z";
  }
  return path;
}
const own = outline((x, y) => kind(x, y) > 0 && kind(x, y) < EMPIRE),
  rest = outline((x, y) => kind(x, y) >= EMPIRE);
writeFileSync(
  new URL("../src/pais.js", import.meta.url),
  `// Made by tools/pais.mjs from the table of cells of the game.
export const SIZE = [${COLS}, ${ROWS}];
/** Where towns are founded. */
export const PROVINCES =
  "${own}";
/** The Empire, the Chaco and the land beyond the frontier. */
export const BEYOND =
  "${rest}";
`,
);
