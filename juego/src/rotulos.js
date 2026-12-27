// What is written on the map and how it finds room: names that never pile up,
// crowds of towns gathered in one mark, and the geography of the time.
import { stage } from "./plano.js";

/** Gives each label the first free place around its mark, the important ones
 * first. `solid` are marks that no foreign name may cover, unless they are soft
 * and the name is one of the great ones. */
export function arrange(labels, solid = [], gap = 3) {
  const taken = [],
    placed = [];
  const hits = (a, b, room) =>
    a[0] < b[2] + room &&
    a[2] > b[0] - room &&
    a[1] < b[3] + room &&
    a[3] > b[1] - room;
  for (const l of [...labels].sort((a, b) => b.rank - a.rank)) {
    const { x, w, below, above, h = 19 } = l,
      middle = l.middle ?? (below + above) / 2,
      aside = l.aside ?? 0;
    const spots = [
      [x - w / 2, below],
      [x - w / 2, above],
      ...(aside
        ? [
            [x + aside, middle],
            [x - aside - w, middle],
          ]
        : []),
    ];
    const free = (soft) =>
      spots.find(([left, top]) => {
        const box = [left, top, left + w, top + h];
        return (
          !taken.some((t) => hits(box, t, gap)) &&
          !solid.some(
            (s) =>
              (!s.of || s.of !== l.of) &&
              !(soft && s.soft) &&
              hits(box, s.box, -2),
          )
        );
      });
    // The name of a city matters more than a crowd of farms.
    const spot = free(false) ?? (l.rank >= 40 ? free(true) : null);
    // Mine are always written.
    const at = spot ?? (l.must ? spots[0] : null);
    if (!at) continue;
    taken.push([at[0], at[1], at[0] + w, at[1] + h]);
    placed.push({ ...l, x: at[0] + w / 2, top: at[1] });
  }
  return placed;
}

/** Towns that would step on each other, seen from this far, go together. The
 * groups hang from the land, so they stay the same while the map moves. */
export function gather(towns, s) {
  const alone = [],
    groups = new Map();
  if (s > 14) return { alone: towns, groups: [] };
  const side = Math.ceil(46 / s);
  for (const t of towns) {
    if (t.city || t.mine || t.at) {
      alone.push(t);
      continue;
    }
    const key = Math.floor(t.x / side) + "," + Math.floor(t.y / side);
    if (groups.has(key)) groups.get(key).push(t);
    else groups.set(key, [t]);
  }
  const list = [],
    marks = alone.slice();
  for (const members of groups.values()) {
    if (members.length < 2) {
      alone.push(...members);
      continue;
    }
    const mean = (k) => members.reduce((a, t) => a + t[k], 0) / members.length;
    const votes = {};
    for (const t of members) votes[t.faction] = (votes[t.faction] ?? 0) + 1;
    let [x, y] = [mean("x"), mean("y")];
    // Beside a city, not under it.
    for (const m of marks) {
      const [dx, dy] = [x - m.x || 0.1, y - m.y || 0.1],
        d = Math.hypot(dx, dy),
        room = 23 / s;
      if (d < room) [x, y] = [m.x + (dx / d) * room, m.y + (dy / d) * room];
    }
    list.push({
      x,
      y,
      count: members.length,
      faction: Number(
        Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0],
      ),
      wide: side,
    });
  }
  return { alone, groups: list };
}

/** How a place looks from afar: 0 a farmhouse, 1 a hamlet, 2 a village, 3 a town. */
export const looks = (size = 0) => [0, 1, 2, 3, 3][stage([size])];
/** Pieces of each one: icon, place and size, from back to front. */
export const HAMLETS = [
  [["casa", 0, 0, 1]],
  [
    ["casa", -0.2, -0.15, 0.62],
    ["casa", 0.23, 0, 0.62],
    ["granja", -0.17, 0.2, 0.5],
  ],
  [
    ["casa", -0.27, -0.17, 0.52],
    ["galpon", 0.17, -0.18, 0.58],
    ["casa", 0.32, 0.12, 0.5],
    ["galpon", -0.15, 0.16, 0.6],
  ],
  [
    ["casa", -0.36, -0.13, 0.46],
    ["galpon", 0.29, -0.22, 0.5],
    ["comandancia", -0.04, -0.08, 0.74],
    ["casa", 0.38, 0.13, 0.46],
    ["galpon", -0.28, 0.2, 0.5],
    ["casa", 0.1, 0.27, 0.46],
  ],
];

/** Names of the country itself: text, longitude, latitude, turn in degrees,
 * from and to which scale, and whether it is water. */
