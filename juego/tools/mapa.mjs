// Writes the table of cells of the world from Natural Earth (public domain). The
// painting on top of it is made by tools/relieve; see docs/mapa.md.
//   node tools/mapa.mjs <directory with the geojson files and the shaded relief>
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2],
  COLS = 228,
  ROWS = 248,
  WEST = -74.6,
  NORTH = -14.2,
  DLON = 0.125,
  DLAT = 0.11,
  PX = 9,
  W = COLS * PX,
  H = ROWS * PX;
const json = (name) => JSON.parse(readFileSync(`${dir}/${name}.json`)).features;
const rings = ({ type, coordinates: c }) =>
  type === "Polygon" ? [c] : type === "MultiPolygon" ? c : [];
const boxes = new WeakMap();
const box = (polygon) => {
  if (!boxes.has(polygon)) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of polygon[0]) {
      b[0] = Math.min(b[0], x);
      b[1] = Math.min(b[1], y);
      b[2] = Math.max(b[2], x);
      b[3] = Math.max(b[3], y);
    }
    boxes.set(polygon, b);
  }
  return boxes.get(polygon);
};
const inside = (polygons, x, y) =>
  polygons.some((polygon) => {
    const [west, south, east, north] = box(polygon);
    if (x < west || x > east || y < south || y > north) return false;
    let hit = false;
    for (const ring of polygon)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[i],
          [c, d] = ring[j];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a)
          hit = !hit;
      }
    return hit;
  });
// The old viceroyalty, Chile and the Empire of Brazil, by modern division.
const PROVINCE = {
  Argentina: {
    "Buenos Aires": 1,
    "Ciudad de Buenos Aires": 1,
    "Santa Fe": 2,
    "Entre Ríos": 3,
    Corrientes: 4,
    Misiones: 4,
    Córdoba: 5,
    "Santiago del Estero": 6,
    Tucumán: 7,
    Salta: 8,
    Jujuy: 8,
    Catamarca: 9,
    "La Rioja": 10,
    "San Juan": 11,
    Mendoza: 12,
    "San Luis": 13,
    Chaco: 30,
    Formosa: 30,
    "La Pampa": 31,
    Neuquén: 31,
    "Río Negro": 31,
    Chubut: 31,
  },
  Uruguay: 14,
  Paraguay: {
    "Alto Paraguay": 30,
    Boquerón: 30,
    "Presidente Hayes": 30,
    other: 15,
  },
  Bolivia: {
    "La Paz": 16,
    Oruro: 16,
    Pando: 16,
    Cochabamba: 17,
    Chuquisaca: 18,
    Tarija: 18,
    Potosí: 19,
    other: 20,
  },
  Chile: (lat) => (lat > -32 ? 21 : lat > -35.4 ? 22 : lat > -37.6 ? 23 : 31),
  Brazil: {
    "Rio Grande do Sul": 24,
    "Santa Catarina": 25,
    Paraná: 25,
    "São Paulo": 25,
    "Mato Grosso": 26,
    "Mato Grosso do Sul": 26,
    other: 0,
  },
};
const states = json("ne_10m_admin_1_states_provinces")
  .filter((f) => PROVINCE[f.properties.admin])
  .map((f) => {
    const rule = PROVINCE[f.properties.admin];
    return [
      typeof rule === "object"
        ? (rule[f.properties.name] ?? rule.other ?? 0)
        : rule,
      rings(f.geometry),
      f.properties.name,
      f.properties.admin,
    ];
  });
const missing = states
  .filter(([p, , , admin]) => !p && admin === "Argentina")
  .map((s) => s[2]);
const near = (points) =>
  points.some(
    ([a, b]) =>
      a > WEST - 1 && a < WEST + 30 && b < NORTH + 1 && b > NORTH - 29,
  );
