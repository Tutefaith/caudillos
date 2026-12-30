import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { guests, sendBack } from "../src/auxilio.js";
import { envelope } from "../src/recado.js";

const src = new URL("../src/", import.meta.url);
const looking = { pedidos: ["a"], mapa: true, en: "pueblo" };

test("La tropa que se toca es la que se manda de vuelta", () => {
  const g = {
    id: 7,
    place: "Lejos",
    town: 1,
    troops: [8, 0, 4],
    until: 9000,
    user: "Beto",
  };
  const { list } = guests({
    clockTag: String,
    draft: { lent: 7 },
    safe: String,
    state: { auxilio: { aca: [g], afuera: [g] } },
    tile: String,
  });
  const buttons = [
    ...list({ id: 1, name: "Pueblo" }).matchAll(/data-dismiss="([^"]*)"/g),
  ];
  assert.equal(buttons.length, 2);
  for (const [, id] of buttons) {
    const sent = envelope(sendBack(id), looking);
    assert.equal(sent.op, "devolver");
    assert.equal(sent.prestada, 7);
    assert.equal(sent.tropa, true);
  }
});
test("Ninguna orden usa un nombre que la página pisa al mandarla", () => {
  const taken = Object.keys(envelope({}, looking));
  let found = 0;
  for (const file of readdirSync(src).filter((f) => f.endsWith(".js")))
    for (const [order] of readFileSync(new URL(file, src), "utf8").matchAll(
      /\{[^{}]*\bop: [^{}]*\}/g,
    )) {
      found++;
      for (const name of taken)
        assert.doesNotMatch(
          order,
          new RegExp(`[{,]\\s*${name}\\s*[:,}]`),
          `${file}: ${order}`,
        );
    }
  assert(found > 40, String(found));
});
