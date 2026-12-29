import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Duel } from "../../juego/src/duel.js";
import { Game, random, rulebook } from "../../juego/src/game.js";
import "./workers.mjs";

const { version } = await import("../src/motor.ts");
const { Sala } = await import("../src/sala.ts");
const engine = new WebAssembly.Module(
  await readFile(new URL("../../reglas/engine.wasm", import.meta.url))
);
const rule = rulebook(engine);
const now = await version();
const CAUDILLOS = [
  { faction: 2, skill: 1 },
  { faction: 0, skill: 3 },
];

/** A room kept in a map, that a restart finds again. */
async function room(kept) {
  const sockets = [];
  let ready;
  const sala = new Sala({
    acceptWebSocket: () => null,
    blockConcurrencyWhile: (run) => {
      ready = run();
    },
    getWebSockets: () => sockets,
    storage: {
      deleteAlarm: async () => null,
      deleteAll: async () => kept.clear(),
      get: async (k) => kept.get(k),
      list: async ({ prefix }) =>
        new Map([...kept].filter(([k]) => k.startsWith(prefix)).sort()),
      put: async (k, v) => kept.set(k, structuredClone(v)),
      setAlarm: () => null,
    },
  });
  await ready;
  const enter = (team, query, said = []) => {
    let badge = null;
    const socket = {
      close: () => null,
      deserializeAttachment: () => badge,
      send: (text) => said.push(JSON.parse(text)),
      serializeAttachment: (b) => {
        badge = b;
      },
    };
    sockets.push(socket);
    const seat = { caudillo: CAUDILLOS[team], id: `id-${team}`, user: "x" };
    sala.enter(
      socket,
      new Request(
        `https://x/?${new URLSearchParams({ version: now, ...query })}`,
        { headers: { "x-seat": encodeURIComponent(JSON.stringify(seat)) } }
      )
    );
    const send = (m) => {
      sala.webSocketMessage(socket, JSON.stringify(m));
      clearInterval(sala.timer);
      sala.timer = undefined;
    };
    return { order: (c) => send({ c, t: "o" }), said, send };
  };
  return { enter, sala };
}
/** Both inside and ready. */
async function duel(kept, map = 0) {
  const { enter, sala } = await room(kept);
  const seats = [
    enter(0, { codigo: "ABCDE", mapa: map, nueva: 1 }),
    enter(1, { codigo: "ABCDE" }),
  ];
  for (const seat of seats) {
    seat.send({ t: "listo" });
  }
  return { enter, sala, seats };
}
/** What a page does with everything that it is told. */
function browser(team, map = 0) {
  const [one, two] = CAUDILLOS;
  const game = new Game(
    engine,
    one.faction,
    rule(220, map),
    two.faction,
    one.skill,
    { foe: two.skill, me: team }
  );
  const link = Object.create(Duel.prototype);
  const on = { begin: () => null, room: () => null, wait: () => null };
  Object.assign(link, { have: 0, marks: new Map(), on, played: 0, queue: [] });
  Object.assign(link, { began: true, send: () => null, step: 0 });
  let checked = 0;
  const follow = (said) => {
    for (const m of said.splice(0)) {
      checked += Number(m.t === "h");
      link.receive(m);
    }
    do {
      link.buffering = false;
    } while (link.advance(game));
  };
  return { checked: () => checked, follow, game, link };
}
const own = (w, team, kinds) => {
  const list = [];
  for (let i = 32; i < w[0]; i += 24) {
    if (kinds.includes(w[i]) && w[i + 1] === team) {
      list.push(i);
    }
  }
  return list;
};
const MEN = [2, 3, 4];
/** Something that somebody could ask for, sensible or not. */
function whim(rand, w, team) {
  const men = own(w, team, MEN).filter(() => rand() < 0.5);
  const place = [rand() * 78 - 39, rand() * 62 - 31];
  const base = own(w, team, [5]);
  return [
    [1, own(w, team, [1]).slice(0, 1), 0, 1 + Math.floor(rand() * 8), ...place],
    [1, base, 0, 1 + Math.floor(rand() * 3), 0, 0],
    [2, men, own(w, 1 - team, [1, ...MEN])[0] ?? 0, 0, ...place],
    [2, own(w, team, [1]), 0, 0, ...place],
    [10, men, 0, 0, ...place],
    [11, men, 0, Math.floor(rand() * 4), 0, 0],
    [12, men, 0, Math.floor(rand() * 3), 0, 0],
  ][Math.floor(rand() * 7)];
}

