// Puts new renders of buildings that are already in the sheets in their place:
// that is how the town was put straight. What each one had is cleared first.
//   node tools/girar.mjs <renders directory> <turn> <side>
// The turn, the side and SUELTO are the ones of the renders, for the chimney.
import sharp from "sharp";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const [, , dir] = process.argv,
  [W, H, PAD] = [4096, 2048, 4];
const bits = (file) =>
  sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const names = readdirSync(`${dir}/w`)
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));

async function sheet({ table, part, file, cloth, shift, paint, stains }) {
  const data = JSON.parse(readFileSync(table)),
    all = data[part],
    mine = names.filter((n) => all[n]),
    scale = data.ppu[2] / 60;
  const paper = await bits(file),
    dye = await sharp(cloth)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  const wipe = ({ data, info }, x, y, w, h) => {
    const n = info.channels;
    for (let j = Math.max(0, y); j < Math.min(info.height, y + h); j++)
      data.fill(
        0,
        (j * info.width + Math.max(0, x)) * n,
        (j * info.width + Math.min(info.width, x + w)) * n,
      );
  };
  const layers = new Map();
  for (const name of mine) {
    const [layer, x, y, w, h] = all[name];
    layers.set(name, layer);
    wipe(paper, x, y, w, h);
    wipe(
      dye,
      Math.floor(x / 2),
      Math.floor((y + shift * H) / 2),
      Math.ceil(w / 2),
      Math.ceil(h / 2),
    );
    delete all[name];
  }
  const cuts = [];
  for (const name of mine) {
    const { data: raw, info } = await bits(`${dir}/w/${name}.png`),
      [ax, ay] = JSON.parse(readFileSync(`${dir}/w/${name}.json`));
    // The shade dies away sooner than the picture, as in sumar.mjs.
    for (let i = 3; i < raw.length; i += 4) {
      const u = Math.max(0, Math.min(1, (raw[i] - 14) / 40));
      raw[i] = Math.round(raw[i] * u * u * (3 - 2 * u));
    }
    let [l, t, r, b] = [info.width, info.height, -1, -1];
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++)
        if (raw[(y * info.width + x) * 4 + 3] > 9) {
          [l, r] = [Math.min(l, x), Math.max(r, x)];
          [t, b] = [Math.min(t, y), Math.max(b, y)];
        }
    const own = { left: l, top: t, width: r - l + 1, height: b - t + 1 },
      [w, h] = [own.width, own.height].map((n) => Math.ceil(n * scale));
    cuts.push({ name, own, w, h, raw, info, at: [ax - l, ay - t] });
  }
  // The tallest first, each one in the first hole where it fits.
  cuts.sort((a, b) => b.h - a.h);
  const [over, stain] = [[], []];
  for (const c of cuts) {
    const { name, own, w, h } = c,
      taken = Object.values(all);
    let spot;
    for (let y = PAD; !spot && y + h + PAD < H; y += 2)
      for (let x = PAD; !spot && x + w + PAD < W; x += 2) {
        const hit = taken.find(
          ([, a, b, sw, sh]) =>
            x + w + PAD > a &&
            a + sw + PAD > x &&
            y + h + PAD > b &&
            b + sh + PAD > y,
        );
        if (!hit) spot = [x, y];
        else x = Math.max(x, 2 * Math.floor((hit[1] + hit[3] + PAD) / 2) - 2);
      }
    if (!spot) throw new Error(`No queda lugar para ${name} en ${file}`);
    const [x, y] = spot;
    all[name] = [
      ...[layers.get(name), x, y, w, h],
      ...c.at.map((v) => +(v * scale).toFixed(1)),
    ];
    over.push({
      input: await sharp(c.raw, { raw: c.info })
        .extract(own)
        .resize(w, h, { fit: "fill" })
        .png()
        .toBuffer(),
      left: x,
      top: y,
    });
    if (existsSync(`${dir}/w/${name}_m.png`))
      stain.push({
        input: await sharp(`${dir}/w/${name}_m.png`)
          .extract(own)
          .flatten({ background: "#000" })
          .resize(Math.round(w / 2), Math.round(h / 2), { fit: "fill" })
          .png()
          .toBuffer(),
        left: Math.round(x / 2),
        top: Math.round((y + shift * H) / 2),
      });
  }
  await sharp(paper.data, { raw: paper.info })
    .composite(over)
    .webp({ ...paint, effort: 6 })
    .toFile(file);
  await sharp(dye.data, { raw: dye.info })
    .composite(stain)
    .webp({ quality: stains, effort: 6 })
    .toFile(cloth);
  writeFileSync(table, JSON.stringify(data));
  console.log(file, mine.length, "piezas");
}
// With this quality the sheets weigh what they did.
await sheet({
  ...{ table: "art/atlas.json", part: "campo", shift: 2 },
  ...{ file: "art/campo.webp", cloth: "art/divisas.webp" },
  ...{ paint: { quality: 80, alphaQuality: 80 }, stains: 80 },
});
await sheet({
  ...{ table: "art/pueblo.json", part: "pueblo", shift: 2 },
  file: "public/caudillos/caserio.webp",
  cloth: "public/caudillos/ropas.webp",
  ...{ paint: { quality: 80, alphaQuality: 80 }, stains: 66 },
});
// Where the smoke of the comandancia comes from. It was written down for .3.
const [turn, side] = process.argv.slice(3).map(Number),
  atlas = JSON.parse(readFileSync("art/atlas.json")),
  [c, s] = [Math.cos(turn), Math.sin(turn)],
  y = 1.747 * s + 0.946 * c;
atlas.chimney = [1.747 * c - 0.946 * s + side * y, 2.85, -y].map(
  (v) => +v.toFixed(2),
);
writeFileSync("art/atlas.json", JSON.stringify(atlas));
