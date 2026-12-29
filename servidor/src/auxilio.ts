import { rule, type Troops } from "./motor";
import type { Host } from "./pueblos";

// Soldiers that a caudillo lends to the town of a friend. They are never among
// the troops of that town, so its owner cannot send them anywhere: they only
// stand with them when somebody attacks. That town feeds them, and whoever sent
// them goes on paying. The numbers are in reglas/auxilio.blood.

export const LENT =
  "CREATE TABLE IF NOT EXISTS auxilio (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, owner TEXT NOT NULL, origin INTEGER NOT NULL, troops TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL, due INTEGER NOT NULL);";

/** Some soldiers of one person in the town of another. */
export interface Guest {
  /** When to see again if they have what to eat and somebody pays them. */
  due: number;
  id: number;
  /** The town they came from, which pays them and where they go back to. */
  origin: number;
  owner: string;
  since: number;
  /** The town they defend. */
  town: number;
  troops: Troops;
  until: number;
}
/** Those who took part in a battle, with how many they were. */
export type Aid = Pick<Guest, "id" | "origin" | "owner" | "troops">;
/** Why they are leaving. */
export type Why = "bando" | "comida" | "plazo" | "pueblo" | "sueldo" | "volver";

const total = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const together = (list: { troops: number[] }[]): Troops =>
  list.reduce<Troops>(
    (all, { troops }) => all.map((n, k) => n + troops[k]) as Troops,
    [0, 0, 0]
  );

/** Shares out between several groups what is left of all of them. Each loses in
 * proportion, and those who do not divide go to whoever was owed the most. */
export function portions(groups: Troops[], left: Troops): Troops[] {
  const parts = groups.map((): Troops => [0, 0, 0]);
  for (const kind of [0, 1, 2]) {
    const all = total(groups.map((g) => g[kind]));
    const alive = Math.min(all, left[kind]);
    const owed = groups.map((g) => (alive * g[kind]) / Math.max(1, all));
    for (const [n, part] of owed.entries()) {
      parts[n][kind] = Math.floor(part);
    }
    const order = owed
      .map((part, n) => [part - Math.floor(part), n])
      .sort(([a], [b]) => b - a);
    const over = Math.round(alive - total(parts.map((p) => p[kind])));
    for (const [, n] of order.slice(0, over)) {
      parts[n][kind] += 1;
    }
  }
  return parts;
}

export class Guests {
  private readonly host: Host;
  /** All of them: they are few, and every town is asked about them. */
  private known?: Map<number, Guest>;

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
        .rows<Guest>("SELECT * FROM auxilio ORDER BY id")
        // An army has places for carts and guns, and these take neither.
        .map((g) => [g.id, { ...g, troops: g.troops.slice(0, 3) as Troops }])
    );
    return this.known;
  }

  find(id: unknown) {
    return this.all().get(id as number);
  }

  in(town: number) {
    return [...this.all().values()].filter((g) => g.town === town);
  }

  /** Those whom a town pays although they are not in it. */
  from(origin: number, owner: string | null) {
    return [...this.all().values()].filter(
      (g) => g.origin === origin && g.owner === owner
    );
  }

  of(owner: string) {
    return [...this.all().values()].filter((g) => g.owner === owner);
  }

  due() {
    let first: { id: number; t: number } | undefined;
    for (const { due, id } of this.all().values()) {
      if (!first || due < first.t) {
        first = { id, t: due };
      }
    }
    return first;
  }

  lodge(guest: Omit<Guest, "due" | "id" | "until">) {
    const { origin, owner, since, town, troops } = guest;
    const until = since + Math.round((rule(341) * 3_600_000) / this.host.haste);
    this.host.write(
      "INSERT INTO auxilio (town,owner,origin,troops,since,until,due) VALUES (?,?,?,?,?,?,?)",
      town,
      owner,
      origin,
      JSON.stringify(troops),
      since,
      until,
      since + 1
    );
    this.drop();
    return until;
  }

  keep(guest: Guest) {
    const { due, id, origin, troops, until } = guest;
    this.host.write(
      "UPDATE auxilio SET origin=?, troops=?, until=?, due=? WHERE id=?",
      origin,
      JSON.stringify(troops),
      until,
      due,
      id
    );
    this.all().set(id, guest);
  }

  leave(id: number) {
    this.host.write("DELETE FROM auxilio WHERE id=?", id);
    this.all().delete(id);
  }
}