const rivers = json("ne_10m_rivers_lake_centerlines")
  .filter((f) => f.geometry)
  .flatMap((f) =>
    (f.geometry.type === "LineString"
      ? [f.geometry.coordinates]
      : f.geometry.coordinates
    ).map((line) => ({ line, rank: f.properties.scalerank })),
  )
  .filter((r) => near(r.line));

// Relief of every cell, from the shaded raster: 60 pixels per degree.
const crop = (file, ppd) =>
  sharp(file, { limitInputPixels: false }).extract({
    left: Math.round((WEST + 180) * ppd),
    top: Math.round((90 - NORTH) * ppd),
    width: Math.round(COLS * DLON * ppd),
    height: Math.round(ROWS * DLAT * ppd),
  });
const relief = await crop(`${dir}/sr/SR_HR.tif`, 60)
  .greyscale()
  .resize(W, H, { kernel: "cubic", fit: "fill" })
  .raw()
  .toBuffer();
const hash = (n) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    s = (t) => t * t * (3 - 2 * t),
    u = s(x - i),
    v = s(y - j),
    n = (a, b) => hash(a * 57 + b * 113);
  return (
    (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) +
    (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v
  );
};
const rough = (c, r) => {
  let sum = 0,
    sq = 0,
    n = 0;
  for (let y = r * PX; y < (r + 1) * PX; y++)
    for (let x = c * PX; x < (c + 1) * PX; x++) {
      const v = relief[y * W + x];
      sum += v;
      sq += v * v;
      n++;
    }
  return Math.sqrt(sq / n - (sum / n) ** 2);
};
const wet = new Set();
for (const { line, rank } of rivers)
  if (rank <= 6)
    for (let i = 1; i < line.length; i++)
      for (let t = 0; t <= 1; t += 0.1) {
        const a = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t,
          b = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t;
        wet.add(
          Math.floor((a - WEST) / DLON) + "," + Math.floor((NORTH - b) / DLAT),
        );
      }
// Woodland share by province, for cells that are neither rough nor on a river.
const WOODS = [
  0, 0.04, 0.2, 0.5, 0.5, 0.2, 0.75, 0.6, 0.55, 0.3, 0.25, 0.08, 0.08, 0.25,
  0.12, 0.8, 0.1, 0.4, 0.5, 0.05, 0.85, 0, 0.15, 0.6, 0.35, 0.85, 0.7, 0, 0, 0,
  0.85, 0.15,
];
// Lines of 1829. Beyond them the land belongs to indigenous nations.
function frontier(p, lon, lat) {
  if (typeof p === "function") p = p(lat);
  // As far as the fort of Bahía Blanca, from 1828, along the coast.
  if (
    p === 1 &&
    (lat < -39 || (lat < -35.2 && lon < (lat > -38.2 ? -61.6 : -62.6)))
  )
    return 31;
  if (p === 13 && lat < -34.6) return 31;
  if (p === 5 && lat < -34.4) return 31;
  if (p === 12 && lat < -35.6) return 31;
  if (p === 2 && lat > -29.6) return 30;
  if (p === 8 && lon > -63.4) return 30;
  if ((p === 18 || p === 20) && lat < -18.6 && lon > -63) return 30;
  return p;
}
const cells = [];
for (let r = 0; r < ROWS; r++)
  for (let c = 0; c < COLS; c++) {
    const lon = WEST + (c + 0.5) * DLON,
      lat = NORTH - (r + 0.5) * DLAT;
    const p = frontier(
      states.find(([, polygons]) => inside(polygons, lon, lat))?.[0] ?? 0,
      lon,
      lat,
    );
    let terrain = 0;
    if (p) {
      if (rough(c, r) > 11) terrain = 2;
      else if (wet.has(c + "," + r)) terrain = 3;
      else if (noise(c * 0.0775 + 5, r * 0.0775 + 9) < WOODS[p] * 0.75 + 0.1)
        terrain = 1;
    }
    cells.push(p + terrain * 32);
  }
