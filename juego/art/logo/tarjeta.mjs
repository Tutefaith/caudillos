// Draws the card that is shown with the links of the game, with the gallop of
// the real figures: node tarjeta.mjs <out.html>, then a 1200×630 capture.
// With `node tarjeta.mjs --galope` it draws instead the pictures of the gallop,
// one under another, for the first screen of the landing.
import { writeFileSync } from "node:fs";
import { load, pose, skin, turn } from "../figuras/raster.mjs";

const here = new URL(".", import.meta.url);
const figures = new URL("../../public/caudillos/figuras/", here).pathname;
const [horse, rider] = await Promise.all(
  ["caballo", "jinete"].map((n) => load(`${figures}${n}.glb`)),
);
const node = (g, name) => g.doc.nodes.findIndex((n) => n.name === name);
const INK = "#17110d";
const RED = "#b5321f";

/** One horseman from the side, as a single shape. */
function horseman(at, x, ground, size) {
  const H = pose(horse, "run", at * horse.clips.run.duration);
  const J = pose(rider, "run", at * rider.clips.run.duration);
  const seat = H[node(horse, "silla")].p;
  const shape = (g, W, by) => {
    const mesh = g.meshes[0];
    const { P } = skin(g, mesh, W);
    const p = (i) => [
      x + (P[i * 3 + 2] + by[2]) * size,
      ground - (P[i * 3 + 1] + by[1]) * size,
    ];
    // The sabre would be lost behind the lance.
    const sabre = g.joints.indexOf(node(g, "arma"));
    let d = "";
    for (let i = 0; i < mesh.idx.length; i += 3) {
      if (sabre >= 0 && mesh.JOINTS_0[mesh.idx[i] * 4] === sabre) continue;
      const [a, b, c] = [0, 1, 2].map((k) => p(mesh.idx[i + k]));
      // All turn the same way, or the near side would undo the far one.
      const flip =
        (b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0]);
      const at = (q) => q.map((n) => n.toFixed(1)).join(" ");
      d += `M${at(a)}L${at(flip ? c : b)}L${at(flip ? b : c)}Z`;
    }
    return d;
  };
  const hand = J[node(rider, "handR")].p;
  const hx = x + (hand[2] + seat[2]) * size;
  const hy = ground - (hand[1] + seat[1]) * size;
  // The lance leans forward, with a red pennant that streams behind.
  const a = -1.22;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const on = (k) => [hx + c * k * size, hy + s * k * size];
  const [b0, b1, t0, t1] = [on(-0.9), on(1.75), on(1.7), on(1.38)];
  const tip = on(2.02);
  const w = 0.6 * size;
  return `<path d="M${t0}q${-w * 0.35} ${-w * 0.12} ${-w * 0.65} ${w * 0.06}t${-w * 0.55} ${w * 0.02}l${w * 0.3} ${w * 0.2}l${-w * 0.36} ${w * 0.24}q${w * 0.5} ${-w * 0.1} ${w * 0.7} ${-w * 0.02}L${t1}Z" fill="${RED}"/>
<path d="M${b0}L${b1}" stroke="${INK}" stroke-width="${0.045 * size}"/>
<path d="M${b1}l${0.05 * size} ${-0.08 * size}L${tip}L${b1[0] - 0.05 * size} ${b1[1] - 0.12 * size}Z" fill="${INK}" stroke="${INK}"/>
<path d="${shape(horse, H, [0, 0, 0])}${shape(rider, J, seat)}" fill="${INK}" stroke="${INK}" stroke-width=".7"/>`;
}

const riders = [
  [0.1, 730, 540, 65],
  [0.62, 915, 543, 72],
  [0.32, 1106, 535, 66],
];
if (process.argv[2] === "--galope") {
  const { default: sharp } = await import("sharp");
  const [many, x, y, w, h, zoom] = [8, 636, 292, 556, 268, 1.45];
  const pictures = Array.from(
    { length: many },
    (_, i) =>
      `<svg y="${i * h}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${riders
        .map(([at, ...rest]) => horseman((at + i / many) % 1, ...rest))
        .join("")}</svg>`,
  );
  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w * zoom}" height="${h * many * zoom}" viewBox="0 0 ${w} ${h * many}">${pictures.join("")}</svg>`,
    ),
    { unlimited: true },
  )
    .webp({ quality: 60, alphaQuality: 70, effort: 6 })
    .toFile(new URL("../../portada/img/galope.webp", here).pathname);
  process.exit();
}
const font = new URL(
  "../../node_modules/@fontsource/unna/files/unna-latin-700-normal.woff2",
  here,
);
writeFileSync(
  process.argv[2],
  `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:U;src:url(${font})}
body{margin:0;width:1200px;height:630px;background:#d8a24a;position:relative;overflow:hidden;color:${INK}}
img,svg{position:absolute;left:0;top:0}
h1{position:absolute;left:664px;top:52px;margin:0;font:700 122px/1 U}
p{position:absolute;left:670px;top:180px;margin:0;font:700 33px/1.25 U}
</style>
<svg width="1200" height="630" viewBox="0 0 1200 630">
<circle cx="925" cy="455" r="172" fill="#f5e8ca"/>
<path d="M600 640V556H630Q720 524 830 541T1020 535T1200 543V640Z" fill="${INK}"/>
${riders.map((r) => horseman(...r)).join("\n")}
</svg>
<img src="${new URL("caudillos.png", here)}" height="630">
<h1>Caudillos</h1><p>Estrategia online en las<br>guerras civiles argentinas</p>`,
);
