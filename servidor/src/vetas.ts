import { rule } from "./motor";
import { type Folk, headcount, joined } from "./poblacion";
import type { Host } from "./pueblos";

// Rich places on the map: silver, stone, great woods, cattle without an owner
// and good land. They turn up near those who could work them, and each is for a
// single caudillo at a time. What is mined runs out for good and another vein
// turns up somewhere else; the rest grows back where it was. The numbers are
// those of reglas/vetas.blood. Those who work one are a post of the map, kept
// with the others in mundo.ts: here is only what the ground has and who the
// people are.
export const VEINS = `CREATE TABLE IF NOT EXISTS veta (id INTEGER PRIMARY KEY AUTOINCREMENT, x INTEGER NOT NULL, y INTEGER NOT NULL, kind INTEGER NOT NULL, size INTEGER NOT NULL, left REAL NOT NULL, at INTEGER NOT NULL, winner TEXT NOT NULL DEFAULT '', claim INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS faena (post INTEGER PRIMARY KEY, vein INTEGER NOT NULL, folk TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rastreo (at INTEGER NOT NULL);`;
const HOUR = 3_600_000;
const GOODS = 5;
/** Columns of rule 395. */
const [OFF, APART, , CHEST, FORGOTTEN, CLAIM] = [2, 3, 4, 5, 6, 7];
const [SEARCH, EACH, MOST, FEWEST, ENOUGH] = [8, 9, 10, 11, 12];
/** Where rule 393 says how many days a kind takes to be as it was. */
const REGROWS = 5;
/** Kinds under this one are mined. */
const MINERAL = 2;
/** They look this much closer than anybody could go. */
const CLOSER = 5;
const TRIES = 300;
const [WOMEN, MEN] = [6, 7];
export const VEIN_NAMES = [
  "Veta de plata",
  "Veta de piedra",
  "Monte tupido",
  "Hacienda alzada",
  "Campo fértil",
];

export interface Vein {
  /** When somebody last looked at what was left. */
  at: number;
  /** Until when only the winner may send people. */
  claim: number;
  id: number;
  kind: number;
  /** What there was then. A vein with nothing is over. */
  left: number;
  size: number;
  winner: string;
  x: number;
  y: number;
}
/** The people who work one. */
interface Gang {
  folk: Folk;
  post: number;
  vein: number;
}
/** A caudillo who could send somebody. */
export interface Prospector {
  /** Their best comandancia. */
  home: number;
  id: string;
  towns: { x: number; y: number }[];
}
interface Spot {
  x: number;
  y: number;
}

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far from home people may go to work one: more if it is to mine. */
export const reach = (kind: number) => rule(395, kind < MINERAL ? 1 : 0);
export const fewest = () => rule(395, FEWEST);
export const isMine = ({ kind }: Pick<Vein, "kind">) => kind < MINERAL;
export const crewOf = (size: number) => rule(392, size);
export const huts = (size: number) => rule(396, size);
export const lode = ({ kind, size }: Pick<Vein, "kind" | "size">) =>
  rule(391, kind, size);
/** Whether a size is for whoever has a comandancia of some level: under zero if
 * it is too much for them, over zero if they are too big for it. */
export function fits(size: number, home: number) {
  if (home < rule(396, size, 1)) {
    return -1;
  }
  return home > rule(396, size, 2) ? 1 : 0;
}
/** So many grown people, women and men as there are of each. */
export function hired(folk: Folk, count: number): Folk {
  const all = Math.max(1, folk[WOMEN] + folk[MEN]);
  const men = Math.min(folk[MEN], Math.round((count * folk[MEN]) / all));
  return folk.map((_, g) => {
    if (g === MEN) {
      return men;
    }
    return g === WOMEN ? count - men : 0;
  });
}
export const grown = (folk: Folk) => folk[WOMEN] + folk[MEN];

export class Veins {
  private readonly host: Host;
  /** Test worlds may have none on their own. */
  private readonly drawn: boolean;
  private known: Vein[] | undefined;
  private gangs: Map<number, Gang> | undefined;
  private next: number | undefined;

  constructor(host: Host, drawn: boolean) {
    this.host = host;
    this.drawn = drawn;
  }

  drop() {
    this.known = undefined;
    this.gangs = undefined;
    this.next = undefined;
  }

  private span(which: number) {
    return Math.round((rule(395, which) * HOUR) / this.host.haste);
  }

  private all() {
    this.known ??= this.host.rows<Vein>("SELECT * FROM veta ORDER BY id");
    return this.known;
  }

