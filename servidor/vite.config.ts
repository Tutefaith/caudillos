import { readFileSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

/** The main file of the game, whose name changes with every version. Every page
 * that is open says which one it has: see juego/src/version.js. */
const MAIN = /<script[^>]+src="\/assets\/([^"]+)\.js"/;
function page() {
  try {
    const html = readFileSync(
      new URL("public/jugar.html", import.meta.url),
      "utf8"
    );
    return MAIN.exec(html)?.[1] ?? "";
  } catch {
    // Without the game there is nothing to compare.
    return "";
  }
}

export default defineConfig({
  define: { __PAGE__: JSON.stringify(page()) },
  plugins: [cloudflare({ viteEnvironment: { name: "ssr" } })],
});
