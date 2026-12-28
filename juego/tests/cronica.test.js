// The chronicle: its calendar, its texts and when the book opens.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { CAPITULOS, ficha, lamina, OBRAS, PROLOGO } from "../src/capitulos.js";
import { GUARDADOS, OBRAS_GUARDADAS } from "../entregas/guardados.js";
import { dateOf, dayOf, due, memory, remember } from "../src/cronica.js";
import { reached, readingPace, voiceOf, words } from "../src/lectura.js";

const { exports: blood } = new WebAssembly.Instance(
  new WebAssembly.Module(readFileSync("../reglas/engine.wasm")),
);
const rule = (op, a = 0) => blood.rule(op, a, 0, 0, 0, 0);
const shelf = () => {
  const kept = {};
  return () => ({
    getItem: (k) => kept[k] ?? null,
    setItem: (k, v) => (kept[k] = String(v)),
  });
};

test("The chapters begin when the rules of the world say", () => {
  assert.equal(CAPITULOS.length, 34);
  assert.equal(rule(71, 0), PROLOGO);
  assert.equal(rule(71, rule(73)), CAPITULOS.length);
  CAPITULOS.forEach((c, n) => {
    const [year, month, day] = c.fecha;
    assert.equal(rule(72, n), c.dia, c.id);
    assert.equal(rule(74, n), year * 10_000 + month * 100 + day, c.id);
    assert.equal(rule(71, c.dia), Math.max(PROLOGO, n + 1), c.id);
  });
});

test("The date goes from May 1810 to February 1852", () => {
  const date = (day) => dateOf(rule(70, day));
  assert.equal(date(0), "mayo de 1810");
  assert.equal(date(20.5), "julio de 1816");
  assert.equal(date(87), "febrero de 1852");
  assert.equal(date(89.99), "febrero de 1852");
  assert.equal(date(5000), "febrero de 1852");
  const era = { start: 1000 };
  assert.equal(dayOf(era, 1000 + 86_400_000 * 2), 2);
  assert.equal(dayOf(era, 1000 + 3_600_000, 24), 1);
  assert.equal(dayOf(era, 0), 0);
});