const LANDS = [
  ["Cordillera de los Andes", -70.0, -31.6, -84, 3, 15, 0, 5],
  ["Cordillera de los Andes", -70.9, -37.2, -80, 3, 15, 0, 4],
  ["Desierto de Atacama", -69.2, -23.6, -80, 4, 18, 0, 3],
  ["La Puna", -66.9, -23.3, -70, 6, 22, 0, 2],
  ["Sierras de Córdoba", -64.75, -31.75, -80, 9, 40, 0],
  ["Sierra de San Luis", -65.95, -32.75, -60, 13, 40, 0],
  ["Sierra del Tandil", -59.4, -37.35, 14, 8, 40, 0],
  ["Sierra de la Ventana", -62.0, -38.1, 32, 8, 40, 0],
  ["Aconquija", -66.0, -27.2, -65, 10, 40, 0],
  ["Sierra de Famatina", -67.8, -29.0, -80, 12, 40, 0],
  ["Sierra de Valle Fértil", -67.8, -30.9, -65, 13, 40, 0],
  ["Las Pampas", -62.7, -35.7, 0, 5, 16, 0, 5],
  ["Salinas Grandes", -64.9, -29.9, 40, 10, 40, 0],
  ["Salar de Uyuni", -67.6, -20.2, 0, 9, 40, 0],
  ["Esteros del Iberá", -57.2, -28.2, 42, 9, 40, 0],
  ["Travesía", -67.3, -34.6, -70, 9, 26, 0, 3],
  ["Chaco Boreal", -60.6, -21.2, 0, 6, 20, 0, 3],
  ["Pantanal", -56.9, -18.0, -70, 8, 30, 0, 2],
  ["Mar Chiquita", -62.55, -30.62, 0, 10, 40, 1],
  ["Lago Titicaca", -69.4, -15.85, 38, 8, 40, 1],
  ["Lago Poopó", -67.05, -18.8, 70, 12, 40, 1],
  ["Nahuel Huapi", -71.5, -40.93, 15, 13, 40, 1],
  ["Laguna de los Patos", -51.25, -31.0, -52, 8, 40, 1],
  ["Lagoa Mirim", -53.2, -32.75, -52, 13, 40, 1],
  ["Río de la Plata", -57.35, -35.02, 14, 6, 40, 1, 1],
  ["Océano Atlántico", -53.2, -37.6, -48, 2.6, 24, 1, 5],
  ["Mar del Sur", -73.3, -30.4, -84, 2.6, 24, 1, 6],
  ["Bahía Blanca", -61.5, -39.35, 0, 9, 40, 1],
  ["Golfo San Matías", -64.3, -41.2, 0, 7, 40, 1],
  ["Bahía de Samborombón", -56.85, -36.05, 62, 13, 40, 1],
  ["Río Paraná", -59.68, -30.5, -72, 7, 40, 2],
  ["Río Paraná", -56.4, -27.42, 0, 8, 40, 2],
  ["Río Paraná", -60.05, -33.4, 34, 14, 40, 2],
  ["Río Uruguay", -57.75, -30.45, -58, 9, 40, 2],
  ["Río Uruguay", -55.1, -27.95, -34, 9, 40, 2],
  ["Río Paraguay", -57.85, -24.0, 62, 9, 40, 2],
  ["Río Bermejo", -61.4, -24.95, 36, 10, 40, 2],
  ["Río Pilcomayo", -60.75, -23.5, 36, 10, 40, 2],
  ["Río Salado", -61.7, -28.75, 47, 11, 40, 2],
  ["Río Dulce", -63.45, -28.75, 54, 13, 40, 2],
  ["Río Salado", -59.5, -35.75, 26, 13, 40, 2],
  ["Río Tercero", -63.5, -32.4, 24, 14, 40, 2],
  ["Río Cuarto", -63.7, -33.35, 18, 16, 40, 2],
  ["Río Negro", -66.3, -39.15, 6, 8, 40, 2],
  ["Río Colorado", -65.8, -38.35, 30, 9, 40, 2],
  ["Río Negro", -56.0, -32.72, 14, 11, 40, 2],
  ["Río Desaguadero", -67.05, -33.9, -80, 12, 40, 2],
  ["Río Biobío", -72.35, -37.5, -45, 15, 40, 2],
  ["Río Grande", -64.0, -18.75, -30, 13, 40, 2],
].map(([text, lon, lat, turn, from, to, water, spread = 0]) => ({
  text,
  x: (lon + 74.6) / 0.125,
  y: (-14.2 - lat) / 0.11,
  turn: (turn * Math.PI) / 180,
  from,
  to,
  water,
  spread,
}));

/** Writes them, slanted and with their letters apart, as the old engravers did. */
export function geography(c, s, place, [W, H]) {
  c.save();
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  for (const { text, x, y, turn, from, to, water, spread } of LANDS) {
    if (s < from || s > to) continue;
    const [a, b] = place(x, y);
    const size = spread
      ? Math.min(34, Math.max(12, s * (1 + spread * 0.22)))
      : Math.min(19, Math.max(11.5, 9 + s * 0.32));
    const reach = text.length * size;
    if (a < -reach || b < -reach || a > W + reach || b > H + reach) continue;
    const fade = Math.min(1, (s - from) / 1.2 + 0.25, (to - s) / 3 + 0.25);
    c.save();
    c.translate(a, b);
    c.rotate(turn);
    // The type of the game has no italics here: a slant does for it.
    c.transform(1, 0, -0.2, 1, 0, 0);
    c.font = `700 ${size}px Unna, serif`;
    c.letterSpacing = `${(spread ? 0.12 + spread * 0.09 : 0.03) * size}px`;
    c.globalAlpha = fade * (spread ? 0.62 : 0.85);
    // Along a river the name rides on its bank.
    const lift = water === 2 ? -size * 0.75 : 0;
    c.lineWidth = 3;
    c.strokeStyle = water === 1 ? "#5f757766" : "#cdbb8a80";
    c.strokeText(text, 0, lift);
    c.fillStyle = water === 1 ? "#e4e6d6" : water ? "#1f3a42" : "#33210f";
    c.fillText(text, 0, lift);
    c.restore();
  }
  c.restore();
}

/** Leagues, that is how they measured: 5.2 km each. A cell is about 12.2 km. */
const LEAGUE = 5.196 / 12.23;
export function rule(s) {
  const far = 110 / (LEAGUE * s);
  const n = [1, 2, 5, 10, 20, 50, 100, 200].findLast((v) => v <= far) ?? 1;
  return { leagues: n, wide: n * LEAGUE * s };
}
