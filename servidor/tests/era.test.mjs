import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { site } from "./site.mjs";

const DAY = 86_400_000;
const seat = {
  caudillo: {
    emblem: 0,
    faction: 1,
    first: "Juana",
    last: "Azurduy",
    portrait: 0,
    skill: 1,
  },
  id: "persona-1",
  user: "Persona1",
};

async function world(t, bindings = {}, more = {}) {
  const { mf } = await site(
    t,
    { DOMINIOS_SUERTE: "calma", ...bindings },
    150,
    undefined,
    more
  );
  const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const ask = async (action, body = {}, name = "virreinato-2") => {
    const res = await all
      .get(all.idFromName(name))
      .fetch(`https://mundo/${action}`, {
        body: JSON.stringify(body),
        method: "POST",
      });
    return await res.json();
  };
  const state = (name) => ask("orden", { order: { op: "estado" }, seat }, name);
  return { ask, mf, state };
}

test("A season begins the first time that a world runs and never again", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "era-"));
  t.after(() => rm(folder, { force: true, recursive: true }));
  const kept = { durableObjectsPersist: folder };
  const before = Date.now();
  const first = await world(t, {}, kept);
  const { era, now } = await first.state();
  assert.ok(era.start >= before && era.start <= now);
  // The prologue: the viceroyalty, the invasions and May.
  assert.equal(era.chapter, 3);
  await first.mf.dispose();
  // Closing it twice never ends.
  first.mf.dispose = () => undefined;

  // It wakes up in another moment, and even told to begin in another one.
  const again = await world(t, { DOMINIOS_MAYO: String(before - DAY) }, kept);
  assert.deepEqual((await again.state()).era, era);
  const { tables } = await again.ask("respaldo");
  assert.deepEqual(tables.era, [{ start: era.start }]);
});

test("The chapters begin on their day, and the epilogue after the last", async (t) => {
  for (const [days, chapter] of [
    [-2, 3],
    [2.99, 3],
    [3.01, 4],
    [57.5, 22],
    [89.9, 31],
    [90.1, 38],
    [400, 38],
  ]) {
    const { state } = await world(t, {
      DOMINIOS_MAYO: String(Math.round(Date.now() - days * DAY)),
    });
    assert.equal((await state()).era.chapter, chapter, `day ${days}`);
  }
});

test("A hurried world goes through history just as fast", async (t) => {
  const { state } = await world(t, {
    DOMINIOS_MAYO: String(Date.now() - 6.2 * 3_600_000),
    DOMINIOS_PRISA: "24",
  });
  // Six hours at that pace are six days.
  assert.equal((await state()).era.chapter, 5);
});

test("The date travels with the world when it moves", async (t) => {
  const { ask, state } = await world(t);
  // The old world is born first; its season is the one that counts.
  const old = (await ask("respaldo", {}, "virreinato-1")).tables.era;
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal((await state()).era.start, old[0].start);
});
