import { test } from "node:test";
import assert from "node:assert/strict";
import { sheetPage } from "../src/jugadores.js";

const page = (medal) =>
  sheetPage(
    undefined,
    { player: { name: "Rosa", medal, towns: [], chief: null } },
    { today: "2026-12-30", players: [] },
  );

test("La ficha deja dar, cambiar y sacar la medalla", () => {
  assert(page(null).includes("Dar la medalla"));
  assert(!page(null).includes('data-medal="quitar"'));
  const html = page('el "arte" <b>');
  assert(html.includes("Cambiar el texto"));
  assert(html.includes('data-medal="quitar"'));
  assert(html.includes("Colaborador: el &quot;arte&quot; &lt;b&gt;"));
  assert(page("").includes("«Colaborador»"));
});
test("Con un servidor de antes no se ofrece", () => {
  assert(!page(undefined).includes("medal"));
});
