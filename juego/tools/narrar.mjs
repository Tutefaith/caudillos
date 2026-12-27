// La voz del libro de historia, con ElevenLabs.
//
//   node tools/narrar.mjs --probar            cuenta los caracteres y no pide nada
//   ELEVENLABS_KEY_FILE=/ruta/clave node tools/narrar.mjs
//   ... node tools/narrar.mjs mayo tucuman    solo esos capítulos, si cambiaron
//   ... node tools/narrar.mjs --voz ID        con otra voz (rehace todos)
//
// Lee los textos de src/capitulos.js y deja un mp3 mono por capítulo en
// public/caudillos/historia/voz/, y en art/voz.json cuándo empieza cada palabra.
// Un capítulo se vuelve a pedir solamente si cambió su texto, la voz, el modelo
// o los ajustes: cada pedido se paga por caracteres.
//
// La clave se lee del archivo que dice ELEVENLABS_KEY_FILE. Nunca se imprime ni
// se guarda. Voces candidatas y licencia, en docs/historia.md.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CAPITULOS } from "../src/capitulos.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA =
  process.env.NARRAR_SALIDA ||
  path.join(AQUI, "../public/caudillos/historia/voz");
const INDICE = process.env.NARRAR_INDICE || path.join(AQUI, "../art/voz.json");
const SERVIDOR = process.env.ELEVENLABS_URL || "https://api.elevenlabs.io";

/** «Abuelo Ramón»: un hombre viejo, rioplatense, de voz cálida y gastada. */
const VOZ = "sRJO39TFBL0JSuZYwaTn";
const MODELO = "eleven_multilingual_v2";
const FORMATO = "mp3_44100_64";
/** Pausado y parejo, que se note que cuenta y no que actúa. */
const AJUSTES = {
  stability: 0.55,
  similarity_boost: 0.8,
  style: 0.15,
  use_speaker_boost: true,
  speed: 0.94,
};
const SEMILLA = 1810;

const args = process.argv.slice(2);
const opcion = (nombre, base) => {
  const i = args.indexOf(`--${nombre}`);
  return i < 0 ? base : args.splice(i, 2)[1];
};
const voz = opcion("voz", VOZ);
const modelo = opcion("modelo", MODELO);
const probar = args.includes("--probar");
const pedidos = args.filter((a) => !a.startsWith("--"));
const sueltas = args.filter((a) => a.startsWith("--") && a !== "--probar");
const faltan = pedidos.filter((id) => !CAPITULOS.some((c) => c.id === id));
if (faltan.length || sueltas.length || !voz || !modelo) {
  console.error(
    `No entiendo: ${[...faltan, ...sueltas].join(" ") || "falta un valor"}`,
  );
  process.exit(2);
}

/** Entre página y página, un punto y aparte: ahí respira. */
const JUNTA = "\n\n";
const textoDe = (c) => c.paginas.map((p) => p.texto).join(JUNTA);
const huellaDe = (texto) =>
  createHash("sha256")
    .update(JSON.stringify({ texto, voz, modelo, FORMATO, AJUSTES, SEMILLA }))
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

/** v3 y v4 solo hablan por la puerta de los diálogos; los demás, por la común. */
const dialogo = /^eleven_v[34]/.test(modelo);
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

/** Cuándo empieza cada palabra, y de dónde a dónde va cada página. */
function tiempos(
  capitulo,
  {
    characters,
    character_start_times_seconds: desde,
    character_end_times_seconds: hasta,
  },
) {
  const texto = textoDe(capitulo);
  if (characters.join("") !== texto)
    throw new Error("los tiempos no son de este texto");
  // Los índices del servicio cuentan letras enteras, no mitades.
  const letras = [];
  let resto = 0;
  characters.forEach((c, i) => {
    for (let k = 0; k < c.length; k++) letras[resto++] = i;
  });
  const total = hasta.at(-1);
  const r = (n) => Math.round(n * 100) / 100;
  let aca = 0;
  const paginas = capitulo.paginas.map(({ texto: t }) => {
    const palabras = [...t.matchAll(/\S+/g)].map((m) =>
      r(desde[letras[aca + m.index]]),
    );
    const fin = hasta[letras[aca + t.length - 1]];
    aca += t.length + JUNTA.length;
    return { desde: palabras[0], hasta: fin, palabras };
  });
  paginas.forEach((p, i) => {
    const sigue = paginas[i + 1]?.desde ?? total;
    // Un poco de aire al final, sin pisar la página que viene.
    p.hasta = r(Math.max(p.hasta, Math.min(p.hasta + 0.35, sigue - 0.05)));
  });
  return { duracion: r(total), paginas };
}

fs.mkdirSync(SALIDA, { recursive: true });
let fallas = 0;
for (const c of trabajo) {
  const texto = textoDe(c);
  try {
    const d = await pedir(texto);
    const audio = Buffer.from(d.audio_base64, "base64");
    if (audio.length < 1000) throw new Error("vino sin audio");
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
    if (e.final) break;
  }
}
process.exit(fallas ? 1 : 0);
