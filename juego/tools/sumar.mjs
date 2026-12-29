// Adds one building to the sheets of the towns and to the icons, without the
// renders of all the others: it goes where there is room left.
//   node tools/sumar.mjs <renders directory> <name> <cell of its icon>
// Run it once for each building: every run compresses the sheets again.
import sharp from "sharp";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [, , dir, name, cell] = process.argv,
  W = 4096,
  H = 2048,
  PAD = 4,
  N = 176,
  town = "public/caudillos/caserio.webp",
  cloth = "public/caudillos/ropas.webp",
  table = JSON.parse(readFileSync("art/pueblo.json"));
const bits = async (file) =>
  sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
// What it takes, without its empty border.
const { data, info } = await bits(`${dir}/w/${name}.png`),
  [ax, ay] = JSON.parse(readFileSync(`${dir}/w/${name}.json`));
let [l, t, r, b] = [info.width, info.height, -1, -1];
for (let y = 0; y < info.height; y++)
  for (let x = 0; x < info.width; x++)
    if (data[(y * info.width + x) * 4 + 3] > 9) {
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
const [w, h] = [r - l + 1, b - t + 1],
  own = { left: l, top: t, width: w, height: h };
if (table.pueblo[name]) throw new Error(`${name} ya está en la lámina`);
const free = (x, y) =>
  Object.values(table.pueblo).every(
    ([, a, c, sw, sh]) =>
      x + w + PAD <= a ||
      a + sw + PAD <= x ||
      y + h + PAD <= c ||
      c + sh + PAD <= y,
  );
let spot;
for (let y = PAD; !spot && y + h + PAD < H; y += 2)
  for (let x = PAD; !spot && x + w + PAD < W; x += 2)
    if (free(x, y)) spot = [x, y];
if (!spot) throw new Error("No queda lugar en la lámina");
const [x, y] = spot;
const add = async (file, input, left, top, options) => {
  const all = await sharp(file)
    .composite([{ input, left, top }])
    .toBuffer({ resolveWithObject: true });
  await sharp(all.data).webp(options).toFile(file);
};
await add(
  town,
  await sharp(`${dir}/w/${name}.png`).extract(own).png().toBuffer(),
  x,
  y,
  { quality: 80, alphaQuality: 80, effort: 6 },
);
// The cloth of the three sheets of the towns is in a single one, at half size.
if (existsSync(`${dir}/w/${name}_m.png`))
  await add(
    cloth,
    await sharp(`${dir}/w/${name}_m.png`)
      .extract(own)
      .flatten({ background: "#000" })
      .resize(Math.round(w / 2), Math.round(h / 2))
      .png()
      .toBuffer(),
    Math.round(x / 2),
    Math.round((y + 2 * H) / 2),
    { quality: 66, effort: 6 },
  );
table.pueblo[name] = [
  5,
  x,
  y,
  w,
  h,
  +(ax - l).toFixed(1),
  +(ay - t).toFixed(1),
];
writeFileSync("art/pueblo.json", JSON.stringify(table));
const at = [(cell % 6) * N, Math.floor(cell / 6) * N];
// The sheets of the icons get another row when the last one is full.
for (const [file, background, options] of [
  ["art/iconos.webp", "#0000", { quality: 90, alphaQuality: 90, effort: 6 }],
  ["art/iconos-divisa.webp", "#000", { quality: 84, effort: 6 }],
]) {
  const { height } = await sharp(file).metadata();
  if (at[1] < height) continue;
  const taller = await sharp(file)
    .extend({ bottom: at[1] + N - height, background })
    .toBuffer({ resolveWithObject: true });
  await sharp(taller.data).webp(options).toFile(file);
}
await add("art/iconos.webp", `${dir}/i/${name}.png`, ...at, {
  quality: 90,
  alphaQuality: 90,
  effort: 6,
});
await add(
  "art/iconos-divisa.webp",
  // Without cloth there is only black.
  existsSync(`${dir}/i/${name}_m.png`)
    ? await sharp(`${dir}/i/${name}_m.png`)
        .flatten({ background: "#000" })
        .png()
        .toBuffer()
    : await sharp({
        create: { width: N, height: N, channels: 3, background: "#000" },
      })
        .png()
        .toBuffer(),
  ...at,
  { quality: 84, effort: 6 },
);
console.log(name, table.pueblo[name]);
