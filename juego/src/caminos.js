// The ways across the country: the same search the server does, so what the map
// shows before sending somebody is what they will do.
import { lines, stops } from "./postas.js";

const ZONES = 282_720,
  TRAIL = 282_920,
  SIZE = 290_000,
  COLS = 228,
  WHOLE = 10_000;

/** Finds ways with the rules of the world: `find(from, to)` gives the cost, in
 * cells of open ground, and the turns as [x, y, share]*. */
export function pathfinder(module) {
  const blood = new WebAssembly.Instance(module).exports,
    page = blood.memory.grow(Math.ceil((SIZE * 8) / 65_536)) * 65_536,
    known = new Map();
  return (from, to, around = []) => {
    const key = [from, to, around].join(";");
    if (known.has(key)) return known.get(key);
    const b = new Float64Array(blood.memory.buffer, page, SIZE);
    b.set([around.length, ...around.flat()], ZONES);
    const cost = Math.max(0, blood.way(page, SIZE, ...from, ...to));
    const route = [];
    for (let n = 0; n < b[TRAIL]; n++) {
      const cell = b[TRAIL + 1 + n * 2];
      route.push(
        cell % COLS,
        Math.floor(cell / COLS),
        Math.round((b[TRAIL + 2 + n * 2] / (cost || 1)) * WHOLE),
      );
    }
    if (known.size > 60) known.delete(known.keys().next().value);
    const found = { cost, route };
    known.set(key, found);
    return found;
  };
}

/** Whoever left before there were roads goes in a straight line. */
export const routeOf = ({ fx, fy, route, x, y }) =>
  route?.length ? route : [fx, fy, 0, x, y, WHOLE];

/** Where somebody is at a moment, and how many turns they have behind. */
export function whereabouts(march, now) {
  const route = routeOf(march),
    lasts = Math.max(1, march.arrive - march.depart),
    share = Math.min(1, Math.max(0, (now - march.depart) / lasts)) * WHOLE;
  let n = 3;
  while (n < route.length - 3 && route[n + 2] <= share) n += 3;
  const [ax, ay, a, bx = ax, by = ay, b = WHOLE] = route.slice(n - 3, n + 3),
    part = Math.min(1, Math.max(0, (share - a) / Math.max(1, b - a)));
  return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, passed: n };
}

/** The roads of the time as lists of cells. */
export const roads = lines.map(([x, y, steps]) => {
  const cells = [[x, y]];
  for (const step of steps) {
    x += (step % 3) - 1;
    y += Math.floor(step / 3) - 1;
    cells.push([x, y]);
  }
  return cells;
});

/** A line that goes by the middle of the cells without sharp corners. */
export function trace(path, cells) {
  const mid = ([x, y]) => [x + 0.5, y + 0.5];
  path.moveTo(...mid(cells[0]));
  for (let n = 1; n < cells.length - 1; n++) {
    const [x, y] = mid(cells[n]),
      [a, b] = mid(cells[n + 1]);
    path.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
  }
  path.lineTo(...mid(cells.at(-1)));
  return path;
}

export const STOPS = ["Posta", "Vado", "Paso"];
export { stops };
export const stopAt = (x, y) => stops.find((s) => s[0] === x && s[1] === y);

const WATCH = 2.01; // an outpost stops whoever gets this close
/** Share of a way at which it gets to an outpost, or -1. Whoever leaves from
 * there is already inside. */
export function entrance(route, x, y) {
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    let [from, to] = [0, 1];
    for (const [start, step, at] of [
      [ax, bx - ax, x],
      [ay, by - ay, y],
    ]) {
      if (step === 0) {
        if (Math.abs(start - at) > WATCH) to = -1;
        continue;
      }
      const [p, q] = [(at - WATCH - start) / step, (at + WATCH - start) / step];
      from = Math.max(from, Math.min(p, q));
      to = Math.min(to, Math.max(p, q));
    }
    if (from <= to) return n === 3 && !from ? -1 : a + (b - a) * from;
  }
  return -1;
}
