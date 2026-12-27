import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { arrive, label, origin, recall, settle } from "../src/origen.js";

let kept, shown;
beforeEach(() => {
  kept = new Map();
  globalThis.localStorage = {
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, v),
    removeItem: (k) => kept.delete(k),
  };
  globalThis.history = {
    replaceState: (_, __, to) => (shown = to),
  };
});
const open = (path) => {
  shown = path;
  globalThis.location = { href: "https://caudillos.xyz" + path };
  return arrive();
};

test("Una etiqueta son letras, números y guiones", () => {
  assert.equal(label(" X-Video "), "x-video");
  for (const bad of [
    "",
    null,
    "-x",
    "a b",
    "<b>",
    "a:b",
    "ñandú",
    "x".repeat(31),
  ])
    assert.equal(label(bad), "");
});
test("El link se cuenta una vez y la dirección queda limpia", () => {
  assert.equal(open("/?sala=ABCDE&de=x-video#a"), "x-video");
  assert.equal(shown, "/?sala=ABCDE#a");
  assert.equal(open("/?de=x-video"), "");
  assert.equal(shown, "/");
  assert.equal(origin(), "x-video");
  // The last link is the one that brought them.
  assert.equal(open("/?de=reddit"), "reddit");
  assert.equal(origin(), "reddit");
  assert.equal(open("/?de=%3Cb%3E"), "");
  assert.equal(origin(), "reddit");
  assert.equal(open("/"), "");
});
test("Con la cuenta hecha, el link no se atribuye otra vez", () => {
  open("/?de=x-video");
  settle();
  assert.equal(origin(), undefined);
  assert.equal(open("/?de=x-video"), "");
  assert.equal(origin(), undefined);
});
test("Se olvida al mes", () => {
  const now = 1.8e12;
  assert.equal(recall(`x-video:${now - 29 * 864e5}:0`, now).link, "x-video");
  assert.equal(recall(`x-video:${now - 31 * 864e5}:0`, now), null);
  assert.equal(recall("basura", now), null);
});