// The historic city of each province always stands on a cell of its own.
const CITY = [
  [1, "Buenos Aires", -58.45, -34.62],
  [2, "Santa Fe", -60.75, -31.62],
  [3, "Paraná", -60.3, -31.78],
  [4, "Corrientes", -58.75, -27.55],
  [5, "Córdoba", -64.18, -31.42],
  [6, "Santiago del Estero", -64.26, -27.79],
  [7, "Tucumán", -65.21, -26.82],
  [8, "Salta", -65.41, -24.79],
  [9, "Catamarca", -65.78, -28.47],
  [10, "La Rioja", -66.85, -29.41],
  [11, "San Juan", -68.53, -31.54],
  [12, "Mendoza", -68.84, -32.89],
  [13, "San Luis", -66.33, -33.3],
  [14, "Montevideo", -56.17, -34.7],
  [15, "Asunción", -57.4, -25.35],
  [16, "La Paz", -68.13, -16.5],
  [17, "Cochabamba", -66.16, -17.39],
  [18, "Chuquisaca", -65.26, -19.04],
  [19, "Potosí", -65.95, -19.7],
  [20, "Santa Cruz", -63.18, -17.78],
  [21, "La Serena", -71.05, -29.9],
  [22, "Santiago de Chile", -70.65, -33.45],
  [23, "Concepción", -72.75, -36.8],
  [24, "Porto Alegre", -51.2, -30.03],
  [25, "São Paulo", -46.85, -23.55],
  [26, "Cuiabá", -56.1, -15.6],
  // Other cities, past the one that heads each province.
  [8, "Jujuy", -65.3, -24.19],
  [18, "Tarija", -64.73, -21.53],
  [16, "Oruro", -67.1, -17.97],
  [14, "Colonia del Sacramento", -57.85, -34.35],
  [22, "Valparaíso", -71.45, -33.05],
  [3, "Concepción del Uruguay", -58.24, -32.48],
  [5, "Río Cuarto", -64.35, -33.13],
  [15, "Villa Rica", -56.45, -25.75],
  [21, "Copiapó", -70.35, -27.37],
  [24, "Rio Grande", -52.2, -32.0],
];
const cities = CITY.map(([p, name, lon, lat]) => {
  const c = Math.floor((lon - WEST) / DLON),
    r = Math.floor((NORTH - lat) / DLAT),
    i = r * COLS + c;
  if (cells[i] % 32 !== p) {
    console.log("moved to its province:", name, cells[i] % 32);
    cells[i] = p + 32 * (cells[i] >> 5);
  }
  return [c, r];
});
writeFileSync(
  "../reglas/country.blood",
  `/// The lands of the old viceroyalty around 1829, one byte per cell of about 12 km.
/// Low five bits: province 1..23, Empire of Brazil 24..26, 30 Gran Chaco,
/// 31 Tierra Adentro, 0 elsewhere.
/// High bits: 0 pampa, 1 woodland, 2 sierra, 3 river bank.
/// Written by tools/mapa.mjs from Natural Earth data. Do not edit by hand.
namespace dominios

const COLS: u64 = ${COLS}
const ROWS: u64 = ${ROWS}
const COUNTRY: [u8; ${cells.length}] = [
${Array.from(
  { length: ROWS },
  (_, r) =>
    "    " +
    cells
      .slice(r * COLS, r * COLS + COLS)
      .map((v) => v + "u8")
      .join(","),
).join(",\n")}
]
/// Column and row of each city. The first 26 head the province of their number.
const CITY_X: [u8; ${CITY.length}] = [${cities.map((c) => c[0] + "u8").join(",")}]
const CITY_Y: [u8; ${CITY.length}] = [${cities.map((c) => c[1] + "u8").join(",")}]
`,
);
const counts = {};
for (const v of cells) counts[v % 32] = (counts[v % 32] ?? 0) + 1;
console.log("unassigned", missing, "cells", counts, "cities", cities.join(" "));
