// La voz del libro de historia, con ElevenLabs.
//
//   node tools/narrar.mjs --probar            cuenta los caracteres y no pide nada
//   ELEVENLABS_KEY_FILE=/ruta/clave node tools/narrar.mjs
//   ... node tools/narrar.mjs mayo tucuman    solo esos capítulos, si cambiaron
//   ... node tools/narrar.mjs --voz ID        con otra voz (rehace todos)
//   ... node tools/narrar.mjs --crudo         tal como viene, sin pasar por ffmpeg
//
// Lee los textos de src/capitulos.js, les pone el tono de tools/tono.mjs, estira
// un poco lo que vuelve y le empareja el volumen (con ffmpeg). Deja un mp3 mono por capítulo en
// public/caudillos/historia/voz/, y en art/voz.json cuándo empieza cada palabra.
// Un capítulo se vuelve a pedir solamente si cambió su texto, la voz, el modelo
// o los ajustes: cada pedido se paga por caracteres.
//
// La clave se lee del archivo que dice ELEVENLABS_KEY_FILE. Nunca se imprime ni
// se guarda. Voces candidatas y licencia, en docs/historia.md.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { CAPITULOS } from "../src/capitulos.js";
import { dicho } from "./tono.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA =
  process.env.NARRAR_SALIDA ||
  path.join(AQUI, "../public/caudillos/historia/voz");
const INDICE = process.env.NARRAR_INDICE || path.join(AQUI, "../art/voz.json");
const SERVIDOR = process.env.ELEVENLABS_URL || "https://api.elevenlabs.io";

/** «Abuelo Ramón»: un hombre viejo, rioplatense, de voz cálida y gastada. */
const VOZ = "sRJO39TFBL0JSuZYwaTn";
const MODELO = "eleven_v4";
const FORMATO = "mp3_44100_64";
/** Suelta, para que se note que cuenta y no que lee. */
const SOLTURA = { stability: 0.2 };
/** Lo mismo para los modelos de antes, que tienen otras perillas. */
const AJUSTES = {
  stability: 0.55,
  similarity_boost: 0.8,
  style: 0.15,
  use_speaker_boost: true,
  speed: 0.94,
};
const SEMILLA = 1810;
/** Un poco más arrastrado que como sale, y todos igual de fuertes. */
const RITMO = 0.95;
const VOLUMEN = -18;

const args = process.argv.slice(2);
const opcion = (nombre, base) => {
  const i = args.indexOf(`--${nombre}`);
  return i < 0 ? base : args.splice(i, 2)[1];
};
const voz = opcion("voz", VOZ);
const modelo = opcion("modelo", MODELO);
const probar = args.includes("--probar");
const crudo = args.includes("--crudo");
/** v3 y v4 siguen indicaciones y hablan por la puerta de los diálogos. */
const dialogo = /^eleven_v[34]/.test(modelo);
const ritmo = crudo ? 1 : RITMO;
const pedidos = args.filter((a) => !a.startsWith("--"));
const sueltas = args.filter(
  (a) => a.startsWith("--") && a !== "--probar" && a !== "--crudo",
);
const faltan = pedidos.filter((id) => !CAPITULOS.some((c) => c.id === id));
if (faltan.length || sueltas.length || !voz || !modelo) {
  console.error(
    `No entiendo: ${[...faltan, ...sueltas].join(" ") || "falta un valor"}`,
  );
  process.exit(2);
}

const textoDe = (c) => dicho(c, dialogo).texto;
const huellaDe = (texto) =>
  createHash("sha256")
    .update(
      JSON.stringify({
        texto,
        voz,
        modelo,
        FORMATO,
        ajustes: dialogo ? SOLTURA : AJUSTES,
        SEMILLA,
        ritmo,
        VOLUMEN,
      }),
    )
    .digest("hex")
    .slice(0, 16);

