import assert from "node:assert/strict";
import test from "node:test";
import { answer, briefing, budget, isFor } from "../escucha.js";
import { GUILD } from "../plan.js";

const ME = "900";
const message = (more = {}) => ({
  id: "50",
  type: 0,
  guild_id: GUILD,
  channel_id: "10",
  author: { id: "5", username: "ana" },
  content: `<@${ME}> ¿cómo consigo cueros?`,
  mentions: [{ id: ME }],
  ...more,
});

test("Solo escucha a personas que lo nombran en el servidor", () => {
  assert.ok(isFor(message(), ME));
  assert.ok(isFor(message({ type: 19 }), ME));
  assert.ok(!isFor(message({ mentions: [] }), ME));
  assert.ok(!isFor(message({ guild_id: undefined }), ME));
  assert.ok(!isFor(message({ author: { id: "7", bot: true } }), ME));
  assert.ok(!isFor(message({ type: 6 }), ME));
});

test("Nadie se lleva todas las respuestas", () => {
  const allows = budget({ each: 2, all: 3 });
  assert.deepEqual(
    [allows("a", 0), allows("a", 1), allows("a", 2), allows("b", 3)],
    [true, true, false, true],
  );
  assert.equal(allows("c", 4), false);
  assert.equal(allows("a", 25 * 3_600_000), true);
});

test("Lo que se dijo va como datos", () => {
  const text = briefing("#general", [message()], ME);
  assert.match(text, /"dice": "@caudi-bot ¿cómo consigo cueros\?"/);
});

function discord(parent) {
  const posted = [];
  const ask = async (method, path, body) => {
    if (method === "POST") return posted.push([path, body]);
    if (path.startsWith("/guilds"))
      return [
        { id: "2", name: "ideas", type: 15 },
        { id: "3", name: "Juego", type: 4 },
      ];
    if (path.includes("messages"))
      return [message({ id: "51", content: "después" }), message()];
    return { id: "10", name: "Cueros", parent_id: parent };
  };
  return { ask, posted: () => posted.filter(([p]) => p.endsWith("messages")) };
}

test("Contesta al que lo nombró, y lo del foro queda para revisar", async () => {
  const { ask, posted } = discord("2");
  const noted = [];
  let heard;
  const reason = async (...said) => {
    heard = said;
    return { contestar: true, texto: " Con una vaquería. @everyone " };
  };
  const note = (id) => noted.push(id);
  assert.equal(await answer(ask, message(), ME, { note, reason }), true);
  assert.match(heard[0], /va en <#2> y un error en #errores/);
  assert.match(heard[1], /hilo \\"Cueros\\"/);
  assert.doesNotMatch(heard[1], /después/);
  const [[path, body]] = posted();
  assert.equal(path, "/channels/10/messages");
  assert.equal(body.content, "Con una vaquería. @everyone");
  assert.deepEqual(body.allowed_mentions.parse, []);
  assert.equal(body.message_reference.message_id, "50");
  assert.deepEqual(noted, ["10"]);
});

test("Si no hay nada que decir, se calla", async () => {
  const { ask, posted } = discord("3");
  const noted = [];
  const reason = async () => ({ contestar: false, texto: "" });
  const note = (id) => noted.push(id);
  assert.equal(await answer(ask, message(), ME, { note, reason }), false);
  assert.deepEqual([posted(), noted], [[], []]);
});
