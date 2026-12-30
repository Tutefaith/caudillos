import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { UPDATES, dateOf, lastSeen, later, pending } from "../src/novedades.js";

const KEY = "caudillos-novedades";
/** The browser's memory, as a player would have it. */
function memory(seen) {
  const kept = new Map(seen === undefined ? [] : [[KEY, seen]]);
  const box = {
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => kept.set(k, String(v)),
  };
  return Object.assign(() => box, { kept });
}
const list = [
  { id: "2027-01-10-2", title: "C", items: [] },
  { id: "2027-01-10", title: "B", items: [] },
  { id: "2026-12-27", title: "A", items: [] },
];

test("Quien ya jugaba ve lo último una sola vez", () => {
  const store = memory();
  assert.equal(pending(list, { veteran: true, store }), list[0]);
  assert.equal(lastSeen(store), list[0].id);
  assert.equal(pending(list, { veteran: true, store }), null);
});
test("Una actualización nueva se muestra aunque se haya visto la anterior", () => {
  for (const seen of ["2026-12-27", "2027-01-10"])
    assert.equal(
      pending(list, { veteran: true, store: memory(seen) }),
      list[0],
    );
});
test("Para quien recién llega no hay nada nuevo, ni después de fundar", () => {
  const store = memory();
  assert.equal(pending(list, { veteran: false, store }), null);
  assert.equal(pending(list, { veteran: true, store }), null);
  // The next one does reach them.
  const next = [{ id: "2027-02-01", title: "D", items: [] }, ...list];
  assert.equal(pending(next, { veteran: true, store }), next[0]);
});
test("Si el navegador no recuerda, no se abre sola", () => {
  const refuses = () => {
    throw new Error("SecurityError");
  };
  const full = () => ({ getItem: () => null, setItem: refuses });
  const forgets = () => ({ getItem: () => null, setItem() {} });
  for (const store of [refuses, full, forgets, () => null])
    for (const veteran of [true, false])
      assert.equal(pending(list, { veteran, store }), null);
});
test("Un dato roto cuenta como no haber visto nada", () => {
  for (const junk of ["", "null", "zzz", "{}", "2026-12"]) {
    assert.equal(lastSeen(memory(junk)), "");
    assert.equal(
      pending(list, { veteran: true, store: memory(junk) }),
      list[0],
    );
  }
});
test("Volver a una versión anterior del juego no repite ni borra", () => {
  const store = memory("2027-03-01");
  assert.equal(pending(list, { veteran: true, store }), null);
  assert.equal(lastSeen(store), "2027-03-01");
  assert.equal(pending([], { veteran: true, store: memory() }), null);
});
test("La décima del día viene después de la novena", () => {
  const updates = ["2026-12-28-10", "2026-12-28-9", "2026-12-28"].map((id) => ({
    id,
  }));
  const store = memory("2026-12-28-9");
  assert.equal(pending(updates, { veteran: true, store }), updates[0]);
  assert.equal(pending(updates, { veteran: true, store }), null);
  assert(later("2026-12-29", "2026-12-28-10") > 0);
  assert(later("", "2026-12-28") < 0);
});
test("Una carta se ve una vez, aunque ya haya algo más nuevo", () => {
  const letter = { id: "2027-01-10", letter: {} },
    updates = [{ id: "2027-01-12" }, letter, { id: "2026-12-27" }];
  const store = memory("2026-12-27");
  assert.equal(pending(updates, { veteran: true, store }), letter);
  assert.equal(pending(updates, { veteran: true, store }), updates[0]);
  assert.equal(pending(updates, { veteran: true, store }), null);
  // Whoever has just arrived has nobody to thank yet.
  const fresh = memory();
  assert.equal(pending(updates, { veteran: false, store: fresh }), null);
  assert.equal(pending(updates, { veteran: true, store: fresh }), null);
});
test("Con un ataque o una batalla encima, la carta espera sin perderse", () => {
  const letter = { id: "2027-01-10", letter: {} },
    updates = [letter, { id: "2026-12-27" }];
  const store = memory("2026-12-27");
  const at = (peace) => pending(updates, { veteran: true, store, peace });
  assert.equal(at(false), null);
  assert.equal(lastSeen(store), "2026-12-27");
  assert.equal(at(true), letter);
  assert.equal(at(true), null);
  // What is not a letter does not wait.
  assert.equal(
    pending(list, { veteran: true, store: memory(), peace: false }),
    list[0],
  );
});
test("La fecha se lee", () => {
  assert.equal(dateOf("2026-12-27"), "27 de diciembre");
  assert.equal(dateOf("2027-01-03-2"), "3 de enero");
});
test("Lo publicado está completo, en orden y con archivos livianos", () => {
  const ids = UPDATES.map((u) => u.id);
  assert.deepEqual(ids, [...new Set(ids)].sort(later).reverse());
  for (const { id, title, items } of UPDATES) {
    assert.match(id, /^\d{4}-\d\d-\d\d(-\d+)?$/);
    assert(title && items.length);
    for (const it of items) {
      assert(it.title && it.text, id);
      // They go inside the page and inside attributes as they are.
      assert.doesNotMatch(it.title + it.text + (it.alt ?? ""), /["<>&]/);
      if (it.link) assert.match(it.link[1], /^https:\/\/[^"<>\s]+$/);
      if (!it.video && !it.poster) continue;
      assert(it.alt && it.poster, it.title);
      const at = (f) => new URL("../public/" + f, import.meta.url);
      for (const [file, most] of [
        [it.video, 900_000],
        [it.poster, 60_000],
      ].filter(([file]) => file)) {
        assert(existsSync(at(file)), file);
        assert(statSync(at(file)).size <= most, file + " pesa de más");
      }
      if (!it.video) continue;
      const film = readFileSync(at(it.video)).toString("latin1");
      assert(film.includes("avc1"), it.video + " no es H.264");
      assert(!film.includes("mp4a"), it.video + " tiene sonido");
      // The index goes first, so that it starts without reading it whole.
      assert(film.indexOf("moov") < film.indexOf("mdat"), it.video);
    }
  }
});