  private crews() {
    this.gangs ??= new Map(
      this.host.rows<Gang>("SELECT * FROM faena").map((g) => [g.post, g])
    );
    return this.gangs;
  }

  // Where they are -------------------------------------------------------------

  /** Those that are still there, even if they are growing back. */
  live() {
    return this.all().filter((v) => v.left > 0 || !isMine(v));
  }

  at(x: number, y: number) {
    return this.live().find((v) => v.x === x && v.y === y);
  }

  /** What one has now, if nobody is working it. */
  stock(vein: Vein, now: number) {
    const days = rule(393, vein.kind, REGROWS);
    const hours = (Math.max(0, now - vein.at) * this.host.haste) / HOUR;
    const all = lode(vein);
    return days
      ? Math.min(all, vein.left + (all * hours) / (days * 24))
      : vein.left;
  }

  /** Whether there is enough to send somebody, and if not, when there will be. */
  ready(vein: Vein, now: number) {
    const all = lode(vein);
    const short = all * rule(395, ENOUGH) - this.stock(vein, now);
    const days = rule(393, vein.kind, REGROWS);
    return short > 0 && days
      ? now + Math.ceil(((short / all) * days * 24 * HOUR) / this.host.haste)
      : 0;
  }

  /** A world without this, or that slept for long, looks once and from now:
   * every search that it missed would be done one after the other. */
  begin(now: number) {
    if (this.drawn && (this.due()?.t ?? 0) < now - this.span(SEARCH)) {
      this.plan(now);
    }
  }

  private plan(at: number) {
    this.next = at;
    this.host.write("DELETE FROM rastreo");
    this.host.write("INSERT INTO rastreo VALUES (?)", at);
  }

  /** When somebody looks again for another one. */
  due() {
    if (!this.drawn) {
      return;
    }
    this.next ??= this.host.rows<{ at: number }>(
      "SELECT at FROM rastreo"
    )[0]?.at;
    return this.next === undefined ? undefined : { id: 0, t: this.next };
  }

  /** Forgets those that are for nobody any more, and finds others for whoever
   * has too few at hand. It returns the new ones. `free` tells the cells with
   * nothing on them. */
  search(
    now: number,
    seekers: Prospector[],
    free: (x: number, y: number) => boolean
  ) {
    this.plan(now + this.span(SEARCH));
    const near = (a: Prospector, spot: Spot, kind = 0) =>
      a.towns.some((t) => apart(t, spot) <= reach(kind));
    const wants = (a: Prospector, size: number) => !fits(size, a.home);
    const open = (a: Prospector, v: Vein) =>
      wants(a, v.size) && near(a, v, v.kind);
    this.clean(now, (v) => seekers.some((a) => open(a, v)));
    const count = seekers.map(
      (a) => this.live().filter((v) => open(a, v)).length
    );
    const alike = (a: Prospector, b: Prospector) =>
      [0, 1, 2].some((size) => wants(a, size) && wants(b, size));
    const rivals = seekers.map(
      (a) =>
        seekers.filter(
          (b) => alike(a, b) && b.towns.some((t) => near(a, t, MINERAL))
        ).length
    );
    const found: Vein[] = [];
    const given = new Set<number>();
    while (this.live().length < rule(395, MOST)) {
      // Whoever has the fewest for how many they are goes first.
      let pick = -1;
      for (const [n] of seekers.entries()) {
        // Everybody has one more, so there is something to choose from.
        const poor =
          !given.has(n) && (count[n] - 1) * rule(395, EACH) < rivals[n];
        if (
          poor &&
          (pick < 0 || count[n] * rivals[pick] < count[pick] * rivals[n])
        ) {
          pick = n;
        }
      }
      if (pick < 0) {
        break;
      }
      const vein = this.strike(seekers[pick], now, free);
      if (!vein) {
        given.add(pick);
        continue;
      }
      found.push(vein);
      for (const [n, a] of seekers.entries()) {
        count[n] += Number(open(a, vein));
      }
    }
    return found;
  }

  /** Forgets those that are over, or for nobody. */
  private clean(now: number, wanted: (vein: Vein) => boolean) {
    const busy = new Set([...this.crews().values()].map((g) => g.vein));
    for (const v of this.all()) {
      // Where a vein was, another one does not turn up for a while.
      const over = isMine(v) && v.left <= 0;
      const old = v.at + this.span(FORGOTTEN) <= now;
      if (old && !busy.has(v.id) && (over || !wanted(v))) {
        this.host.write("DELETE FROM veta WHERE id=?", v.id);
      }
    }
    this.known = undefined;
  }

