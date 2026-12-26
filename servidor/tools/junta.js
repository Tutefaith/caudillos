// Gathers what players download. The game is built first, in its own folder.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
rmSync(at("public"), { recursive: true, force: true });
mkdirSync(at("public"));
cpSync(at("../juego/dist/index.html"), at("public/dominios.html"));
cpSync(at("../juego/public/caudillos"), at("public/caudillos"), {
  recursive: true,
});
