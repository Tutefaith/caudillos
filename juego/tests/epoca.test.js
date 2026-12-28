// What history changes, in words: the effects, the Restorer and the end.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { CAPITULOS, OBRAS, PROLOGO } from "../src/capitulos.js";
import { because, customs, effect, ending, MARCHES } from "../src/epoca.js";
import { rulebook } from "../src/game.js";
import { scoreSheet } from "../src/marcador.js";

const rule = rulebook(
  new WebAssembly.Module(readFileSync("../reglas/engine.wasm")),
);
const of = (id) => CAPITULOS.findIndex((c) => c.id === id);
const facciones = [3, 2, 0, 1, 4].map((faction, n) => ({
  faction,
  points: 500 - 100 * n,
  cities: 1,
  daily: 0,
}));
const final = {
  batallas: 1240,
  conquistas: 31,
  pueblos: 1,
  ganadores: [{ user: "Ana" }, { user: "<b>Luz" }, { user: "Tito" }],
};

test("Every change can be told, and says the number of the rules", () => {
  let told = 0;
  CAPITULOS.forEach((c, n) => {
    const text = effect(rule, n);
    if (n < PROLOGO) assert.equal(text, "");
    if (!text) return;
    told++;
    assert.doesNotMatch(text, /undefined|NaN|\b0\s%/);
    assert.match(text, /^[A-Z].*\.$/);
  });
  assert.ok(told >= 16);
  assert.equal(
    effect(rule, of("andes")),
    "Las marchas que salen de Cuyo y Chile tardan un 15\u00a0% menos.",
  );
  assert.equal(
    effect(rule, of("exodo")),
    "Los saqueos a pueblos del norte se llevan la mitad.",
  );
  assert.match(effect(rule, of("bloqueo")), /20\s% menos.*contrabandistas/);
  assert.match(effect(rule, of("pacto")), /20\s% más/);
  // In Mendoza they notice, in Buenos Aires they do not.
  const day = rule(72, of("andes")) + 0.1;
  assert.ok(because(rule, day, MARCHES, 12));
  assert.equal(because(rule, day, MARCHES, 1), "");
  assert.deepEqual(
    [
      customs(undefined, 1),
      customs({ faction: 1 }, 1),
      customs({ faction: 2 }, 1),
    ],
    [0, 1, 2],
  );
});

test("The last pages tell what happened there and what happened here", () => {
  const { paginas } = ending({ facciones, final }, 2);
  assert.equal(paginas.length, 3);
  for (const { lamina, obra, texto } of paginas) {
    assert.ok(OBRAS[obra]);
    assert.ok(existsSync("public/caudillos/historia/" + lamina));
    assert.doesNotMatch(texto, /undefined|NaN| {2}/);
  }
  assert.match(paginas[1].texto, /los Federales del Litoral, con 500 puntos/);
  assert.match(paginas[1].texto, /Tu facción terminó en el puesto 2\./);
  assert.match(paginas[2].texto, /Ana, <b>Luz y Tito\. Hubo 1\.240 batallas/);
  assert.match(paginas[2].texto, /cambiaron 31 veces de manos.*1 pueblo\./);
  // Nobody ruled anything, and nobody to name.
  const empty = ending(
    {
      facciones: facciones.map((f) => ({ ...f, points: 0 })),
      final: { batallas: 0, conquistas: 1, pueblos: 0, ganadores: [] },
    },
    undefined,
  );
  assert.match(empty.paginas[1].texto, /sin dueño/);
  assert.match(empty.paginas[2].texto, /^Hubo 0 batallas, una ciudad/);
});

test("The table says who holds the place of Rosas and offers to join", () => {
  const start = rule(80, 0, 1);
  const sheet = (day, more, me) =>
    scoreSheet(
      { facciones, caudillos: [], ...more },
      { day, pace: 1, rule },
      { banner: () => "", mine: 2, user: "Ana", ...me },
    );
  assert.match(sheet(start - 3), /En 3 días, la facción que vaya primera/);
  const power = { restaurador: { faction: 3, coalicion: 4 } };
  const out = sheet(start + 1, power);
  assert.match(out, /Federales del Litoral<\/b>: van primeros/);
  assert.match(out, /data-swear/);
  assert.match(out, /Son 4 caudillos/);
  // Alone, it is not told as if they were many.
  const lone = { restaurador: { faction: 3, coalicion: 1 } };
  assert.match(sheet(start + 1, lone), /hay un solo caudillo/);
  assert.match(sheet(start + 1, lone, { allies: true }), /nadie más/);
  assert.doesNotMatch(sheet(start + 1, power, { allies: true }), /data-swear/);
  const own = sheet(start + 1, power, { mine: 3 });
  assert.match(own, /es de tu facción/);
  assert.doesNotMatch(own, /data-swear/);
  const over = sheet(91, { final });
  assert.match(over, /data-ending/);
  assert.doesNotMatch(over, /Restaurador/);
});