  private strike(
    { home, towns }: Prospector,
    now: number,
    free: (x: number, y: number) => boolean
  ): Vein | undefined {
    const sizes = [0, 1, 2].filter((size) => !fits(size, home));
    const wanted = sizes[Math.floor(Math.random() * sizes.length)];
    const town = towns[Math.floor(Math.random() * towns.length)];
    const [least, most] = [rule(395, OFF), reach(MINERAL) - CLOSER];
    for (let n = 0; n < TRIES; n++) {
      const turn = Math.random() * 2 * Math.PI;
      const far = Math.sqrt(
        least * least + Math.random() * (most * most - least * least)
      );
      const x = Math.round(town.x + far * Math.cos(turn));
      const y = Math.round(town.y + far * Math.sin(turn));
      const kind = rule(390, x, y, Math.random());
      const size = kind < 0 ? 0 : Math.min(wanted, rule(399, x, y, kind));
      if (
        kind < 0 ||
        fits(size, home) ||
        !free(x, y) ||
        this.all().some((v) => apart(v, { x, y }) < rule(395, APART))
      ) {
        continue;
      }
      const [vein] = this.host.rows<Vein>(
        "INSERT INTO veta (x,y,kind,size,left,at) VALUES (?,?,?,?,?,?) RETURNING *",
        x,
        y,
        kind,
        size,
        lode({ kind, size }),
        now
      );
      this.known?.push(vein);
      return vein;
    }
  }

  private put(vein: Vein) {
    this.host.write(
      "UPDATE veta SET left=?, at=?, winner=?, claim=? WHERE id=?",
      vein.left,
      vein.at,
      vein.winner,
      vein.claim,
      vein.id
    );
    this.known = undefined;
  }

  /** Whoever wins one in a fight has some time to send their people. */
  award({ id }: Vein, winner: string, now: number) {
    const vein = this.all().find((v) => v.id === id);
    if (vein) {
      this.put({ ...vein, claim: now + this.span(CLAIM), winner });
    }
  }

  /** Whether somebody else has the first say on it. */
  taken({ claim, winner }: Vein, owner: string, now: number) {
    return claim > now && winner !== owner;
  }

  forget(owner: string) {
    this.host.write("UPDATE veta SET winner='', claim=0 WHERE winner=?", owner);
    this.known = undefined;
  }

  // Those who work them ----------------------------------------------------------

  of(post: number) {
    const gang = this.crews().get(post);
    const vein = gang && this.all().find((v) => v.id === gang.vein);
    return vein && { ...gang, vein };
  }

  /** Some people get to one and set up their huts. */
  settle(post: number, vein: Vein, folk: Folk) {
    this.host.write(
      "INSERT INTO faena (post,vein,folk) VALUES (?,?,?)",
      post,
      vein.id,
      JSON.stringify(folk)
    );
    this.gangs = undefined;
  }

  /** They are gone, and this is what they left in the ground. */
  leave(post: number, left: number, now: number) {
    const gang = this.of(post);
    this.host.write("DELETE FROM faena WHERE post=?", post);
    this.gangs = undefined;
    if (gang) {
      this.put({ ...gang.vein, at: now, left: left < 1 ? 0 : left });
    }
  }

  /** Goods that the people of a post get in an hour of the rules. */
  rate(post: number) {
    const gang = this.of(post);
    return gang
      ? rule(394, gang.vein.kind, gang.vein.size, headcount(gang.folk))
      : 0;
  }

  /** What some hours leave: how much comes out of the ground, up to what is
   * there and what fits in their huts, and of what it is. */
  dig(post: number, left: number, chest: number[], hours: number) {
    const { kind = 0 } = this.of(post)?.vein ?? {};
    const rate = this.rate(post);
    const held = chest.reduce((a, b) => a + b, 0);
    const room = Math.max(0, rate * rule(395, CHEST) - held);
    const out = Math.min(left, room, rate * hours);
    return {
      left: left - out,
      more: Array.from({ length: GOODS }, (_, r) => out * rule(393, kind, r)),
    };
  }

  /** People of a town who are at one of its posts. */
  workers(posts: { id: number }[]): Folk | undefined {
    let all: Folk | undefined;
    for (const { id } of posts) {
      const folk = this.crews().get(id)?.folk;
      if (folk) {
        all = all ? joined(all, folk) : folk;
      }
    }
    return all;
  }
}
