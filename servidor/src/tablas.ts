import type { SqlStorage, SqlStorageValue } from "@cloudflare/workers-types";

/** Every row of an object, by table, for the copy of each night. */
export const tablesOf = (
  sql: SqlStorage
): Record<string, Record<string, SqlStorageValue>[]> =>
  Object.fromEntries(
    sql
      .exec(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY name"
      )
      .toArray()
      .map(({ name }) => [name, sql.exec(`SELECT * FROM "${name}"`).toArray()])
  );
