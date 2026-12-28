// The worlds one can play in. Each one is a country of its own, with its towns,
// its season and its chat, and the same account plays in all of them. This file
// is the only list: a new world is a new line here.

export interface Realm {
  /** How much faster than the clock everything goes. */
  haste: number;
  /** What pages and other parts of the server call it. */
  id: string;
  /** What players call it. */
  name: string;
  /** Since when people may enter, or null if nobody knows yet. */
  opens: number | null;
  /** The name of its object. Changing it leaves its towns behind. */
  store: string;
}

/** The first world. Whatever does not say which one means this one. */
export const MAIN: Realm = {
  haste: 1,
  id: "uno",
  name: "Mundo 1",
  opens: 0,
  store: "virreinato-2",
};
const DOUBLE = {
  haste: 2,
  id: "doble",
  name: "Mundo 2",
  store: "virreinato-doble",
};

interface Dates {
  /** When the double speed world opens, as a date. Nothing if not decided. */
  DOMINIOS_DOBLE?: string;
}

export const realms = (env: Dates): Realm[] => [
  MAIN,
  { ...DOUBLE, opens: Date.parse(env.DOMINIOS_DOBLE ?? "") || null },
];
export const isOpen = ({ opens }: Realm, now = Date.now()) =>
  opens !== null && opens <= now;
/** Those where somebody may have something. */
export const opened = (env: Dates) => realms(env).filter((r) => isOpen(r));

/** The world a page asks for, if people can already enter. */
export function realmOf(env: Dates, id: unknown): Realm | undefined {
  return id === undefined || id === null || id === MAIN.id
    ? MAIN
    : opened(env).find((r) => r.id === id);
}

/** What each page needs to offer them. */
export const signs = (env: Dates) =>
  realms(env).map(({ haste, id, name, opens }) => ({ haste, id, name, opens }));
