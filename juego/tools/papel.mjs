// La mesa y el papel del libro de historia, hechos con ruido:
//   node tools/papel.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ARTE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../art");
const ruido = (id, frecuencia, octavas, semilla, matriz) => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${frecuencia}" numOctaves="${octavas}" seed="${semilla}" stitchTiles="stitch"/>
    <feColorMatrix values="${matriz}"/>
  </filter>`;

// Tablones: veta larga, poros finos, y una junta oscura entre uno y otro.
const [W, H] = [1920, 1200];
const tablon = 300;
const junta = (y) =>
  `<rect y="${y - 2}" width="${W}" height="4" fill="#0b0603" opacity=".85"/><rect y="${y + 2}" width="${W}" height="1.5" fill="#a5754b" opacity=".22"/>`;
const mesa = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
  ${[0, 1, 2, 3].map((n) => ruido(`veta${n}`, "0.0016 0.055", 5, 11 + n * 7, "0 0 0 0 .07  0 0 0 0 .035  0 0 0 0 .015  1.9 1 0 0 -1.28")).join("")}
  ${ruido("poro", "0.006 0.5", 2, 5, "0 0 0 0 .05  0 0 0 0 .02  0 0 0 0 0  0 2.4 0 0 -1.15")}
  ${ruido("mancha", "0.0022 0.004", 3, 23, "0 0 0 0 .62  0 0 0 0 .38  0 0 0 0 .2  1.5 0 0 0 -.62")}
  </defs>
  ${[0, 1, 2, 3].map((n) => `<rect y="${n * tablon}" width="${W}" height="${tablon}" fill="${["#5a3720", "#4f2f1b", "#603b23", "#53321d"][n]}"/><rect y="${n * tablon}" width="${W}" height="${tablon}" filter="url(#veta${n})"/>`).join("")}
  <rect width="${W}" height="${H}" filter="url(#mancha)" opacity=".5"/>
  <rect width="${W}" height="${H}" filter="url(#poro)" opacity=".7"/>
  ${[1, 2, 3].map((n) => junta(n * tablon)).join("")}
</svg>`;

const L = 768;
const papel = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}"><defs>
  ${ruido("fibra", "0.035 0.05", 5, 3, "0 0 0 0 .55  0 0 0 0 .4  0 0 0 0 .2  .9 0 0 0 -.36")}
  ${ruido("nube", "0.0078125", 4, 9, "0 0 0 0 .66  0 0 0 0 .47  0 0 0 0 .22  1.3 0 0 0 -.56")}
  ${ruido("grano", "0.75", 2, 2, "0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .12  0 1 0 0 -.44")}
  </defs>
  <rect width="${L}" height="${L}" fill="#ecdfc4"/>
  <rect width="${L}" height="${L}" filter="url(#nube)" opacity=".2"/>
  <rect width="${L}" height="${L}" filter="url(#fibra)" opacity=".3"/>
  <rect width="${L}" height="${L}" filter="url(#grano)" opacity=".4"/>
</svg>`;

for (const [nombre, svg, calidad] of [
  ["libro-mesa", mesa, 52],
  ["libro-papel", papel, 45],
]) {
  const { size } = await sharp(Buffer.from(svg))
    .webp({ quality: calidad, effort: 6 })
    .toFile(path.join(ARTE, `${nombre}.webp`));
  console.log(nombre, `${Math.round(size / 1024)} KB`);
}
