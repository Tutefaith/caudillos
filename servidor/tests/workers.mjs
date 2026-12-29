// The rooms as they are written, without their network: the engine as Workers hand
// it over and a world that only listens.
import { registerHooks } from "node:module";

const module = (source) => ({
  shortCircuit: true,
  url: `data:text/javascript,${encodeURIComponent(source)}`,
});
registerHooks({
  resolve(name, context, next) {
    if (name.endsWith(".wasm?url&inline")) {
      const path = new URL(name, context.parentURL).pathname;
      return module(
        `import {readFileSync} from "node:fs"; export default "data:application/wasm;base64,"+readFileSync(${JSON.stringify(path)}).toString("base64")`
      );
    }
    if (name.endsWith(".wasm")) {
      const path = new URL(name, context.parentURL).pathname;
      return module(
        `import {readFileSync} from "node:fs"; export default new WebAssembly.Module(readFileSync(${JSON.stringify(path)}))`
      );
    }
    if (name === "./mundo" || name === "./mundos") {
      return module(
        "export const world = async (_e, _w, body) => telling(body); export const realmAt = () => null"
      );
    }
    return name.startsWith("./") && context.parentURL.endsWith(".ts")
      ? next(`${name}.ts`, context)
      : next(name, context);
  },
});
