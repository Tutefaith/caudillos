// The icons of the establo: a horse, a mule, a mare with her foal and the pen.
// They are drawn from the models of the game with the renderer that checks them,
// so nothing else is needed.
//   node tools/establo.mjs
// Run it again after tools/iconos.mjs, which starts the sheet from nothing.
import sharp from "sharp";
import { readFileSync, renameSync } from "node:fs";
import { draw, load, pose, skin } from "../art/figuras/raster.mjs";
const N = 176,
  ROWS = 7,
  SHEET = "art/iconos.webp";
/** Cells of the sheet, in the order of src/icons.js. */
const CELL = { caballo: 36, mula: 37, yegua: 38, establo: 39 };

const horse = await load("public/caudillos/figuras/caballo.glb"),
  bone = (i) => horse.doc.nodes[horse.joints[i]].name;
const TACK = 2555;
/** The model, without its saddle or with ears that are longer than a horse's. */
function shape({ bare = false, ears = 1 } = {}) {
  const from = horse.meshes[0],
    mesh = { ...from, POSITION: from.POSITION.slice() },
    of = (v) => bone(from.JOINTS_0[v * 4]);
  if (bare) {
    // Blankets, girth and reins come after the animal and its hair.
    mesh.idx = from.idx.filter((_, i) => from.idx[i - (i % 3)] < TACK);
  }
  if (ears > 1)
    for (const side of ["oreja_i", "oreja_d"]) {
      const all = [];
      for (let v = 0; v < from.POSITION.length / 3; v++)
        if (of(v) === side) all.push(v);
      const root = all.reduce((a, b) =>
        from.POSITION[b * 3 + 1] < from.POSITION[a * 3 + 1] ? b : a,
      );
      for (const v of all)
        for (let k = 0; k < 3; k++) {
          const o = from.POSITION[root * 3 + k];
          mesh.POSITION[v * 3 + k] =
            o + (from.POSITION[v * 3 + k] - o) * (k ? ears : 1.25);
        }
    }
  return mesh;
}
const hex = (h) =>
  [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
/** An animal: its mesh, colour, side it looks to, place and size. */
function animal({ mesh, coat, turn, at = [0, 0, 0], size = 1, clip = "idle" }) {
  const { P, Q } = skin(
    horse,
    mesh,
    pose(horse, clip, 0.4),
    (turn * Math.PI) / 180,
  );
  for (let i = 0; i < P.length; i++) P[i] = P[i] * size + at[i % 3];
  return { g: horse, mesh, P, Q, tint: hex("7a3b22"), coat: hex(coat) };
}
/** How the ground alone looks, with the animal far out of the picture. */
const empty = draw(
  [animal({ mesh: horse.meshes[1], coat: "ffffff", turn: 0, at: [40, 0, 0] })],
  { w: N, h: N, ss: 4, scale: 78, ground: [0.5, 0.5, 0.5], floor: false },
);
/** Draws some of them with nothing behind but their shadow. */
function cut(items, o) {
  const view = { w: N, h: N, ss: 4, ...o },
    shot = (ground, floor) =>
      draw(items, { ...view, ground: [ground, ground, ground], floor }),
    [dark, light, shade] = [shot(0, false), shot(0.5, false), shot(0.5, true)],
    out = Buffer.alloc(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const solid = Math.max(
        0,
        Math.min(1, 1 - (light[i * 3] - dark[i * 3]) / empty[i * 3]),
      ),
      shadow =
        (1 - solid) * Math.max(0, 1 - shade[i * 3] / Math.max(1, light[i * 3]));
    const all = solid + shadow * 0.75 * (1 - solid);
    for (let k = 0; k < 3; k++)
      out[i * 4 + k] = all ? Math.min(255, dark[i * 3 + k] / all) : 0;
    out[i * 4 + 3] = Math.round(all * 255);
  }
  return sharp(out, { raw: { width: N, height: N, channels: 4 } })
    .png()
    .toBuffer();
}
const free = shape({ bare: true }),
  mule = shape({ ears: 2 });
const icons = {
  caballo: await cut([animal({ mesh: free, coat: "b06a3a", turn: 48 })], {
    scale: 78,
    cx: 0.05,
    cy: 0.62,
  }),
  mula: await cut(
    [animal({ mesh: mule, coat: "54433a", turn: 48, size: 0.95 })],
    {
      scale: 78,
      cx: 0.05,
      cy: 0.62,
    },
  ),
  yegua: await cut(
    [
      animal({ mesh: free, coat: "e6d3b4", turn: 312, at: [0.25, 0, -0.15] }),
      animal({
        mesh: free,
        coat: "a8663c",
        turn: 300,
        at: [-0.35, 0, 0.85],
        size: 0.55,
      }),
    ],
    { scale: 68, cx: -0.05, cy: 0.35 },
  ),
};
// The pen, with the renders of the town.
const { pueblo } = JSON.parse(readFileSync("art/pueblo.json"));
async function piece(name, x, y, scale) {
  const [, left, top, width, height, fx, fy] = pueblo[name];
  const input = await sharp("public/caudillos/caserio.webp")
    .extract({ left, top, width, height })
    .resize(Math.round(width * scale))
    .png()
    .toBuffer();
  return {
    input,
    left: Math.round(N / 2 + x - fx * scale),
    top: Math.round(N / 2 + y - fy * scale),
  };
}
const beast = async (input, x, y, size) => ({
  input: await sharp(input).resize(size).png().toBuffer(),
  left: N / 2 + x,
  top: N / 2 + y,
});
// Twice as big, as the renders have room around them, and then cut.
const pen = await sharp({
  create: {
    width: N * 2,
    height: N * 2,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([
    await piece("corral_a", 88, 104, 0.42),
    await beast(icons.yegua, 34, 32, 84),
    await beast(icons.caballo, 74, 50, 84),
    await piece("corral_b", 88, 104, 0.42),
  ])
  .png()
  .toBuffer();
icons.establo = await sharp(pen)
  .extract({ left: N / 2, top: N / 2, width: N, height: N })
  .png()
  .toBuffer();

const base = await sharp(SHEET)
  .extract({ left: 0, top: 0, width: N * 6, height: N * 6 })
  .toBuffer();
await sharp({
  create: {
    width: N * 6,
    height: N * ROWS,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  },
})
  .composite([
    { input: base, left: 0, top: 0 },
    ...Object.entries(CELL).map(([name, n]) => ({
      input: icons[name],
      left: (n % 6) * N,
      top: Math.floor(n / 6) * N,
    })),
  ])
  .webp({ quality: 90, alphaQuality: 90, effort: 6 })
  .toFile("art/iconos.new.webp");
renameSync("art/iconos.new.webp", SHEET);
// Nobody dyes these, but both sheets have to be the same size.
const mask = await sharp("art/iconos-divisa.webp")
  .extract({ left: 0, top: 0, width: N * 6, height: N * 6 })
  .toBuffer();
await sharp({
  create: { width: N * 6, height: N * ROWS, channels: 3, background: "#000" },
})
  .composite([{ input: mask, left: 0, top: 0 }])
  .webp({ quality: 90, effort: 6 })
  .toFile("art/divisa.new.webp");
renameSync("art/divisa.new.webp", "art/iconos-divisa.webp");
