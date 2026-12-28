import { live, rule } from "./motor";

// Who lives in a settlement: villagers who look after the works, some of them
// hired to get more out of one, and the troops that came from among them. The
// sums are made by reglas/poblacion.blood. This only gives names to its numbers.
export type Five = [number, number, number, number, number];
type Three = [number, number, number];

/** What the works give, whatever people do. The browser needs the same to tell
 * what would happen after an order. */
export interface Land {
  gives: Five;
  /** Meat of the cattle, besides the hides. */
  meat: number;
  /** What a drought leaves. */
  sky: number;
}
/** Everybody who lives off a place, and what those who are not at home cost. */
export interface Dependents {
  mouths: number;
  rations: number;
  wages: number;
}
export interface Household extends Dependents, Land {
  /** Hours left of the one that is going by. */
  clock: number;
  /** Lancers, riflemen and riders at home. */
  guard: Three;
  /** Hired hands wanted for each of the goods. */
  hands: Five;
  hours: number;
  /** Levels of the works that give each of the goods. */
  levels: Five;
  limit: number;
  /** Hours in which nobody leaves, even if they are not paid. */
  patience: number;
  people: number;
  room: number;
  stock: Five;
}

/** How many people fit with some houses, a comandancia and the levels of the
 * works that give each of the goods. */
export const roomFor = (houses: number, home: number, levels: number[]) =>
  rule(
    82,
    houses,
    home,
    levels.reduce((a, b) => a + b, 0)
  );
/** Villagers that a troop takes. */
export const levy = (kind: number) => rule(89, kind);
/** The rule that says what each kind of troop is paid. */
export const WAGE = 87;
/** How many always stay when recruiting. */
export const lastOnes = () => rule(120, 0);
/** How many are left even by hunger. */
export const rooted = () => rule(120, 1);
export const founders = () => rule(122);
/** Real hours for those who were here before to get used to it. */
export const grace = () => rule(123);
/** Villagers that some levels of works need, and may hire besides them. */
export const crew = (levels: number) => rule(84, levels);

/** Lets the time go by in a settlement. */
export function dwell(h: Household) {
  const a = live([
    ...h.gives,
    ...h.levels,
    ...h.hands,
    ...h.stock,
    h.meat,
    h.sky,
    h.room,
    h.limit,
    h.people,
    h.mouths,
    ...h.guard,
    h.rations,
    h.wages,
    h.hours,
    h.clock,
    h.patience,
  ]);
  return {
    /** Soldiers and villagers who left. */
    gone: a.slice(60, 64),
    guard: a.slice(26, 29) as Three,
    mouths: a[25],
    people: a[24],
    rates: a.slice(45, 50) as Five,
    stock: a.slice(15, 20) as Five,
  };
}
