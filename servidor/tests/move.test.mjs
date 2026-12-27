import assert from "node:assert/strict";
import test from "node:test";
import { site } from "./site.mjs";

const OLD = "virreinato-1";
const NEW = "virreinato-2";
const STUMBLE = /Tropiezo/;
const seat = (n) => ({
  caudillo: {
    emblem: 0,
    faction: n % 5,
    first: "Ñata",
    last: "Sosa",
    portrait: 0,
    skill: 1,
  },
  id: `persona-${n}`,
  user: `Persona${n}`,
});

async function worlds(t, more = {}) {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma", ...more });
  const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const ask = async (name, action, body = {}, headers = {}) => {
    const res = await all
      .get(all.idFromName(name))
      .fetch(`https://mundo/${action}`, {
        body: JSON.stringify(body),
        headers,
        method: "POST",
      });
    return { data: await res.json(), status: res.status };
  };
  const play = (name, n, order) => ask(name, "orden", { order, seat: seat(n) });
  const found = (name, n) =>
    play(name, n, { name: "Posta", op: "fundacion", province: 1 + (n % 23) });
  const tables = async (name) => (await ask(name, "respaldo")).data.tables;
  /** The old world plays alone when it is told that the new one could not. */
  const alone = { "x-mudanza": "1" };
  return { alone, ask, db, found, play, tables };
}

test("Everything moves, once, and whoever knocks at the old door gets in", async (t) => {
  const { ask, found, play, tables } = await worlds(t);
  for (let n = 0; n < 12; n++) {
    assert.equal((await found(OLD, n)).status, 200);
  }
  const { data } = await play(OLD, 3, { op: "estado" });
  const [town] = data.towns;
  const built = await play(OLD, 3, { op: "construir", town: town.id, what: 1 });
  assert.equal(built.status, 200, built.data.error);
  // The last one to arrive leaves, and its number is not given again.
  const last = (await play(OLD, 11, { op: "estado" })).data.towns[0].id;
  await ask(OLD, "olvidar", { id: "persona-11" });
  const before = await tables(OLD);
  assert.equal(before.job.length, 1);

  // Many at once, and nobody is told that anything happened.
  const crowd = await Promise.all(
    Array.from({ length: 11 }, (_, n) => play(NEW, n, { op: "estado" }))
  );
  for (const { data: seen, status } of crowd) {
    assert.equal(status, 200, seen.error);
    assert.equal(seen.towns.length, 1);
  }
  const after = await tables(NEW);
  assert.deepEqual(Object.keys(after), Object.keys(before));
  assert.deepEqual(after.town, before.town);
  assert.deepEqual(after.job, before.job);
  assert.deepEqual(after.player, before.player);

  // An old page asks the old world, and the new one answers.
  const { data: made, status } = await found(OLD, 20);
  assert.equal(status, 200, made.error);
  assert.ok(made.towns[0].id > last, `${made.towns[0].id} after ${last}`);
  assert.equal((await tables(NEW)).town.length, before.town.length + 1);
  assert.equal((await play(NEW, 20, { op: "estado" })).data.towns.length, 1);
});

test("If it cannot move, the old world goes on and loses nothing", async (t) => {
  const { alone, ask, db, found, play } = await worlds(t);
  await found(OLD, 0);
  // It closed, and then the new one could not open.
  const { data: load } = await ask(OLD, "ceder");
  assert.equal(load.load.player.length, 1);
  const again = await ask(OLD, "ceder");
  assert.deepEqual(again.data, load);
  const back = await ask(
    OLD,
    "orden",
    { order: { name: "Dos", op: "fundacion", province: 5 }, seat: seat(1) },
    alone
  );
  assert.equal(back.status, 200, back.data.error);
  // In charge again, it needs no permission.
  assert.equal((await play(OLD, 1, { op: "estado" })).data.towns.length, 1);
  // And the next time everything arrives, also what happened in between.
  assert.equal((await play(NEW, 1, { op: "estado" })).data.towns.length, 1);
  assert.equal((await play(NEW, 0, { op: "estado" })).data.towns.length, 1);
  const { results } = await db.prepare("SELECT text FROM fault").all();
  assert.deepEqual(results, []);
});

test("A load that breaks halfway leaves everybody playing where they were", async (t) => {
  const { ask, db, found, play, tables } = await worlds(t, {
    DOMINIOS_TROPIEZO: "1",
  });
  await found(OLD, 0);
  // They all ask the new world, which fails once and lends the old one.
  const crowd = await Promise.all(
    Array.from({ length: 8 }, (_, n) => found(NEW, n + 1))
  );
  for (const { data, status } of crowd) {
    assert.equal(status, 200, data.error);
    assert.equal(data.towns.length, 1);
  }
  const { data, status } = await play(NEW, 1, { op: "nada" });
  assert.equal(status, 409, "refusals also come back");
  assert.ok(data.error);
  assert.equal((await tables(OLD)).player.length, 9);
  assert.equal((await play(OLD, 4, { op: "estado" })).data.towns.length, 1);
  const { results } = await db.prepare("SELECT text, n FROM fault").all();
  assert.equal(results.length, 1);
  assert.match(results[0].text, STUMBLE);
  assert.equal((await ask(NEW, "caudillos")).data.ids.length, 9);
});
