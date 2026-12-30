// The interface of 1810: that what is written on it can be read.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";

const css = readFileSync("src/papel.css", "utf8");
/** The colours that a block of the sheet gives to the names. */
const inks = (start) => {
  const from = css.indexOf(start);
  assert.ok(from > 0, start);
  const block = css.slice(from, css.indexOf("}", from));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value,
    ]),
  );
};
const base = inks(":root {");
const solid = (value) => {
  const named = value.match(/^var\(--([\w-]+)\)$/);
  return named ? base[named[1]] : value;
};
const light = (r, g, b) =>
  [r, g, b]
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const hex = (colour) =>
  light(...[1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)));
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const TEXT = [
  "hueso",
  "apagado",
  "suave",
  "aviso",
  "falta",
  "oro",
  "bien",
  "amigo",
];

test("every ink can be read on the paper, also on its stains", async () => {
  const { data, info } = await sharp("art/hud-hoja.webp")
    .raw()
    .toBuffer({ resolveWithObject: true });
  // The edge, burnt, has nothing written on it.
  const EDGE = 42,
    tones = [];
  for (let y = EDGE; y < info.height - EDGE; y++)
    for (let x = EDGE; x < info.width - EDGE; x++) {
      const i = (y * info.width + x) * info.channels;
      tones.push(light(data[i], data[i + 1], data[i + 2]));
    }
  tones.sort((a, b) => a - b);
  const dark = tones[Math.floor(tones.length * 0.02)];
  const paper = inks("  --hueso: var(--tintero);");
  for (const name of TEXT) {
    // The first one is where the search starts, so it has no name before it.
    const ink = hex(solid(paper[name] ?? "var(--tintero)"));
    assert.ok(contrast(ink, dark) >= 4.5, `--${name} on paper`);
  }
});

test("and on the red of an attack", () => {
  const alarm = inks(".alarm:not(.event) {");
  for (const name of TEXT)
    assert.ok(contrast(hex(alarm[name]), hex("#4c1f18")) >= 4.5, `--${name}`);
});

test("the textures are there and weigh little", () => {
  const files = new Set(
    [...css.matchAll(/art\/(hud-[\w-]+\.webp)/g)].map(([, name]) => name),
  );
  let bytes = 0;
  for (const name of files) {
    assert.ok(existsSync(`art/${name}`), name);
    bytes += readFileSync(`art/${name}`).length;
  }
  assert.ok(files.size >= 8);
  assert.ok(bytes < 80_000, `${bytes} bytes`);
});
