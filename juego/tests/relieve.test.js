import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { banks, meet, read, surface, through } from "../src/lineas.js";
import { arrange, gather, looks, rule } from "../src/rotulos.js";

const at = (path) => new URL(`../${path}`, import.meta.url);
const MAP = "public/caudillos/mapa/1/",
  LINES = "public/caudillos/mapa/lineas-2/";
const lines = (name) => {
  const b = readFileSync(at(LINES + name));
  return read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const missing = JSON.parse(readFileSync(at("art/mapa-faltan.json")));
/** Writes down what would be drawn. */
const pen = () => {
  const said = [];
  return new Proxy(said, {
    get: (_, name) =>
      name === "said" ? said : (...values) => said.push([name, ...values]),
  });
};

test("La pirámide está entera: cada cuadro existe o es puro mar", () => {
  for (const p of [8, 16, 32, 64]) {
    const files = new Set(readdirSync(at(`${MAP}${p}`)));
    const sea = new Set(missing[p].map(([x, y]) => `${x}-${y}.webp`));
    for (let y = 0; y * 512 < 248 * p; y++)
      for (let x = 0; x * 512 < 228 * p; x++) {
        const name = `${x}-${y}.webp`;
        assert(files.has(name) !== sea.has(name), `${p}/${name}`);
      }
  }
});
test("El mapa entero pesa menos de 30 MB", () => {
  const weigh = (dir) =>
    readdirSync(at(dir), { withFileTypes: true }).reduce(
      (sum, f) =>
        sum +
        (f.isDirectory()
          ? weigh(`${dir}${f.name}/`)
          : statSync(at(dir + f.name)).size),
      0,
    );
  assert(weigh(MAP) + weigh(LINES) < 30e6);
});
test("Las líneas se leen enteras y caen adentro del país", () => {
  for (const name of ["lejos.bin", "medio.bin", "cerca-2-2.bin"]) {
    const { water, rivers, borders } = lines(name);
    assert(water.length && rivers.length && borders.length, name);
    for (const { size, box } of rivers) {
      assert(size >= 0 && size <= 6, name);
      assert(meet(box, [-2, -2, 230, 250]), name);
    }
    for (const { size } of borders) assert(size >= 0 && size <= 2, name);
    for (const { box, rings } of water) {
      assert(box[0] < box[2] && box[1] < box[3], name);
      for (const r of rings) assert(r.length >= 6, name);
    }
  }
});
test("El Río de la Plata es agua y Córdoba es tierra", () => {
  const { water } = lines("medio.bin");
  const wet = (x, y) => {
    let inside = false;
    for (const { rings } of water)
      for (const r of rings)
        for (let n = 0, m = r.length - 2; n < r.length; m = n, n += 2)
          if (
            r[n + 1] > y !== r[m + 1] > y &&
            x < ((r[m] - r[n]) * (y - r[n + 1])) / (r[m + 1] - r[n + 1]) + r[n]
          )
            inside = !inside;
    return inside;
  };
  const cell = (lon, lat) => [(lon + 74.6) / 0.125, (-14.2 - lat) / 0.11];
  assert(wet(...cell(-57.2, -35.1)));
  assert(!wet(...cell(-64.2, -31.4)));
});
test("La orilla no dibuja los cortes entre pedazos de agua", () => {
  const w = {
    box: [0, 0, 4, 4],
    rings: [Float32Array.from([0, 0, 3, 1, 2, 4, 0, 4])],
  };
  const shore = pen(),
    whole = pen();
  banks(w, shore);
  surface(w, whole);
  assert.deepEqual(shore.said, [
    ["moveTo", 0, 0],
    ["lineTo", 3, 1],
    ["lineTo", 2, 4],
  ]);
  assert.equal(whole.said.length, 5);
});
test("Un camino pasa por el medio de sus casillas y llega a las puntas", () => {
  const path = pen();
  through(
    [
      [1, 1],
      [2, 1],
      [3, 2],
    ],
    path,
  );
  assert.deepEqual(path.said[0], ["moveTo", 1.5, 1.5]);
  assert.deepEqual(path.said.at(-1), ["lineTo", 3.5, 2.5]);
});

const label = (text, x, y, rank, more) => ({
  text,
  x,
  below: y + 10,
  above: y - 30,
  w: text.length * 7,
  rank,
  ...more,
});
test("Los nombres no se pisan y los importantes entran primero", () => {
  const list = [];
  for (let n = 0; n < 60; n++)
    list.push(label("Villa " + n, (n * 37) % 300, (n * 53) % 200, n % 9));
  list.push(label("Santa Fe", 150, 100, 50));
  const placed = arrange(list);
  assert(placed.some((l) => l.text === "Santa Fe"));
  assert(placed.length > 8 && placed.length < 61);
  const box = (l) => [l.x - l.w / 2, l.top, l.x + l.w / 2, l.top + 19];
  placed.forEach((a, n) => {
    for (const b of placed.slice(n + 1)) assert(!meet(box(a), box(b)));
  });
});
test("Los pueblos propios siempre llevan su nombre", () => {
  const mine = label("San Lorenzo", 100, 100, 99, { must: true, of: 1 });
  const wall = [{ of: 2, box: [0, 0, 400, 400] }];
  assert.equal(arrange([mine], wall).length, 1);
  assert.equal(arrange([{ ...mine, must: false }], wall).length, 0);
});
test("De lejos los pueblos se juntan, sin perder ninguno ni tapar ciudades", () => {
  const towns = [];
  for (let n = 0; n < 40; n++)
    towns.push({ id: n, x: n % 8, y: n >> 3, faction: n % 3 });
  towns.push({ id: 90, x: 2, y: 2, city: 3 }, { id: 91, x: 3, y: 2, mine: 1 });
  const { alone, groups } = gather(towns, 5);
  assert(alone.some((t) => t.city) && alone.some((t) => t.mine));
  assert.equal(alone.length + groups.reduce((n, g) => n + g.count, 0), 42);
  assert(groups.length > 0 && groups.length < 9);
  assert.equal(gather(towns, 21).groups.length, 0);
});
test("Un pueblo se ve más grande a medida que crece", () => {
  const seen = Array.from({ length: 100 }, (_, n) => looks(n));
  assert.deepEqual([...new Set(seen)], [0, 1, 2, 3]);
  assert.deepEqual(
    seen,
    [...seen].sort((a, b) => a - b),
  );
});
test("La regla mide leguas redondas y entra en la pantalla", () => {
  for (let s = 1.5; s < 64; s *= 1.3) {
    const { leagues, wide } = rule(s);
    assert([1, 2, 5, 10, 20, 50, 100, 200].includes(leagues));
    assert(wide <= 111 && wide > 25, `${s} ${wide}`);
  }
});
