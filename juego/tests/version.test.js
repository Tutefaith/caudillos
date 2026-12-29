import { test } from "node:test";
import assert from "node:assert/strict";
import { edition } from "../src/version.js";

/** One tab: what it remembers and how many times it loaded. */
function tab(file) {
  const kept = new Map(),
    store = {
      getItem: (k) => kept.get(k) ?? null,
      setItem: (k, v) => kept.set(k, v),
    };
  let loads = 0;
  const open = (name) =>
    edition({
      file: `https://caudillos.xyz/assets/${name}.js`,
      store: () => store,
      reload: () => loads++,
    });
  return {
    open,
    page: open(file),
    get loads() {
      return loads;
    },
  };
}

test("Una página vieja se da cuenta y se vuelve a cargar una sola vez", () => {
  const t = tab("jugar-viejo");
  assert.equal(t.page.old, false);
  t.page.hear("jugar-viejo");
  assert.equal(t.page.old, false);
  t.page.hear("jugar-nuevo");
  assert.equal(t.page.old, true);
  t.page.renew();
  assert.equal(t.loads, 1);
  // The new one arrives: nothing else to do.
  const fresh = t.open("jugar-nuevo");
  fresh.hear("jugar-nuevo");
  assert.equal(fresh.old, false);
  assert.equal(fresh.waiting, false);
  assert.equal(fresh.told.sure, undefined);
  // The old one comes again: it stays, and asks for the rules as it is.
  const again = t.open("jugar-viejo");
  again.hear("jugar-nuevo");
  assert.equal(again.old, false);
  // By hand it can still be asked for.
  assert.equal(again.waiting, true);
  assert.deepEqual(again.told, { page: "jugar-viejo", sure: true });
  // The next version is another chance.
  again.hear("jugar-tercero");
  assert.equal(again.old, true);
});

test("Sin memoria en el navegador no da vueltas", () => {
  const page = edition({
    file: "/assets/jugar-viejo.js",
    store: () => {
      throw new Error("no");
    },
    reload: () => {},
  });
  page.hear("jugar-nuevo");
  assert.equal(page.old, false);
  assert.equal(page.told.sure, true);
  // Nor does a page that was not built.
  const bare = edition({ file: "/src/main.js" });
  bare.hear("jugar-nuevo");
  assert.equal(bare.old, false);
});
