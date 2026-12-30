import type { Host } from "./pueblos";

/** Works left waiting before the last levels took longer keep the time they were
 * asked with. That is what is not said of the ones already there. */
export const QUICK = "before INTEGER NOT NULL DEFAULT 1";
// The work that each town leaves waiting for a crew. Nothing is paid until it
// begins, so taking it away is free. A town has a single one: that is the key of
// the table, and not even two pages open at once can leave another. How many
// works go on at once is in reglas/obras.blood.
export const WAITING = `CREATE TABLE IF NOT EXISTS espera (town INTEGER PRIMARY KEY, what INTEGER NOT NULL, trade INTEGER NOT NULL, at INTEGER NOT NULL, told INTEGER NOT NULL, why TEXT NOT NULL, ${QUICK});`;

export interface Held {
  /** When to count again whether there is enough to pay for it, or 0 while it
   * waits for a crew. */
  at: number;
  /** 1 if it was asked for when the last levels were quicker. */
  before: number;
  /** Whether its owner was already told what it lacks. */
  told: number;
  town: number;
  /** What to open, for a shop that is not there yet. */
  trade: number;
  what: number;
  /** What keeps it from ever beginning. It stays only to say so. */
  why: string;
}

export class Queue {
  private readonly host: Host;
  private all: Map<number, Held> | undefined;

  constructor(host: Host) {
    this.host = host;
  }

  drop() {
    this.all = undefined;
  }

  of(town: number) {
    return this.list().get(town);
  }

  /** The one that can still begin. */
  live(town: number) {
    const held = this.of(town);
    return held?.why ? undefined : held;
  }

  keep(held: Held) {
    const { at, before, told, town, trade, what, why } = held;
    this.host.write(
      "INSERT OR REPLACE INTO espera (town,what,trade,at,told,why,before) VALUES (?,?,?,?,?,?,?)",
      town,
      what,
      trade,
      at,
      told,
      why,
      before
    );
    this.list().set(town, held);
  }

  forget(town: number) {
    if (this.of(town)) {
      this.host.write("DELETE FROM espera WHERE town=?", town);
      this.list().delete(town);
    }
  }

  /** The first one that has to be looked at. */
  due() {
    let first: { id: number; t: number } | undefined;
    for (const { at, town } of this.list().values()) {
      if (at && !(first && first.t <= at)) {
        first = { id: town, t: at };
      }
    }
    return first;
  }

  view(town: number) {
    const held = this.of(town);
    return held && { trade: held.trade, what: held.what, why: held.why };
  }

  private list() {
    this.all ??= new Map(
      this.host
        .rows<Held>("SELECT * FROM espera")
        .map((held) => [held.town, held])
    );
    return this.all;
  }
}
