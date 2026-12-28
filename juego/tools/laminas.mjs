// Las láminas del libro de historia.
//
//   node tools/laminas.mjs            arma las que falten
//   node tools/laminas.mjs mayo ...   rehace las de esos capítulos
//   node tools/laminas.mjs --fichas   solo escribe docs/laminas.md
//
// Lee src/capitulos.js, baja cada obra de Wikimedia Commons, revisa en su ficha
// que la licencia sea la que dice el libro, la recorta y la deja en
// public/caudillos/historia/ con un tono común: papel tibio y colores apagados.
// Las caras y los hechos no se tocan; todo lo que hace es recortar y teñir.
//
// Los originales son archivos de afuera: cada uno va a su propia carpeta
// temporal, y lo único que entra al juego es la imagen vuelta a codificar.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { GUARDADOS, OBRAS_GUARDADAS } from "../entregas/guardados.js";
import { CAPITULOS, lamina, OBRAS } from "../src/capitulos.js";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(AQUI, "../public/caudillos/historia");
const CACHE =
  process.env.LAMINAS_CACHE || path.join(os.tmpdir(), "caudillos-laminas");
const FICHAS = path.join(AQUI, "laminas.json");
const AGENTE = { "user-agent": "picture-catalog/1.0" };
const LADO = 960;
const TOPE = 115_000;

const espera = (ms) => new Promise((listo) => setTimeout(listo, ms));
let ultimo = 0;

/** Un pedido por vez, sin apuro: el sitio es de todos. */
async function pedir(url) {
  for (let i = 1; i <= 7; i++) {
    await espera(
      Math.max(
        0,
        ultimo + (url.includes("upload.") ? 7000 : 1300) - Date.now(),
      ),
    );
    ultimo = Date.now();
    const r = await fetch(url, { headers: AGENTE });
    if (r.ok) return r;
    if (
      (r.status !== 429 && r.status < 500) ||
      (url.includes("upload.") && !url.includes("/thumb/"))
    )
      throw new Error(`${r.status} en ${url}`);
    const pausa = Number(r.headers.get("retry-after")) || 6 * i;
    console.log(`  ${r.status}: espero ${pausa} s`);
    await espera(1000 * pausa);
  }
  throw new Error(`no contesta: ${url}`);
}

const limpio = (s = "") =>
  s
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

async function ficha(archivo, ancho = 1280) {
  const q = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: 2,
    titles: `File:${archivo}`,
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: ancho,
  });
  for (let i = 0; i < 6; i++) {
    const d = await (
      await pedir(`https://commons.wikimedia.org/w/api.php?${q}`)
    ).json();
    const info = d.query?.pages?.[0]?.imageinfo?.[0];
    if (info) {
      if (info.width > LADO && info.width <= 1280 && ancho === 1280)
        info.thumburl960 = (await ficha(archivo, LADO)).thumburl;
      return info;
    }
    if (d.query?.pages?.[0]?.missing) break;
    await espera(8000);
  }
  throw new Error(`no está en Commons: ${archivo}`);
}

const fichas = fs.existsSync(FICHAS)
  ? JSON.parse(fs.readFileSync(FICHAS, "utf8"))
  : {};

async function original(clave) {
  const carpeta = path.join(CACHE, clave);
  const local = path.join(carpeta, "original");
  if (fs.existsSync(local) && fichas[clave]) return local;
  const obra = OBRAS[clave];
  const info = await ficha(obra.archivo);
  const m = info.extmetadata;
  const licencia = m.LicenseShortName?.value || "";
  const esperada =
    obra.licencia === "Dominio público"
      ? /^(public domain|cc0|no restrictions)/i
      : null;
  if (esperada ? !esperada.test(licencia) : licencia !== obra.licencia)
    throw new Error(
      `${clave}: el libro dice ${obra.licencia} y la ficha dice ${licencia}`,
    );
  fichas[clave] = {
    archivo: obra.archivo,
    ficha: info.descriptionurl,
    autor: limpio(m.Artist?.value).slice(0, 160),
    fecha: limpio(m.DateTimeOriginal?.value).slice(0, 80),
    licencia,
    restricciones: m.Restrictions?.value || "",
    procedencia: limpio(m.Credit?.value).slice(0, 200),
  };
  fs.mkdirSync(carpeta, { recursive: true });
  // El sitio da miniaturas de anchos fijos sin problema, y cuida mucho más los
  // archivos originales: solo se piden cuando la obra es más chica que la lámina.
  const chica =
    !/\.(jpe?g|png)$/i.test(obra.archivo) || info.width > 1280
      ? info.thumburl
      : info.thumburl960;
  const url = chica || info.url;
  fs.writeFileSync(local, Buffer.from(await (await pedir(url)).arrayBuffer()));
  return local;
}

