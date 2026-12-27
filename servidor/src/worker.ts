import type { ExecutionContext, Fetcher } from "@cloudflare/workers-types";
import { chat } from "./charla";
import { freeTowns, keepCopy } from "./copias";
import { accounts, type Bindings, ORIGIN } from "./cuentas";
import { sweep } from "./google";
import { forgetSamples } from "./metricas";

// biome-ignore lint/performance/noBarrelFile: Cloudflare finds these classes here.
export { Batalla } from "./batalla";
export { Charla } from "./charla";
export { Mundo } from "./mundo";
export { Sala } from "./sala";

type Site = Bindings & { ASSETS: Fetcher };

/** Where the pages were while the game lived in ataschz.me. */
const MOVED = new Map([
  ["/dominios", "/"],
  ["/dominios/panel", "/panel"],
]);

export default {
  fetch(request: Request, env: Site, ctx: ExecutionContext) {
    const { hostname, origin, pathname, search } = new URL(request.url);
    const place = MOVED.get(pathname);
    // Neither www nor plain http may talk to the server.
    if (place || (origin !== ORIGIN && hostname.endsWith("caudillos.xyz"))) {
      return Response.redirect(ORIGIN + (place ?? pathname) + search, 301);
    }
    if (pathname.startsWith("/api/dominios/")) {
      return accounts(request, env, ctx);
    }
    return env.ASSETS.fetch(request.url, { headers: [...request.headers] });
  },
  scheduled(_event: unknown, env: Site, ctx: ExecutionContext) {
    // The copy comes first, in case something is freed by mistake.
    ctx.waitUntil(keepCopy(env).then(() => freeTowns(env)));
    ctx.waitUntil(sweep(env.DOMINIOS_DB));
    ctx.waitUntil(forgetSamples(env.DOMINIOS_DB));
    ctx.waitUntil(chat(env, "limpiar", { now: Date.now() }));
  },
};
