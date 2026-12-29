import { luck } from "./barrio.js";
import { land } from "./shore.js";
// The ditch and the palisade of a settlement, as they are seen: in the town, in
// peace, and in the battle, where they are rules. Those are in
// reglas/zanja.blood, which also says where the ring goes.

/** What the rules call a stretch of stakes. */
export const STAKES = 17;
/** Between two stakes. The real ones stood shoulder to shoulder. */
const STEP = 0.27;
/** How many kinds of stake there are in the sheet. */
const KINDS = 4;
const [BRINK, BANK] = [0.6, 2.1];

let rings;
/** The sides of the ring, seen from the comandancia: from one place to another
 * and whether they have stakes or are a gate. `rule` is the one of the engine. */
export function ring(rule) {
  return (rings ??= Array.from({ length: rule(374) }, (_, n) => {
    const [ax, az, bx, bz, parts] = [0, 1, 2, 3, 4].map((k) => rule(373, n, k));
    return { a: [ax, az], b: [bx, bz], gate: !parts };
  }));
}
/** The ring on a field of battle, where the town looks the other way. */
export const inBattle = (rule) => {
  const place = ([x, z]) => [13 - x, -14 - z];
  return ring(rule).map((side) => ({
    ...side,
    a: place(side.a),
    b: place(side.b),
  }));
};
// In peace there are more houses than in a battle, which is fought for the
// heart of the town, so the works go around the whole old part of it. Those who
// came later live outside. From the front, on the left, and back to it.
const AROUND = [
  [-20, 33.2],
  [-33.2, 33.2],
  [-35, 31],
  [-35, 8.6],
  [-33.9, 3.4],
  [-31.2, -0.6],
  [-27.6, -1.95],
  [-5.6, -1.95],
  [-3.4, 0.4],
  [-3.4, 31],
  [-5.2, 33.2],
  [-20, 33.2],
];
const AT_HOME = AROUND.slice(1).map((b, n) => ({ a: AROUND[n], b }));
/** How far something is from the ground that the works of a town take: below
 * zero, in the way. It goes from inside of the stakes to the end of the ditch. */
export function inTheWay(x, z) {
  let best = 99;
  for (const { a, b } of AT_HOME) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
      long = Math.hypot(dx, dz),
      out = [dz / long, -dx / long];
    const s = ((x - a[0]) * dx + (z - a[1]) * dz) / long,
      d = (x - a[0]) * out[0] + (z - a[1]) * out[1];
    best = Math.min(
      best,
      Math.hypot(
        Math.max(-s, s - long, 0),
        Math.max(-0.3 - d, d - BANK - 0.1, 0),
      ) || Math.max(-0.3 - d, d - BANK - 0.1),
    );
  }
  return best;
}

const turn = ({ a, b }) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** The ditch, in pieces that the ground can be painted from: where the line of
 * the stakes goes, and how each end closes. An end is the tangent of half the
 * turn towards the next side, or null where the ditch stops. */
export function trench(sides, free) {
  const pieces = [];
  sides.forEach((side, n) => {
    if (side.gate) return;
    const [before, after] = [sides[n - 1], sides[n + 1]],
      bend = (from, to) => Math.tan((turn(to) - turn(from)) / 2);
    const { a, b } = side,
      long = Math.hypot(b[0] - a[0], b[1] - a[1]),
      // Short ones, so that they follow the hills.
      count = Math.ceil(long / 1.6),
      at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
    const open = Array.from({ length: count }, (_, k) => {
      const [x, z] = at((k + 0.5) / count);
      return !free || free(x + out[0] * 1.35, z + out[1] * 1.35, 1);
    });
    for (let k = 0; k < count; k++) {
      if (!open[k]) continue;
      const first = k === 0,
        last = k === count - 1;
      pieces.push({
        a: at(k / count),
        b: at((k + 1) / count),
        out,
        from: first
          ? !before
            ? 0
            : before.gate
              ? null
              : bend(before, side)
          : open[k - 1]
            ? 0
            : null,
        to: last
          ? !after
            ? 0
            : after.gate
              ? null
              : bend(side, after)
          : open[k + 1]
            ? 0
            : null,
      });
    }
  });
  return pieces;
}
/** The stakes between two places: each one leans and is as tall as it came. */
export function stakes(a, b, tall = 1) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    count = Math.max(1, Math.round(long / STEP));
  return Array.from({ length: count }, (_, k) => {
    const t = (k + 0.5) / count,
      dice = luck(a[0] + k * 0.31, a[1], b[0]);
    return {
      x: a[0] + (b[0] - a[0]) * t + (dice - 0.5) * 0.05,
      z: a[1] + (b[1] - a[1]) * t + (((dice * 13) % 1) - 0.5) * 0.09,
      name: "estaca" + (1 + (Math.floor(dice * 97) % KINDS)),
      scale: tall * (0.93 + 0.14 * dice),
      tone: 0.82 + 0.3 * ((dice * 7) % 1),
    };
  });
}
/** How tall they are at each level. */
export const tallAt = (level) => 0.9 + 0.022 * level;
/** What is left where a stretch fell: stumps, and stakes on the ground. */
export function rubble(a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
    count = Math.max(2, Math.round(long / 0.62));
  return Array.from({ length: count }, (_, k) => {
    const dice = luck(k, a[0], b[1]),
      t = (k + 0.2 + dice * 0.6) / count,
      off = (((dice * 31) % 1) - 0.5) * 1.5;
    return {
      x: a[0] + (b[0] - a[0]) * t + ((b[1] - a[1]) / long) * off,
      z: a[1] + (b[1] - a[1]) * t - ((b[0] - a[0]) / long) * off,
      name: "caida" + (1 + (Math.floor(dice * 53) % 3)),
      scale: 0.9 + 0.2 * dice,
      tone: 0.8 + 0.25 * ((dice * 7) % 1),
    };
  });
}
/** The gates: their two posts, that hold a beam. */
export const gates = (sides) =>
  sides.filter((side) => side.gate).map(({ a, b }) => [a, b]);

