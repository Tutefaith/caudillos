import { test } from "node:test";
import assert from "node:assert/strict";
import { calendar, ceiling, metricsPage } from "../src/metricas.js";

const blank = {
  now: Date.parse("2026-12-26T15:00:00Z"),
  today: "2026-12-26",
  month: "2026-11-27",
  people: {
    accounts: 0,
    today: 0,
    leaders: 0,
    online: 0,
    day: 0,
    week: 0,
    month: 0,
    since: null,
  },
  days: [],
  back: [
    { n: 0, back: 0 },
    { n: 0, back: 0 },
  ],
  latest: [],
  tallies: [],
  speed: [],
  machines: [],
  errors: [],
  origins: [],
  world: {
    annals: [],
    factions: [],
    rulers: 0,
    towns: 0,
    cities: 0,
    live: { marches: 0, battles: 0 },
  },
};

test("El calendario incluye los días en que no entró nadie", () => {
  const days = calendar("2026-12-30", "2027-01-02", [
    { day: "2026-12-31", active: 3, fresh: 1, minutes: 40 },
  ]);
  assert.deepEqual(
    days.map((d) => [d.day, d.active]),
    [
      ["2026-12-30", 0],
      ["2026-12-31", 3],
      ["2027-01-01", 0],
      ["2027-01-02", 0],
    ],
  );
});

test("La escala llega siempre a un número redondo", () => {
  assert.deepEqual(
    [0, 3, 5, 9, 11, 37, 41, 100, 1001].map(ceiling),
    [4, 4, 6, 10, 20, 40, 60, 100, 2000],
  );
});

test("Cada link muestra cuántos llegan, se registran y siguen", () => {
  assert.ok(metricsPage(blank).includes("Todavía no llegó nadie por un link"));
  const page = metricsPage({
    ...blank,
    origins: [
      { link: "x-video", came: 40, joined: 10, due: 8, stayed: 2 },
      { link: "reddit", came: 3, joined: 1, due: 0, stayed: 0 },
      { link: "<b>", came: 1, joined: 0, due: 0, stayed: 0 },
      { link: "", came: 0, joined: 5, due: 5, stayed: 1 },
    ],
  });
  assert.ok(page.includes("<td>10 · 25 %</td><td>2 de 8 · 25 %</td>"));
  assert.ok(page.includes("<td>faltan días</td>"));
  assert.ok(page.includes("<td>Sin link</td><td>–</td><td>5</td>"));
  assert.ok(page.includes("<td>&lt;b&gt;</td>"));
  assert.ok(!/NaN|undefined/.test(page));
});

test("Las métricas se entienden sin datos y no dejan pasar HTML ajeno", () => {
  const empty = metricsPage(blank);
  assert.ok(!/NaN|undefined|Infinity/.test(empty));
  assert.ok(empty.includes("faltan días para saberlo"));
  const full = metricsPage({
    ...blank,
    days: [{ day: "2026-12-26", active: 7, fresh: 2, minutes: 91, played: 5 }],
    back: [
      { n: 4, back: 1 },
      { n: 0, back: 0 },
    ],
    tallies: [{ what: "orden:marchar", n: 1200 }],
    errors: [{ text: "<img onerror=x>", n: 2, last: blank.now - 7_200_000 }],
  });
  assert.ok(full.includes("25 %") && full.includes("1 de 4"));
  assert.ok(full.includes("13 min") && full.includes("1.200"));
  assert.ok(full.includes("hace 2 h") && !full.includes("<img"));
});
