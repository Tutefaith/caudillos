import { randomBytes } from "node:crypto";
import type { D1Database } from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";
import { world } from "./mundo";
import { MAIN, type Realm } from "./mundos";
import { opened, realmOf } from "./temporadas";

// Links to bring friends. Each caudillo has one, and whoever signs up with it
// may start next to them. It counts once the guest really plays: an account
// that only signed up is worth nothing, and what it gives is honour alone.

/** 32 of them, without the ones that look alike. */
const LETTERS = "abcdefghjklmnpqrstuvwxyz23456789";
const CODE = /^[a-hj-np-z2-9]{10}$/;
/** How long after signing up somebody has to be still playing. */
const WEEK = 7 * 86_400_000;
const BEST = 10;
/** Guests that whoever invited them sees, the last ones first. */
const SHOWN = 50;

export interface Host {
  id: string;
  user: string;
}
/** What a guest may know about the place of their host in a world. */
export interface Seen {
  faction: number | null;
  /** Null if they have no town there. */
  province: number | null;
  /** Whether there is a free place near their town. */
  room: boolean;
}

const fresh = () =>
  Array.from(randomBytes(10), (n) => LETTERS[n % 32]).join("");

/** The link of somebody, made the first time that they ask for it. A new one
 * leaves the old one without use. */
async function codeOf(db: D1Database, user: string, renew: boolean) {
  const row = await db
    .prepare(
      `INSERT INTO invite (user_id,code) VALUES (?1,?2)
       ON CONFLICT(user_id) DO UPDATE SET code=${renew ? "excluded.code" : "code"} RETURNING code`
    )
    .bind(user, fresh())
    .first<{ code: string }>();
  return row?.code;
}

/** Whose link it is. */
async function owner(db: D1Database, code: unknown) {
  return typeof code === "string" && CODE.test(code)
    ? await db
        .prepare(
          'SELECT u.id, u.name AS user FROM invite i JOIN "user" u ON u.id=i.user_id WHERE i.code=?'
        )
        .bind(code)
        .first<Host>()
    : null;
}

/** Remembers who brought a new account. */
export async function bring(db: D1Database, user: string, code: unknown) {
  const host = await owner(db, code);
  if (host && host.id !== user) {
    await db
      .prepare(
        "INSERT OR IGNORE INTO guest (user_id,host_id,at) VALUES (?,?,?)"
      )
      .bind(user, host.id, Date.now())
      .run();
  }
}

/** Who brought somebody, if anybody did. */
export const hostOf = (db: D1Database, user: string) =>
  db
    .prepare(
      'SELECT u.id, u.name AS user FROM guest g JOIN "user" u ON u.id=g.host_id WHERE g.user_id=?'
    )
    .bind(user)
    .first<Host>();

async function seen(env: Bindings, host: Host, realm: Realm) {
  const known = await world<Seen>(env, "anfitrion", { id: host.id }, realm);
  return { ...known, user: host.user };
}

/** What whoever opens a link reads. It never says where the town is. */
export async function welcomeBy(env: Bindings, code: unknown) {
  const host = await owner(env.DOMINIOS_DB, code);
  return { host: host && { user: host.user } };
}

/** What a guest sees when choosing where to begin. */
export async function hostFor(env: Bindings, user: string, at: unknown) {
  const host = await hostOf(env.DOMINIOS_DB, user);
  const realm =
    host && ((await realmOf(env, at)) ?? (await realmOf(env, MAIN)));
  return { host: host && realm ? await seen(env, host, realm) : null };
}

/** How many of those somebody brought play for real. */
export const broughtBy = async (db: D1Database, user: string) =>
  (
    await db
      .prepare(
        "SELECT COUNT(*) AS n FROM guest WHERE host_id=? AND played IS NOT NULL"
      )
      .bind(user)
      .first<{ n: number }>()
  )?.n ?? 0;

/** The link, who came by it and who brought the most. */
export async function invitations(env: Bindings, user: string, act?: string) {
  const db = env.DOMINIOS_DB;
  const code = await codeOf(db, user, act === "cambiar");
  const [guests, ranks] = await Promise.all([
    db
      .prepare(
        `SELECT u.name AS user, g.played IS NOT NULL AS counts FROM guest g JOIN "user" u ON u.id=g.user_id
         WHERE g.host_id=? ORDER BY g.at DESC LIMIT ${SHOWN}`
      )
      .bind(user)
      .all<{ counts: number; user: string }>(),
    // Those with as many share their place.
    db
      .prepare(
        `WITH best AS (SELECT host_id, COUNT(*) AS n, MAX(played) AS last FROM guest WHERE played IS NOT NULL GROUP BY host_id),
         ranked AS (SELECT *, RANK() OVER (ORDER BY n DESC) AS place, ROW_NUMBER() OVER (ORDER BY n DESC, last) AS line FROM best)
         SELECT u.name AS user, r.n, r.place, json_extract(p.caudillo,'$.faction') AS faction, json_extract(p.caudillo,'$.emblem') AS emblem, r.host_id=?1 AS mine
         FROM ranked r JOIN "user" u ON u.id=r.host_id JOIN player p ON p.user_id=r.host_id
         WHERE (r.line<=${BEST} OR r.host_id=?1) AND p.caudillo IS NOT NULL ORDER BY r.line`
      )
      .bind(user)
      .all<{
        emblem: number;
        faction: number;
        mine: number;
        n: number;
        place: number;
        user: string;
      }>(),
  ]);
  return {
    best: ranks.results.map((r) => ({ ...r, mine: r.mine === 1 })),
    code,
    guests: guests.results.map((g) => ({
      counts: g.counts === 1,
      user: g.user,
    })),
  };
}

/** Every night: who came by a link, is still here a week later and has a
 * comandancia of level 5 in some world, however many towns they have. Once it
 * counts, it always does. */
export async function countGuests(env: Bindings) {
  const db = env.DOMINIOS_DB;
  const { results } = await db
    .prepare(
      `SELECT user_id AS id FROM guest g WHERE played IS NULL
       AND EXISTS(SELECT 1 FROM visit v WHERE v.user_id=g.user_id AND v.last>=g.at+${WEEK})`
    )
    .all<{ id: string }>();
  if (!results.length) {
    return;
  }
  const ids = results.map((r) => r.id);
  for (const realm of await opened(env)) {
    const grown = await world<{ ids: string[] }>(
      env,
      "asentados",
      { ids },
      realm
    );
    await db
      .prepare(
        "UPDATE guest SET played=? WHERE played IS NULL AND user_id IN (SELECT value FROM json_each(?))"
      )
      .bind(Date.now(), JSON.stringify(grown.ids))
      .run();
  }
}