/** Recorta, achica y tiñe: los negros quedan sepia y los colores, a media voz. */
async function estampar(local, { recorte, luz = 1 }, salida) {
  const img = sharp(local, { limitInputPixels: 6e7 }).rotate();
  const { data, info } = await img
    .flatten({ background: "#ffffff" })
    .toBuffer({ resolveWithObject: true });
  const [x, y, an, al] = recorte || [0, 0, 1, 1];
  const caja = {
    left: Math.round(info.width * x),
    top: Math.round(info.height * y),
    width: Math.round(info.width * an),
    height: Math.round(info.height * al),
  };
  const base = await sharp(data)
    .extract(caja)
    .resize({ width: LADO, height: LADO, fit: "inside" })
    .normalise({ lower: 1, upper: 99 })
    .modulate({ saturation: 0.42 })
    .toColourspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const p = base.data;
  const c = base.info.channels;
  const tinta = [34, 23, 14];
  const papel = [255, 250, 240];
  const px = Buffer.alloc(base.info.width * base.info.height * 3);
  for (let i = 0, j = 0; i < p.length; i += c, j += 3)
    for (let k = 0; k < 3; k++)
      px[j + k] =
        tinta[k] +
        ((papel[k] - tinta[k]) * Math.min(255, luz * p[i + (c < 3 ? 0 : k)])) /
          255;
  // Los grabados de trazo fino pesan mucho más: bajan de calidad, y si no alcanza de tamaño.
  let lista;
  for (const [quality, lado] of [
    [58, LADO],
    [46, LADO],
    [36, LADO],
    [36, 800],
    [30, 720],
  ]) {
    lista = await sharp(px, {
      raw: { width: base.info.width, height: base.info.height, channels: 3 },
    })
      .resize({
        width: lado,
        height: lado,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toBuffer();
    if (lista.length < TOPE) break;
  }
  fs.writeFileSync(salida, lista);
}

const soloFichas = process.argv.includes("--fichas");
const pedidos = process.argv.slice(2).filter((a) => a !== "--fichas");
fs.mkdirSync(SALIDA, { recursive: true });
let total = 0;
for (const [n, cap] of CAPITULOS.entries()) {
  if (soloFichas || (pedidos.length && !pedidos.includes(cap.id))) continue;
  for (const [i, pagina] of cap.paginas.entries()) {
    const salida = path.join(SALIDA, lamina(n, i));
    if (!pedidos.length && fs.existsSync(salida)) continue;
    try {
      await estampar(await original(pagina.obra), pagina, salida);
      const kb = Math.round(fs.statSync(salida).size / 1024);
      total += kb;
      console.log(`${lamina(n, i)}  ${kb} KB`);
    } catch (e) {
      console.error(`FALLA ${lamina(n, i)} (${pagina.obra}): ${e.message}`);
      process.exitCode = 1;
    }
    fs.writeFileSync(FICHAS, `${JSON.stringify(fichas, null, 2)}\n`);
  }
}
console.log(`listo: ${total} KB`);

// Los créditos, para quien quiera revisar de dónde salió cada una.
const celda = (s) => String(s).replace(/\|/g, "/");
const creditos = (capitulos, obras) =>
  capitulos
    .flatMap((cap) =>
      cap.paginas.map(({ obra }, i) => {
        const { autor, titulo, fecha, licencia } = obras[obra];
        const suya = licencia !== "Dominio público";
        return `| ${cap.titulo}, ${i + 1} | ${celda(titulo)} | ${celda(autor)} | ${fecha} | ${licencia}${suya ? ", modificada" : ""} | [Commons](${encodeURI(
          fichas[obra]?.ficha ?? "",
        )
          .replace(/%25/g, "%")
          .replace(/\(/g, "%28")
          .replace(/\)/g, "%29")}) |`;
      }),
    )
    .join("\n");
fs.writeFileSync(
  path.join(AQUI, "../../docs/laminas.md"),
  `# Las láminas de la Crónica

Lo escribe [juego/tools/laminas.mjs](../juego/tools/laminas.mjs) a partir de la ficha de cada obra en Wikimedia Commons. Todas están recortadas y teñidas. Las que no son de dominio público conservan su licencia original, también en la versión modificada.

| Página | Obra | Autor | Fecha | Licencia | Ficha |
| --- | --- | --- | --- | --- | --- |
${creditos(CAPITULOS, OBRAS)}

## Las que esperan otra entrega

Están en [juego/entregas/laminas](../juego/entregas/guardados.js). El juego todavía no las publica.

| Página | Obra | Autor | Fecha | Licencia | Ficha |
| --- | --- | --- | --- | --- | --- |
${creditos(GUARDADOS, OBRAS_GUARDADAS)}
`,
);
