import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
// The site gets files that browsers keep, each one named after what it holds.
// `--mode unico` puts all of it in a single page, to carry around.
export default defineConfig(({ mode }) => ({
  // When it was built, for the workshop panel.
  define: {
    __VERSION__: JSON.stringify(
      new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    ),
  },
  plugins: mode === "unico" ? [viteSingleFile()] : [],
  build: { target: "es2022" },
}));
