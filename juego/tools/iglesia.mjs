// The pictures of the missions, put together with renders that the game already
// has: two cells of the icon sheet and the two views of their pages.
//   node tools/iglesia.mjs
// Run it again after tools/iconos.mjs, which starts the sheet from nothing.
import sharp from "sharp";
import { readFileSync } from "node:fs";
const read = (f) => JSON.parse(readFileSync(f));
const N = 176;
const sheets = {
  "public/caudillos/caserio.webp": read("art/pueblo.json").pueblo,
  "art/campo.webp": read("art/atlas.json").campo,
};
/** A render by its name, at a scale, with where its foot is. */
async function piece(name, scale = 1, flip = false) {
  const [file, table] = Object.entries(sheets).find(([, t]) => t[name]);
  const [, left, top, width, height, fx, fy] = table[name];
  const cut = await sharp(file)
    .extract({ left, top, width, height })
    .toBuffer();
  const w = Math.round(width * scale);
  let img = sharp(cut).resize(w);
  if (flip) img = img.flop();
  return {
    input: await img.png().toBuffer(),
    foot: [(flip ? width - fx : fx) * scale, fy * scale],
  };
}
/** Pieces over a ground, from the back to the front: name, x, y, scale. */
async function scene(base, list) {
  const layers = [];
  for (const [name, x, y, scale, flip] of list) {
    const { input, foot } = await piece(name, scale, flip);
    layers.push(await inside(base, input, x - foot[0], y - foot[1]));
  }
  return base.img.composite(layers.filter(Boolean));
}
/** Only what falls inside the picture: sharp takes nothing else. */
async function inside({ width, height }, input, x, y) {
  const { width: w, height: h } = await sharp(input).metadata();
  const [l, t] = [Math.round(x), Math.round(y)];
  const left = Math.max(0, -l),
    top = Math.max(0, -t),
    right = Math.min(w, width - l),
    bottom = Math.min(h, height - t);
  if (right <= left || bottom <= top) return;
  return {
    input: await sharp(input)
      .extract({ left, top, width: right - left, height: bottom - top })
      .toBuffer(),
    left: l + left,
    top: t + top,
  };
}

// Icons ---------------------------------------------------------------------
const blank = () => ({
  width: N,
  height: N,
  img: sharp({
    create: {
      width: N,
      height: N,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }),
});
const icons = [
  [33, [["capilla", 66, 130, 0.56]]],
  [
    34,
    [
      ["arbol1", 104, 96, 0.33],
      ["ruina", 80, 110, 0.6],
      ["bloques", 38, 138, 0.5],
      ["bloques", 124, 144, 0.44, true],
    ],
  ],
];
const cells = [];
for (const [n, list] of icons) {
  const at = { left: (n % 6) * N, top: Math.floor(n / 6) * N };
  const hole = {
    create: { width: N, height: N, channels: 4, background: "#000" },
  };
  cells.push({ input: hole, ...at, blend: "dest-out" });
  const input = await (await scene(blank(), list)).png().toBuffer();
  cells.push({ input, ...at });
}
const sheet = await sharp("art/iconos.webp").composite(cells).toBuffer();
// As in tools/iconos.mjs.
await sharp(sheet)
  .webp({ quality: 90, alphaQuality: 90, effort: 6 })
  .toFile("art/iconos.webp");

// Views ---------------------------------------------------------------------
const [W, H] = [960, 400];
/** Grass with a worn yard, darker towards the edges. */
async function ground(yard) {
  const tile = (n, size) =>
    sharp("art/suelo.webp")
      .extract({ left: n * 512 + 2, top: 2, width: 508, height: 508 })
      .resize(size, Math.round(size * 0.68), { fit: "fill" })
      .toBuffer();
  const cover = (input) =>
    sharp({ create: { width: W, height: H, channels: 3, background: "#777" } })
      .composite([{ input, tile: true }])
      .png()
      .toBuffer();
  const svg = (body) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="b"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="60"/><feGaussianBlur stdDeviation="13"/></filter><radialGradient id="g" cx=".5" cy=".5" r=".75"><stop offset=".45" stop-color="#1b1712" stop-opacity="0"/><stop offset="1" stop-color="#1b1712" stop-opacity=".62"/></radialGradient></defs>${body}</svg>`,
    );
  const worn = async (input, body) =>
    sharp(await cover(input))
      .ensureAlpha()
      .composite([{ input: svg(body), blend: "dest-in" }])
      .png()
      .toBuffer();
  const img = await sharp(await cover(await tile(0, 330)))
    .composite([
      {
        input: await worn(
          await tile(1, 330),
          `<g filter="url(#b)" fill="#fff" fill-opacity=".75"><ellipse cx="150" cy="90" rx="190" ry="60"/><ellipse cx="820" cy="300" rx="210" ry="80"/></g>`,
        ),
      },
      {
        input: await worn(
          await tile(2, 330),
          `<g filter="url(#b)" fill="#fff" fill-opacity=".9">${yard}</g>`,
        ),
      },
    ])
    .png()
    .toBuffer();
  const shade = svg(`<rect width="${W}" height="${H}" fill="url(#g)"/>`);
  return { width: W, height: H, img: sharp(img), shade };
}
async function view(file, yard, list) {
  const base = await ground(yard);
  const made = await (await scene(base, list)).png().toBuffer();
  await sharp(made)
    .composite([{ input: base.shade }])
    .modulate({ brightness: 0.96, saturation: 0.9 })
    .webp({ quality: 80, effort: 6 })
    .toFile(file);
}
await view(
  "art/pueblos/mision.webp",
  `<ellipse cx="420" cy="330" rx="250" ry="60"/><path d="M430 330L560 420 330 420z"/><ellipse cx="640" cy="215" rx="120" ry="34"/>`,
  [
    ["arbol2", 120, 150, 0.62],
    ["arbol6", 905, 120, 0.72, true],
    ["teja", 640, 190, 0.86],
    ["capilla", 398, 262, 0.98],
    ["huerta", 800, 270, 0.72],
    ["pozo", 560, 318, 0.6],
    ["cortadera1", 70, 330, 0.6],
    ["pasto1", 250, 370, 0.8],
    ["pasto2", 700, 372, 0.8],
    ["carreta", 185, 300, 0.62],
  ],
);
await view(
  "art/pueblos/ruinas.webp",
  `<ellipse cx="450" cy="230" rx="260" ry="70"/>`,
  [
    ["arbol1", 170, 170, 0.8],
    ["arbol3", 800, 170, 0.72],
    ["bloques", 300, 175, 0.9],
    ["bloques", 640, 180, 0.8, true],
    ["ruina", 455, 215, 1.35],
    ["bloques", 345, 285, 1.05, true],
    ["arbol5", 610, 300, 0.62],
    ["mata1", 250, 300, 0.7],
    ["mata2", 520, 322, 0.7],
    ["cortadera1", 730, 330, 0.75],
    ["pasto1", 420, 370, 0.9],
  ],
);
