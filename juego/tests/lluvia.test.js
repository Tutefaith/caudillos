import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { blur, Showers } from "../src/chaparron.js";
import { census } from "../src/barrio.js";
import { rulebook } from "../src/game.js";
import {
  AGAIN,
  COMES,
  Downpour,
  LEAVES,
  LOOP,
  patter,
  STAYS,
  thunder,
} from "../src/goteo.js";
import { drops, showers, skyOf } from "../src/lluvia.js";
import { Life } from "../src/vida.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const [CORRIENTES, MENDOZA] = [4, 12];

test("Llueve igual para todos, y nunca donde hay sequía", () => {
  let wet = 0;
  for (let day = 0; day < 90; day += 1 / 24) {
    const sky = skyOf(rule, CORRIENTES, day);
    assert.deepEqual(sky, skyOf(rule, CORRIENTES, day));
    assert(sky.wet >= sky.rain - 1e-9);
    if (sky.rain) wet++;
    assert.deepEqual(skyOf(rule, CORRIENTES, day, true), { rain: 0, wet: 0 });
    const all = showers(rule, day),
      without = showers(rule, day, [CORRIENTES]);
    assert(all.length < 16);
    assert.deepEqual(
      without,
      all.filter(([p]) => p !== CORRIENTES),
    );
  }
  assert(wet > 90 * 24 * 0.12 && wet < 90 * 24 * 0.32, String(wet));
  assert.deepEqual(skyOf(rule, CORRIENTES, undefined), { rain: 0, wet: 0 });
  assert(rule(482, CORRIENTES, 0) > 4 * rule(482, MENDOZA, 0));
});

test("Con gráficos livianos caen pocas gotas, y sin movimiento ninguna", () => {
  const [full, splashes] = drops(1, 450);
  assert(full > 200 && full <= 420 && splashes > 0);
  const [few, none] = drops(1, 450, { light: true });
  assert(few > 0 && few < full / 3 && none === 0);
  assert.deepEqual(drops(1, 450, { still: true }), [0, 0]);
  assert.deepEqual(drops(0, 450), [0, 0]);
  // Seen from far away there are not more and more.
  assert(drops(1, 5000)[0] <= 420);
});

test("La mancha del mapa es suave y queda en su lugar", () => {
  const cols = 30,
    rows = 20,
    one = new Float32Array(cols * rows);
  one[10 * cols + 15] = 1;
  const soft = blur(one, cols, rows, 2);
  assert(Math.abs(soft.reduce((a, b) => a + b, 0) - 1) < 1e-5);
  assert.equal(soft[10 * cols + 15], soft[8 * cols + 13]);
  assert(Math.abs(soft[10 * cols + 18]) < 1e-9);
  const map = new Showers(cols, rows, Array(cols * rows).fill(1));
  assert.equal(map.set([]), false);
});

/** Energy of a sound between two pitches, by a slow and plain transform. */
function band(data, rate, from, to, step) {
  let sum = 0;
  for (let f = from; f < to; f += step) {
    let [a, b] = [0, 0];
    for (let i = 0; i < data.length; i++) {
      const w = (2 * Math.PI * f * i) / rate;
      a += data[i] * Math.cos(w);
      b += data[i] * Math.sin(w);
    }
    sum += a * a + b * b;
  }
  return sum;
}
test("La lluvia suena a gotas y no a estática", () => {
  const rate = 8000,
    data = patter(rate);
  assert.equal(data.length, rate * LOOP);
  assert(data.every((v) => Math.abs(v) < 1.2));
  const part = data.slice(0, rate);
  // Static has as much of the high as of the low. Here nearly all is low.
  const low = band(part, rate, 60, 1200, 20),
    high = band(part, rate, 2000, 3900, 20);
  assert(high < low * 0.02, `${high / low}`);
  // And it never stops, while drops have quiet between them.
  const pieces = [];
  for (let i = 0; i < data.length; i += 80)
    pieces.push(
      Math.sqrt(data.slice(i, i + 80).reduce((s, v) => s + v * v, 0) / 80),
    );
  const sorted = [...pieces].sort((a, b) => a - b),
    [quiet, loud] = [0.25, 0.95].map(
      (q) => sorted[Math.floor(sorted.length * q)],
    );
  assert(loud > quiet * 5, `${quiet} y ${loud}`);
  // The end meets the beginning without a click.
  assert(Math.abs(data[0] - data.at(-1)) < 0.12);
});
test("El trueno es grave, empieza y termina en silencio", () => {
  const rate = 4000,
    data = thunder(rate);
  assert(Math.abs(data[0]) < 0.01 && Math.abs(data.at(-1)) < 0.01);
  const part = data.slice(rate / 2, rate * 1.5);
  assert(band(part, rate, 400, 1900, 25) < band(part, rate, 10, 200, 5) * 0.05);
});
test("Se va apagando aunque siga lloviendo, y tarda en volver", () => {
  const d = new Downpour(),
    heard = [];
  let thunders = 0;
  for (let t = 0; t < 3600; t += 0.4) {
    const o = d.turn(0.4, 1);
    heard.push(o.gain);
    if (o.thunders) thunders++;
  }
  const loud = heard.filter((g) => g > 0).length * 0.4,
    whole = COMES + STAYS + LEAVES;
  // An hour of rain is heard for less than eight minutes.
  assert(loud > whole * 2 && loud < 480, String(loud));
  assert(thunders >= 6 && thunders <= 18, String(thunders));
  // Little by little, both ways.
  for (let i = 1; i < heard.length; i++)
    assert(Math.abs(heard[i] - heard[i - 1]) < 0.14);
  assert(AGAIN >= 600);
  const dry = new Downpour();
  for (let t = 0; t < 900; t += 0.4)
    assert.deepEqual(dry.turn(0.4, 0), { gain: 0, thunders: false });
});

test("Bajo la lluvia la gente se refugia, y después vuelve a salir", () => {
  const life = new Life({
      ...{ id: 7, map: 1, levels: [5, 4, 4, 3, 3, 5, 4, 3, 2, 3, 2, 0, 0] },
      ...{ troops: [8, 4, 2], hero: true, tint: [1, 1, 1] },
      ...{ busy: [], solid: [], crowd: census({ people: 300, room: 300 }) },
    }),
    folk = life.agents.filter(
      (a) => /errand|play/.test(a.go) && a.kind !== "cura",
    ),
    outside = () => folk.filter((a) => !a.inside).length;
  const after = (seconds) => {
    let sum = 0;
    for (let t = 0; t < seconds; t += 0.2) {
      life.step(0.2);
      if (t > seconds - 60) sum += outside() / 300;
    }
    return sum;
  };
  const usual = after(120);
  life.pour(1);
  const wet = after(150);
  assert(wet < usual * 0.62, `${usual} y ${wet}`);
  // Somebody always has something to do.
  assert(wet > 1);
  // Those who work do not stop.
  assert(life.agents.some((a) => a.go === "work" && a.state === "act"));
  life.pour(0);
  assert(after(150) > usual * 0.8);
});
