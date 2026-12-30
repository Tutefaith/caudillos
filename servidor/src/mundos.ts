import { rule } from "./motor";

// The worlds one can play in. Each one is a country of its own, with its towns,
// its season and its chat, and the same account plays in all of them. This file
// is the only list: a new world is a new line here.
//
// When a season ends its world stays open for a week, and then another one
// begins in an object of its own. Which one it is comes from the clock alone,
// so nothing has to run at that moment. The one before stays as it was.

interface World {
  /** How much faster than the clock everything goes. */
  haste: number;
  /** What pages and other parts of the server call it. */
  id: string;
  /** What players call it. */
  name: string;
  /** Since when people may enter, or null if nobody knows yet. */
  opens: number | null;
}
/** A world in one of its seasons. */
export interface Realm extends World {
  /** Which of its seasons, from 1. */
  season: number;
  /** When it begins, or null if nobody knows yet. */
  starts: number | null;
  /** The name of its object. Changing it leaves its towns behind. */
  store: string;
}
interface Dates {
  /** When the double speed world opens, as a date. Nothing if not decided. */
  DOMINIOS_DOBLE?: string;
  /** When the first world began, in the tests. */
  DOMINIOS_MAYO?: string;
}

const DAY = 86_400_000;
/** How long a world stays open to read how it ended. */
const REST = 7 * DAY;
/** When the first season of the first world began: 2026-12-27T21:39:04.332Z,
 * as its own object has it written. */
const FIRST_MAY = 1_798_407_544_332;

/** The first world. Whatever does not say which one means this one. */
export const MAIN = "uno";
/** `store` is the object of the first season. The next ones add a number. */
const worlds = (
  env: Dates
): (World & { first: number | null; store: string })[] => {
  const double = Date.parse(env.DOMINIOS_DOBLE ?? "") || null;
  return [
    {
      first: Number(env.DOMINIOS_MAYO) || FIRST_MAY,
      haste: 1,
      id: MAIN,
      name: "Mundo 1",
      opens: 0,
      store: "virreinato-2",
    },
    {
      first: double,
      haste: 2,
      id: "doble",
      name: "Mundo 2",
      opens: double,
      store: "virreinato-doble",
    },
  ];
};

/** Real time from the beginning of a season to the beginning of the next. */
export const turnOf = (haste: number) => (rule(73) * DAY) / haste + REST;

/** Which season it is, for a world that began at some moment. */
export const seasonAt = (first: number | null, haste: number, now: number) =>
  first === null
    ? 1
    : Math.max(1, Math.floor((now - first) / turnOf(haste)) + 1);

/** A world in each of its seasons, up to the one that the clock says. The first
 * keeps the name that its object always had. */
export const seasons = (env: Dates, now = Date.now()): Realm[][] =>
  worlds(env).map(({ first, store, ...world }) =>
    Array.from({ length: seasonAt(first, world.haste, now) }, (_, n) => ({
      ...world,
      season: n + 1,
      starts: first === null ? null : first + n * turnOf(world.haste),
      store: n ? `${store}-t${n + 1}` : store,
    }))
  );

/** The youngest that a caudillo may take to the war when there are no men left.
 * It belongs to the time that a season tells, and this is the only place that
 * says it. From 1810 to 1852 it is the same in every world. */
export const levyAge = (_: Realm | undefined) => 14;

export const isOpen = ({ opens }: World, now = Date.now()) =>
  opens !== null && opens <= now;

/** Whether the faction is chosen when arriving. In the first season of the first
 * world it was the one of the account. */
export const elective = ({ id, season }: Realm) => id !== MAIN || season > 1;

/** Whether those who begin may do it close to their faction. It came with the
 * seasons that had not begun by the end of 2026, which are the same ones: the
 * first of the first world goes on as it was. */
export const gathers = elective;

/** What the chat calls it: nothing in the first season of the first world, whose
 * rooms have the names of when it was the only one. */
export const roomsOf = ({ id, season }: Realm) => {
  const mark = id === MAIN ? "" : id;
  return season > 1 ? `${id}-t${season}` : mark;
};

/** The world of something that began in one of its seasons, like a battle. */
export function realmAt(env: Dates, id: string = MAIN, season = 1): Realm {
  const all = seasons(env);
  return (
    all.flat().find((r) => r.id === id && r.season === season) ?? all[0][0]
  );
}
