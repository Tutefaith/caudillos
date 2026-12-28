// Gathers what browsers download. The game and the admin are built first, in
// their own folders.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
rmSync(at("public"), { recursive: true, force: true });
mkdirSync(at("public"), { recursive: true });
// The first thing anybody sees tells about the game, which is a step further.
cpSync(at("../juego/dist/portada"), at("public"), { recursive: true });
cpSync(at("../juego/dist/index.html"), at("public/jugar.html"));
cpSync(at("../admin/dist/index.html"), at("public/panel.html"));
cpSync(at("../juego/dist/assets"), at("public/assets"), { recursive: true });
// Their names, or the folder of the map, change with what they hold, so nobody
// downloads them twice.
writeFileSync(
  at("public/_headers"),
  ["/assets/*", "/caudillos/mapa/*"]
    .map(
      (at) => `${at}\n  Cache-Control: public, max-age=31536000, immutable\n`
    )
    .join("")
);
cpSync(at("../juego/public/caudillos"), at("public/caudillos"), {
  recursive: true,
});
for (const file of [
  "avisos.js",
  "favicon.ico",
  "manifest.webmanifest",
  "privacidad.html",
  "mapa.html",
  "robots.txt",
  "sitemap.xml",
]) {
  cpSync(at(`../juego/public/${file}`), at(`public/${file}`));
}
