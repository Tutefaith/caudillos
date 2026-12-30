import type { D1Database } from "@cloudflare/workers-types";
import { chat } from "./charla";
import type { Bindings } from "./cuentas";
import { BEFORE, world } from "./mundo";
import { MAIN, type Realm } from "./mundos";
import { everywhere, opened } from "./temporadas";

// Every night the world leaves a copy of itself in the database, so that a
// mistake there never costs more than a day.
const KEEP = 7;
/** Rows of the database hold two megabytes. A letter takes three at most. */
const PART = 500_000;

/** More than these at once is not a leftover but a mistake of ours. */
const LEFTOVERS = 20;

/** Frees the towns of accounts that were deleted while the world was away. */
export async function freeTowns(env: Bindings) {
  const all = await everywhere(env);
  const lists = await Promise.all(
    all.map((realm) => world<{ ids: string[] }>(env, "caudillos", {}, realm))
  );
  const ids = [...new Set(lists.flatMap((l) => l.ids))];
  const { results } = await env.DOMINIOS_DB.prepare(
    'SELECT value AS id FROM json_each(?) WHERE value NOT IN (SELECT id FROM "user")'
  )
    .bind(JSON.stringify(ids))
    .all<{ id: string }>();
  if (results.length > LEFTOVERS) {
    throw new Error(`${results.length} caudillos sin cuenta`);
  }
  for (const { id } of results) {
    for (const realm of all) {
      await world(env, "olvidar", { id }, realm);
    }
    await chat(env, "olvidar", { id });
  }
}

export async function keepCopy(env: Bindings) {
  for (const realm of await opened(env)) {
    await keepOne(env, realm);
  }
}

/** `why` keeps it apart from those of the night, for as many days. */
export async function keepOne(env: Bindings, realm: Realm, why = "") {
  const db: D1Database = env.DOMINIOS_DB;
  const text = JSON.stringify(await world<object>(env, "respaldo", {}, realm));
  // The first world signs with the day alone, as when it was the only one. Those
  // of a season that ended leave as the ones of the next arrive.
  const mark = why + (realm.id === MAIN ? "" : `${realm.id} `);
  const day = mark + new Date().toISOString().slice(0, 10);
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
        "DELETE FROM backup WHERE day LIKE ?1 AND day NOT IN (SELECT DISTINCT day FROM backup WHERE day LIKE ?1 ORDER BY day DESC LIMIT ?2)"
      )
      .bind(`${mark}____-__-__`, KEEP),
  ]);
}

/** Once: the world that stayed in Amsterdam goes away, if the one that took its
 * place has the people. */
export async function emptyOld(env: Bindings) {
  const [first] = (await opened(env)).filter((r) => r.id === MAIN);
  const { ids } = await world<{ ids: string[] }>(env, "caudillos", {}, first);
  if (ids.length) {
    await world(env, "vaciar", {}, { ...first, store: BEFORE });
  }
}
