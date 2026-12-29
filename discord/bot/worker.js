// Answers in Discord whoever names the bot. It has no address: it wakes up each
// minute, looks at what is new and goes back to sleep. It knows nothing of the
// game's data: only guia.md.
import { DurableObject } from "cloudflare:workers";
import { client } from "../cliente.js";
import guide from "./guia.md";
import { MODEL, MODELS } from "./pensar.js";
import { SCHEMA, round } from "./ronda.js";

const PATIENCE = 20_000;

export class Memoria extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(SCHEMA);
  }

  async round() {
    // One at a time: the next minute can come before this one is over.
    if (this.busy) return;
    this.busy = true;
    try {
      const { AI, CAUDI_MODELO: model, DISCORD_BOT_TOKEN: token } = this.env;
      const { storage } = this.ctx;
      const get = (url, init) =>
        fetch(url, { ...init, signal: AbortSignal.timeout(PATIENCE) });
      await round({
        sql: (query, ...values) => storage.sql.exec(query, ...values).toArray(),
        atomic: (work) => storage.transactionSync(work),
        ask: client(token, get, { patience: 0 }),
        // The same mark each time, so that the guide is not read anew.
        run: (name, input) =>
          AI.run(name, input, {
            extraHeaders: { "x-session-affinity": "caudi-bot" },
          }),
        guide,
        model: model in MODELS ? model : MODEL,
      });
    } finally {
      this.busy = false;
    }
  }
}

export default {
  async scheduled(_event, env) {
    if (env.CAUDI_PRENDIDO !== "si" || !env.DISCORD_BOT_TOKEN) return;
    await env.CAUDI_MEMORIA.getByName("caudi").round();
  },
};