test("The texts can be read aloud, and last what a page lasts", () => {
  const ids = new Set();
  for (const { id, paginas, titulo, epoca, lugar } of CAPITULOS) {
    assert.ok(!ids.has(id) && /^[a-z-]+$/.test(id));
    ids.add(id);
    assert.ok(titulo && epoca && lugar);
    const long = paginas.reduce((n, p) => n + words(p.texto).length, 0);
    assert.equal(paginas.length, 3);
    assert.ok(long >= 90 && long <= 130, `${id}: ${long}`);
    for (const { texto } of paginas) {
      // A voice says "mil ochocientos diez" better than "1810".
      assert.ok(!/[\d()/&%°"]/.test(texto), texto);
      assert.equal(texto, texto.trim().replace(/\s+/g, " "));
      assert.match(texto, /[.?]$/);
      assert.equal(texto.split("«").length, texto.split("»").length);
    }
  }
});

test("Every page has a small picture, with its author and its licence", () => {
  const used = new Set();
  let total = 0;
  CAPITULOS.forEach((c, n) =>
    c.paginas.forEach(({ obra }, p) => {
      used.add(obra);
      assert.ok(OBRAS[obra], obra);
      const { autor, titulo, fecha, licencia } = OBRAS[obra];
      assert.ok(autor && titulo && fecha && licencia, obra);
      assert.match(
        ficha(obra),
        /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
      );
      const file = "public/caudillos/historia/" + lamina(n, p);
      assert.ok(existsSync(file), file);
      const { size } = statSync(file);
      assert.ok(size < 160_000, `${file} weighs ${size}`);
      total += size;
    }),
  );
  assert.deepEqual(
    Object.keys(OBRAS).filter((o) => !used.has(o)),
    [],
  );
  assert.ok(total < 12_000_000, String(total));
});

test("What was checked of each picture says the same as the book", () => {
  const checked = JSON.parse(readFileSync("tools/laminas.json", "utf8"));
  for (const [id, { archivo, licencia }] of Object.entries(OBRAS)) {
    assert.equal(checked[id]?.archivo, archivo, id);
    if (licencia === "Dominio público")
      assert.match(
        checked[id].licencia,
        /^(public domain|cc0|no restrictions)/i,
      );
    else assert.equal(checked[id].licencia, licencia);
  }
});

test("The voices that there are say these texts", () => {
  const voices = JSON.parse(readFileSync("art/voz.json", "utf8"));
  for (const [id, voice] of Object.entries(voices)) {
    const chapter = CAPITULOS.find((c) => c.id === id);
    assert.ok(chapter, id);
    assert.ok(existsSync("public/caudillos/historia/voz/" + voice.archivo), id);
    chapter.paginas.forEach((_, n) =>
      assert.ok(
        voiceOf(chapter, n, voices),
        `${id}, page ${n + 1}: run tools/narrar.mjs`,
      ),
    );
  }
  assert.equal(voiceOf(CAPITULOS[0], 0, {}), null);
});

test("Without a voice the words come in one after another", () => {
  for (const { paginas } of CAPITULOS)
    for (const { texto } of paginas) {
      const { at, end } = readingPace(texto);
      assert.equal(at.length, words(texto).length);
      assert.ok(at.every((t, i) => !i || t > at[i - 1]) && end > at.at(-1) + 1);
      // Between a slow reader and a hurried one.
      const pace = (at.length / end) * 60;
      assert.ok(pace > 110 && pace < 190, `${pace} ${texto}`);
      assert.equal(reached(at, 0), 0);
      assert.equal(reached(at, end), at.length);
    }
});

test("A new chapter opens by itself once", () => {
  const at = (begun) => ({ begun, prologue: PROLOGO });
  // Who comes on the first days reads from the start; later, what is new.
  assert.equal(due(0, at(3)), 0);
  assert.equal(due(0, at(4)), 0);
  assert.equal(due(0, at(12)), 11);
  assert.equal(due(3, at(4)), 3);
  assert.equal(due(4, at(4)), -1);
  assert.equal(due(5, at(9)), 8);
  assert.equal(due(9, at(4)), -1);
  assert.equal(due(32, at(34)), 33);
  assert.equal(due(34, at(34)), -1);
  const store = shelf();
  assert.deepEqual(memory(store), { shown: 0, read: [] });
  assert.ok(remember(store, { shown: 4 }));
  assert.ok(remember(store, { read: ["mayo"] }));
  assert.deepEqual(memory(store), { shown: 4, read: ["mayo"] });
  // A browser that keeps nothing is not shown the same thing every time.
  const closed = () => {
    throw new Error("no");
  };
  assert.equal(remember(closed, { shown: 4 }), false);
  assert.deepEqual(memory(closed), { shown: 0, read: [] });
  const junk = shelf();
  junk().setItem("caudillos-cronica", '{"shown":"9","read":7}');
  assert.deepEqual(memory(junk), { shown: 0, read: [] });
});

test("The list has room for the years of each chapter", () => {
  for (const { epoca } of CAPITULOS)
    assert.ok(epoca.replace(/^.* de (?=\d{4}$)/, "").length <= 11, epoca);
});

test("The chapters of the next releases are kept whole and out of the game", () => {
  const voices = JSON.parse(readFileSync("entregas/voz.json", "utf8")),
    checked = JSON.parse(readFileSync("tools/laminas.json", "utf8"));
  assert.equal(GUARDADOS.length, 16);
  for (const chapter of GUARDADOS) {
    const { id, paginas } = chapter;
    assert.ok(!CAPITULOS.some((c) => c.id === id), id);
    assert.ok(existsSync("entregas/voz/" + voices[id].archivo), id);
    assert.ok(
      !existsSync("public/caudillos/historia/voz/" + voices[id].archivo),
    );
    paginas.forEach(({ obra }, n) => {
      assert.equal(checked[obra].archivo, OBRAS_GUARDADAS[obra].archivo);
      assert.ok(existsSync(`entregas/laminas/${id}-${n + 1}.webp`), id);
      assert.ok(voiceOf(chapter, n, voices), `${id}, page ${n + 1}`);
    });
  }
});
