import { test } from "node:test";
import assert from "node:assert/strict";
import { council, MATTERS } from "../src/cabildo.js";

const wares = ["Alimento", "Madera", "Oro", "Piedra", "Cueros"];
const at = (cabildo) =>
  council({
    faces: wares,
    family: () => 12,
    fmt: String,
    icon: "",
    pace: () => 2,
    safe: (text) => text.replaceAll("<", "&lt;"),
    span: (s) => `${s / 3600} h`,
    state: () => ({ cabildo, towns: [{ id: 1, name: "La <Aguada>" }] }),
    tile: () => "",
    wares,
  });
const words = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

test("Every matter has two answers and says what comes of each", () => {
  const answers = [
    { goods: [0, 120, 0, 120, 0] },
    { hours: 3 },
    { families: 1 },
    { lancers: 5 },
    { fame: 2 },
  ];
  for (const [kind, matter] of MATTERS.entries()) {
    assert.equal(matter.say.length, 2);
    for (const answer of answers) {
      const html = at({
        answers: [answer, answers[0]],
        kind,
        town: 1,
        waiting: 1,
      }).hearing({ id: 1 });
      assert.match(html, new RegExp(`data-verdict="1" data-matter="${kind}"`));
      assert.doesNotMatch(words(html), /undefined|NaN/);
    }
  }
  const say = (answer) =>
    words(
      at({ answers: [answer, {}], kind: 1, town: 1, waiting: 1 }).hearing({
        id: 1,
      }),
    );
  // In a world twice as fast the hours are half as long.
  assert.match(say({ hours: 3 }), /Termina 1.5 h antes/);
  assert.match(say({ families: 1 }), /12 personas/);
  assert.match(
    say({ goods: [0, 120, 0, 120, 0] }),
    /\+120 madera \+120 piedra/,
  );
  // What does not fit is told before choosing.
  const offered = [0, 120, 0, 120, 0];
  assert.match(
    say({ goods: [0, 120, 0, 0, 0], offered }),
    /\+120 madera \+0 de 120 piedra/,
  );
  assert.match(say({ goods: [0, 0, 0, 0, 0], offered }), /No entra nada/);
});
test("It tells how many wait, and is quiet when none does", () => {
  const seen = (waiting, t) =>
    words(
      at({ answers: [{ fame: 2 }, {}], kind: 6, town: 1, waiting }).hearing(t),
    );
  assert.equal(seen(0, {}), "");
  assert.equal(at(undefined).hearing({}), "");
  assert.equal(at(null).hearing({}), "");
  assert.doesNotMatch(seen(1, {}), /Espera/);
  assert.match(seen(2, {}), /En La &lt;Aguada>\. .*Espera otro asunto más/);
  assert.match(seen(3, {}), /Esperan 2 asuntos más/);
  // A matter that this page does not know yet.
  assert.equal(
    at({ answers: [], kind: 99, town: 1, waiting: 1 }).hearing({}),
    "",
  );
});