/** A long match with whims, and two restarts between photos, with orders after
 * the last one. */
async function long(map) {
  const kept = new Map();
  const rand = random(map + 5);
  const pages = [browser(0, map), browser(1, map)];
  let { sala, seats } = await duel(kept, map);
  const back = async () => {
    const again = await room(kept);
    seats = pages.map(({ link }, team) =>
      again.enter(team, { codigo: "ABCDE", desde: link.have })
    );
    for (const seat of seats) {
      seat.send({ t: "listo" });
    }
    return again.sala;
  };
  for (let n = 1; n <= 1200; n++) {
    for (const [team, seat] of seats.entries()) {
      if (rand() < 0.15) {
        seat.order(whim(rand, sala.field.w, team));
      }
    }
    sala.tick();
    for (const [team, { said }] of seats.entries()) {
      pages[team].follow(said);
    }
    if (n === 330 || n === 777) {
      sala = await back();
    }
  }
  assert.equal(sala.room.turn, 1200);
  for (const { checked, game, link } of pages) {
    assert.equal(link.lost, undefined);
    assert.equal(link.played, 1200);
    assert.equal(game.fingerprint(), sala.field.hash());
    assert.ok(checked() > 20);
  }
}
test("El servidor juega el mismo duelo que los navegadores, también después de reiniciar", async () => {
  for (const map of [0, 1, 2, 3]) {
    await long(map);
  }
});

test("Nadie anula un duelo ni cambia lo que el servidor tiene", async () => {
  const { sala, seats } = await duel(new Map());
  for (let n = 1; n <= 120; n++) {
    seats[1].send({ h: 1, n: n + 50, t: "h" });
    seats[0].send({ h: 2, n: n + 50, t: "h" });
    sala.tick();
  }
  assert.equal(sala.room.turn, 120);
  assert.ok(seats.every(({ said }) => said.every((m) => m.t !== "fin")));
  // Who changed their own copy finds out at the next check.
  const page = browser(1);
  page.game.w[8] += 5000;
  page.follow(seats[1].said);
  assert.equal(page.link.lost, true);
});

test("El servidor dice cuándo terminó, y después no pasa nada más", async () => {
  const kept = new Map();
  const { sala, seats } = await duel(kept);
  const pages = [browser(0), browser(1)];
  // Everybody against a base that nobody defends.
  sala.field.w[own(sala.field.w, 1, [5])[0] + 5] = 1;
  pages[0].game.w.set(sala.field.w);
  pages[1].game.w.set(sala.field.w);
  const { w } = sala.field;
  seats[0].order([2, own(w, 0, MEN), own(w, 1, [5])[0], 0, 0, 0]);
  for (let n = 0; n < 6000 && !sala.room.over; n++) {
    sala.tick();
  }
  assert.equal(sala.field.w[2], 1);
  const { turn } = sala.room;
  sala.tick();
  seats[1].order([7]);
  seats[1].send({ t: "adios" });
  sala.tick();
  assert.equal(sala.room.turn, turn);
  for (const team of [0, 1]) {
    pages[team].follow(seats[team].said);
    assert.equal(pages[team].game.w[2], 1);
    assert.equal(pages[team].link.lost, undefined);
  }
  // Nor after a restart.
  const again = await room(kept);
  assert.equal(again.sala.room.over, true);
  assert.equal(again.sala.field, undefined);
});

test("Rendirse termina el duelo en el servidor", async () => {
  const { sala, seats } = await duel(new Map());
  sala.tick();
  seats[0].order([7]);
  assert.equal(sala.room.over, true);
  assert.equal(sala.field.w[2], 2);
  const page = browser(1);
  page.follow(seats[1].said);
  assert.equal(page.game.w[2], 2);
});

test("Si el juego cambia en el medio, esos dos terminan con el suyo", async () => {
  const kept = new Map();
  const { sala } = await duel(kept);
  for (let n = 0; n < 60; n++) {
    sala.tick();
  }
  kept.set("room", { ...kept.get("room"), version: "a".repeat(16) });
  const again = await room(kept);
  const seats = [0, 1].map((team) =>
    again.enter(team, { codigo: "ABCDE", desde: 60, version: "a".repeat(16) })
  );
  for (const seat of seats) {
    seat.send({ t: "listo" });
  }
  again.sala.tick();
  assert.equal(again.sala.field, undefined);
  assert.equal(again.sala.room.turn, 61);
  assert.ok(seats.every(({ said }) => said.every((m) => m.t !== "h")));
});
