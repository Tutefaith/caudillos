import type { D1Database } from "@cloudflare/workers-types";
import { chat } from "./charla";
import type { Bindings } from "./cuentas";
import { world } from "./mundo";

// Every night the world leaves a copy of itself in the database, so that a
// mistake there never costs more than a day.
const KEEP = 7;
/** Rows of the database hold two megabytes. A letter takes three at most. */
const PART = 500_000;

/** More than these at once is not a leftover but a mistake of ours. */
const LEFTOVERS = 20;

/** Frees the towns of accounts that were deleted while the world was away. */
export async function freeTowns(env: Bindings) {
  const { ids } = await world<{ ids: string[] }>(env, "caudillos", {});
  const { results } = await env.DOMINIOS_DB.prepare(
    'SELECT value AS id FROM json_each(?) WHERE value NOT IN (SELECT id FROM "user")'
  )
    .bind(JSON.stringify(ids))
    .all<{ id: string }>();
  if (results.length > LEFTOVERS) {
    throw new Error(`${results.length} caudillos sin cuenta`);
  }
  for (const { id } of results) {
    await world(env, "olvidar", { id });
    await chat(env, "olvidar", { id });
  }
}

export async function keepCopy(env: Bindings) {
  const db: D1Database = env.DOMINIOS_DB;
  const text = JSON.stringify(await world<object>(env, "respaldo", {}));
  const day = new Date().toISOString().slice(0, 10);
  const add = db.prepare("INSERT INTO backup (day,part,data) VALUES (?,?,?)");
  const parts: ReturnType<typeof add.bind>[] = [];
  for (let at = 0; at < text.length; at += PART) {
    parts.push(add.bind(day, parts.length, text.slice(at, at + PART)));
  }
  await db.batch([
    db.prepare("DELETE FROM backup WHERE day=?").bind(day),
    ...parts,
    db
      .prepare(
        "DELETE FROM backup WHERE day NOT IN (SELECT DISTINCT day FROM backup ORDER BY day DESC LIMIT ?)"
      )
      .bind(KEEP),
  ]);
}