const leerIndice = () =>
  fs.existsSync(INDICE) ? JSON.parse(fs.readFileSync(INDICE, "utf8")) : {};
const indice = leerIndice();
const alDia = (c) => {
  const hecho = indice[c.id];
  return (
    hecho?.huella === huellaDe(textoDe(c)) &&
    fs.existsSync(path.join(SALIDA, hecho.archivo))
  );
};

const elegidos = CAPITULOS.filter(
  (c) => !pedidos.length || pedidos.includes(c.id),
);
const trabajo = elegidos.filter((c) => !alDia(c));
const cuenta = (lista) => lista.reduce((n, c) => n + textoDe(c).length, 0);
const miles = (n) => n.toLocaleString("es-AR");
if (probar)
  for (const c of elegidos)
    console.log(
      `${String(textoDe(c).length).padStart(5)}  ${alDia(c) ? "al día" : "pedir "}  ${c.id}`,
    );
console.log(
  `${elegidos.length} capítulos, ${miles(cuenta(elegidos))} caracteres. Por pedir: ${trabajo.length}, ${miles(cuenta(trabajo))} caracteres.`,
);
if (probar || !trabajo.length) process.exit(0);

function leerClave() {
  const archivo = process.env.ELEVENLABS_KEY_FILE;
  if (!archivo) {
    console.error(
      "Falta ELEVENLABS_KEY_FILE, la ruta del archivo que tiene la clave.",
    );
    process.exit(2);
  }
  try {
    const clave = fs.readFileSync(archivo, "utf8").trim();
    if (clave) return clave;
  } catch {}
  console.error("No pude leer la clave del archivo de ELEVENLABS_KEY_FILE.");
  process.exit(2);
}
const clave = leerClave();
/** Por las dudas de que el servidor la repita en un error. */
const tapar = (texto) => String(texto).replaceAll(clave, "[clave]");
const espera = (ms) => new Promise((listo) => setTimeout(listo, ms));

async function pedir(texto) {
  const url = dialogo
    ? `${SERVIDOR}/v1/text-to-dialogue/with-timestamps?output_format=${FORMATO}`
    : `${SERVIDOR}/v1/text-to-speech/${encodeURIComponent(voz)}/with-timestamps?output_format=${FORMATO}`;
  const cuerpo = dialogo
    ? {
        inputs: [{ text: texto, voice_id: voz }],
        model_id: modelo,
        language_code: "es",
        seed: SEMILLA,
        settings: SOLTURA,
      }
    : { text: texto, model_id: modelo, voice_settings: AJUSTES, seed: SEMILLA };
  for (let intento = 1; ; intento++) {
    let problema;
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "xi-api-key": clave },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(180_000),
      });
      if (r.ok) return await r.json();
      problema = `${r.status} ${tapar(await r.text()).slice(0, 300)}`;
      // Una clave mala o un saldo agotado no se arreglan insistiendo.
      if (r.status !== 429 && r.status < 500)
        throw Object.assign(new Error(problema), { final: true });
    } catch (e) {
      if (e.final) throw e;
      problema ??= tapar(e.message);
    }
    if (intento === 4) throw new Error(problema);
    await espera((process.env.ELEVENLABS_URL ? 5 : 3000) * 2 ** intento);
  }
}

const correr = promisify(execFile);
/** El mismo audio, más lento y al volumen de los demás. */
async function pulir(audio) {
  const taller = fs.mkdtempSync(path.join(tmpdir(), "narrar-"));
  try {
    const [entra, sale] = ["a.mp3", "b.mp3"].map((n) => path.join(taller, n));
    fs.writeFileSync(entra, audio);
    const medida = await correr("ffmpeg", [
      ...["-hide_banner", "-i", entra, "-af", "ebur128", "-f", "null", "-"],
    ]);
    const fuerza = Number(
      medida.stderr
        .match(/ I:\s+(-?[\d.]+) LUFS/g)
        ?.at(-1)
        .match(/-?[\d.]+/)[0],
    );
    if (!Number.isFinite(fuerza)) throw new Error("no pude medir el volumen");
    const filtro = `atempo=${ritmo},volume=${(VOLUMEN - fuerza).toFixed(1)}dB,alimiter=limit=0.84:level=false`;
    await correr("ffmpeg", [
      ...["-v", "error", "-i", entra, "-af", filtro, "-ac", "1"],
      ...["-ar", "44100", "-b:a", "64k", sale],
    ]);
    return fs.readFileSync(sale);
  } finally {
    fs.rmSync(taller, { recursive: true, force: true });
  }
}

