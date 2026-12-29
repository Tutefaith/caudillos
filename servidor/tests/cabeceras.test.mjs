import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { inline, rules } from "../tools/cabeceras.js";

const pages = await Promise.all(
  (await readdir("public"))
    .filter((name) => name.endsWith(".html"))
    .map((name) => readFile(`public/${name}`, "utf8"))
);
const written = await readFile("public/_headers", "utf8");
const HANDLER = /<[a-z][^>]*\son[a-z]+=/i;
const OUTSIDE =
  /<(?:script|iframe|img|link)\b[^>]*\b(?:src|href)="https?:(?!\/\/caudillos\.xyz)/;
// Cloudflare ignores any line longer than this.
const LONGEST = 2000;

test("The pages arrive with the rules of what may run in them", () => {
  assert.equal(written, rules(pages));
  for (const line of written.split("\n")) {
    assert.ok(line.length < LONGEST);
  }
  // Every script written inside a page is allowed by its content, and nothing
  // in them needs what the rules forbid.
  const scripts = inline(pages);
  assert.ok(scripts.length > 0);
  for (const script of scripts) {
    assert.ok(written.includes(script));
  }
  const [policy] = written.split("\n").filter((l) => l.includes("script-src"));
  const [, allowed] = policy.split("script-src ");
  assert.ok(!allowed.split(";")[0].includes("unsafe-inline"));
  assert.ok(allowed.split(";")[0].includes("'wasm-unsafe-eval'"));
  for (const page of pages) {
    assert.doesNotMatch(page, HANDLER);
    assert.doesNotMatch(page, OUTSIDE);
  }
});
