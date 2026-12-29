import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import {
  CAMP,
  daily,
  kindOf,
  KINDS,
  objection,
  read,
  title,
  veins,
} from "../src/vetas.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const HOUR = 3.6e6;
const town = (more = {}) => ({
  id: 1,
  name: "Rincón",
  x: 60,
  y: 170,
  levels: [5, 4, 4, 4, 4, 6, 4, 2, 0, 3, 0, 0, 0, 0, 0, 0, 0],
  res: [6000, 6000, 6000, 6000, 1000],
  folk: [30, 30, 10, 10, 12, 12, 40, 40, 8, 8],
  troops: [20, 10, 0, 0],
  ...more,
});
const PLATE = [1, 66, 169, 0, 1, 72, 0, 0];
/** A board with only what the panels ask for. */
function board({ posts = [], marches = [], found = [PLATE], known = [] } = {}) {
  const t = town(),
    draft = { troops: [0, 0, 0] };
  const on = {
    rule,
    draft,
    state: { towns: [t], posts, marches },
    army: (x, y, kind) => `[tropa ${kind}]`,
    choices: (all) => all[0][2](),
    clockTag: (n) => `<time>${n}</time>`,
    day: () => "mañana",
    fmt: String,
    found: () => found,
    going: () => ({
      troops: draft.troops,
      kinds: draft.troops.some(Boolean) ? [2] : [],
    }),
    head: (face, skin, name, text) => `<h2>${name}</h2>${text}`,
    known: () => known,
    loot: (goods) => `[${goods}]`,
    march: () => 600,
    me: () => ({ faction: 3 }),
    muster: () => "[tropa]",
    now: () => 0,
    pace: () => 1,
    party: (troops) => `[${troops}]`,
    pass: () => "pagar",
    passage: () => "",
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    priceTag: (_, price) => `[${price}]`,
    road: () => "",
    scout: () => "[chasqui]",
    short: () => "",
    side: () => "Federales",
    span: (s) => `${Math.round(s)} s`,
    spare: () => t.troops,
    stale: () => "[viejo]",
    tile: () => "",
    town: () => t,
    where: () => "San Luis.",
  };
  return { on, panel: veins(on), t };
}

test("Each kind has a name that tells it apart, and gives what the rules say", () => {
  assert.equal(title(read(PLATE)), "Veta de plata mediana");
  for (const [n, { name }] of KINDS.entries()) {
    assert.equal(kindOf(name), n);
    const goods = daily(rule, { kind: n, size: 0 }, 10);
    const all = goods.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(all - rule(394, n, 0, 10) * 24) < 2);
    // A day of the fast world gives twice as much.
    assert.deepEqual(
      daily(rule, { kind: n, size: 0 }, 10, 2).map((v) => v > 0),
      goods.map((v) => v > 0),
    );
  }
});

test("Everything that stops people from going is told before", () => {
  const good = {
    rule,
    vein: read(PLATE),
    home: 5,
    town: town(),
    hands: 20,
    troops: [5, 0, 0],
    far: 6,
    busy: false,
  };
  assert.equal(objection(good), "");
  const cases = [
    [{ busy: true }, "uno por caudillo"],
    [{ home: 3 }, "nivel 4"],
    [{ home: 9 }, "Es chico para vos"],
    [{ far: 46 }, "demasiado lejos"],
    [{ hands: 3 }, "entre 4 y 20"],
    [{ hands: 21 }, "entre 4 y 20"],
    [{ town: town({ folk: new Array(10).fill(2) }) }, "hay 4 personas"],
    [{ troops: [1, 0, 0] }, "entre 2 y 30"],
    [{ troops: [31, 0, 0] }, "entre 2 y 30"],
  ];
  for (const [more, said] of cases)
    assert.ok(objection({ ...good, ...more }).includes(said), said);
  // What grows back is looked for closer to home.
  const wood = { ...read(PLATE), kind: 2 };
  assert.ok(objection({ ...good, vein: wood, far: 31 }));
  assert.equal(objection({ ...good, far: 31 }), "");
});

