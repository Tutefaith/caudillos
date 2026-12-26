import type { ExecutionContext, Fetcher } from "@cloudflare/workers-types";
import { accounts, type Bindings } from "./cuentas";

// biome-ignore lint/performance/noBarrelFile: Cloudflare finds these classes here.
export { Batalla } from "./batalla";
export { Charla } from "./charla";
export { Mundo } from "./mundo";
export { Sala } from "./sala";

type Site = Bindings & { ASSETS: Fetcher };

export default {
  fetch(request: Request, env: Site, ctx: ExecutionContext) {
    if (new URL(request.url).pathname.startsWith("/api/dominios/")) {
      return accounts(request, env, ctx);
    }
    return env.ASSETS.fetch(request.url, { headers: [...request.headers] });
  },
};