/** How far a place is from the middle of the ditch. */
export function digging(pieces) {
  const lines = pieces.map(({ a, b, out }) =>
    [a, b].map(([x, z]) => [x + out[0] * 1.2, z + out[1] * 1.2]),
  );
  return (x, z) => {
    let best = 99;
    for (const [[a, b], [c, d]] of lines) {
      if (Math.abs(a - x) > 5 || Math.abs(b - z) > 5) continue;
      const [dx, dz] = [c - a, d - b],
        t = ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz),
        k = Math.max(0, Math.min(1, t));
      best = Math.min(best, Math.hypot(x - a - dx * k, z - b - dz * k));
    }
    return best;
  };
}
/** How deep the ground is there, for whoever goes down: 0 out of the ditch. */
export function depth(pieces) {
  const DEEP = 0.42;
  return (x, z) => {
    for (const { a, b, out, from, to } of pieces) {
      if (Math.abs(a[0] - x) > 4 || Math.abs(a[1] - z) > 4) continue;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        d = (x - a[0]) * out[0] + (z - a[1]) * out[1],
        s = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long;
      if (d < BRINK - 0.1 || d > BANK + 0.1) continue;
      if (s < -(from ?? 0) * d || s > long + (to ?? 0) * d) continue;
      const wall = Math.min(d - BRINK + 0.1, BANK + 0.1 - d) / 0.5,
        end = Math.min(
          from === null ? 1 : 9,
          to === null ? 1 : 9,
          (from === null ? s : 9) / 0.5,
          (to === null ? long - s : 9) / 0.5,
        );
      return DEEP * Math.min(1, wall, Math.max(0, end));
    }
    return 0;
  };
}

const less = (part) => Math.round((1 - part) * 100);
/** What the works do at a level, in a line. */
export const worksAt = (rule, level) =>
  !level
    ? "Sin zanja"
    : level < rule(370)
      ? `La zanja frena un ${less(rule(372, 0, level))} % a pie y un ${less(rule(372, 1, level))} % a caballo`
      : `El palo a pique tapa un ${less(rule(376, level))} % de los tiros y cada tramo aguanta ${rule(371, level)}`;
/** And how that is fought, for its window. */
export const worksPanel = (rule, level) =>
  `<p>En la batalla rodea la comandancia y deja tres portones. Los tuyos pasan sin trabarse. Quien ataca entra por un portón o se mete en la zanja, y los jinetes son los que más la sufren.</p>
  <p>${
    level < rule(370)
      ? `Desde el nivel ${rule(370)} suma estacas de palo a pique. A esas hay que abrirles una brecha, a mano o a cañonazos.`
      : "Para entrar por otro lado hay que abrir una brecha. El cañón la abre rápido y a mano lleva su tiempo."
  }${
    level
      ? ` Rinde más con fusileros detrás. Si nadie dirige la batalla y son la mitad de tu tropa, la defensa rinde cerca de un ${Math.round(100 * rule(377, level))} % más.`
      : ""
  }</p>`;

/** All that a town in peace shows of its works. `path` says how far a street is,
 * which is where the gates are, and `solid` what already stands there: the
 * stakes end against a wall, and against the water. */
export function works({ rule, level, map, path, solid }) {
  if (!level) return null;
  // A street that goes along the stakes, and not through them, stays inside.
  const across = (x, z, [dx, dz], far) =>
    path(x, z) <= 0.1 &&
    path(x + dx * far, z + dz * far) <= 0.1 &&
    path(x - dx * far, z - dz * far) <= 0.1;
  // The field of the rules ends a little before the town does.
  const free = (x, z, r) =>
    land(map, x, Math.min(z, 30), r * 0.7) &&
    !solid.some((p) => Math.hypot(p.x - x, p.z - z) < p.r * 0.8 + r * 0.6);
  const ditch = trench(AT_HOME, (x, z, r) => path(x, z) > 0.1 && free(x, z, r)),
    posts = [],
    doors = [];
  if (level < rule(370)) return { ditch, posts, gates: doors };
  const tall = tallAt(level),
    line = AT_HOME.flatMap(({ a, b }, side) => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]),
        out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
      return stakes(a, b, tall).map((p) => {
        const street = across(p.x, p.z, out, 0.8);
        return { ...p, side, street, open: !street && free(p.x, p.z, 0.25) };
      });
    });
  let last = null;
  for (let k = 0, n; k < line.length; k = n) {
    for (n = k + 1; n < line.length && line[n].open === line[k].open; n++);
    // A few loose stakes between two gaps are no wall.
    if (!line[k].open || n - k < 4) continue;
    const row = line.slice(k, n),
      [p, q] = [last, row[0]].map((o) => o && [o.x, o.z]);
    // Where a street goes through, and it is not too wide for a beam.
    if (
      p &&
      line.slice(line.indexOf(last) + 1, k).some((o) => o.street) &&
      Math.hypot(p[0] - q[0], p[1] - q[1]) < 5
    )
      doors.push([p, q]);
    last = row.at(-1);
    // The first one of each straight row carries the shade of all of it.
    for (let i = 0, j; i < row.length; i = j) {
      for (j = i + 1; j < row.length && row[j].side === row[i].side; j++);
      const [first, end] = [row[i], row[j - 1]];
      Object.assign(first, {
        first: [first.x, first.z],
        last: [end.x, end.z],
        tall: 1.7 * tall,
      });
    }
    posts.push(...row);
  }
  return { ditch, posts, gates: doors };
}
