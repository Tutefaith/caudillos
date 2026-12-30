// Adds one building to the sheets of the towns and to the icons, without the
// renders of all the others: it goes where there is room left.
//   node tools/sumar.mjs <renders directory> <name> <cell of its icon>
//   node tools/sumar.mjs <renders directory> <name,name,…>
// The second way is for pieces without an icon. Better all of them together:
// every run compresses the sheets again.
//   node tools/sumar.mjs <renders directory> <name,name,…> campo
// The sheet of the houses is nearly full, and half of the one of the field is
// not used. Pieces of the works go there: the scale is the same.
import sharp from "sharp";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [, , dir, name, cell] = process.argv,
  W = 4096,
  H = 2048,
  PAD = 4,
  N = 176,
  field = cell === "campo",
  town = field ? "art/campo.webp" : "public/caudillos/caserio.webp",
  cloth = field ? "art/divisas.webp" : "public/caudillos/ropas.webp",
  file = field ? "art/atlas.json" : "art/pueblo.json",
  table = JSON.parse(readFileSync(file)),
  known = field ? table.campo : table.pueblo;
const bits = async (file) =>
  sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
/** The shade on the ground goes on, too faint to be seen, for as far as the
 * picture does. It dies away sooner, so that it does not take up room. */
function clear(data) {
  for (let i = 3; i < data.length; i += 4) {
    const u = Math.max(0, Math.min(1, (data[i] - 14) / 40));
    data[i] = Math.round(data[i] * u * u * (3 - 2 * u));
  }
}
/** Finds room for a piece and writes it down in the table. */
async function piece(name) {
  // What it takes, without its empty border.
  const { data, info } = await bits(`${dir}/w/${name}.png`),
    [ax, ay] = JSON.parse(readFileSync(`${dir}/w/${name}.json`));
  clear(data);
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
  if (known[name]) throw new Error(`${name} ya está en la lámina`);
  const free = (x, y) =>
    Object.values(known).every(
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
  known[name] = [
    field ? 2 : 5,
    x,
    y,
    w,
    h,
    +(ax - l).toFixed(1),
    +(ay - t).toFixed(1),
  ];
  return { name, own, x, y, w, h, raw: sharp(data, { raw: info }) };
}
/** Puts pictures on a sheet, all in one go. */
async function add(file, layers, options) {
  const all = await sharp(file)
    .composite(layers)
    .toBuffer({ resolveWithObject: true });
  await sharp(all.data).webp(options).toFile(file);
}
const list = [];
for (const one of name.split(",")) list.push(await piece(one));
await add(
  town,
  await Promise.all(
    list.map(async ({ own, raw, x, y }) => ({
      input: await raw.extract(own).png().toBuffer(),
      left: x,
      top: y,
    })),
  ),
  field
    ? { quality: 88, alphaQuality: 90, effort: 6 }
    : { quality: 80, alphaQuality: 80, effort: 6 },
);
// The cloth of the three sheets of the towns is in a single one, at half size.
const dyed = list.filter(({ name }) => existsSync(`${dir}/w/${name}_m.png`));
if (dyed.length)
  await add(
    cloth,
    await Promise.all(
      dyed.map(async ({ name, own, x, y, w, h }) => ({
        input: await sharp(`${dir}/w/${name}_m.png`)
          .extract(own)
          .flatten({ background: "#000" })
          .resize(Math.round(w / 2), Math.round(h / 2))
          .png()
          .toBuffer(),
        left: Math.round(x / 2),
        top: Math.round((y + 2 * H) / 2),
      })),
    ),
    // That of the field holds the soldiers too.
    { quality: field ? 90 : 66, effort: 6 },
  );
writeFileSync(file, JSON.stringify(table));
for (const { name } of list) console.log(name, known[name]);
if (cell === undefined || field) process.exit();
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
await add(
  "art/iconos.webp",
  [{ input: `${dir}/i/${name}.png`, left: at[0], top: at[1] }],
  { quality: 90, alphaQuality: 90, effort: 6 },
);
await add(
  "art/iconos-divisa.webp",
  // Without cloth there is only black.
  [
    {
      left: at[0],
      top: at[1],
      input: existsSync(`${dir}/i/${name}_m.png`)
        ? await sharp(`${dir}/i/${name}_m.png`)
            .flatten({ background: "#000" })
            .png()
            .toBuffer()
        : await sharp({
            create: { width: N, height: N, channels: 3, background: "#000" },
          })
            .png()
            .toBuffer(),
    },
  ],
  { quality: 84, effort: 6 },
);
