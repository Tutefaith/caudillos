import assert from "node:assert/strict";
import { describe, it as test } from "node:test";
import { past, rules } from "./past.mjs";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const rule = await rules();
const [FAMINE, FAIR] = [1, 4];
/** Paraná sells lime and has neither bread nor timber to spare. */
const CITY = 3;
const [WOOD, STONE, HIDES] = [1, 3, 4];
const [X, Y] = [rule(22, CITY, 0), rule(22, CITY, 1)];
/** What a house makes in an hour, and in the ten that most of these leave it. */
const RATE = rule(214, 70);
const BEST = rule(214, 95);
const TEN = 10 * RATE;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const militia = [2, 3, 4].map((k) => rule(25, CITY, k));
const near = (a, b, by = 0.02) =>
  assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

/** Free cells close to the city, some way apart. */
const cells = [];
for (let far = 4; cells.length < 4; far++) {
  for (const [x, y] of [
    [X - far, Y],
    [X, Y - far],
    [X + far, Y],
  ]) {
    if (
      rule(24, x, y) &&
      cells.every(([a, b]) => Math.hypot(a - x, b - y) > 3)
    ) {
      cells.push([x, y]);
    }
  }
}
const town = (id, owner, [x, y], troops, more = {}) => [
  "town",
  {
    at: Date.now(),
    city: 0,
    id,
    levels: [8, 5, 5, 5, 5, 10, 8, 0, 0, 8],
    name: `Pueblo ${id}`,
    owner: owner === null ? null : `persona-${owner}`,
    res: new Array(5).fill(20_000),
    rest: 0,
    troops,
    x,
    y,
    ...more,
  },
];

/** 0 is a merchant and 1 an enemy, both next to the city. 2 lives far away. */
async function open(
  t,
  { bindings = {}, days = 40, ruler = null, troops = [8, 0, 0, 0] } = {}
) {
  const { alive, write } = await past(t, {
    factions: [2, 3, 3],
    rows: [
      town(1, 0, cells[0], [60, 40, 20, 0]),
      town(2, 1, cells[1], [60, 40, 20, 0]),
      town(3, 2, [X, Y + 60], [5, 0, 0, 0]),
      town(4, ruler, [X, Y], ruler === null ? [...militia, 0] : troops, {
        city: CITY,
        name: "Paraná",
        res: new Array(5).fill(3000),
        rest: Date.now(),
      }),
    ],
    world: "virreinato-2",
  });
  let world = await alive(bindings);
  const reopen = async (...queries) => {
    await world.close();
    await write(queries.map((q) => (Array.isArray(q) ? q : [q, []])));
    world = await alive(bindings);
  };
  const ask = async (n, order = { op: "estado" }, refused = undefined) => {
    const { data, status } = await world.play(n, order);
    assert.equal(status, refused ? 409 : 200, JSON.stringify([order, data]));
    if (refused) {
      assert.ok(data.error.includes(refused), data.error);
    }
    return data;
  };
  await ask(0);
  await reopen(
    `UPDATE era SET start=${Date.now() - days * DAY}`,
    "UPDATE player SET shield=0, home=(SELECT min(id) FROM town WHERE owner=player.id)"
  );
  return { ask, reopen, world: (action, body) => world.ask(action, body) };
}
const arrive = () =>
  `UPDATE march SET depart=${Date.now() - HOUR}, arrive=${Date.now() - 500}`;
const known = (value, more = {}) => {
  const { aid = 0, at = Date.now(), n = 0, peak = value, room = 6 } = more;
  return `INSERT OR REPLACE INTO fama (owner,city,value,peak,at,room,aid) VALUES ('persona-${n}',${CITY},${value},${peak},${at},${room},${aid})`;
};
/** A house that has been working for some hours. */
const house = (hours, more = {}) => {
  const row = {
    at: Date.now() - hours * HOUR,
    city: CITY,
    done: Date.now() - Math.max(hours, 1) * HOUR,
    every: 0,
    id: 7,
    next: 0,
    owner: "persona-0",
    paid: 0,
    pass: "pagar",
    ruler: "",
    seen: 0,
    shut: 0,
    stock: 0,
    tier: 1,
    told: 1,
    took: 0,
    town: 1,
    why: "",
    ...more,
  };
  return [
    `INSERT INTO casa (${Object.keys(row)}) VALUES (${Object.keys(row).map(() => "?")})`,
    Object.values(row),
  ];
};
const crisis = (kind, stage, since, until) =>
  `INSERT INTO crisis (id,city,kind,since,until,need,got,stage) VALUES (9,${CITY},${kind},${Math.round(since)},${Math.round(until)},1000,0,${stage})`;
