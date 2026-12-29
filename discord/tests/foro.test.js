import assert from "node:assert/strict";
import test from "node:test";
import { print, read, reply } from "../foro.js";

const said = (id, name, content, minute, more = {}) => ({
  author: { id, username: name, ...more },
  content,
  timestamp: `2026-12-29T10:${minute}:00.000Z`,
});
/** A server with two forums, a thread in another channel and some messages. */
function discord() {
  const messages = {
    10: [said("5", "ana", "Falla el mercado", "01")],
    11: [
      said("5", "ana", "Más zoom", "02"),
      said("9", "caudi", "Ya está", "03", { bot: true }),
    ],
    12: [
      said("6", "blas", "Otra idea", "04"),
      said("1", "dueño", "La vemos", "05"),
    ],
    13: [said("5", "ana", "Hola", "06")],
  };
  const threads = [
    { id: "10", name: "Mercado", parent_id: "2" },
    { id: "11", name: "Zoom", parent_id: "3" },
    { id: "12", name: "Idea", parent_id: "3" },
    { id: "13", name: "Charla", parent_id: "4" },
  ];
  const posted = [];
  const ask = async (method, path, body) => {
    if (path.endsWith("/threads/active")) return { threads };
    if (/^\/guilds\/\d+$/.test(path)) return { owner_id: "1" };
    if (path.startsWith("/guilds"))
      return [
        { id: "2", name: "errores", type: 15 },
        { id: "3", name: "ideas", type: 15 },
        { id: "4", name: "general", type: 0 },
      ];
    const [, , id, list] = path.split("?")[0].split("/");
    if (!list) return threads.find((t) => t.id === id);
    if (method === "POST") {
      posted.push([id, body]);
      messages[id].push(said("9", "caudi", body.content, "30", { bot: true }));
      return {};
    }
    const newest = [...messages[id]].reverse();
    return path.endsWith("limit=1") ? newest.slice(0, 1) : newest;
  };
  return { ask, posted };
}

test("Solo espera quien habló último y no es del equipo", async () => {
  const { ask } = discord();
  const waiting = await read(ask);
  assert.deepEqual(
    waiting.map((t) => [t.id, t.forum]),
    [["10", "errores"]],
  );
  assert.match(print(waiting), /#errores: Mercado\nhilo 10\n.+ana: Falla/);
  const all = await read(ask, { all: true });
  assert.deepEqual(
    all.map((t) => t.id),
    ["12", "11", "10"],
  );
  assert.deepEqual(
    all[1].said.map((m) => m.text),
    ["Más zoom", "Ya está"],
  );
  assert.equal(print([]), "Nadie espera respuesta.");
});

test("Contesta una sola vez, solo en los foros y sin nombrar a nadie", async () => {
  const { ask, posted } = discord();
  assert.equal(await reply(ask, "10", "Arreglado, @everyone\n"), true);
  assert.equal(await reply(ask, "10", "Arreglado, @everyone"), false);
  assert.deepEqual(posted, [
    [
      "10",
      { content: "Arreglado, @everyone", allowed_mentions: { parse: [] } },
    ],
  ]);
  await assert.rejects(reply(ask, "13", "Hola"), /no es de #ideas/);
  await assert.rejects(reply(ask, "10", " "), /letras/);
  await assert.rejects(reply(ask, "10", "a".repeat(2001)), /letras/);
  await assert.rejects(reply(ask, undefined, "Hola"), /número del hilo/);
  assert.equal(posted.length, 1);
});
