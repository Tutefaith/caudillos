import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { Game, random, rulebook } from "../../juego/src/game.js";

const ENGINE = "../../reglas/engine.wasm";
// The room as it is written, without its network: the engine as Workers hand it
// over and a world that only listens.
const heard = [];
globalThis.telling = (what) => heard.push(what);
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
const { Field, readOrder, version } = await import("../src/motor.ts");
const { Batalla } = await import("../src/batalla.ts");
const engine = new WebAssembly.Module(
  await readFile(new URL(ENGINE, import.meta.url))
);
const setup = [1, 0, 1, 1, 12, 8, 4, 3, 1, 1, 12, 8, 4, 0];
const men = ({ w }, team) => {
  const list = [];
  for (let i = 32; i < w[0]; i += 24) {
    if (w[i] > 1 && w[i] <= 4 && w[i + 1] === team) {
      list.push(i);
    }
  }
  return list;
};

test("Un navegador sólo puede mandar las órdenes permitidas", () => {
  for (const op of [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]) {
    assert.deepEqual(readOrder([op, [32]]), [op, [32], 0, 0, 0, 0]);
  }
  for (const op of [
    -1,
    0,
    8,
    9,
    13,
    14,
    2.5,
    "8",
    "10",
    null,
    [9],
    Number.NaN,
  ]) {
    assert.equal(readOrder([op, [32]]), null, String(op));
  }
  assert.equal(readOrder([11, [32], 0, 3])?.[3], 3);
  for (const mood of [4, -1, 1.5, "1", null]) {
    assert.equal(readOrder([11, [32], 0, mood]), null);
  }
  assert.equal(readOrder([12, [32], 0, 2])?.[3], 2);
  for (const formation of [3, -1, 0.5, "1", null]) {
    assert.equal(readOrder([12, [32], 0, formation]), null);
  }
});
const same = (setup) => {
  const field = new Field(setup);
  const game = Game.battle(engine, setup, 0);
  const rand = random(11);
  let checks = 0;
  for (let n = 1; n <= 1500 && !field.over; n++) {
    const turn = n === 1 ? [[0, [8, [], 0, 0, 0, 0]]] : [];
    if (n > 1 && rand() < 0.1) {
      const ids = men(field, 0).filter(() => rand() < 0.5);
      const kind = Math.floor(rand() * 4);
      const place = [rand() * 60 - 30, rand() * 50 - 25];
      const order = readOrder(
        [
          [11, ids, 0, kind],
          [12, ids, 0, kind % 3],
          [10, ids, 0, 0, ...place],
          [2, ids, 0, 0, ...place],
          [2, ids, men(field, 1)[0] ?? 0],
        ][Math.floor(rand() * 5)]
      );
      turn.push([0, order]);
    }
    field.turn(turn);
    for (const [team, order] of turn) {
      game.issue(team, order);
    }
    game.step();
    game.step();
    if (n % 50 === 0) {
      assert.equal(game.fingerprint(), field.hash(), `turno ${n}`);
      checks++;
    }
  }
  assert.ok(checks > 3);
  assert.ok(field.over);
};
test("El navegador y el servidor dan lo mismo con posturas, formaciones y avances", () => {
  same(setup);
});
test("También con niebla, en los cuatro campos", () => {
  const rule = rulebook(engine);
  for (let map = 0; map < 4; map++) {
    same([rule(220, map), ...setup.slice(1)]);
  }
});

