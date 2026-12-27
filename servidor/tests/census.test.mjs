import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { census, DEEDS, deed, recall, sheet, weigh } from "../src/censo.ts";

const DAY = "2026-12-28";

/** A world with only what the census looks at. */
function country({ land = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE player (id TEXT, leader TEXT, shield INTEGER);
    CREATE TABLE town (id INTEGER PRIMARY KEY, owner TEXT, name TEXT, x INTEGER, y INTEGER, city INTEGER, levels TEXT, res TEXT, troops TEXT${land ? ", land TEXT" : ""});
    CREATE TABLE job (town INTEGER, kind TEXT);
    CREATE TABLE report (owner TEXT, data TEXT);
    CREATE TABLE annal (day TEXT, what TEXT, n INTEGER, PRIMARY KEY (day, what));
    CREATE TABLE battle (since INTEGER);
    CREATE TABLE march (id INTEGER);
    CREATE TABLE happening (kind TEXT, until INTEGER);
    ${DEEDS}`);
  const sql = {
    exec: (query, ...values) => {
      const rows = db.prepare(query).all(...values);
      return { toArray: () => rows };
    },
  };
  const rows = (query, ...values) =>
    db
      .prepare(query)
      .all(...values)
      .map((row) =>
        Object.fromEntries(
          Object.entries(row).map(([k, v]) => [
            k,
            typeof v === "string" && v.startsWith("[") ? JSON.parse(v) : v,
          ])
        )
      );
  const people = (...ids) => {
    for (const [faction, id] of ids.entries()) {
      db.prepare("INSERT INTO player VALUES (?,?,0)").run(
        id,
        JSON.stringify({ faction, first: "Ana", last: id })
      );
    }
  };
  return { db, people, rows, sql };
}
const settle = (db, owner, levels, troops, more = {}) =>
  db
    .prepare(
      `INSERT INTO town (owner,name,x,y,city,levels,res,troops${more.land ? ",land" : ""}) VALUES (?,'Sur',7,9,?,?,'[1.7,2,3,4]',?${more.land ? ",?" : ""})`
    )
    .run(
      owner,
      more.city ?? 0,
      JSON.stringify(levels),
      JSON.stringify(troops),
      ...(more.land ? [JSON.stringify(more.land)] : [])
    );
const TEN = [1, 1, 0, 0, 0, 0, 0, 0, 0, 0];

test("What people did before the count is deduced once", () => {
  const { db, people, rows, sql } = country();
  people("nada", "nuevo", "viejo");
  settle(db, "nuevo", TEN, [6, 2, 0, 0]);
  settle(db, "viejo", [2, 3, 1, 0, 0, 0, 0, 1, 0, 0], [20, 2, 0, 0]);
  const report = db.prepare("INSERT INTO report VALUES (?,?)");
  for (const [side, won] of [
    [0, 1],
    [0, 0],
    [1, 1],
  ]) {
    report.run("viejo", JSON.stringify({ kind: "batalla", side, won }));
  }
  report.run("viejo", JSON.stringify({ kind: "carreta" }));
  recall(sql, DAY);
  deed(sql, "viejo", "ataque", 50);
  // Starting again does not deduce it twice.
  recall(sql, "2027-01-05");
  const c = census(rows, "2026-12-01", [], 0);
  assert.equal(c.since, DAY);
  assert.ok(!c.annals.some((a) => a.what === "desde"));
  const deeds = Object.fromEntries(c.people.map((p) => [p.id, p.deeds]));
  assert.deepEqual(deeds, {
    nada: {},
    nuevo: { fundacion: [1, 0] },
    viejo: {
      ataque: [3, 0],
      batalla: [3, 0],
      construir: [1, 0],
      entrenar: [1, 0],
      fundacion: [1, 0],
      victoria: [2, 0],
    },
  });
});

test("Works count the same with ten places as with sixteen", () => {
  const old = country();
  old.people("ana");
  settle(old.db, "ana", [2, 3, 1, 0, 0, 0, 0, 0, 0, 0], [5]);
  assert.deepEqual(census(old.rows, DAY, [], 0).built, [
    { sum: 2, towns: 1, work: 0, works: 1 },
    { sum: 3, towns: 1, work: 1, works: 1 },
    { sum: 1, towns: 1, work: 2, works: 1 },
  ]);

  const { db, people, rows } = country({ land: true });
  people("ana");
  // Outside: another field, two of hides and one that is still empty.
  settle(db, "ana", [...TEN, 4, 2, 5, 0, 0, 0], [5], {
    land: [0, 4, 4, 1, 2, 3],
  });
  assert.deepEqual(census(rows, DAY, [], 0).built, [
    { sum: 1, towns: 1, work: 0, works: 1 },
    { sum: 5, towns: 1, work: 1, works: 2 },
    { sum: 7, towns: 1, work: 10, works: 2 },
  ]);
  const { chief, towns } = sheet(rows, "ana");
  assert.equal(chief.name, "Ana ana");
  assert.deepEqual(towns[0].res, [1, 2, 3, 4]);
  assert.deepEqual(towns[0].works.at(-1), [10, 5]);
  assert.deepEqual(sheet(rows, "nadie"), { chief: null, towns: [] });
});

test("Accounts set apart are out of the country", () => {
  const { db, people, rows, sql } = country();
  people("ana", "prueba");
  settle(db, "ana", TEN, [5, 1]);
  settle(db, "ana", TEN, [2, 0], { city: 3 });
  settle(db, "prueba", TEN, [9, 9]);
  settle(db, "prueba", TEN, [9, 9], { city: 4 });
  weigh(sql, DAY, "entra", [10, 0, 5]);
  weigh(sql, DAY, "entra", [2, 0, 0]);
  const c = census(rows, DAY, ["prueba"], 0);
  const [ana] = c.people;
  assert.equal(c.people.length, 1);
  assert.deepEqual([ana.towns, ana.cities, ana.size, ana.troops], [1, 1, 2, 8]);
  assert.deepEqual(c.cells, [[7, 9, 0]]);
  assert.deepEqual(
    c.cities.map(([, faction]) => faction),
    [0, -1]
  );
  assert.deepEqual(
    c.annals.map((a) => [a.what, a.n]),
    [
      ["entra:0", 12],
      ["entra:2", 5],
    ]
  );
});
