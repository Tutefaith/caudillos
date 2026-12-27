import { rule, way } from "./motor";

// Where somebody who is on the way is, and what can be seen from there.

/** Column, row and share of the time, from 0 to 10.000, of every turn. */
export type Route = number[];
const WHOLE = 10_000;

export interface Trip {
  /** What each step costs, from the first cell to the last one. */
  cost: number;
  route: Route;
  steps: [x: number, y: number, cost: number][];
}

export interface Moving {
  arrive: number;
  depart: number;
  fx: number;
  fy: number;
  trip?: { route?: Route };
  x: number;
  y: number;
}

/** Finds a way and keeps only its turns. */
export function travel(
  from: [number, number],
  to: [number, number],
  around: [number, number][] = []
): Trip {
  const cols = rule(23, 0);
  const steps = way(from, to, around).map(
    ([cell, cost]): Trip["steps"][number] => [
      cell % cols,
      Math.floor(cell / cols),
      cost,
    ]
  );
  const cost = steps.at(-1)?.[2] ?? 0;
  const route = steps.flatMap(([x, y, spent], n) => {
    const [before, after] = [steps[n - 1], steps[n + 1]];
    const straight =
      before &&
      after &&
      x - before[0] === after[0] - x &&
      y - before[1] === after[1] - y;
    // A turn, or a change of ground that they would notice.
    const even =
      straight && Math.abs(after[2] - spent - (spent - before[2])) < 0.08;
    return even ? [] : [x, y, Math.round((spent / (cost || 1)) * WHOLE)];
  });
  return { cost, route, steps };
}

/** Whoever left before there were roads goes in a straight line. */
export const routeOf = ({ fx, fy, trip, x, y }: Moving): Route =>
  trip?.route?.length ? trip.route : [fx, fy, 0, x, y, WHOLE];

/** Where somebody is, where they are heading and when they get to that turn. */
export function whereabouts(march: Moving, now: number) {
  const route = routeOf(march);
  const lasts = Math.max(1, march.arrive - march.depart);
  const share = Math.min(1, Math.max(0, (now - march.depart) / lasts)) * WHOLE;
  let n = 3;
  while (n < route.length - 3 && route[n + 2] <= share) {
    n += 3;
  }
  const [ax, ay, a, bx = ax, by = ay, b = WHOLE] = route.slice(n - 3, n + 3);
  const part = Math.min(1, Math.max(0, (share - a) / Math.max(1, b - a)));
  return {
    next: [bx, by] as [number, number],
    /** How many numbers of the route were left behind. */
    passed: n,
    until: march.depart + (b / WHOLE) * lasts,
    x: ax + (bx - ax) * part,
    y: ay + (by - ay) * part,
  };
}

/** The part of a route already walked, turned around. */
export function backwards(march: Moving, now: number): Route {
  const { passed, x, y } = whereabouts(march, now);
  const route = routeOf(march);
  const lasts = Math.max(1, march.arrive - march.depart);
  const walked = Math.max(1, ((now - march.depart) / lasts) * WHOLE);
  const back = [x, y, 0];
  for (let n = passed - 3; n >= 0; n -= 3) {
    const share = Math.round((1 - route[n + 2] / walked) * WHOLE);
    back.push(route[n], route[n + 1], Math.min(WHOLE, Math.max(0, share)));
  }
  return back;
}

/** How close a way gets to a point, and at which share of it. */
export function closest(route: Route, x: number, y: number) {
  let least = Math.hypot(route[0] - x, route[1] - y);
  let share = route[2];
  for (let n = 3; n < route.length; n += 3) {
    const [ax, ay, a, bx, by, b] = route.slice(n - 3, n + 3);
    const [dx, dy] = [bx - ax, by - ay];
    const long = dx * dx + dy * dy;
    const t = long
      ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long))
      : 0;
    const far = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (far < least) {
      least = far;
      share = a + (b - a) * t;
    }
  }
  return { least, share };
}

/** There and back, by the same way. */
export const roundTrip = (route: Route): Route => {
  const back: Route = [];
  for (let n = route.length - 6; n >= 0; n -= 3) {
    back.push(route[n], route[n + 1], WHOLE - Math.round(route[n + 2] / 2));
  }
  return [
    ...route.map((v, n) => (n % 3 === 2 ? Math.round(v / 2) : v)),
    ...back,
  ];
};

/** The way of somebody who changes their mind halfway: what they had walked and
 * then the rest, with the shares of the time counted again. */
export function onwards(
  march: Moving,
  now: number,
  rest: Route,
  lasts: number
) {
  const { passed } = whereabouts(march, now);
  const route = routeOf(march);
  const before = Math.max(1, march.arrive - march.depart);
  const walked = now - march.depart;
  const all = Math.max(1, walked + lasts);
  const so = Math.max(1, (walked / before) * WHOLE);
  const bend = (walked / all) * WHOLE;
  const past = route
    .slice(0, passed)
    .map((v, n) => (n % 3 === 2 ? Math.round((v / so) * bend) : v));
  const next = rest.map((v, n) =>
    n % 3 === 2 ? Math.round(bend + (v / WHOLE) * (WHOLE - bend)) : v
  );
  return {
    arrive: Math.round(march.depart + all),
    /** Turns a share of the old way into one of the new. */
    recast: (share: number) => (share / so) * bend,
    route: [...past, ...next],
  };
}
