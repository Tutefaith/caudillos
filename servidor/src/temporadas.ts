import type { D1Database } from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";
import { world } from "./mundo";
import { isOpen, MAIN, type Realm, seasons } from "./mundos";

// Which season each world is in, and what stays of the ones that ended. The
// clock says when to go on to the next, but nobody goes before the world itself
// says that it is over: a mistake with the dates may delay a season, and never
// leave behind the towns of one that is still being played.

/** When each season gave its place to the next. That does not change. */
const known = new Map<string, number>();

async function leaving(env: Bindings, realm: Realm) {
  const at =
    known.get(realm.store) ??
    (await world<{ next: number }>(env, "cierre", {}, realm)).next;
  known.set(realm.store, at);
  return at;
}

/** The seasons of each world, open or not. The last one is being played. */
async function history(env: Bindings) {
  const now = Date.now();
  return await Promise.all(
    seasons(env, now).map(async (all) => {
      const ends = await Promise.all(
        all.slice(0, -1).map((realm) => leaving(env, realm))
      );
      const going = ends.findIndex((at) => at > now);
      return going < 0 ? all : all.slice(0, going + 1);
    })
  );
}

const last = (all: Realm[]) => all.at(-1) as Realm;
const realms = async (env: Bindings) => (await history(env)).map(last);

/** Those where somebody may be playing. */
export const opened = async (env: Bindings) =>
  (await realms(env)).filter((r) => isOpen(r));
/** Those where somebody may have something, also in seasons that ended. */
export const everywhere = async (env: Bindings) =>
  (await history(env)).filter((all) => isOpen(all[0])).flat();

/** The world a page asks for, if people can already enter. */
export const realmOf = async (env: Bindings, id: unknown) =>
  (await opened(env)).find((r) => r.id === (id ?? MAIN));

/** What each page needs to offer them. */
export const signs = async (env: Bindings) =>
  (await realms(env)).map(({ haste, id, name, opens, season }) => ({
    haste,
    id,
    name,
    opens,
    season,
  }));

/** What somebody took from a season. */
export interface Keepsake {
  cities: number;
  faction: number;
  hero: number;
  place: number;
  points: number;
  season: number;
  towns: number;
  world: string;
}

/** Writes down what each one takes from the seasons that are over. It runs
 * every night: during the week of rest, and later if it never could. Whoever
 * has theirs keeps it as it was. */
export async function remember(env: Bindings) {
  const db: D1Database = env.DOMINIOS_DB;
  for (const all of await history(env)) {
    for (const realm of all.filter((r) => isOpen(r))) {
      const { id, season } = realm;
      const done =
        realm !== last(all) &&
        (await db
          .prepare("SELECT 1 FROM recuerdo WHERE world=? AND season=? LIMIT 1")
          .bind(id, season)
          .first());
      if (done) {
        continue;
      }
      const { keepsakes } = await world<{ keepsakes: object[] }>(
        env,
        "recuerdos",
        {},
        realm
      );
      // All at once, and only for accounts that are still there.
      await db
        .prepare(
          `INSERT OR IGNORE INTO recuerdo (world,season,user_id,faction,place,points,towns,cities,hero)
           SELECT ?1, ?2, u.id, k.value->>'faction', k.value->>'place', k.value->>'points', k.value->>'towns', k.value->>'cities', k.value->>'hero'
           FROM json_each(?3) k JOIN "user" u ON u.id=k.value->>'id'`
        )
        .bind(id, season, JSON.stringify(keepsakes))
        .run();
    }
  }
}

/** What somebody keeps, the last season first. */
export async function keepsakesOf(db: D1Database, user: string) {
  const { results } = await db
    .prepare(
      "SELECT world,season,faction,place,points,towns,cities,hero FROM recuerdo WHERE user_id=? ORDER BY season DESC, world DESC"
    )
    .bind(user)
    .all<Keepsake>();
  return results;
}
