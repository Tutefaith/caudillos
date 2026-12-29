// Lays the 176 px icon renders and their livery masks out as 6 x 8 sheets.
//   node tools/iconos.mjs <renders directory>
// Those after `techos` come from tools/iglesia.mjs and tools/establo.mjs, which go
// after this one.
import sharp from "sharp";
import { existsSync } from "node:fs";
const dir = process.argv[2] + "/i/",
  N = 176;
const names =
  "alimento madera oro piedra peon lancero fusilero jinete comandancia casa cuartel cuartel_b mangrullo granja frutales monte veta cantera galpon pulperia carreta cueros vaqueria posta chasqui puesto atalaya toldos chozas ogas rukas techos lanza mision ruinas herreria caballo mula yegua establo hospital pulperia2 fonda tahona2 saladero curtiembre plateria almacen".split(
    " ",
  );
const sheet = async (suffix, background, file, options) =>
  sharp({
    create: {
      width: N * 6,
      height: N * 8,
      channels: background ? 3 : 4,
      background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      names.flatMap((n, i) =>
        existsSync(dir + n + suffix)
          ? [
              {
                input: dir + n + suffix,
                left: (i % 6) * N,
                top: Math.floor(i / 6) * N,
              },
            ]
          : [],
      ),
    )
    .webp(options)
    .toFile(file);
await sheet(".png", null, "art/iconos.webp", {
  quality: 86,
  alphaQuality: 88,
  effort: 6,
});
await sheet("_m.png", "#000", "art/iconos-divisa.webp", {
  quality: 80,
  effort: 6,
});
