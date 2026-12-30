// Puts the portraits of art/blender/tropa.py on the sheets of icons, each in the
// cell it already had. The other cells keep their pixels.
//   node tools/tropa.mjs <renders directory>
import sharp from "sharp";
import { existsSync, renameSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2],
  N = 176,
  COLS = 6;
/** Cells of the sheet, in the order of src/icons.js. */
const CELL = { peon: 4, lancero: 5, fusilero: 6, jinete: 7, lanza: 32 };
const names = Object.keys(CELL).filter((n) =>
  existsSync(join(dir, n + ".png")),
);
if (!names.length) throw new Error("No hay retratos en " + dir);

async function lay(sheet, suffix, options) {
  const raw = await sharp(sheet).raw().toBuffer({ resolveWithObject: true }),
    { width, channels } = raw.info;
  for (const name of names) {
    const cell = sharp(join(dir, name + suffix)).resize(N, N);
    const from = await (
      channels === 4
        ? cell.ensureAlpha()
        : cell.flatten({ background: "#000" }).removeAlpha()
    )
      .raw()
      .toBuffer();
    const x = (CELL[name] % COLS) * N,
      y = Math.floor(CELL[name] / COLS) * N;
    for (let row = 0; row < N; row++)
      from.copy(
        raw.data,
        ((y + row) * width + x) * channels,
        row * N * channels,
        (row + 1) * N * channels,
      );
  }
  const fresh = sheet.replace(".webp", ".new.webp");
  await sharp(raw.data, { raw: raw.info }).webp(options).toFile(fresh);
  renameSync(fresh, sheet);
}
await lay("art/iconos.webp", ".png", {
  quality: 90,
  alphaQuality: 90,
  effort: 6,
});
await lay("art/iconos-divisa.webp", "_m.png", { quality: 88, effort: 6 });
console.log(names.join(", "));
