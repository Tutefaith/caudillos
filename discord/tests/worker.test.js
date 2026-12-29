import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { MODEL } from "../bot/pensar.js";
import { stamp } from "../bot/ronda.js";

const TOKEN = "un-token";
const AI = `import { WorkerEntrypoint } from "cloudflare:workers";
export default class extends WorkerEntrypoint {
  run(model, input, options) {
    const texto = [model, input.messages.length, options.extraHeaders["x-session-affinity"]].join(" ");
    const content = JSON.stringify({ contestar: true, sabe: true, texto, pregunta: "" });
    return { choices: [{ message: { content } }], usage: { neurons: 40 } };
  }
}`;

/** The Worker as it is published, in front of a small Discord. */
async function published(t, vars) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const messages = [];
  const calls = [];
  const mf = new Miniflare({
    workers: [
      {
        name: "caudi-bot",
        modules: true,
        modulesRoot: root,
        scriptPath: `${root}bot/worker.js`,
        modulesRules: [
          { type: "ESModule", include: ["**/*.js"] },
          { type: "Text", include: ["**/*.md"] },
        ],
        compatibilityDate: "2025-09-02",
        compatibilityFlags: ["nodejs_compat"],
        bindings: { DISCORD_BOT_TOKEN: TOKEN, ...vars },
        durableObjects: {
          CAUDI_MEMORIA: { className: "Memoria", useSQLite: true },
        },
        serviceBindings: { AI: "ia" },
        async outboundService(request) {
          const { host, pathname, searchParams } = new URL(request.url);
          assert.equal(host, "discord.com");
          assert.equal(request.headers.get("Authorization"), `Bot ${TOKEN}`);
          calls.push(`${request.method} ${pathname.replace("/api/v10", "")}`);
          const last_message_id = messages.at(-1)?.id;
          if (pathname.endsWith("/@me")) return Response.json({ id: "900" });
          if (pathname.endsWith("/active"))
            return Response.json({ threads: [] });
          if (pathname.endsWith("/channels"))
            return Response.json([
              { id: "10", name: "general", type: 0, last_message_id },
            ]);
          if (request.method === "POST") {
            const body = await request.json();
            messages.push({
              ...body,
              id: String(BigInt(last_message_id) + 1n),
              author: { id: "900", bot: true },
            });
            return Response.json({});
          }
          const after = BigInt(searchParams.get("after") ?? 0);
          return Response.json(
            messages.filter((m) => BigInt(m.id) > after).reverse(),
          );
        },
      },
      {
        name: "ia",
        modules: true,
        script: AI,
        compatibilityDate: "2025-09-02",
      },
    ],
  });
  t.after(() => mf.dispose());
  const worker = await mf.getWorker("caudi-bot");
  return { calls, messages, minute: () => worker.scheduled() };
}

test("Apagado no mira ni dice nada, y así viene", async (t) => {
  const file = new URL("../bot/wrangler.jsonc", import.meta.url);
  assert.match(await readFile(file, "utf8"), /"CAUDI_PRENDIDO": ""/);
  const { calls, minute } = await published(t, { CAUDI_PRENDIDO: "" });
  assert.equal((await minute()).outcome, "ok");
  assert.deepEqual(calls, []);
});

test("Prendido contesta desde el Worker, y se acuerda", async (t) => {
  const { calls, messages, minute } = await published(t, {
    CAUDI_PRENDIDO: "si",
    CAUDI_MODELO: "uno que no existe",
  });
  assert.equal((await minute()).outcome, "ok");
  messages.push({
    id: stamp(Date.now()),
    type: 0,
    author: { id: "5" },
    content: "<@900> ¿hola?",
    mentions: [{ id: "900" }],
  });
  // Two at once: only one of them looks.
  await Promise.all([minute(), minute()]);
  await minute();
  assert.equal(messages.length, 2);
  assert.equal(messages[1].content, `${MODEL} 2 caudi-bot`);
  assert.equal(calls.filter((c) => c.startsWith("POST")).length, 1);
  assert.equal(calls.filter((c) => c.endsWith("/@me")).length, 1);
});
