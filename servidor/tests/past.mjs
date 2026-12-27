import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare } from "miniflare";
import { site } from "./site.mjs";

// Worlds that were already going on in 2026: ten works, four goods and no land.
const SCHEMA = [
  "CREATE TABLE player (id TEXT PRIMARY KEY, user TEXT NOT NULL, leader TEXT NOT NULL, shield INTEGER NOT NULL, home INTEGER NOT NULL, healed INTEGER NOT NULL)",
  "CREATE TABLE town (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, name TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, city INTEGER NOT NULL, levels TEXT NOT NULL, res TEXT NOT NULL, at INTEGER NOT NULL, troops TEXT NOT NULL, rest INTEGER NOT NULL, UNIQUE (x, y))",
  "CREATE TABLE march (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind TEXT NOT NULL, origin INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, fx INTEGER NOT NULL, fy INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, loot TEXT NOT NULL, name TEXT NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL DEFAULT 0, depart INTEGER NOT NULL, arrive INTEGER NOT NULL)",
];
const HOLE = `export class Mundo {
  constructor(ctx) { this.sql = ctx.storage.sql; }
  async fetch(request) {
    for (const [query, values] of await request.json()) this.sql.exec(query, ...values);
    return new Response("ok");
  }
}
export default { fetch: () => new Response() };`;

export const rules = async () => {
  const { exports: blood } = new WebAssembly.Instance(
    new WebAssembly.Module(await readFile("../reglas/engine.wasm"))
  );
  return (op, a = 0, b = 0, c = 0, d = 0, e = 0) =>
    blood.rule(op, a, b, c, d, e);
};

const insert = (table, row) => {
  const values = Object.values(row).map((v) =>
    v && typeof v === "object" ? JSON.stringify(v) : v
  );
  const holes = values.map(() => "?").join();
  return [
    `INSERT INTO ${table} (${Object.keys(row)}) VALUES (${holes})`,
    values,
  ];
};

export const seat = (n, faction = n % 5) => ({
  caudillo: {
    emblem: 0,
    faction,
    first: "Ñata",
    last: "Sosa",
    portrait: 0,
    skill: 1,
  },
  id: `persona-${n}`,
  user: `Persona${n}`,
});

/** Writes an old world on disk and wakes it up with the worker of today.
 * `alive` opens it again, as many times as needed. */
export async function past(t, { factions = [], moved = true, rows, world }) {
  const folder = await mkdtemp(join(tmpdir(), "caudillos-"));
  t.after(() => rm(folder, { force: true, recursive: true }));
  const mf = new Miniflare({
    compatibilityDate: "2025-09-02",
    durableObjects: { DOMINIOS_MUNDO: { className: "Mundo", useSQLite: true } },
    durableObjectsPersist: folder,
    modules: true,
    script: HOLE,
  });
  const all = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const seats = factions.map((faction, n) => seat(n, faction));
  await all.get(all.idFromName(world)).fetch("https://mundo/", {
    body: JSON.stringify([
      ...SCHEMA.map((q) => [q, []]),
      ...(moved
        ? [
            ["CREATE TABLE mudanza (at INTEGER NOT NULL)", []],
            ["INSERT INTO mudanza VALUES (1)", []],
          ]
        : []),
      ...seats.map(({ caudillo, id, user }) =>
        insert("player", {
          healed: 0,
          home: 0,
          id,
          leader: caudillo,
          shield: 0,
          user,
        })
      ),
      ...rows.map(([table, row]) => insert(table, row)),
    ]),
    method: "POST",
  });
  await mf.dispose();
  const alive = async (bindings = {}) => {
    const now = await site(
      { after: (f) => t.after(() => f().catch(() => undefined)) },
      { DOMINIOS_SUERTE: "calma", ...bindings },
      150,
      undefined,
      { durableObjectsPersist: folder }
    );
    const worlds = await now.mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
    const ask = async (action, body = {}, name = world) => {
      const res = await worlds
        .get(worlds.idFromName(name))
        .fetch(`https://mundo/${action}`, {
          body: JSON.stringify(body),
          method: "POST",
        });
      return { data: await res.json(), status: res.status };
    };
    const play = (n, order, name = world) =>
      ask("orden", { order, seat: seats[n] }, name);
    return { ask, close: () => now.mf.dispose(), play };
  };
  return { alive };
}
