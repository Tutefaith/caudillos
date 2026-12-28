import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  answered,
  invitation,
  invited,
  linkOf,
  sender,
} from "../src/convite.js";
import { honour, inviteSheet, letter, titleOf } from "../src/invitaciones.js";

const CODE = "abcdefgh23";
let kept, shown;
beforeEach(() => {
  kept = new Map();
  globalThis.localStorage = {
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, v),
    removeItem: (k) => kept.delete(k),
  };
  globalThis.history = { replaceState: (_, __, to) => (shown = to) };
});
const open = (path) => {
  shown = path;
  globalThis.location = { href: "https://caudillos.xyz" + path };
  invited();
};

test("El link de un amigo se guarda hasta que hay cuenta", () => {
  open(`/?de=x-video&con=${CODE.toUpperCase()}#a`);
  assert.equal(shown, "/?de=x-video#a");
  assert.equal(invitation(), CODE);
  assert.equal(invitation(Date.now() + 31 * 864e5), undefined);
  open(`/?con=${CODE}`);
  // Without a code, or with something else, the one before stays.
  open("/");
  open("/?con=<b>");
  assert.equal(shown, "/");
  assert.equal(invitation(), CODE);
  answered();
  assert.equal(invitation(), undefined);
});
test("Solo pregunta quién invita si hay un link, y no se rompe sin red", async () => {
  let asked = 0;
  globalThis.fetch = async (_, { body }) => {
    asked++;
    assert.equal(JSON.parse(body).code, CODE);
    return { ok: true, json: async () => ({ host: { user: "Juan" } }) };
  };
  assert.equal(await sender(), undefined);
  assert.equal(asked, 0);
  open(`/?con=${CODE}`);
  assert.equal(await sender(), "Juan");
  globalThis.fetch = async () => {
    throw new Error("sin red");
  };
  assert.equal(await sender(), undefined);
  assert.equal(invitation(), CODE);
});
test("Los títulos llegan con uno y con cinco", () => {
  assert.deepEqual([0, 1, 4, 5, 60].map(honour), [0, 1, 1, 2, 2]);
  assert.equal(titleOf(0), "");
  assert.equal(titleOf(1), "Reclutador");
  assert.equal(titleOf(5), "Padrino de la causa");
});
test("El panel muestra el link, quiénes vinieron y la lista", () => {
  const drawn = [];
  const on = {
    icons: { copy: "", send: "" },
    shield: (...all) => (drawn.push(all), ""),
  };
  const none = inviteSheet({ best: [], code: CODE, guests: [] }, on);
  assert.ok(none.includes(linkOf(CODE)));
  assert.ok(none.includes(encodeURIComponent(letter(CODE))));
  assert.match(none, /Todavía no entró nadie/);
  const some = inviteSheet(
    {
      best: [
        { emblem: 1, faction: 2, mine: false, n: 5, place: 1, user: "Rosa" },
        { emblem: 0, faction: 3, mine: true, n: 1, place: 2, user: "Juan" },
      ],
      code: CODE,
      guests: [
        { counts: true, user: "Ana" },
        { counts: false, user: "<b>" },
      ],
    },
    on,
  );
  assert.deepEqual(drawn, [
    [2, 1, 2],
    [3, 0, 1],
  ]);
  assert.match(some, /Sos <b>Reclutador<\/b>/);
  assert.match(some, /Ana<\/span><small>Ya cuenta/);
  assert.match(some, /&lt;b&gt;<\/span><small>Todavía no cuenta/);
  assert.match(some, /5 amigos/);
  assert.match(some, /1 amigo</);
});
