// Ground tiles: renders of art/blender/suelos.py, brought to the palette of
// the pampa and without the large blotches that would show the repetition.
//   node tools/suelo.mjs <renders directory>/suelo
import sharp from "sharp";
const dir = process.argv[2],
  N = 512;
const layers = [
  // name, mean colour, how much of its own colour it keeps, contrast
  ["pasto", [102, 105, 57], 0.6, 0.8],
  ["seco", [147, 131, 88], 0.6, 0.62],
  ["tierra", [141, 118, 90], 0.7, 1.05],
  ["roca", [140, 121, 98], 0.6, 0.9],
];
const out = [];
for (const [i, [name, target, chroma, contrast]] of layers.entries()) {
  const image = sharp(`${dir}/${name}.png`).removeAlpha().resize(N, N);
  const data = await image.raw().toBuffer();
  // What a blur keeps is the blotches. Three copies, so that it wraps around.
  const row = await sharp({
    create: { width: N * 3, height: N * 3, channels: 3, background: "#000" },
  })
    .composite(
      await Promise.all(
        Array.from({ length: 9 }, async (_, k) => ({
          input: await image.clone().png().toBuffer(),
          left: (k % 3) * N,
          top: Math.floor(k / 3) * N,
        })),
      ),
    )
    .png()
    .toBuffer();
  const soft = await sharp(row)
    .blur(42)
    .extract({ left: N, top: N, width: N, height: N })
    .removeAlpha()
    .raw()
    .toBuffer();
  const mean = [0, 1, 2].map((k) => {
    let s = 0;
    for (let j = k; j < data.length; j += 3) s += data[j];
    return s / (N * N);
  });
  for (let j = 0; j < data.length; j += 3) {
    const r = [0, 1, 2].map(
        (k) => data[j + k] / (mean[k] * 0.35 + soft[j + k] * 0.65),
      ),
      l = (r[0] + r[1] + r[2]) / 3;
    for (let k = 0; k < 3; k++)
      data[j + k] = Math.max(
        0,
        Math.min(
          255,
          target[k] * (1 + (l - 1) * contrast + (r[k] - l) * chroma),
        ),
      );
  }
  out.push({
    input: await sharp(data, { raw: { width: N, height: N, channels: 3 } })
      .png()
      .toBuffer(),
    left: i * N,
    top: 0,
  });
}
await sharp({
  create: { width: N * 4, height: N, channels: 3, background: "#000" },
})
  .composite(out)
  .webp({ quality: 78, effort: 6 })
  .toFile("art/suelo.webp");