/** A room kept in a map, that a restart finds again. */
const room = (kept) => {
  const sockets = [];
  let ready;
  const batalla = new Batalla(
    {
      acceptWebSocket: () => null,
      blockConcurrencyWhile: (run) => {
        ready = run();
      },
      getWebSockets: () => sockets,
      storage: {
        deleteAll: async () => kept.clear(),
        get: async (k) => kept.get(k),
        list: async ({ prefix }) =>
          [...kept].filter(([k]) => k.startsWith(prefix)).sort(),
        put: async (k, v) => kept.set(k, structuredClone(v)),
        setAlarm: () => null,
      },
    },
    {}
  );
  const enter = (team, player, theirs, said = [], since = 0) => {
    let badge = null;
    const socket = {
      close: () => null,
      deserializeAttachment: () => badge,
      readyState: 1,
      send: (text) => said.push(JSON.parse(text)),
      serializeAttachment: (b) => {
        badge = b;
      },
    };
    sockets.push(socket);
    const seat = { fight: { id: "x", setup, sides: [] }, player, team };
    batalla.enter(
      socket,
      new Request(`https://x/?version=${theirs}&desde=${since}`, {
        headers: { "x-seat": encodeURIComponent(JSON.stringify(seat)) },
      })
    );
    batalla.webSocketMessage(socket, '{"t":"listo"}');
    clearInterval(batalla.timer);
    return (order) =>
      batalla.webSocketMessage(socket, JSON.stringify({ c: order, t: "o" }));
  };
  return { batalla, enter, ready };
};
test("Tras un reinicio quien vuelve recupera el mando y nadie queda en alto el fuego", async () => {
  const kept = new Map();
  const now = await version();
  const first = room(kept);
  await first.ready;
  const send = first.enter(0, "ana", now);
  first.batalla.tick();
  const { w } = first.batalla.field;
  assert.deepEqual([w[15], w[27]], [0, 1]);
  const mine = men({ w }, 0);
  send([9]);
  send([11, mine, 0, 3]);
  send([11, men({ w }, 1), 0, 3]);
  first.batalla.tick();
  // Neither the command nor the other side's men were hers to give.
  assert.equal(w[15], 0);
  assert.ok(mine.every((i) => w[i + 12] === 3));
  assert.ok(men({ w }, 1).every((i) => w[i + 12] !== 3));

  const again = room(kept);
  await again.ready;
  // The engine is another now. Who has the old one is told to reload, and with
  // the new one she is back in her battle, with all that had happened.
  const refused = [];
  again.enter(0, "ana", "vieja", refused);
  assert.equal(refused.length, 1);
  assert.equal(refused[0].t, "fin");
  assert.ok(refused[0].text.includes("Recargá la página"));
  assert.equal(
    now,
    createHash("sha256")
      .update(await readFile(new URL(ENGINE, import.meta.url)))
      .digest("hex")
      .slice(0, 16)
  );
  const welcome = [];
  again.enter(0, "ana", now, welcome);
  assert.equal(welcome[0].t, "inicio");
  assert.equal(welcome[0].log.length, 2);
  again.batalla.tick();
  const { w: after } = again.batalla.field;
  assert.deepEqual([after[15], after[27]], [0, 1]);
  assert.ok(men({ w: after }, 0).every((i) => after[i + 12] === 1));
});

test("La sala corre con su motor, no con el que diga el primero que entra", async () => {
  const { batalla, enter, ready } = room(new Map());
  await ready;
  const said = [];
  enter(0, "ana", "f".repeat(16), said);
  assert.deepEqual([said.length, said[0].t], [1, "fin"]);
  assert.equal(batalla.room, undefined);
  const welcome = [];
  enter(1, "beto", await version(), welcome);
  assert.equal(welcome[0].t, "inicio");
});

test("Nadie adelanta la batalla, y tras un reinicio solo vuelve lo que se perdió", async () => {
  const kept = new Map();
  const now = await version();
  const first = room(kept);
  await first.ready;
  first.enter(0, "ana", now);
  for (let n = 0; n < 60; n++) {
    first.batalla.tick();
  }
  assert.equal(first.batalla.room.turn, 60);
  const { field } = first.batalla;
  const before = field.hash();
  for (const since of [61, 100, 160, "Infinity"]) {
    const welcome = [];
    first.enter(1, "beto", now, welcome, since);
    assert.deepEqual([welcome[0].t, welcome[0].turn], ["inicio", 60]);
  }
  assert.equal(first.batalla.room.turn, 60);
  assert.equal(field.hash(), before);

  // It was written down on turn 50, so the last ten empty turns are gone. Who
  // saw them brings them back, and nobody can say there were more than 49.
  const again = room(kept);
  await again.ready;
  assert.equal(again.batalla.room.turn, 50);
  again.enter(1, "beto", now, [], 100);
  assert.equal(again.batalla.room.turn, 50);
  const welcome = [];
  again.enter(0, "ana", now, welcome, 60);
  assert.equal(welcome[0].turn, 60);
  assert.equal(again.batalla.room.turn, 60);
  assert.equal(again.batalla.field.hash(), before);
  again.enter(1, "beto", now, [], 100);
  assert.equal(again.batalla.room.turn, 60);
});
