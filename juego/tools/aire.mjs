// Packs reeds, flowers, birds and smoke (see art/blender/aire.py) in one sheet.
//   node tools/aire.mjs <renders directory>/aire
import sharp from "sharp";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const dir = process.argv[2],
  W = 1024,
  H = 512,
  PAD = 3;
const list = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".png"))) {
  const name = file.slice(0, -4),
    smoke = name.startsWith("humo");
  const { data, info } = await sharp(`${dir}/${file}`)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let [l, t, r, b] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (smoke || data[(y * info.width + x) * 4 + 3] > 9) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
  const [ax, ay] = JSON.parse(readFileSync(`${dir}/${name}.json`));
  list.push({ name, data, stride: info.width, l, t, ax, ay });
  Object.assign(list.at(-1), { w: r - l + 1, h: b - t + 1 });
}
list.sort((a, b) => b.h - a.h || (a.name < b.name ? -1 : 1));
const sheet = Buffer.alloc(W * H * 4),
  aire = {};
let x = PAD,
  y = PAD,
  row = 0;
for (const s of list) {
  if (x + s.w + PAD > W) {
    x = PAD;
    y += row + PAD;
    row = 0;
  }
  if (y + s.h + PAD > H) throw Error("No entra " + s.name);
  for (let j = 0; j < s.h; j++) {
    const from = ((s.t + j) * s.stride + s.l) * 4;
    s.data.copy(sheet, ((y + j) * W + x) * 4, from, from + s.w * 4);
  }
  aire[s.name] = [6, x, y, s.w, s.h, s.ax - s.l, +(s.ay - s.t).toFixed(1)];
  x += s.w + PAD;
  row = Math.max(row, s.h);
}
await sharp(sheet, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: 82, alphaQuality: 85, effort: 6 })
  .toFile("art/aire.webp");
writeFileSync("art/aire.json", JSON.stringify({ size: [W, H], ppu: 60, aire }));
console.log(list.length, "sprites, down to", y + row);
