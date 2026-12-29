import { type Allied, rule } from "./motor";
import type { Host } from "./pueblos";

// Riders that a nation sends to whoever has a treaty with it. They are nobody's
// soldiers: they are never among the troops of a town, so they cannot be lent,
// dismissed or left in a post, and they go back for reasons that are known
// beforehand. Each caudillo has those of one nation at a time. The numbers are
// in reglas/auxiliares.blood.

export const ALLIED =
  "CREATE TABLE IF NOT EXISTS auxiliares (owner TEXT PRIMARY KEY, nation INTEGER NOT NULL, came INTEGER NOT NULL, n INTEGER NOT NULL, town INTEGER NOT NULL, since INTEGER NOT NULL, due INTEGER NOT NULL);";

export interface Riders {
  /** How many came. */
  came: number;
  /** When to see again if they have reasons to stay. */
  due: number;
  /** How many are left. */
  n: number;
  nation: number;
  owner: string;
  since: number;
  /** The town where they are, or 0 while they are out with an army. */
  town: number;
}
/** Why they go back: too many of them fell, there is nothing to eat, their town
 * was lost, the treaty was broken or is over, or they were told to. */
export type Why = "bajas" | "comida" | "pueblo" | "roto" | "tratado" | "volver";

/** Whether those of a nation would rather not fight another one. */
export const kin = (nation: number, other: number) =>
  nation === other || rule(96, nation, other) > 0;

export class Allies {
  private readonly host: Host;
  /** All of them: one row for each caudillo who has any. */
  private known?: Map<string, Riders>;

  constructor(host: Host) {
    this.host = host;
  }

  /** Forgets what is known, to read it again. */
  drop() {
    this.known = undefined;
  }

  private all() {
    this.known ??= new Map(
      this.host
        .rows<Riders>("SELECT * FROM auxiliares")
        .map((r) => [r.owner, r])
    );
    return this.known;
  }

  of(owner: string | null | undefined) {
    return this.all().get(owner ?? "");
  }

  /** Those who are in a town with its owner. */
  camped(owner: string | null, town: number) {
    const riders = this.of(owner);
    return riders?.town === town ? riders : undefined;
  }

  /** So many of them, as a battle takes them. */
  ready(owner: string | null, n = 0): Allied | undefined {
    const riders = this.of(owner);
    return riders && n ? { hold: rule(401, riders.came), n } : undefined;
  }

  due() {
    let first: { id: string; t: number } | undefined;
    for (const { due, owner, town } of this.all().values()) {
      if (town && (!first || due < first.t)) {
        first = { id: owner, t: due };
      }
    }
    return first;
  }

  keep(riders: Riders) {
    const { came, due, n, nation, owner, since, town } = riders;
    this.host.write(
      "INSERT INTO auxiliares (owner,nation,came,n,town,since,due) VALUES (?1,?2,?3,?4,?5,?6,?7) ON CONFLICT(owner) DO UPDATE SET nation=?2, came=?3, n=?4, town=?5, since=?6, due=?7",
      owner,
      nation,
      came,
      n,
      town,
      since,
      due
    );
    this.all().set(owner, riders);
  }

  come(owner: string, nation: number, n: number, town: number, now: number) {
    this.keep({ came: n, due: now + 1, n, nation, owner, since: now, town });
  }

  /** They set out with an army, and nobody asks them anything until it gets
   * somewhere. */
  ride(owner: string) {
    const riders = this.of(owner);
    if (riders) {
      this.keep({ ...riders, town: 0 });
    }
  }

  /** They get to a town, and there they think again whether to stay. */
  arrive(owner: string, town: number, now: number) {
    const riders = this.of(owner);
    if (riders) {
      this.keep({ ...riders, due: now + 1, town });
    }
  }

  forget(owner: string) {
    this.host.write("DELETE FROM auxiliares WHERE owner=?", owner);
    this.all().delete(owner);
  }

  view(owner: string, busy: (town: number) => boolean) {
    const riders = this.of(owner);
    return (
      riders && {
        busy: riders.town > 0 && busy(riders.town),
        came: riders.came,
        hold: rule(401, riders.came),
        n: riders.n,
        nation: riders.nation,
        town: riders.town,
      }
    );
  }
}