/** Cuándo empieza cada palabra, y de dónde a dónde va cada página. */
function tiempos(
  capitulo,
  {
    characters,
    character_start_times_seconds: desde,
    character_end_times_seconds: hasta,
  },
) {
  const { texto, letras } = dicho(capitulo, dialogo);
  if (characters.join("") !== texto)
    throw new Error("los tiempos no son de este texto");
  // Los índices del servicio cuentan letras enteras, no mitades.
  const suyas = [];
  let resto = 0;
  characters.forEach((c, i) => {
    for (let k = 0; k < c.length; k++) suyas[resto++] = i;
  });
  const r = (n) => Math.round((n / ritmo) * 100) / 100;
  const paginas = capitulo.paginas.map(({ texto: t }, n) => {
    const van = letras[n];
    const palabras = [...t.matchAll(/\S+/g)].map((m) =>
      r(desde[suyas[van[m.index]]]),
    );
    return { desde: palabras[0], hasta: r(hasta[suyas[van.at(-1)]]), palabras };
  });
  const total = r(hasta.at(-1));
  paginas.forEach((p, i) => {
    const sigue = paginas[i + 1]?.desde ?? total;
    // Un poco de aire al final, sin pisar la página que viene.
    const aire = Math.max(p.hasta, Math.min(p.hasta + 0.35, sigue - 0.05));
    p.hasta = Math.round(aire * 100) / 100;
  });
  return { duracion: total, paginas };
}

fs.mkdirSync(SALIDA, { recursive: true });
let fallas = 0;
/** De a tres, que es lo que deja el plan más chico. */
let cortar = false;
async function uno(c) {
  const texto = textoDe(c);
  try {
    const d = await pedir(texto);
    let audio = Buffer.from(d.audio_base64, "base64");
    if (audio.length < 1000) throw new Error("vino sin audio");
    if (!crudo) audio = await pulir(audio);
    const datos = tiempos(c, d.alignment);
    const huella = huellaDe(texto);
    // El nombre cambia con el contenido: nadie se queda con la voz anterior.
    const archivo = `${c.id}-${huella.slice(0, 8)}.mp3`;
    fs.writeFileSync(path.join(SALIDA, archivo), audio);
    const viejo = indice[c.id]?.archivo;
    indice[c.id] = { huella, archivo, ...datos };
    const orden = Object.fromEntries(
      CAPITULOS.filter((x) => indice[x.id]).map((x) => [x.id, indice[x.id]]),
    );
    fs.writeFileSync(INDICE, `${JSON.stringify(orden)}\n`);
    if (viejo && viejo !== archivo)
      fs.rmSync(path.join(SALIDA, path.basename(viejo)), { force: true });
    console.log(
      `${c.id}: ${datos.duracion} s, ${Math.round(audio.length / 1024)} KB`,
    );
  } catch (e) {
    fallas++;
    console.error(`${c.id}: ${tapar(e.message)}`);
    if (e.final) cortar = true;
  }
}
async function mano() {
  while (trabajo.length && !cortar) await uno(trabajo.shift());
}
// El primero va solo: si la clave o el saldo no sirven, se sabe con uno.
await uno(trabajo.shift());
await Promise.all([mano(), mano(), mano()]);
process.exit(fallas ? 1 : 0);
