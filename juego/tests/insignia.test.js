// The medal of those who give a hand: who has it, what it says and where.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { award, decorated, insignia, merit, meritOf } from "../src/insignia.js";
import { inviteSheet } from "../src/invitaciones.js";
import { scoreSheet } from "../src/marcador.js";

const TEXT = "hizo la interfaz y el arte de las obras";
const picture = "<i class=tile></i>";

test("Only who has one wears it, however their name is written", () => {
  award([{ user: "Rosa", text: TEXT }]);
  assert.equal(meritOf("rosa"), `Colaborador: ${TEXT}`);
  assert.match(insignia("ROSA"), /data-tip="Colaborador: hizo la interfaz/);
  for (const nobody of ["Rosaura", "", null, undefined, "constructor"]) {
    assert.equal(insignia(nobody), "");
    assert.equal(merit(nobody), "");
    assert.equal(decorated(nobody, picture), picture);
  }
  assert.match(decorated("Rosa", picture), /condecorado.*tile.*insignia/);
  assert.match(merit("Rosa", true), /medalla/);
});
test("The words are optional and are never part of the page", () => {
  award([
    { user: "Rosa", text: "" },
    { user: "Juan", text: '"><img src=x onerror=alert(1)>' },
  ]);
  assert.equal(meritOf("Rosa"), "Colaborador");
  for (const html of [insignia("Juan"), merit("Juan"), decorated("Juan", "")]) {
    assert(!html.includes("<img"));
    assert(!html.includes('""'));
  }
});
test("Whoever leaves the account, or an older server, shows none", () => {
  award([{ user: "Rosa", text: "" }]);
  award(undefined);
  assert.equal(insignia("Rosa"), "");
});
test("It goes next to their name in the score and among who invites", () => {
  award([{ user: "Rosa", text: TEXT }]);
  const score = scoreSheet(
    {
      caudillos: [
        { faction: 1, points: 9, user: "Rosa" },
        { faction: 1, points: 8, user: "Juan" },
      ],
      facciones: [{ cities: 1, daily: 1, faction: 1, points: 17 }],
    },
    { day: 1, rule: (n) => (n === 28 ? 0 : 1) },
    { banner: () => "", mine: 1, user: "Juan" },
  );
  const row = { emblem: 0, faction: 1, mine: false, n: 1, place: 1 };
  const invited = inviteSheet(
    {
      best: [
        { ...row, user: "Rosa" },
        { ...row, user: "Juan" },
      ],
      code: "a",
      guests: [],
    },
    { icons: {}, shield: () => "" },
  );
  for (const html of [score, invited]) {
    assert.equal(html.split('class="insignia"').length, 2);
    assert.match(html, /<span>Rosa<i class="insignia"/);
  }
});
test("The large one is there for the page", () => {
  const art = readFileSync("art/insignia.webp");
  assert.equal(art.toString("latin1", 8, 12), "WEBP");
  assert(art.length < 80_000);
  assert.match(readFileSync("src/style.css", "utf8"), /art\/insignia\.webp/);
});
