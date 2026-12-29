// Lays the icon of the palisade in the sheet of icons, after tools/establo.mjs:
//   node tools/zanja.mjs <renders directory>
import sharp from "sharp";
import { renameSync } from "node:fs";
const N = 176,
  CELL = 50,
  SHEET = "art/iconos.webp";
const { data, info } = await sharp(SHEET)
  .ensureAlpha()
  .composite([
    {
      input: `${process.argv[2]}/i/zanja.png`,
      left: (CELL % 6) * N,
      top: Math.floor(CELL / 6) * N,
      blend: "over",
    },
  ])
  .raw()
  .toBuffer({ resolveWithObject: true });
await sharp(data, { raw: info })
  .webp({ quality: 88, alphaQuality: 90, effort: 6 })
  .toFile("art/iconos.new.webp");
renameSync("art/iconos.new.webp", SHEET);
