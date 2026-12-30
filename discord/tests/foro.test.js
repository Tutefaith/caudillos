import assert from "node:assert/strict";
import test from "node:test";
import { answer, mark, print, read, reply } from "../foro.js";
import { KNOWN } from "../plan.js";

const said = (id, name, content, minute, more = {}) => ({
  id: `m${minute}`,
  author: { id, username: name, ...more },
  content,
  timestamp: `2026-12-29T10:${minute}:00.000Z`,
});
/** A server with two forums, a thread in another channel and some messages. */
function discord({ passing } = {}) {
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
  // A reply to whoever named it, and not an answer of the team.
  if (passing) messages[11][1].message_reference = { message_id: "m02" };
  const threads = [
    { id: "10", name: "Mercado", parent_id: "2" },
    {
      id: "11",
      name: "Zoom",
      parent_id: "3",
      applied_tags: ["t1", "t2"],
    },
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
        {
          id: "3",
          name: "ideas",
          type: 15,
          available_tags: [
            { id: "t1", name: "Mapa" },
            { id: "t2", name: "En estudio" },
            { id: "t3", name: "Hecha" },
          ],
        },
        { id: "4", name: "general", type: 0 },
      ];
    const [, , id, list] = path.split("?")[0].split("/");
    if (!list && method === "GET") return threads.find((t) => t.id === id);
    if (method === "PATCH") {
      Object.assign(
        threads.find((t) => t.id === id),
        body,
      );
      return {};
    }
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

test("Lo que el bot contestó de paso espera hasta que alguien lo mire", async () => {
  const { ask } = discord({ passing: true });
  const waiting = await read(ask);
  assert.deepEqual(
    waiting.map((t) => t.id),
    ["11", "10"],
  );
  assert.match(print(waiting), /#ideas: Zoom \(En estudio\)/);
  const left = await read(ask, { seen: ["m03"] });
  assert.deepEqual(
    left.map((t) => t.id),
    ["10"],
  );
});

test("La marca de cómo va reemplaza a la anterior y deja las otras", async () => {
  const { ask } = discord();
  await mark(ask, "11", "Hecha");
  const { applied_tags } = await ask("GET", "/channels/11");
  assert.deepEqual(applied_tags, ["t3", "t1"]);
  await assert.rejects(mark(ask, "11", "Mapa"), /no puede llevar/);
  await assert.rejects(mark(ask, "13", "Hecha"), /no puede llevar/);
});

test("En #general contesta un mensaje de alguien, una sola vez", async () => {
  const written = [
      { id: "20", author: { id: "5" }, content: "Está torcido" },
      { id: "21", author: { id: "9", bot: true }, content: "Hola" },
    ],
    paths = [];
  const ask = async (method, path, body) => {
    paths.push(path);
    if (method === "POST")
      return written.push({
        id: "22",
        author: { id: "9", bot: true },
        ...body,
      });
    const id = path.match(/messages\/(\d+)$/)?.[1];
    return id
      ? written.find((m) => m.id === id)
      : written.filter((m) => m.id > path.match(/after=(\d+)/)[1]);
  };
  await assert.rejects(answer(ask, "21", "Hola"), /de un bot/);
  await assert.rejects(answer(ask, "x", "Hola"), /número del mensaje/);
  await assert.rejects(answer(ask, "20", " "), /letras/);
  assert.equal(await answer(ask, "20", "Ya está, @everyone\n"), true);
  assert.equal(await answer(ask, "20", "Otra vez"), false);
  assert.deepEqual(written.slice(2), [
    {
      ...{ id: "22", author: { id: "9", bot: true } },
      content: "Ya está, @everyone",
      allowed_mentions: { parse: [], replied_user: true },
      message_reference: { message_id: "20" },
    },
  ]);
  assert(paths.every((p) => p.startsWith(`/channels/${KNOWN.general}/`)));
});
