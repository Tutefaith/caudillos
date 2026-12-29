import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";

registerHooks({
  load: (url, context, next) =>
    /\.(webp|png|jpg|svg)$/.test(url)
      ? { format: "module", shortCircuit: true, source: 'export default ""' }
      : next(url, context),
});
const { findings } = await import("../src/hallazgos.js");
const { detail, headline } = findings({
  plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
  rule: rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  ),
  side: (f) => (f < 0 ? "sin facción" : `facción ${f}`),
  tile: (face) => `<i>${face}</i>`,
});
const at = { x: 5, y: 6 };
const town = (how, more = {}) => ({
  ...at,
  faction: 2,
  how,
  name: "Los <Talas>",
  user: "Ana",
  what: "pueblo",
  ...more,
});
const report = (lista, more = {}) => ({
  kind: "hallazgo",
  lista,
  place: "La Aguada",
  ...more,
});
/** What a single place says, without its marks. */
const said = (f) =>
  detail(report([f]))
    .replace(/<i>.*?<\/i>/, "")
    .replace("<small>", ": ")
    .replace(/<[^>]+>/g, "");

test("El título dice de dónde volvió y cuánto trae", () => {
  const one = [town("nuevo")];
  assert.equal(
    headline(report(one)),
    "Tu chasqui volvió de La Aguada con una novedad",
  );
  assert.equal(
    headline(report(one, { mas: 3, place: "" })),
    "Tu chasqui volvió con 4 novedades",
  );
  assert.match(headline(report(one, { orden: true })), /llevó la orden/);
  assert.match(headline(report(one, { vuelta: true })), /antes de llegar/);
  assert.equal(headline({ kind: "mirada" }), undefined);
  assert.equal(detail({ kind: "mirada" }), undefined);
});
test("Cada lugar dice qué cambió y se toca para verlo", () => {
  const html = detail(report([town("nuevo")], { mas: 2 }));
  assert.match(html, /<button class="line" data-post="5,6">/);
  assert.match(html, /Y 2 lugares más, en el mapa/);
  assert(!html.includes("<Talas>"));
  const name = "Los &lt;Talas&gt;";
  for (const [f, text] of [
    [town("nuevo"), `${name}: Pueblo nuevo, de Ana, facción 2`],
    [town("otro"), `${name}: Ahora es de Ana, facción 2`],
    [town("otro", { user: "" }), `${name}: Se quedó sin caudillo`],
    [town("crecio"), `${name}: Creció`],
    [town("achico"), `${name}: Se achicó`],
    [town("falta", { user: undefined }), `${name}: Ya no está`],
    [town("nuevo", { city: 3, user: "" }), `${name}: No tiene caudillo`],
    [
      town("nuevo", { id: 1, what: "puesto" }),
      `${name}: Mangrullo de Ana, facción 2`,
    ],
    [town("falta", { id: 2, what: "puesto" }), `${name}: Ya no está`],
    [
      town("nuevo", { id: 3, name: "Veta de plata", what: "puesto" }),
      "Veta de plata: Trabaja gente de Ana, facción 2",
    ],
    [{ ...at, how: "nuevo", id: 1, what: "mision" }, /: No la conocías$/],
    [{ ...at, how: "mudado", id: 1, what: "toldos" }, /^Toldos.*: Se mudaron$/],
  ])
    if (typeof text === "string") assert.equal(said(f), text);
    else assert.match(said(f), text);
});
test("Lo que esta página no conoce se saltea", () => {
  assert.equal(
    detail(report([{ ...at, how: "nuevo", what: "otra cosa" }])),
    "",
  );
});
