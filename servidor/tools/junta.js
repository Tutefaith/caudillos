// Gathers what browsers download. The game and the admin are built first, in
// their own folders.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
rmSync(at("public"), { recursive: true, force: true });
mkdirSync(at("public"), { recursive: true });
cpSync(at("../juego/dist/index.html"), at("public/index.html"));
cpSync(at("../admin/dist/index.html"), at("public/panel.html"));
cpSync(at("../juego/public/caudillos"), at("public/caudillos"), {
  recursive: true,
});
for (const file of ["favicon.ico", "manifest.webmanifest", "privacidad.html"]) {
  cpSync(at(`../juego/public/${file}`), at(`public/${file}`));
}