test("A place says what it gives, if it ends and what to send", () => {
  const { on, panel } = board();
  const said = panel.place(panel.at(66, 169));
  assert.ok(said.includes("no vuelve") && said.includes("72 %"));
  assert.deepEqual(on.draft.troops, [5, 0, 0]);
  assert.equal(on.draft.brazos, 20);
  assert.deepEqual(panel.order([66, 169]), {
    op: "faena",
    town: 1,
    x: 66,
    y: 169,
    hands: 20,
    troops: [5, 0, 0],
    paso: "pagar",
  });
  const wood = [2, 66, 169, 2, 1, -1, 0, 0];
  const other = board({ found: [wood] }).panel;
  const text = other.place(other.at(66, 169));
  assert.ok(text.includes("no se pierde") && text.includes("No se sabe"));
  // One that is growing back has to wait.
  const tired = board({ found: [[2, 66, 169, 2, 1, 10, 0, HOUR]] }).panel;
  assert.ok(tired.place(tired.at(66, 169)).includes("recuperando"));
});

test("Whoever has people out sees them first, and is not offered another", () => {
  const camp = {
    id: 9,
    kind: CAMP,
    name: "Veta de plata",
    x: 66,
    y: 169,
    town: 1,
    hands: 20,
    each: 576,
    left: 50_000,
    chest: [0, 0, 930.4, 0, 0],
    troops: [6, 0, 0],
    next: HOUR,
    until: 50 * HOUR,
  };
  const { panel } = board({ posts: [camp] });
  assert.ok(panel.list().includes("20 personas trabajan"));
  const said = panel.working(camp);
  assert.ok(said.includes("[0,0,930,0,0]"));
  assert.ok(said.includes('data-pack="collect"'));
  assert.ok(!said.includes("dejaron de juntar"));
  const full = panel.working({ ...camp, chest: [0, 0, 576 * 24, 0, 0] });
  assert.ok(full.includes("dejaron de juntar"));
  assert.ok(board().panel.list().includes("Veta de plata mediana"));
  // Each one is a button that leads to its place, and says what comes of it.
  for (const said of [panel.list(), board().panel.list()]) {
    assert.match(said, /<button class="line" data-post="66,169">.+<\/button>/s);
    assert.doesNotMatch(said, /<div[^>]+data-post/);
  }
  assert.match(board().panel.list(), /una carreta te los trae sola/);
  // Somebody else's is not offered either.
  const theirs = [{ kind: CAMP, x: 66, y: 169, name: "Veta de plata" }];
  assert.equal(board({ known: theirs }).panel.list(), "");
});

test("What others work is drawn once, even if nobody told of the place", () => {
  const known = [
    { kind: CAMP, x: 66, y: 169, name: "Veta de plata", faction: 1, at: 0 },
    { kind: CAMP, x: 90, y: 169, name: "Campo fértil", faction: 2, at: 0 },
    { kind: 1, x: 80, y: 169, name: "Mangrullo", faction: 2, at: 0 },
  ];
  const marks = board({ known }).panel.marks();
  assert.deepEqual(
    marks.map((m) => [m.x, m.face, m.by.faction]),
    [
      [66, "veta", 1],
      [90, "granja", 2],
    ],
  );
});

test("The news are told in words", () => {
  const { panel } = board();
  const news = [
    { kind: "veta", what: 1, size: 0, x: 1, y: 1 },
    { kind: "faena", what: 2, hands: 10, x: 1, y: 1 },
    { kind: "agotada", what: 0, mine: true },
    { kind: "agotada", what: 4, mine: false },
    { kind: "dejada", what: 4, mine: false },
    ...["agotada", "gente", "ganada", "crece"].map((why) => ({
      kind: "sinlugar",
      why,
    })),
  ];
  for (const r of news) {
    const said = `${panel.headline(r)} ${panel.detail(r)}`;
    assert.ok(!/undefined|NaN|—|–/.test(said), said);
  }
  const fight = { kind: "batalla", post: CAMP, place: "Veta de plata" };
  assert.ok(
    panel.headline({ ...fight, side: 0, won: true }).startsWith("Ganaste"),
  );
  assert.ok(
    panel
      .headline({ ...fight, side: 1, won: false, name: "Tito" })
      .includes("echó a tu gente"),
  );
  assert.equal(panel.headline({ kind: "batalla", post: 1 }), undefined);
});
