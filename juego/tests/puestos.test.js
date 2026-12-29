import { test } from "node:test";
import assert from "node:assert/strict";
import { passers } from "../src/puestos.js";

const on = {
  loot: (goods) => (goods.some(Boolean) ? `[${goods}]` : ""),
  tile: (icon) => `<${icon}>`,
};
const lines = (list) => passers(list, on).split('<div class="line">').slice(1);

test("El puesto cuenta quién pasó y por qué no pagó", () => {
  assert.match(passers([], on), /Todavía no pasó nadie/);
  assert.match(passers(undefined, on), /Todavía no pasó nadie/);
  const [carts, army, broke, free] = lines([
    { user: "Ana", cart: true, loot: [0, 40, 0, 0, 0] },
    { user: "Beto" },
    { user: "Ciro", cart: true, loot: [0, 0, 0, 0, 0] },
    { user: "<b>Dora", why: "dos" },
  ]);
  assert.match(carts, /<carreta>.*Carretas de Ana.*Dejaron.*\[0,40,0,0,0\]/);
  assert.match(army, /<jinete>.*Tropa de Beto.*Pagó el peaje/);
  assert.match(broke, /No tenían con qué pagar/);
  assert.match(free, /Gratis: ya pagó dos peajes/);
  assert(!free.includes("<b>Dora"));
});
test("Un chasqui no se distingue de quien vuelve a su casa", () => {
  const [line] = lines([{ why: "vuelve" }]);
  assert.match(line, /<jinete><span>Jinetes de paso/);
  assert.match(line, /volvían a su casa o llevaban noticias/);
});
