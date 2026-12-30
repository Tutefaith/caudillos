import { keepOne } from "./copias";
import type { Bindings } from "./cuentas";
import { world } from "./mundo";
import { realmOf } from "./temporadas";

// Taking a town somewhere else, as a favour of the team. No page and no order
// of the game can ask for it: it is written by hand in the database, with the
// key that publishes the game, and the clock of the server finds it there. Each
// row says whose town it is, its name, the cell it is on and the one it goes to,
// and keeps what came of it. The way back is another row with the cells swapped.

const DAY = 86_400_000;
const KEEP = 30 * DAY;
const WEEK = 7 * DAY;
/** What the copy of the world from just before is called, with its day. */
const BEFORE = "antes ";

/** What is asked of the world. */
export interface Removal {
  from: [number, number];
  /** Only to say what would happen. */
  look: boolean;
  name: string;
  to: [number, number];
  user: string;
}
/** `listo` is that nothing is in the way, `espera` that something on the road
 * has to end first, `ya` that it is there already and `no` that it cannot be. */
export type State = "espera" | "hecho" | "listo" | "no" | "ya";
interface Row {
  fx: number;
  fy: number;
  id: number;
  look: number;
  name: string;
  user: string;
  world: string;
  x: number;
  y: number;
}

export async function removals(env: Bindings, now = Date.now()) {
  const db = env.DOMINIOS_DB;
  const { results } = await db
    .prepare("SELECT * FROM traslado WHERE done=0 AND until>? ORDER BY id")
    .bind(now)
    .all<Row>();
  for (const row of results) {
    const realm = await realmOf(env, row.world);
    if (!realm) {
      continue;
    }
    const ask = (look: boolean) => {
      const { fx, fy, name, user, x, y } = row;
      const order: Removal = { from: [fx, fy], look, name, to: [x, y], user };
      return world<{ state: State }>(env, "trasladar", order, realm);
    };
    let said = await ask(true);
    const isReady = said.state === "listo" && !row.look;
    if (row.look || isReady) {
      // Looking leaves one too, to choose a place with the world as it is.
      await keepOne(env, realm, BEFORE);
    }
    if (isReady) {
      said = await ask(false);
    }
    const isOver = row.look || said.state !== "espera";
    await db
      .prepare("UPDATE traslado SET done=?, tried=?, said=? WHERE id=?")
      .bind(Number(isOver), now, JSON.stringify(said), row.id)
      .run();
  }
}

/** They carry the name of somebody, and the copies those of everybody, so none
 * of them stays forever. */
export const forgetRemovals = (db: Bindings["DOMINIOS_DB"]) =>
  db.batch([
    db.prepare("DELETE FROM traslado WHERE until<?").bind(Date.now() - KEEP),
    db
      .prepare(
        `DELETE FROM backup WHERE day LIKE '${BEFORE}%' AND substr(day,-10)<?`
      )
      .bind(new Date(Date.now() - WEEK).toISOString().slice(0, 10)),
  ]);
