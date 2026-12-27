import type { SqlStorage, SqlStorageValue } from "@cloudflare/workers-types";

// A world cannot change continents, but its rows can. This takes them all out
// of one object and puts them in another.
export type Load = Record<string, Record<string, SqlStorageValue>[]>;

/** Marks a world that gave everything away, or one that received it. */
export const MARK = "mudanza";
const COUNTERS = "sqlite_sequence";

export function pack(sql: SqlStorage): Load {
  const names = sql
    .exec(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name<>? ORDER BY name",
      MARK
    )
    .toArray();
  return Object.fromEntries(
    names.map(({ name }) => [
      name,
      sql.exec(`SELECT * FROM "${name}"`).toArray(),
    ])
  );
}

/** The numbers already given, so that none is given again. */
export const counters = (sql: SqlStorage) =>
  sql.exec(`SELECT name, seq FROM ${COUNTERS}`).toArray() as {
    name: string;
    seq: number;
  }[];

const lines = (rows: object[]) =>
  rows.map((row) => JSON.stringify(Object.entries(row).sort())).sort();

/** Only inside a transaction: it throws if anything arrives changed. */
export function unpack(
  sql: SqlStorage,
  load: Load,
  given: ReturnType<typeof counters>
) {
  const own = Object.keys(pack(sql));
  if (own.join() !== Object.keys(load).join()) {
    throw new Error("La mudanza trajo otras tablas");
  }
  for (const [name, rows] of Object.entries(load)) {
    sql.exec(`DELETE FROM "${name}"`);
    for (const row of rows) {
      const fields = Object.keys(row);
      sql.exec(
        `INSERT INTO "${name}" (${fields.map((f) => `"${f}"`)}) VALUES (${fields.map(() => "?")})`,
        ...Object.values(row)
      );
    }
  }
  sql.exec(`DELETE FROM ${COUNTERS}`);
  for (const { name, seq } of given) {
    sql.exec(`INSERT INTO ${COUNTERS} (name,seq) VALUES (?,?)`, name, seq);
  }
  const arrived = pack(sql);
  for (const [name, rows] of Object.entries(load)) {
    const [sent, got] = [lines(rows), lines(arrived[name])];
    if (sent.length !== got.length || sent.some((s, i) => s !== got[i])) {
      throw new Error(`La mudanza cambió la tabla ${name}`);
    }
  }
}
