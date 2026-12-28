import { test } from "node:test";
import assert from "node:assert/strict";
import { reportsPage } from "../src/denuncias.js";

test("Una denuncia muestra el contexto sin dejar entrar código", () => {
  const html = reportsPage([
    {
      message: 7,
      text: "<img src=x onerror=alert(1)>",
      room: "d",
      before: [{ user: "Ana", text: "<script>" }],
      at: 0,
      n: 1,
      why: "spam",
      user: "Benicio",
      hidden: 0,
      record: 2,
      until: null,
    },
  ]);
  assert.ok(!/<img|<script/.test(html));
  assert.match(html, /Carta privada/);
  assert.match(html, /1 persona: spam/);
  assert.match(html, /2 mensajes/);
  assert.match(reportsPage([]), /No hay denuncias/);
});

test("De un grupo se ve el nombre, que también se puede denunciar", () => {
  const report = {
    text: "Un mensaje",
    room: "g",
    place: "Los <b>malos</b>",
    before: [],
    at: 0,
    n: 1,
    why: "insultos",
    user: "Benicio",
  };
  const said = reportsPage([{ ...report, message: 7 }]);
  assert.match(said, /Grupo “Los &lt;b&gt;malos/);
  assert.match(said, /Borrar mensaje/);
  const name = reportsPage([{ ...report, message: -1767000000000 }]);
  assert.match(name, /el nombre/);
  assert.match(name, /Borrar el nombre/);
  assert.match(name, /data-message="-1767000000000"/);
});