const news = ({ reports }, stage) =>
  reports.filter((r) => r.kind === "comercio" && r.stage === stage);
const at = (state, id) => state.towns.find((o) => o.id === id);
const fame = ({ comercio }) => comercio.fama[CITY]?.[0] ?? rule(202);
const load = { amount: 1000, city: CITY, give: WOOD, op: "comerciar", town: 1 };
const seize = {
  hero: false,
  kind: "ataque",
  op: "marchar",
  play: false,
  town: 1,
  troops: [45, 30, 15],
  x: X,
  y: Y,
};

// Each one opens its own world several times, and most of that is waiting.
describe("Trade with the cities", { concurrency: 4 }, () => {
  test("A world that was already going on starts from nothing", async (t) => {
    const { ask } = await open(t);
    assert.deepEqual((await ask(0)).comercio, {
      arreos: { 4: rule(337), 8: rule(337) },
      casas: [],
      fama: {},
      gobierno: [],
      limite: 2,
    });
  });

  test("A city changes what it lacks for what it has, never at a gain", async (t) => {
    const { ask, reopen } = await open(t);
    await ask(0, { ...load, give: STONE }, "no compra eso");
    await ask(0, { ...load, give: HIDES }, "no compra eso");
    await ask(0, { ...load, city: 99 }, "Elegí una ciudad");
    await ask(0, { ...load, amount: 10 }, "por lo menos 50");
    await ask(0, { ...load, amount: 9000 }, "Tus carretas");
    await ask(0, { ...load, town: 2 }, "no es tuyo");
    const free = at(await ask(0), 1).carts;
    let state = await ask(0, load);
    assert.equal(at(state, 1).carts, free - 1000);
    assert.deepEqual(state.marches[0].para.trade, { city: CITY });
    await reopen(arrive());
    state = await ask(0);
    // Nobody knows them there, so this is the worst price.
    const [deal] = news(state, "trato");
    assert.deepEqual(deal.loot, [0, 0, 0, 700, 0]);
    assert.deepEqual(state.marches[0].loot, [0, 0, 0, 700, 0]);
    near(fame(state), 10 + rule(208, 10, 1000, 6));
    // Going again on the same day does not count, and those who know somebody
    // well give a better price.
    await reopen("DELETE FROM march", known(90, { room: 0 }));
    await ask(0, load);
    await reopen(arrive());
    state = await ask(0);
    assert.deepEqual(state.marches[0].loot, [0, 0, 0, 920, 0]);
    near(fame(state), 90);
  });

  test("No way round brings back more than what set out", async (t) => {
    const { ask, reopen } = await open(t);
    // The best price there is, and the best shop.
    await reopen(
      known(100),
      `UPDATE town SET levels='[10,5,5,5,5,10,8,0,0,10]', res='[20000,1000,0,0,0]' WHERE id=1`
    );
    let state = await ask(0, load);
    await reopen(arrive());
    await ask(0);
    await reopen(arrive());
    state = await ask(0);
    const stone = Math.floor(at(state, 1).res[STONE]);
    assert.ok(stone >= 920 && stone < 1000, String(stone));
    const wood = Math.floor(at(state, 1).res[WOOD]);
    state = await ask(0, {
      amount: 920,
      give: STONE,
      op: "cambiar",
      take: WOOD,
      town: 1,
    });
    assert.ok(at(state, 1).res[WOOD] - wood < 920);
  });

  test("What was given in a crisis counts, also from before, and only once", async (t) => {
    const { ask, reopen } = await open(t);
    const gift = (event, food) =>
      `INSERT INTO socorro (event,owner,city,kind,food,gold,at) VALUES (${event},'persona-0',${CITY},1,${food},0,${Date.now() - 1000})`;
    await reopen(gift(1, 400), gift(2, 9000));
    near(fame(await ask(0)), 10 + 5 + 15);
    await reopen();
    near(fame(await ask(0)), 30);
    const now = Date.now();
    await reopen(crisis(FAMINE, 1, now - HOUR, now + DAY));
    await ask(0, { amount: 160, event: 9, op: "socorrer", town: 1 });
    await reopen(arrive());
    near(fame(await ask(0)), 32);
    // Others get nothing out of it.
    assert.deepEqual((await ask(1)).comercio.fama, {});
  });

  test("They forget slowly, and not everything", async (t) => {
    const { ask, reopen } = await open(t);
    await reopen(known(80, { at: Date.now() - 10 * DAY, room: 0 }));
    let state = await ask(0);
    near(fame(state), 75);
    assert.equal(state.comercio.fama[CITY][1], 6);
    await reopen(known(80, { at: Date.now() - 39 * DAY }));
    state = await ask(0);
    near(fame(state), 60.5);
    // In a world twice as fast, twice as much.
    const fast = await open(t, { bindings: { DOMINIOS_PRISA: "2" }, days: 20 });
    await fast.reopen(known(80, { at: Date.now() - 5 * DAY, room: 0 }));
    near(fame(await fast.ask(0)), 75);
  });

  test("A house asks for trust, a market and a price", async (t) => {
    const { ask, reopen } = await open(t);
    const start = { city: CITY, op: "abrircasa", town: 1 };
    await ask(0, start, "no te tienen confianza");
    await reopen(
      known(70),
      `UPDATE town SET levels='[8,5,5,5,5,10,8,0,0,2]' WHERE id=1`
    );
    await ask(0, start, "mercado de nivel 3");
    await reopen(`UPDATE town SET levels='[8,5,5,5,5,10,8,0,0,3]' WHERE id=1`);
    const before = at(await ask(0), 1).res;
    let state = await ask(0, start);
    const paid = before.map((v, r) => Math.round(v - at(state, 1).res[r]));
    for (const [r, v] of paid.entries()) {
      near(v, rule(213, 1, r), 5);
    }
    await ask(0, start, "Ya tenés una casa");
    const [house] = state.comercio.casas;
    assert.equal(house.stock, 0);
    near(house.done, Date.now() + 12 * HOUR, 60_000);
    await ask(0, { city: CITY, op: "acopiar", town: 1 }, "la están levantando");
    // It opens on its own, and only then it begins to work.
    await reopen(
      `UPDATE casa SET done=${Date.now() - 2 * HOUR}, at=${Date.now() - 2 * HOUR}`
    );
    state = await ask(0);
    assert.equal(news(state, "casa").length, 1);
    near(state.comercio.casas[0].stock, 2 * RATE, 4);
    assert.equal(state.comercio.casas[0].rate, RATE);
    // Nobody can have more than what their market allows.
    await reopen("UPDATE casa SET city=1", known(70));
    await ask(0, start, "mercado de nivel 6");
  });

  test("Its store fills up, and a crisis slows it down", async (t) => {
    const { ask, reopen } = await open(t);
    const stock = async (...queries) => {
      await reopen(
        "DELETE FROM casa",
        "DELETE FROM crisis",
        "DELETE FROM socorro",
        "DELETE FROM fama",
        ...queries
      );
      const [{ rate, stock: has }] = (await ask(0)).comercio.casas;
      return [has, rate];
    };
    const now = Date.now();
    const day = now + DAY;
    const all = async (expected, pace, ...queries) => {
      const [has, rate] = await stock(...queries);
      near(has, expected, 4);
      assert.equal(rate, pace);
    };
    await all(TEN, RATE, known(70), house(10));
    await all(rule(216, 1) * RATE, RATE, known(70), house(90));
    await all(10 * BEST, BEST, known(95), house(10));
    // Four of the ten hours were bad.
    const bad = crisis(FAMINE, 1, now - 4 * HOUR, day);
    await all(8 * RATE, RATE * rule(215), known(70), house(10), bad);
    const help = `INSERT INTO socorro (event,owner,city,kind,food,gold,at) VALUES (9,'persona-0',${CITY},1,80,0,${now})`;
    await all(
      9.2 * RATE,
      RATE * rule(215, 1),
      known(70, { aid: 1 }),
      house(10),
      bad,
      help
    );
    // Neither a fair nor what was only announced stop anybody.
    const fair = crisis(FAIR, 1, now - 4 * HOUR, day);
    await all(TEN, RATE, known(70), house(10), fair);
    const soon = crisis(FAMINE, 0, now + HOUR, day);
    await all(TEN, RATE, known(70), house(10), soon);
  });

  test("Carts fetch it, and the ruler takes a part", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1 });
    await reopen(known(70), house(10));
    const fetch = { city: CITY, op: "acopiar", town: 1 };
    const free = at(await ask(0), 1).carts;
    let state = await ask(0, fetch);
    const [cart] = state.marches;
    assert.equal(sum(cart.loot), 0);
    // Empty carts are busy too.
    const { hold } = cart.para.trade;
    assert.ok(hold >= TEN && hold < TEN * 1.1, String(hold));
    assert.equal(at(state, 1).carts, free - hold);
    const store = at(await ask(1), 4).res[STONE];
    await reopen(arrive());
    state = await ask(0);
    const [trip] = news(state, "carga");
    near(trip.paid, TEN / 10, 2);
    near(trip.loot[STONE], TEN * 0.9, 4);
    assert.deepEqual(state.marches[0].loot, trip.loot);
    assert.ok(state.comercio.casas[0].stock < 10);
    assert.equal(state.comercio.casas[0].paid, trip.paid);
    let ruler = await ask(1);
    assert.ok(at(ruler, 4).res[STONE] >= store + TEN / 10 - 1);
    assert.equal(ruler.comercio.gobierno[0].got, trip.paid);
    assert.deepEqual(
      ruler.comercio.gobierno[0].casas.map((c) => [c.user, c.faction, c.shut]),
      [["Persona0", 2, 0]]
    );
    // The tax has a limit and is for those who rule.
    const tax = { city: CITY, op: "gobernar", tax: 20 };
    await ask(2, tax, "no es tuya");
    await ask(1, { ...tax, tax: 21 }, "de 0 a 20");
    await ask(1, { ...tax, tax: -1 }, "de 0 a 20");
    ruler = await ask(1, tax);
    assert.equal(ruler.comercio.gobierno[0].tax, 20);
    await reopen("DELETE FROM march", "UPDATE casa SET stock=1000");
    await ask(0, fetch);
    await reopen(arrive());
    near(news(await ask(0), "carga")[0].paid, 200, 2);
    // Another ruler begins with the usual one, and without a ruler nobody asks.
    const visit = async (owner) => {
      await reopen(
        "DELETE FROM march",
        "UPDATE casa SET stock=1000",
        `UPDATE town SET owner=${owner} WHERE id=4`
      );
      await ask(0, fetch);
      await reopen(arrive());
      return news(await ask(0), "carga")[0].paid;
    };
    near(await visit("'persona-2'"), 100, 2);
    assert.equal(await visit("NULL"), 0);
  });

  test("Carts that go on their own", async (t) => {
    const { ask, reopen } = await open(t);
    await reopen(known(70), house(10));
    const plan = { city: CITY, every: 12, op: "acopiar", town: 1 };
    await ask(0, { ...plan, every: 5 }, "cada cuánto");
    let state = await ask(0, plan);
    assert.equal(state.marches.length, 1);
    near(state.comercio.casas[0].next, Date.now() + 12 * HOUR, 60_000);
    await reopen(arrive());
    state = await ask(0);
    assert.equal(state.marches[0].loot[STONE] >= TEN - 10, true);
    // Nobody is told of each one.
    assert.deepEqual(news(state, "carga"), []);
    await reopen(arrive());
    await ask(0);
    // Its time has just come, with ten hours of work inside.
    const due = (stock = 1400) =>
      `UPDATE casa SET next=${Date.now() - 1000}, stock=${stock}, at=${Date.now()}`;
    await reopen(due());
    state = await ask(0);
    assert.equal(state.marches.length, 1);
    // Without room, without carts or without much to fetch, they wait.
    const why = async (...queries) => {
      await reopen("DELETE FROM march", due(), ...queries);
      const next = await ask(0);
      assert.equal(next.marches.length, 0);
      const [one] = next.comercio.casas;
      near(one.next, Date.now() + 12 * HOUR, 60_000);
      return one.why;
    };
    assert.equal(await why("UPDATE casa SET stock=0"), "poco");
    assert.equal(
      await why("UPDATE town SET res='[9000,9000,9000,90000,0]' WHERE id=1"),
      "lleno"
    );
    assert.equal(
      await why(
        "UPDATE town SET res='[9000,9000,9000,0,0]', levels='[8,5,5,5,5,10,8,0,0,0]' WHERE id=1"
      ),
      "carretas"
    );
    assert.equal(await why("UPDATE casa SET town=3"), "destino");
    state = await ask(0, { ...plan, every: 0 });
    assert.deepEqual(
      [state.comercio.casas[0].every, state.comercio.casas[0].next],
      [0, 0]
    );
    // After weeks with other code there is one cart, and not one for each day.
    await reopen(
      "DELETE FROM march",
      "UPDATE town SET levels='[8,5,5,5,5,10,8,0,0,8]' WHERE id=1",
      `UPDATE casa SET town=1, every=4, stock=3000, next=${Date.now() - 20 * DAY}`
    );
    assert.equal((await ask(0)).marches.length, 1);
  });

  test("To attack a city is to leave it", async (t) => {
    const { ask, reopen } = await open(t);
    await reopen(known(80), house(10));
    let state = await ask(0, seize);
    near(fame(state), 50);
    assert.deepEqual(state.comercio.casas, []);
    near(news(state, "perdida")[0].loot[STONE], TEN, 4);
    // Calling them back does not mend it.
    const [army] = state.marches;
    await reopen(known(70));
    await ask(
      0,
      { city: CITY, op: "abrircasa", town: 1 },
      "Tu ejército va contra"
    );
    state = await ask(0, { march: army.id, op: "volver" });
    assert.deepEqual(state.comercio.casas, []);
    // What they had been does not hold them up any more.
    await reopen(
      "DELETE FROM march",
      known(80),
      "UPDATE town SET troops='[60,40,20,0]' WHERE id=1"
    );
    await ask(0, seize);
    await reopen(`UPDATE fama SET at=${Date.now() - 60 * DAY}`);
    near(fame(await ask(0)), 37.5);
  });

  test("Plundering next to a city is not forgotten at once", async (t) => {
    const { ask, reopen } = await open(t);
    await reopen(known(70), "UPDATE town SET troops='[1,0,0,0]' WHERE id=2");
    const [x, y] = cells[1];
    assert.ok(Math.hypot(x - X, y - Y) <= rule(211));
    await ask(0, { ...seize, x, y });
    await reopen(arrive());
    const state = await ask(0);
    assert.ok(state.reports.find((r) => r.kind === "batalla").won);
    near(fame(state), 62);
  });

  test("The ruler can close one, with notice and paying for a part", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1 });
    await reopen(known(70), house(10));
    const order = { casa: 7, city: CITY, op: "gobernar" };
    await ask(2, order, "no es tuya");
    await ask(1, { ...order, casa: 8 }, "ya no está");
    let ruler = await ask(1, order);
    near(ruler.comercio.gobierno[0].casas[0].shut, Date.now() + DAY, 60_000);
    await ask(1, order, "Ya le avisaste");
    let state = await ask(0);
    const [notice] = news(state, "aviso");
    // It says what happens, and not who decided it.
    assert.deepEqual(Object.keys(notice).sort(), [
      "at",
      "city",
      "id",
      "kind",
      "place",
      "seen",
      "stage",
      "until",
    ]);
    // If it changes hands the new ruler has nothing to do with it.
    await reopen(
      "UPDATE town SET owner='persona-2' WHERE id=4",
      `UPDATE casa SET shut=${Date.now() + HOUR}`
    );
    ruler = await ask(2);
    assert.equal(ruler.comercio.gobierno[0].casas[0].shut, 0);
    assert.ok((await ask(0)).comercio.casas[0].shut > 0);
    await reopen(`UPDATE casa SET shut=${Date.now() - 500}`);
    state = await ask(0);
    assert.equal(news(state, "sigue").length, 1);
    assert.equal(state.comercio.casas[0].shut, 0);
    // This time they stay until the end.
    await ask(2, order);
    await reopen(
      `UPDATE casa SET shut=${Date.now() - 500}, stock=1000, at=${Date.now() - 500}`
    );
    state = await ask(0);
    assert.deepEqual(state.comercio.casas, []);
    const back = [0, 1, 2, 3, 4].map(
      (r) => rule(213, 1, r) / 2 + (r === STONE ? 1000 : 0)
    );
    assert.deepEqual(news(state, "cerrada")[0].loot, back);
    assert.deepEqual(
      state.marches.map((m) => [m.kind, m.loot]),
      [["comercio", back]]
    );
  });

  test("Whoever closes their own gets the goods and nothing else", async (t) => {
    const { ask, reopen } = await open(t);
    await reopen(known(70), house(10));
    const state = await ask(0, { city: CITY, op: "cerrarcasa" });
    assert.deepEqual(state.comercio.casas, []);
    near(sum(state.marches[0].loot), TEN, 4);
    await ask(0, { city: CITY, op: "cerrarcasa" }, "No tenés una casa");
  });

  test("Nothing in here tells who rules a city", async (t) => {
    const look = async (ruler) => {
      const { ask, reopen } = await open(t, { ruler });
      await reopen(known(70), house(10));
      if (ruler !== null) {
        await ask(ruler, { city: CITY, op: "gobernar", tax: 17 });
      }
      const { casas, fama, gobierno } = (await ask(0)).comercio;
      const [{ done: _, stock: __, ...rest }] = casas;
      return { fama: Object.keys(fama), gobierno, rest };
    };
    const [none, one] = await Promise.all([look(null), look(1)]);
    assert.deepEqual(none, one);
    assert.deepEqual(none.gobierno, []);
  });

  test("In a world twice as fast everything takes half", async (t) => {
    const { ask, reopen } = await open(t, {
      bindings: { DOMINIOS_PRISA: "2" },
      days: 20,
      ruler: 1,
    });
    await reopen(known(70));
    let state = await ask(0, { city: CITY, op: "abrircasa", town: 1 });
    near(state.comercio.casas[0].done, Date.now() + 6 * HOUR, 60_000);
    await reopen("DELETE FROM casa", house(5));
    state = await ask(0);
    near(state.comercio.casas[0].stock, TEN, 4);
    state = await ask(1, { casa: 7, city: CITY, op: "gobernar" });
    near(
      state.comercio.gobierno[0].casas[0].shut,
      Date.now() + 12 * HOUR,
      60_000
    );
  });

  test("Once the season is over everything stays as it was", async (t) => {
    const { ask, reopen } = await open(t, { ruler: 1 });
    await reopen(
      `UPDATE era SET start=${Date.now() - 90 * DAY - 5 * HOUR}`,
      known(80, { at: Date.now() - 53 * HOUR }),
      house(10, { every: 4, next: Date.now() - 500 })
    );
    const state = await ask(0);
    // Five of the ten hours, and two of the days, came before the end.
    near(state.comercio.casas[0].stock, TEN / 2, 4);
    near(fame(state), 79);
    assert.deepEqual(state.marches, []);
    assert.equal(state.comercio.casas[0].next, 0);
    await ask(0, load, "La temporada terminó");
    await ask(0, { city: 1, op: "abrircasa", town: 1 }, "La temporada terminó");
    await ask(1, { city: CITY, op: "gobernar", tax: 5 }, "terminó");
  });

  test("Whoever leaves is forgotten, also if other code was running", async (t) => {
    const { ask, reopen, world } = await open(t, { ruler: 1 });
    await reopen(known(70), house(10), known(70, { n: 1 }));
    await ask(1, { city: CITY, op: "gobernar", tax: 5 });
    // The disk would refuse this if anything of theirs was left.
    const gone = (n) =>
      ["casa", "fama", "fisco"].map(
        (table) =>
          `INSERT INTO prueba SELECT count(*) FROM ${table} WHERE owner='persona-${n}'`
      );
    const { status } = await world("olvidar", { id: "persona-1" });
    assert.equal(status, 200);
    await reopen("CREATE TABLE prueba (n INTEGER CHECK (n=0))", ...gone(1));
    assert.equal((await ask(0)).comercio.casas.length, 1);
    // An account that was removed by code that did not know about this.
    await reopen("DELETE FROM player WHERE id='persona-0'");
    await ask(2);
    await reopen(...gone(0));
  });
});
