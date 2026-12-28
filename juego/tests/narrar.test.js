// The voice of the book, against a pretend ElevenLabs on this machine.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CAPITULOS } from "../src/capitulos.js";
import { voiceOf } from "../src/lectura.js";
import { dicho } from "../tools/tono.mjs";

const KEY = "clave-de-mentira-1234567890";
async function studio(t) {
  const folder = await mkdtemp(join(tmpdir(), "voz-"));
  const asked = [];
  let answer = null;
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part;
    asked.push({
      url: req.url,
      key: req.headers["xi-api-key"],
      ...JSON.parse(body),
    });
    const no = answer?.(asked.length);
    if (no) return res.writeHead(no).end(`no con ${req.headers["xi-api-key"]}`);
    const text = asked.at(-1).text ?? asked.at(-1).inputs[0].text,
      characters = [...text];
    res.end(
      JSON.stringify({
        audio_base64: Buffer.alloc(4000, 1).toString("base64"),
        alignment: {
          characters,
          character_start_times_seconds: characters.map((_, i) => i / 15),
          character_end_times_seconds: characters.map((_, i) => (i + 1) / 15),
        },
      }),
    );
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    server.close();
    await rm(folder, { force: true, recursive: true });
  });
  await writeFile(join(folder, "clave"), KEY + "\n");
  const run = (...args) =>
    new Promise((resolve) => {
      const child = spawn("node", ["tools/narrar.mjs", "--crudo", ...args], {
        env: {
          PATH: process.env.PATH,
          ELEVENLABS_KEY_FILE: join(folder, "clave"),
          ELEVENLABS_URL: `http://127.0.0.1:${server.address().port}`,
          NARRAR_INDICE: join(folder, "voz.json"),
          NARRAR_SALIDA: join(folder, "voz"),
        },
      });
      let out = "";
      for (const s of [child.stdout, child.stderr])
        s.on("data", (d) => (out += d));
      child.on("close", (code) => resolve({ code, out }));
    });
  return {
    asked,
    run,
    refuse: (f) => (answer = f),
    index: async () =>
      JSON.parse(await readFile(join(folder, "voz.json"), "utf8")),
    files: () => readdir(join(folder, "voz")),
  };
}

test("A dry run counts the characters and asks for nothing", async (t) => {
  const { asked, run } = await studio(t);
  const { code, out } = await run("--probar");
  assert.equal(code, 0, out);
  assert.equal(asked.length, 0);
  const all = CAPITULOS.reduce((n, c) => n + dicho(c).texto.length, 0);
  assert.ok(out.includes(all.toLocaleString("es-AR")), out);
});

test("Each chapter leaves its voice and when each word is said", async (t) => {
  const { asked, files, index, run } = await studio(t);
  const first = await run("mayo", "exodo");
  assert.equal(first.code, 0, first.out);
  assert.equal(asked.length, 2);
  assert.ok(asked.every((a) => a.key === KEY));
  assert.match(
    asked[0].url,
    /^\/v1\/text-to-dialogue\/with-timestamps\?output_format=mp3_/,
  );
  assert.equal(asked[0].inputs.length, 1);
  const kept = await index();
  assert.deepEqual((await files()).sort(), [
    kept.exodo.archivo,
    kept.mayo.archivo,
  ]);
  for (const id of ["mayo", "exodo"]) {
    const chapter = CAPITULOS.find((c) => c.id === id);
    let last = 0;
    chapter.paginas.forEach((page, n) => {
      const part = voiceOf(chapter, n, kept);
      assert.equal(part.at.length, page.texto.split(/\s+/).length);
      assert.equal(part.at[0], 0);
      assert.ok(part.at.every((s, i) => !i || s > part.at[i - 1]));
      assert.ok(part.from >= last && part.to > part.from + part.at.at(-1));
      last = part.to;
    });
  }
  // Nothing changed: nothing is paid again.
  assert.equal((await run("mayo", "exodo")).code, 0);
  assert.equal(asked.length, 2);
  // Another voice does, and the old file goes away.
  assert.equal((await run("--voz", "otra", "mayo")).code, 0);
  assert.equal(asked.length, 3);
  assert.equal(asked[2].inputs[0].voice_id, "otra");
  assert.equal((await files()).length, 2);
  assert.notEqual((await index()).mayo.archivo, kept.mayo.archivo);
});

test("The older models are not given directions they would read aloud", async (t) => {
  const { asked, run } = await studio(t);
  const model = "eleven_multilingual_v2";
  assert.equal((await run("--modelo", model, "mayo")).code, 0);
  assert.match(asked[0].url, /^\/v1\/text-to-speech\/\w+\/with-timestamps/);
  assert.doesNotMatch(asked[0].text, /\[/);
});

test("What is said is what is written, with its silences", () => {
  const plain = (s) =>
    s
      .replace(/\[.*?\]/g, "")
      .replace(/[.,;:\s]+/g, " ")
      .trim();
  for (const chapter of CAPITULOS) {
    const { texto, letras } = dicho(chapter);
    // A dialogue is only sure to come out well up to two thousand letters.
    assert.ok(texto.length < 1900, chapter.id);
    assert.ok(texto.includes("..."), `${chapter.id} has no tone of its own`);
    assert.equal(
      plain(texto),
      plain(chapter.paginas.map((p) => p.texto).join(" ")),
    );
    chapter.paginas.forEach(({ texto: page }, n) => {
      for (const { index } of page.matchAll(/\S+/g))
        assert.equal(texto[letras[n][index]], page[index]);
    });
  }
});

test("It insists when the service is busy, stops when it says no, and never tells the key", async (t) => {
  const { asked, files, refuse, run } = await studio(t);
  refuse((n) => (n < 3 ? 429 : 0));
  assert.equal((await run("mayo")).code, 0);
  assert.equal(asked.length, 3);
  refuse(() => 401);
  const { code, out } = await run("exodo", "guemes");
  assert.equal(code, 1);
  assert.equal(asked.length, 4, "one refusal is enough");
  assert.ok(out.includes("[clave]") && !out.includes(KEY), out);
  assert.equal((await files()).length, 1);
});
