import { test } from "node:test";
import assert from "node:assert/strict";
import { notesPage } from "../src/recados.js";

const note = {
  id: 7,
  at: Date.UTC(2026, 11, 29, 23),
  kind: "error",
  text: `<img src=x onerror="alert(1)"> & 'chau'`,
  caudillo: "Ana <b>Funes</b>",
  version: "2026-12-29 23:10 UTC",
  device: "Chrome en celular",
  seen: 0,
};

test("Lo que escribe un jugador se muestra como texto", () => {
  const html = notesPage([note]);
  assert(!html.includes("<img") && !html.includes("<b>Funes"));
  assert(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp;"));
  assert(html.includes("versión 2026-12-29 23:10 UTC, Chrome en celular"));
  assert(html.includes('data-read="7"'));
});
test("Los vistos quedan aparte y sin botón", () => {
  const html = notesPage([
    { ...note, kind: "idea", version: "", device: "", seen: 1 },
  ]);
  assert(html.includes("No hay mensajes nuevos."));
  assert(html.includes("Ya vistos: 1"));
  assert(!html.includes("data-read") && !html.includes("versión"));
  assert(!notesPage([]).includes("details"));
});
