import { test } from "node:test";
import assert from "node:assert/strict";
import { Calm } from "../src/calma.js";

/** Ten minutes in a place with `crowd` of each kind. */
function listen(crowd) {
  const calm = new Calm(),
    heard = [],
    kinds = ["vaca", "perro", "pico", "pregon", "ave", "carro"];
  const offers = () =>
    kinds.flatMap((kind) =>
      Array.from({ length: crowd }, () => ({
        kind,
        gain: 0.1 + Math.random() * 0.1,
        odds: 1,
        rest: 40,
      })),
    );
  for (let t = 0; t < 600; t += 0.24) {
    const o = calm.turn(0.24, offers);
    if (!o) continue;
    heard.push({ t, kind: o.kind });
    calm.took(2);
  }
  return heard;
}
test("Nunca suenan dos cosas a la vez ni la misma dos veces seguidas", () => {
  const heard = listen(8);
  assert(heard.length > 20);
  for (let i = 1; i < heard.length; i++) {
    assert(heard[i].t - heard[i - 1].t > 7);
    assert.notEqual(heard[i].kind, heard[i - 1].kind);
  }
});
test("Una ciudad no hace más ruido que un rancho", () => {
  const few = listen(1).length,
    many = listen(40).length;
  assert(many < few * 1.35, `${few} y ${many}`);
  assert(many <= 75, String(many));
});
test("Una voz hace callar al resto", () => {
  const calm = new Calm([0, 0]);
  calm.hold(8);
  const offers = () => [{ kind: "vaca", gain: 1, odds: 1, rest: 1 }];
  assert.equal(calm.turn(7, offers), null);
  assert.equal(calm.turn(2, offers).kind, "vaca");
});
