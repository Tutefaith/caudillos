import assert from "node:assert/strict";
import test from "node:test";
import { build } from "../armar.js";
import { client } from "../cliente.js";
import * as PLAN from "../plan.js";

const BOT = "900";
/** A small Discord that remembers what it is told. */
function discord({ hidden = false } = {}) {
  let next = 1000;
  const state = {
    channels: [
      { id: "1", name: "Canales de texto", type: 4 },
      { id: PLAN.KNOWN.general, name: "general", type: 0, parent_id: "1" },
      { id: "3", name: "reglas", type: 0, parent_id: null },
      { id: "4", name: "General", type: 2, parent_id: "1" },
      ...(hidden
        ? []
        : [{ id: PLAN.KNOWN.moderación, name: "moderación", type: 0 }]),
    ],
    roles: [
      {
        id: PLAN.GUILD,
        name: "@everyone",
        permissions: String((1n << 11n) | (1n << 35n)),
      },
    ],
    rules: [],
    messages: {},
    door: { default_channel_ids: [], prompts: [] },
  };
  const calls = [];
  const ask = async (method, path, body) => {
    calls.push([method, path, body]);
    const [, kind, id, what, more] = path.split("?")[0].split("/");
    if (path === "/users/@me") return { id: BOT };
    const lists = { channels: "channels", roles: "roles" };
    if (kind === "guilds") {
      assert.equal(id, PLAN.GUILD);
      if (what === "onboarding") {
        if (method === "PUT") {
          const open = body.default_channel_ids.map((c) =>
            state.channels.find((o) => o.id === c),
          );
          // The conditions of Discord to turn it on.
          assert.ok(open.length >= 7);
          const free = open.filter(
            (c) => !c.permission_overwrites?.some((o) => o.deny !== "0"),
          );
          assert.ok(free.length >= 5);
          state.door = body;
        }
        return structuredClone(state.door);
      }
      const list = more === "rules" ? state.rules : state[lists[what]];
      if (method === "GET") return structuredClone(list);
      const made = { id: String(next++), ...body };
      list.push(made);
      return made;
    }
    const channel = state.channels.find((c) => c.id === id);
    if (what === "messages") {
      const list = (state.messages[id] ??= []);
      if (method === "GET") return structuredClone(list).reverse();
      if (method === "PATCH") return Object.assign(list[0], body);
      list.push({ id: String(next++), author: { id: BOT }, type: 0, ...body });
      return list.at(-1);
    }
    return Object.assign(channel, body);
  };
  return { ask, calls, state };
}
const say = () => undefined;

test("Sin --aplicar solo mira", async () => {
  const { ask, calls } = discord();
  const { changes } = await build(ask, { say });
  assert.ok(changes > 20);
  assert.ok(calls.every(([method]) => method === "GET"));
});

test("Arma todo una vez y después no toca nada", async () => {
  const { ask, calls, state } = discord();
  await build(ask, { apply: true, say });
  const group = (name) =>
    state.channels.find((c) => c.type === 4 && c.name === name).id;
  const named = (name) => state.channels.filter((c) => c.name === name);
  assert.equal(named("general").length, 1);
  assert.equal(named("general")[0].parent_id, group("Comunidad"));
  assert.equal(named("reglas").length, 1);
  assert.equal(
    named("reglas")[0].permission_overwrites[0].deny,
    String((1n << 11n) | (1n << 35n)),
  );
  assert.equal(named("moderación").length, 1);
  assert.equal(named("moderación")[0].parent_id, group("Equipo"));
  assert.equal(state.door.prompts[0].options.length, 5);
  assert.ok(state.door.prompts[0].options.every((o) => o.role_ids.length));
  assert.ok(state.roles.slice(1).every((r) => r.permissions === "0"));
  assert.equal(state.rules.length, 4);
  assert.ok(calls.every(([method]) => method !== "DELETE"));
  const texts = Object.values(state.messages).flat();
  assert.equal(texts.length, 3);
  for (const { content } of texts) {
    assert.ok(content.length <= 2000);
    assert.doesNotMatch(
      content,
      /<#[^\d]|https?:(?!\/\/(caudillos\.xyz\b|github\.com\/users\/ataschz\/projects\/1>))/,
    );
  }
  const again = await build(ask, { apply: true, say });
  assert.equal(again.changes, 0);
});

test("Cada facción tiene un canal que solo ve su gente", async () => {
  const { ask, state } = discord();
  await build(ask, { apply: true, say });
  const VIEW = String(1n << 10n);
  const everybody = (c) =>
    c.permission_overwrites.find((o) => o.id === PLAN.GUILD);
  for (const [side] of PLAN.FACTIONS) {
    const role = state.roles.find((r) => r.name === side);
    const channel = state.channels.find(
      (c) => c.name === side.toLowerCase().replaceAll(" ", "-"),
    );
    assert.equal(everybody(channel).deny, VIEW);
    const open = channel.permission_overwrites.filter((o) => o.allow !== "0");
    assert.deepEqual(open.map((o) => o.id).sort(), [BOT, role.id].sort());
    assert.ok(!state.door.default_channel_ids.includes(channel.id));
  }
  // If somebody opens one by mistake, it is closed again.
  const one = state.channels.find((c) => c.name === "liga-del-interior");
  one.permission_overwrites = [];
  const again = await build(ask, { apply: true, say });
  assert.equal(again.changes, 1);
  assert.equal(everybody(one).deny, VIEW);
});

test("Avisa si no ve el canal privado", async () => {
  const { ask, state } = discord({ hidden: true });
  const { notes } = await build(ask, { apply: true, say });
  assert.equal(notes.length, 1);
  assert.ok(!state.channels.some((c) => c.name === "moderación"));
});

test("Espera cuando Discord lo pide y no muestra el token", async () => {
  let n = 0;
  const answer = (status, data) =>
    new Response(JSON.stringify(data), { status });
  const slow = client("secreto", async () =>
    n++ ? answer(200, { ok: 1 }) : answer(429, { retry_after: 0.01 }),
  );
  assert.deepEqual(await slow("GET", "/x"), { ok: 1 });
  const bad = client("secreto", async () => answer(403, { message: "No" }));
  await assert.rejects(bad("GET", "/x"), (e) => !/secreto/.test(e.message));
});
