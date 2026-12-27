import type {
  DurableObjectState,
  SqlStorage,
  SqlStorageValue,
} from "@cloudflare/workers-types";
import type { Fight, Side } from "./batalla";
import { census, DEEDS, deed, type Rows, recall, sheet, weigh } from "./censo";
import type { Bindings } from "./cuentas";
import { stumble } from "./metricas";
import { type Outcome, reckon, rule, type Troops } from "./motor";
import { counters, type Load, MARK, pack, unpack } from "./mudanza";

// The shared world. One object keeps every settlement, march and battle, and
// wakes up only when something is due. All amounts come from the Blood rules.
export const NAME = "virreinato-2";
/** Where it lived until the end of 2026: in Amsterdam, far from everybody. */
export const BEFORE = "virreinato-1";
/** Today this means the east of North America, the nearest that there is. */
const NEAR = { locationHint: "sam" } as const;
/** How long to go on in the old world before trying to move again. */
const REGRET = 60_000;
const LENT = "x-mudanza";
const HOUR = 3_600_000;
const TRUST = HOUR / 6;
const GUESTS = 5000;
const SHIELD = 72 * HOUR;
const WOUND = 6 * HOUR;
const BAND_BACK = 8 * HOUR;
const MILITIA_BACK = 12 * HOUR;
/** How long an army waits for whoever wanted to lead it. */
const WAIT = 2 * HOUR;
const FIGHT_LIMIT = 13 * 60_000;
/** Nothing happens to somebody who has not come back for this long. */
const ASLEEP = 10 * 24 * HOUR;
// What fate brings, by rule 39. A 2 is smugglers, who also fill in for the rest.
const RAID = 1;
const DROUGHT = 3;
/** Spans of rule 40. */
const [WARNING, STAY, DRY, REST, WHIM, FIRST] = [0, 1, 2, 3, 4, 5];
const CHACO = 30;
const CITIES = 36;
const EMPIRE = 24;
const TOP = 10;
/** Works that every settlement has in the same place. */
const WORKS = 10;
/** And lots of its country, which are what the land wants them to be. */
const LOTS = 6;
/** The work that gives each of the goods. */
const YIELDS = [1, 2, 3, 4, 10];
const HOME = 0;
const STORE = 5;
const HOUSES = 6;
const BARRACKS = 7;
const TOWER = 8;
const SHOP = 9;
const FARM = 1;
const CART = 5;
const DRILL = 4;
const ROADS = 5;
const HIDES = 4;
/** From this level on, a market deals with other people. */
const DEALER = 3;
const OFFERS = 5;
const OPEN = 48 * HOUR;
/** What a town that existed before the hides finds in its store. */
const OLD_HIDES = 600;

type Army = [number, number, number, number];
type Goods = [number, number, number, number, number];
/** What is given, how much, what is asked for and how much. */
type Terms = [number, number, number, number];
type Row = Record<string, SqlStorageValue>;
interface Leader {
  emblem: number;
  faction: number;
  first: string;
  last: string;
  portrait: number;
  skill: number;
}
export interface Seat {
  caudillo: Leader;
  id: string;
  user: string;
}
/** A session that was already checked, and until when to trust it. */
export interface Pass {
  key: string;
  until: number;
}
interface Player {
  healed: number;
  home: number;
  id: string;
  leader: Leader;
  shield: number;
  user: string;
}
interface Town {
  at: number;
  city: number;
  id: number;
  land: number[];
  levels: number[];
  name: string;
  owner: string | null;
  res: Goods;
  rest: number;
  troops: Army;
  x: number;
  y: number;
}
/** Who arrives with a caudillo to found the first settlement. */
const BAND: Army = [6, 2, 0, 0];
type Errand =
  | "ataque"
  | "comercio"
  | "fundar"
  | "refuerzo"
  | "venta"
  | "vuelta";
interface March {
  arrive: number;
  depart: number;
  foeplay: number;
  fx: number;
  fy: number;
  hero: number;
  id: number;
  kind: Errand;
  loot: Goods;
  name: string;
  origin: number;
  owner: string;
  play: number;
  troops: Army;
  x: number;
  y: number;
}
interface Battle {
  foe: Troops;
  foehero: number;
  foeowner: string | null;
  foeplay: number;
  hero: number;
  id: string;
  origin: number;
  owner: string;
  play: number;
  since: number;
  town: number;
  troops: Army;
  until: number;
  x: number;
  y: number;
}
/** Something that lasts a while: smugglers, a drought, the wells against it or
 * an offer in a market, whose level is the town it is meant for, if any. */
interface Happening {
  id: number;
  kind: "oferta" | "pozos" | "sequia" | "trato";
  level: number;
  owner: string;
  province: number;
  since: number;
  terms: Terms;
  town: number;
  until: number;
  x: number;
  y: number;
}
/** An offer and whoever makes it. */
interface Stall extends Happening {
  leader: Leader;
  levels: number[];
  name: string;
  user: string;
}
interface Job {
  done: number;
  each: number;
  id: number;
  kind: "obra" | "tropa";
  qty: number;
  start: number;
  town: number;
  what: number;
}

/** A refusal the player can read. */
export class Refusal extends Error {}
const refuse = (text: string): never => {
  throw new Refusal(text);
};

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const add = <T extends number[]>(a: T, b: number[]) =>
  a.map((v, i) => v + (b[i] ?? 0)) as T;
const natural = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
const naturals = (list: unknown, length: number, max: number) =>
  Array.isArray(list) &&
  list.length === length &&
  list.every((n) => natural(n, max));
const goods = (amount: (r: number) => number) =>
  YIELDS.map((_, r) => amount(r)) as Goods;
const nothing = () => goods(() => 0);
const only = (which: number, amount: number) =>
  goods((r) => (r === which ? amount : 0));
const cost = (building: number, level: number) =>
  goods((r) => rule(1, building, level, r));
/** How big a settlement looks from outside. The outer works do not count: they
 * bring goods, and raids would grow past what any town can hold. */
const bulk = (town: Town) => sum(town.levels.slice(0, 10));
/** What is built in each place of a settlement. */
const workOf = (land: number[], place: number) =>
  place < WORKS ? place : YIELDS[land[place - WORKS]];
const lots = (kind: (n: number) => number) =>
  Array.from({ length: LOTS }, (_, n) => kind(n));
const bare = () => lots(() => 0);
const province = (x: number, y: number) => rule(13, x, y) % 32;
/** Raids and smugglers have no account. They sign with a mark no id carries. */
const raiders = (from: number) => `~m${from}`;
const smugglers = (level: number) => `~c${level}`;
const outsider = (id: string | null) => (id?.startsWith("~") ? id : undefined);
function alias(id: string | null) {
  if (id === raiders(CHACO)) {
    return "Malón del Chaco";
  }
  if (id === raiders(CHACO + 1)) {
    return "Malón de Tierra Adentro";
  }
  return id?.startsWith("~c") ? "Contrabandistas" : "Bandoleros";
}
const TOWN_NAME = /^\p{L}[\p{L}\p{M}\d '’.-]{1,23}$/u;
function readName(value: unknown) {
  const name = typeof value === "string" ? value.trim().normalize("NFC") : "";
  return TOWN_NAME.test(name)
    ? name
    : refuse("Usá de 2 a 24 letras para el nombre.");
}

const LAND = "land TEXT NOT NULL DEFAULT '[0,1,2,3,4,4]'";
const SCHEMA = `
CREATE TABLE IF NOT EXISTS player (id TEXT PRIMARY KEY, user TEXT NOT NULL, leader TEXT NOT NULL, shield INTEGER NOT NULL, home INTEGER NOT NULL, healed INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS town (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT, name TEXT NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, city INTEGER NOT NULL, levels TEXT NOT NULL, res TEXT NOT NULL, at INTEGER NOT NULL, troops TEXT NOT NULL, rest INTEGER NOT NULL, ${LAND}, UNIQUE (x, y));
CREATE INDEX IF NOT EXISTS town_owner ON town (owner);
CREATE TABLE IF NOT EXISTS job (id INTEGER PRIMARY KEY AUTOINCREMENT, town INTEGER NOT NULL, kind TEXT NOT NULL, what INTEGER NOT NULL, qty INTEGER NOT NULL, start INTEGER NOT NULL, each INTEGER NOT NULL, done INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS job_done ON job (done);
CREATE TABLE IF NOT EXISTS march (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, kind TEXT NOT NULL, origin INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, fx INTEGER NOT NULL, fy INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, loot TEXT NOT NULL, name TEXT NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL DEFAULT 0, depart INTEGER NOT NULL, arrive INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS march_arrive ON march (arrive);
CREATE INDEX IF NOT EXISTS march_owner ON march (owner);
CREATE INDEX IF NOT EXISTS march_place ON march (x, y);
CREATE INDEX IF NOT EXISTS march_origin ON march (origin);
CREATE INDEX IF NOT EXISTS job_town ON job (town);
CREATE TABLE IF NOT EXISTS battle (id TEXT PRIMARY KEY, owner TEXT NOT NULL, origin INTEGER NOT NULL, town INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, troops TEXT NOT NULL, hero INTEGER NOT NULL, foeowner TEXT, foe TEXT NOT NULL, foehero INTEGER NOT NULL, play INTEGER NOT NULL, foeplay INTEGER NOT NULL, until INTEGER NOT NULL, since INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS band (x INTEGER NOT NULL, y INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (x, y));
CREATE TABLE IF NOT EXISTS report (id INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, at INTEGER NOT NULL, data TEXT NOT NULL, seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS report_owner ON report (owner, id);
CREATE TABLE IF NOT EXISTS fate (owner TEXT PRIMARY KEY, at INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS happening (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, owner TEXT NOT NULL, town INTEGER NOT NULL, province INTEGER NOT NULL, x INTEGER NOT NULL, y INTEGER NOT NULL, level INTEGER NOT NULL, terms TEXT NOT NULL, since INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS town_city ON town (city) WHERE city>0;
CREATE INDEX IF NOT EXISTS battle_until ON battle (until);
CREATE INDEX IF NOT EXISTS battle_owner ON battle (owner);
CREATE INDEX IF NOT EXISTS battle_foe ON battle (foeowner);
CREATE INDEX IF NOT EXISTS battle_origin ON battle (origin);
CREATE INDEX IF NOT EXISTS battle_town ON battle (town);
CREATE INDEX IF NOT EXISTS band_until ON band (until);
CREATE INDEX IF NOT EXISTS fate_at ON fate (at);
CREATE INDEX IF NOT EXISTS happening_until ON happening (until);
CREATE INDEX IF NOT EXISTS happening_owner ON happening (owner);
CREATE INDEX IF NOT EXISTS happening_town ON happening (town);
CREATE INDEX IF NOT EXISTS happening_land ON happening (province);
CREATE INDEX IF NOT EXISTS happening_kind ON happening (kind);
CREATE TABLE IF NOT EXISTS era (start INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ${MARK} (at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS annal (day TEXT NOT NULL, what TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, what));
${DEEDS}
`;
export const CITY_NAMES = [
  "Buenos Aires",
  "Santa Fe",
  "Paraná",
  "Corrientes",
  "Córdoba",
  "Santiago del Estero",
  "San Miguel de Tucumán",
  "Salta",
  "Catamarca",
  "La Rioja",
  "San Juan",
  "Mendoza",
  "San Luis",
  "Montevideo",
  "Asunción",
  "La Paz",
  "Cochabamba",
  "Chuquisaca",
  "Potosí",
  "Santa Cruz",
  "La Serena",
  "Santiago de Chile",
  "Concepción",
  "Porto Alegre",
  "São Paulo",
  "Cuiabá",
  "Jujuy",
  "Tarija",
  "Oruro",
  "Colonia del Sacramento",
  "Valparaíso",
  "Concepción del Uruguay",
  "Río Cuarto",
  "Villa Rica",
  "Copiapó",
  "Rio Grande",
];

/** The day in Argentina, which does not change its clocks. */
export const dayOf = (time: number) =>
  new Date(time - 3 * HOUR).toISOString().slice(0, 10);

/** Asks the world for something from another part of the site. */
export async function world<T>(
  env: Bindings,
  action: string,
  body: unknown
): Promise<T> {
  const worlds = env.DOMINIOS_MUNDO;
  const response = await worlds
    .get(worlds.idFromName(NAME), NEAR)
    .fetch(`https://mundo/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Refusal(data.error ?? "El mundo no respondió.");
  }
  return data;
}

/** The screens a page may say it is at. */
const SCREENS = new Set(["batalla", "charla", "mapa", "partes", "pueblo"]);
interface Sight {
  at: number;
  faction: number;
  where: string;
}

interface Told {
  at: number;
  id: number;
}

export class Mundo {
  private readonly ctx: DurableObjectState;
  private readonly sql: SqlStorage;
  /** What each faction gains from its cities, until one changes hands. */
  private readonly gains = new Map<number, number[]>();
  /** What each caudillo was told, until there is something new. */
  private readonly news = new Map<string, Told[]>();
  /** Who holds each session. The accounts live on the other side of the
   * planet, and asking them again for every order is most of the wait. */
  private readonly guests = new Map<string, { seat: Seat; until: number }>();
  /** Where each one was last seen. Only for the staff, and never stored. */
  private readonly seen = new Map<string, Sight>();
  /** Rows read since it woke up. The plan of the server pays for them. */
  private reads = 0;
  private picture: { at: number; data: unknown } | undefined;
  /** The offers of every market, until one of them changes. */
  private stalls: Stall[] | undefined;
  /** Test worlds may run faster. */
  private readonly haste: number;
  /** Test worlds may know what comes next. */
  private readonly omens: number[];
  private readonly calm: boolean;
  private readonly env: Bindings;
  /** The old world and the new one know each other. The rest are alone. */
  private readonly role: "new" | "old" | null;
  /** The new one has everything, or the old one gave it. */
  private moved: boolean;
  private moving: Promise<void> | undefined;
  private regret = 0;
  /** Orders that the old world is still answering for the new one. */
  private lent = 0;

  constructor(ctx: DurableObjectState, env: Bindings) {
    this.ctx = ctx;
    this.env = env;
    this.sql = ctx.storage.sql;
    this.haste = Number(env.DOMINIOS_PRISA) || 1;
    this.calm = env.DOMINIOS_SUERTE === "calma";
    this.omens = [...(env.DOMINIOS_SUERTE ?? "")].map(Number).filter(Boolean);
    this.sql.exec(SCHEMA);
    ctx.storage.transactionSync(() => this.modernize());
    const { DOMINIOS_MUNDO: worlds } = env;
    const isNamed = (name: string) =>
      ctx.id.equals(worlds.idFromName(name) as never);
    this.role = (isNamed(NAME) && "new") || (isNamed(BEFORE) && "old") || null;
    this.moved = this.rows(`SELECT 1 FROM ${MARK}`).length > 0;
    if (this.role !== "new" || this.moved) {
      recall(this.sql, dayOf(Date.now()));
      this.seed();
    }
  }

  // Moving --------------------------------------------------------------------

  private ask(name: string, action: string, body: string, headers = {}) {
    const { DOMINIOS_MUNDO: worlds } = this.env;
    return worlds
      .get(worlds.idFromName(name), name === NAME ? NEAR : undefined)
      .fetch(`https://mundo/${action}`, { body, headers, method: "POST" });
  }

  /** The new world brings everything from the old one, or stays as it was. */
  private async moveIn() {
    const answer = await this.ask(BEFORE, "ceder", "{}");
    if (!answer.ok) {
      throw new Error("El mundo viejo todavía no sabe mudarse");
    }
    const { given, load } = (await answer.json()) as {
      given: ReturnType<typeof counters>;
      load: Load;
    };
    this.ctx.storage.transactionSync(() => {
      unpack(this.sql, load, given);
      this.modernize();
      this.sql.exec(`INSERT INTO ${MARK} VALUES (?)`, Date.now());
      if (this.env.DOMINIOS_TROPIEZO) {
        throw new Error("Tropiezo de prueba");
      }
    });
    this.moved = true;
    this.seed();
    await this.wake();
  }

  /** This world is not in charge. The other one answers, unless this one takes
   * charge now: then it says nothing. */
  private async elsewhere(action: string, body: string, headers: Headers) {
    if (this.role === "old") {
      if (headers.has(LENT)) {
        // The new one could not. This one goes on as if nothing happened.
        this.sql.exec(`DELETE FROM ${MARK}`);
        this.moved = false;
        return null;
      }
      return await this.ask(NAME, action, body);
    }
    // Nothing may be on its way to the old world when it closes.
    if (this.moving || (!this.lent && Date.now() >= this.regret)) {
      this.moving ??= this.moveIn().finally(() => {
        this.moving = undefined;
      });
      try {
        await this.moving;
        return null;
      } catch (cause) {
        this.regret = Date.now() + REGRET;
        await stumble(this.env.DOMINIOS_DB, `Mudanza: ${cause}`).catch(
          () => undefined
        );
      }
    }
    this.lent++;
    try {
      const answer = await this.ask(BEFORE, action, body, { [LENT]: "1" });
      return Response.json(await answer.json(), { status: answer.status });
    } finally {
      this.lent--;
    }
  }

  private cede() {
    if (!this.moved) {
      this.sql.exec(`INSERT INTO ${MARK} VALUES (?)`, Date.now());
    }
    return { given: counters(this.sql), load: pack(this.sql) };
  }

  async fetch(request: Request): Promise<Response> {
    const action = new URL(request.url).pathname.slice(1);
    const text = await request.text();
    if (action === "ceder") {
      return await this.close();
    }
    // Whoever is in charge answers without waiting for anything, so that no
    // order can fall between the two worlds.
    const other =
      this.still && (await this.elsewhere(action, text, request.headers));
    if (other) {
      return other as Response;
    }
    const body = JSON.parse(text);
    try {
      const now = Date.now();
      // Either everything an order does is stored, or nothing is.
      this.ctx.storage.transactionSync(() => this.run(now));
      const result = this.ctx.storage.transactionSync(() =>
        this.answer(action, body as never, now)
      );
      return Response.json(result ?? {});
    } catch (cause) {
      // What was undone must not be remembered.
      this.forgetAll();
      if (cause instanceof Refusal) {
        return Response.json({ error: cause.message }, { status: 409 });
      }
      throw cause;
    } finally {
      await this.wake();
    }
  }

  private forgetAll() {
    this.gains.clear();
    this.news.clear();
    this.picture = undefined;
    this.stalls = undefined;
  }

  /** The old world stops here. What it had stays in it, just in case. */
  private async close() {
    if (this.role !== "old") {
      return Response.json({ error: "Orden desconocida." }, { status: 409 });
    }
    const all = this.ctx.storage.transactionSync(() => {
      if (!this.moved) {
        this.run(Date.now());
      }
      return this.cede();
    });
    this.moved = true;
    this.forgetAll();
    this.guests.clear();
    await this.ctx.storage.deleteAlarm();
    return Response.json(all);
  }

  /** Time only goes by in the world where people are. */
  private get still() {
    return this.role === "old"
      ? this.moved
      : this.role === "new" && !this.moved;
  }

  async alarm() {
    if (this.still) {
      return;
    }
    try {
      this.ctx.storage.transactionSync(() => this.run(Date.now()));
    } catch (cause) {
      this.forgetAll();
      throw cause;
    }
    await this.wake();
  }

  private answer(
    action: string,
    body: {
      id: string;
      name: string;
      ids: string[];
      order: Record<string, unknown>;
      out: string[];
      outcome: Outcome;
      pass?: Pass;
      seat: Seat;
      since: string;
    },
    now: number
  ) {
    switch (action) {
      case "conocido": {
        const guest = this.guests.get(body.id);
        return guest && guest.until > now && guest.seat.user === body.name
          ? {
              id: guest.seat.id,
              state: this.obey(guest.seat, body.order, now),
            }
          : {};
      }
      case "orden":
        this.greet(body.seat);
        this.trust(body.seat, body.pass, now);
        return this.obey(body.seat, body.order, now);
      case "salir":
        return this.distrust(body.id);
      case "entrar":
        return this.enter(body.seat, body.id, now);
      case "resultado":
        return this.settleBattle(body.id, body.outcome, now, true);
      case "faccion":
        return {
          faction: this.townsOf(body.id).length
            ? this.player(body.id)?.leader.faction
            : null,
        };
      case "consumo":
        return { reads: this.reads };
      case "caudillos":
        return {
          ids: this.rows<Player>("SELECT id FROM player").map((p) => p.id),
        };
      case "censo":
        return census(this.reader, body.since, body.out ?? [], now);
      case "presentes":
        return { seen: this.sights(body.ids) };
      case "ficha":
        return sheet(this.reader, body.id);
      case "respaldo":
        return this.copy(now);
      case "olvidar":
        return this.forget(body.id, now);
      default:
        return refuse("Orden desconocida.");
    }
  }

  // Storage -------------------------------------------------------------------

  private rows<T>(query: string, ...values: SqlStorageValue[]): T[] {
    const cursor = this.sql.exec<Row>(query, ...values);
    const found = cursor.toArray();
    this.reads += cursor.rowsRead;
    return found.map((row) => {
      for (const field of [
        "land",
        "levels",
        "res",
        "troops",
        "loot",
        "foe",
        "leader",
        "terms",
      ]) {
        if (typeof row[field] === "string") {
          row[field] = JSON.parse(row[field]);
        }
      }
      return row as T;
    });
  }

  private readonly reader: Rows = (query, ...values) =>
    this.rows(query, ...values);

  private player(id: string | null): Player | undefined {
    return id
      ? this.rows<Player>("SELECT * FROM player WHERE id=?", id)[0]
      : undefined;
  }

  private town(id: number): Town | undefined {
    return this.rows<Town>("SELECT * FROM town WHERE id=?", id)[0];
  }

  private townAt(x: number, y: number): Town | undefined {
    return this.rows<Town>("SELECT * FROM town WHERE x=? AND y=?", x, y)[0];
  }

  private townsOf(owner: string): Town[] {
    return this.rows<Town>(
      "SELECT * FROM town WHERE owner=? ORDER BY id",
      owner
    );
  }

  private store(town: Town) {
    this.sql.exec(
      "UPDATE town SET owner=?, name=?, levels=?, res=?, at=?, troops=?, rest=? WHERE id=?",
      town.owner,
      town.name,
      JSON.stringify(town.levels),
      JSON.stringify(town.res),
      town.at,
      JSON.stringify(town.troops),
      town.rest,
      town.id
    );
  }

  private storeHero({ healed, home, id, shield }: Player) {
    this.sql.exec(
      "UPDATE player SET home=?, healed=?, shield=? WHERE id=?",
      home,
      healed,
      shield,
      id
    );
  }

  /** Before 2027 there were four goods and no lots in the country. Whatever is
   * still like that catches up, and the rest is left alone. */
  private modernize() {
    if (
      !this.rows("SELECT 1 FROM pragma_table_info('town') WHERE name='land'")
        .length
    ) {
      this.sql.exec(`ALTER TABLE town ADD COLUMN ${LAND}`);
    }
    for (const { city, id, levels, owner, res } of this.rows<Town>(
      `SELECT * FROM town WHERE json_array_length(levels)<${WORKS + LOTS} OR json_array_length(res)<${YIELDS.length}`
    )) {
      const hides = owner || !city ? OLD_HIDES : this.coffers(city)[HIDES];
      this.sql.exec(
        "UPDATE town SET land=?, levels=?, res=? WHERE id=?",
        JSON.stringify(lots((n) => (city ? rule(46, city, n) : rule(45, n)))),
        JSON.stringify([...levels, ...bare()].slice(0, WORKS + LOTS)),
        JSON.stringify([...res, hides].slice(0, YIELDS.length)),
        id
      );
    }
    for (const { id, loot } of this.rows<March>(
      `SELECT id, loot FROM march WHERE json_array_length(loot)<${YIELDS.length}`
    )) {
      this.sql.exec(
        "UPDATE march SET loot=? WHERE id=?",
        JSON.stringify(add(nothing(), loot)),
        id
      );
    }
  }

  /** The season begins once. In a world that already existed, the first time
   * that it runs with a calendar. */
  private dawn() {
    if (!this.rows("SELECT 1 FROM era").length) {
      const start = Number(this.env.DOMINIOS_MAYO) || Date.now();
      this.sql.exec("INSERT INTO era VALUES (?)", start);
    }
  }

  /** The cities of the conquest, without a caudillo until someone claims them. */
  private seed() {
    this.dawn();
    if (this.rows("SELECT 1 FROM town WHERE city=?", CITIES).length) {
      return;
    }
    const known = new Set(
      this.rows<{ city: number }>("SELECT city FROM town WHERE city>0").map(
        (t) => t.city
      )
    );
    for (let city = 1; city <= CITIES; city++) {
      if (known.has(city)) {
        continue;
      }
      const w = rule(28, city);
      this.sql.exec(
        "INSERT INTO town (owner,name,x,y,city,land,levels,res,at,troops,rest) VALUES (NULL,?,?,?,?,?,?,?,?,?,0)",
        CITY_NAMES[city - 1],
        rule(22, city, 0),
        rule(22, city, 1),
        city,
        JSON.stringify(lots((n) => rule(46, city, n))),
        JSON.stringify([
          ...[w + 3, w, w, w, w, w + 2, w + 3, w + 1, 2 * w - 2, w],
          ...bare(),
        ]),
        JSON.stringify(this.coffers(city)),
        Date.now(),
        JSON.stringify([...this.garrison(city), 0])
      );
    }
  }

  private coffers(city: number): Goods {
    return goods(() => 600 * rule(28, city));
  }

  private garrison(city: number): Troops {
    return [rule(25, city, 2), rule(25, city, 3), rule(25, city, 4)];
  }

  // Time ----------------------------------------------------------------------

  private async wake() {
    if (this.still) {
      return;
    }
    const [{ next }] = this.rows<{ next: number | null }>(
      `SELECT min(t) AS next FROM (SELECT min(done) AS t FROM job
       UNION ALL SELECT min(arrive) FROM march
       UNION ALL SELECT min(until) FROM battle
       UNION ALL SELECT min(until) FROM happening
       UNION ALL SELECT min(at) FROM fate)`
    );
    if (next === null) {
      await this.ctx.storage.deleteAlarm();
    } else if ((await this.ctx.storage.getAlarm()) !== next) {
      await this.ctx.storage.setAlarm(Math.max(next, Date.now() + 50));
    }
  }

  /** Everything that came due, in the order it happened. */
  private run(now: number) {
    for (let n = 0; n < 2000; n++) {
      const [next] = this.rows<{ id: string; kind: string; t: number }>(
        `SELECT 'job' AS kind, id, done AS t FROM job WHERE done<=?1
         UNION ALL SELECT 'march', id, arrive FROM march WHERE arrive<=?1
         UNION ALL SELECT 'battle', id, until FROM battle WHERE until<=?1
         UNION ALL SELECT 'happening', id, until FROM happening WHERE until<=?1
         UNION ALL SELECT 'fate', owner, at FROM fate WHERE at<=?1
         ORDER BY t LIMIT 1`,
        now
      );
      if (!next) {
        return;
      }
      if (next.kind === "job") {
        this.finishJob(Number(next.id));
      } else if (next.kind === "march") {
        this.arrive(Number(next.id));
      } else if (next.kind === "happening") {
        this.pass(Number(next.id), next.t);
      } else if (next.kind === "fate") {
        this.visit(next.id, next.t);
      } else {
        this.decide(next.id, next.t);
      }
    }
  }

  private rations(town: Town) {
    const away = [
      ...this.rows<{ troops: Army }>(
        "SELECT troops FROM march WHERE origin=? AND kind<>'comercio'",
        town.id
      ),
      ...this.rows<{ troops: Army }>(
        "SELECT troops FROM battle WHERE origin=?",
        town.id
      ),
      ...this.rows<{ troops: Army }>(
        "SELECT foe AS troops FROM battle WHERE town=? AND since>0",
        town.id
      ),
    ];
    const all = away.reduce((n, { troops }) => add(n, troops), town.troops);
    return sum(all.map((n, i) => n * rule(7, i + 2)));
  }

  /** What the cities held by a faction lend to each of its caudillos. */
  private boost(faction: number, gift: number) {
    let gains = this.gains.get(faction);
    if (!gains) {
      const held = this.rows<{ city: number }>(
        "SELECT city FROM town JOIN player ON player.id=town.owner WHERE city>0 AND json_extract(leader,'$.faction')=?",
        faction
      );
      gains = [];
      for (const { city } of held) {
        const kind = rule(27, city);
        gains[kind] = (gains[kind] ?? 0) + rule(28, city);
      }
      this.gains.set(faction, gains);
    }
    return rule(29, gains[gift] ?? 0);
  }

  private rates(town: Town): Goods {
    const player = this.player(town.owner);
    if (!player) {
      return nothing();
    }
    const { faction, skill } = player.leader;
    const land = province(town.x, town.y);
    const governs = this.rows(
      "SELECT 1 FROM town WHERE owner=? AND city=?",
      player.id,
      land
    ).length;
    const built = (r: number) =>
      town.levels.filter((n, i) => n && workOf(town.land, i) === YIELDS[r]);
    const rates = goods((r) => {
      // The cities have nothing for the hides: their gift 4 is training.
      const more =
        (governs ? rule(30) : 0) + (r < HIDES ? this.boost(faction, r) : 0);
      const levels = built(r);
      return sum(
        (levels.length ? levels : [0]).map((n) =>
          rule(3, r, n, faction, skill, more)
        )
      );
    });
    if (built(HIDES).length) {
      rates[0] += Math.floor(rates[HIDES] * rule(48));
    }
    const share = this.dryness(town, land);
    if (share < 1) {
      rates[0] = Math.floor(rates[0] * share);
    }
    rates[0] -= this.rations(town);
    return rates;
  }

  /** What a drought leaves of the harvest. */
  private dryness(town: Town, land: number) {
    if (!this.happening("sequia", "province", land)) {
      return 1;
    }
    return rule(37, this.happening("pozos", "town", town.id) ? 1 : 0);
  }

  /** Brings the stores of a settlement up to a moment. */
  private grow(town: Town, at: number) {
    const cap = rule(4, town.levels[STORE]);
    const hours = (Math.max(0, at - town.at) * this.haste) / HOUR;
    const rates = this.rates(town);
    town.res = town.res.map((v, r) =>
      Math.max(0, Math.min(Math.max(cap, v), v + rates[r] * hours))
    ) as Goods;
    town.at = Math.max(town.at, at);
    return rates;
  }

  /** The same, and keeps it. Call before changing anything it depends on. */
  private settle(town: Town, at: number) {
    const before = town.res;
    this.grow(town, at);
    if (town.owner) {
      const grown = town.res.map((v, r) => v - before[r]);
      weigh(this.sql, dayOf(at), "entra", grown);
    }
    this.store(town);
    return town;
  }

  private finishJob(id: number) {
    const [job] = this.rows<Job>("SELECT * FROM job WHERE id=?", id);
    const town = this.town(job.town);
    if (!town || job.qty <= 1) {
      this.sql.exec("DELETE FROM job WHERE id=?", id);
    } else {
      this.sql.exec(
        "UPDATE job SET qty=qty-1, start=done, done=done+each WHERE id=?",
        id
      );
    }
    if (!town) {
      return;
    }
    this.settle(town, job.done);
    if (job.kind === "obra") {
      town.levels[job.what] = Math.min(TOP, town.levels[job.what] + 1);
      if (job.what === SHOP) {
        this.stalls = undefined;
      }
    } else {
      town.troops[job.what - 2] += 1;
    }
    this.store(town);
  }

  // Orders --------------------------------------------------------------------

  private greet({ caudillo, id, user }: Seat) {
    const known = this.player(id);
    if (!known) {
      this.sql.exec(
        "INSERT INTO player (id,user,leader,shield,home,healed) VALUES (?,?,?,0,0,0)",
        id,
        user,
        JSON.stringify(caudillo)
      );
    } else if (JSON.stringify(known.leader) !== JSON.stringify(caudillo)) {
      for (const town of this.townsOf(id)) {
        this.settle(town, Date.now());
      }
      this.stalls = undefined;
      this.sql.exec(
        "UPDATE player SET leader=?, user=? WHERE id=?",
        JSON.stringify(caudillo),
        user,
        id
      );
    }
  }

  private trust(seat: Seat, pass: Pass | undefined, now: number) {
    if (!pass) {
      return;
    }
    // The oldest goes to the end of the line, and leaves if it is too long.
    this.guests.delete(pass.key);
    this.guests.set(pass.key, {
      seat,
      until: Math.min(pass.until, now + TRUST),
    });
    for (const key of this.guests.keys()) {
      if (this.guests.size <= GUESTS) {
        break;
      }
      this.guests.delete(key);
    }
  }

  /** Whoever leaves, or changes, has to be checked again. */
  private distrust(id: string) {
    for (const [key, { seat }] of this.guests) {
      if (seat.id === id) {
        this.guests.delete(key);
      }
    }
  }

  /** Fate looks for those who play, and forgets those who left. */
  private notice(id: string, now: number) {
    const [fate] = this.rows<{ seen: number }>(
      "SELECT seen FROM fate WHERE owner=?",
      id
    );
    if (fate && now - fate.seen > HOUR / this.haste) {
      this.sql.exec("UPDATE fate SET seen=? WHERE owner=?", now, id);
    } else if (!(fate || this.calm) && this.townsOf(id).length) {
      this.sql.exec(
        "INSERT INTO fate (owner,at,seen) VALUES (?,?,?)",
        id,
        now + this.spell(FIRST),
        now
      );
    }
  }

  private obey(seat: Seat, order: Record<string, unknown>, now: number) {
    const { id } = seat;
    const player = this.player(id) ?? refuse("No encontramos a tu caudillo.");
    const mine = () => {
      const town = natural(order.town, 1e9) ? this.town(order.town) : undefined;
      return town && town.owner === id
        ? this.settle(town, now)
        : refuse("Ese asentamiento no es tuyo.");
    };
    switch (order.op) {
      case "estado":
        break;
      case "fundacion":
        this.firstTown(player, order, now);
        break;
      case "construir":
        this.build(mine(), order, now);
        break;
      case "entrenar":
        this.train(player, mine(), order, now);
        break;
      case "marchar":
        this.sendOff(player, mine(), order, now);
        break;
      case "enviar":
        this.trade(player, mine(), order, now);
        break;
      case "cambiar":
        this.exchange(mine(), order);
        break;
      case "ofrecer":
        this.propose(player, mine(), order, now);
        break;
      case "aceptar":
        this.accept(player, mine(), order, now);
        break;
      case "retirar":
        this.retract(id, order, now);
        break;
      case "nombrar": {
        const town = mine();
        if (town.city) {
          refuse("Las ciudades conservan su nombre.");
        }
        this.store({ ...town, name: readName(order.name) });
        this.stalls = undefined;
        break;
      }
      case "leer":
        this.news.delete(id);
        this.sql.exec("UPDATE report SET seen=1 WHERE owner=? AND seen=0", id);
        break;
      case "postura":
        this.stance(id, order, now);
        break;
      case "volver":
        this.recall(player, order, now);
        break;
      case "tratar":
        this.barter(id, mine(), order);
        break;
      case "parlamentar":
        this.parley(id, mine(), order, now);
        break;
      case "pozos":
        this.dig(mine(), now);
        break;
      default:
        refuse("Orden desconocida.");
    }
    if (order.op !== "estado" && order.op !== "leer") {
      const { kind, op } = order;
      deed(this.sql, id, String(op === "marchar" ? kind : op), now);
    }
    this.see(seat, now, order.en);
    this.notice(id, now);
    return this.view(id, now, order.mapa === true);
  }

  private crowded(x: number, y: number) {
    return this.rows(
      "SELECT 1 FROM town WHERE x BETWEEN ?1 AND ?2 AND y BETWEEN ?3 AND ?4",
      x - 1,
      x + 1,
      y - 1,
      y + 1
    ).length;
  }

  private firstTown(
    player: Player,
    order: Record<string, unknown>,
    now: number
  ) {
    if (this.townsOf(player.id).length) {
      refuse("Ya tenés un asentamiento.");
    }
    const land = order.province;
    if (!(natural(land, EMPIRE - 1) && land > 0)) {
      return refuse("Elegí una provincia.");
    }
    const name = readName(order.name);
    const [cx, cy] = [rule(22, land, 0), rule(22, land, 1)];
    const [cols, rows] = [rule(23, 0), rule(23, 1)];
    const taken = new Set<number>();
    for (const t of this.rows<Town>("SELECT x, y FROM town")) {
      for (let n = 0; n < 9; n++) {
        taken.add((t.y + Math.floor(n / 3) - 1) * cols + t.x + (n % 3) - 1);
      }
    }
    // Close to the city of the province, with some room around it.
    let spot: [number, number, number] | undefined;
    for (let cell = 0; cell < cols * rows; cell++) {
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      if (province(x, y) !== land || taken.has(cell) || !rule(24, x, y)) {
        continue;
      }
      const far = Math.hypot(x - cx, y - cy);
      const rank = far + Math.random() * 12 + (far < 5 ? 99 : 0);
      if (!spot || rank < spot[0]) {
        spot = [rank, x, y];
      }
    }
    if (!spot) {
      return refuse("No queda lugar en esa provincia. Elegí otra.");
    }
    const { id } = this.found(player.id, name, spot[1], spot[2], now, true);
    this.report(player.id, now, { kind: "llegada", place: name, troops: BAND });
    this.storeHero({
      ...player,
      healed: 0,
      home: id,
      shield: now + Math.round(SHIELD / this.haste),
    });
  }

  private found(
    owner: string,
    name: string,
    x: number,
    y: number,
    now: number,
    first = false
  ) {
    // Everybody starts with the same land. What comes later is up to the place.
    const land = lots((n) =>
      first ? rule(45, n) : rule(44, x, y, Math.random())
    );
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO town (owner,name,x,y,city,land,levels,res,at,troops,rest) VALUES (?,?,?,?,0,?,?,?,?,?,0) RETURNING id",
      owner,
      name,
      x,
      y,
      JSON.stringify(land),
      JSON.stringify([1, 1, ...new Array(WORKS - 2).fill(0), ...bare()]),
      first ? "[750,750,600,750,200]" : "[500,500,400,500,150]",
      now,
      JSON.stringify(first ? BAND : [0, 0, 0, 0])
    );
    this.picture = undefined;
    return { id, land };
  }

  private pay(town: Town, price: number[]) {
    if (price.some((v, r) => town.res[r] < v)) {
      refuse("No te alcanzan los recursos.");
    }
    town.res = town.res.map((v, r) => v - price[r]) as Goods;
    weigh(this.sql, dayOf(Date.now()), "gasta", price);
    this.store(town);
  }

  private jobs(town: number, kind: Job["kind"]) {
    return this.rows<Job>(
      "SELECT * FROM job WHERE town=? AND kind=? ORDER BY id",
      town,
      kind
    );
  }

  private queue(
    town: number,
    kind: Job["kind"],
    what: number,
    qty: number,
    seconds: number,
    now: number
  ) {
    const last = this.jobs(town, kind).at(-1);
    const start = last ? last.done + (last.qty - 1) * last.each : now;
    const each = Math.max(1, Math.round((seconds * 1000) / this.haste));
    this.sql.exec(
      "INSERT INTO job (town,kind,what,qty,start,each,done) VALUES (?,?,?,?,?,?,?)",
      town,
      kind,
      what,
      qty,
      start,
      each,
      start + each
    );
  }

  private build(town: Town, order: Record<string, unknown>, now: number) {
    const what = order.what;
    if (!natural(what, WORKS + LOTS - 1)) {
      return refuse("Esa construcción no existe.");
    }
    const jobs = this.jobs(town.id, "obra");
    if (jobs.length >= 2) {
      refuse("Tus albañiles ya tienen dos obras.");
    }
    const level =
      town.levels[what] + jobs.filter((j) => j.what === what).length + 1;
    if (level > TOP) {
      refuse("Ya está en el nivel máximo.");
    }
    const work = workOf(town.land, what);
    if (town.levels[HOME] < rule(19, work)) {
      refuse(`Necesitás la comandancia en nivel ${rule(19, work)}.`);
    }
    this.pay(town, cost(work, level));
    this.queue(
      town.id,
      "obra",
      what,
      1,
      rule(2, work, level, town.levels[HOME]),
      now
    );
  }

  /** Everyone who counts against the houses of a settlement. */
  private mouths(town: Town) {
    const away = this.rows<{ troops: Army }>(
      "SELECT troops FROM march WHERE origin=?1 AND kind<>'comercio' UNION ALL SELECT troops FROM battle WHERE origin=?1 UNION ALL SELECT foe FROM battle WHERE town=?1 AND since>0",
      town.id
    );
    return (
      sum(town.troops) +
      sum(away.map(({ troops }) => sum(troops))) +
      sum(this.jobs(town.id, "tropa").map((j) => j.qty))
    );
  }

  /** Settlements a caudillo may hold, cities aside. */
  private reach(owner: string) {
    const towns = this.townsOf(owner).filter((t) => !t.city);
    const carts =
      sum(towns.map((t) => t.troops[3])) +
      sum(
        towns.map((t) =>
          sum(
            this.jobs(t.id, "tropa")
              .filter((j) => j.what === CART)
              .map((j) => j.qty)
          )
        )
      ) +
      this.rows("SELECT 1 FROM march WHERE owner=? AND kind='fundar'", owner)
        .length;
    return {
      limit: 1 + sum(towns.map((t) => Math.floor(t.levels[HOME] / 5))),
      planned: towns.length + carts,
      towns: towns.length,
    };
  }

  private train(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { count, what } = order;
    if (!(natural(what, CART) && what >= 2 && natural(count, 50) && count)) {
      return refuse("Elegí qué tropa y cuántos.");
    }
    const cart = what === CART;
    if (town.levels[cart ? HOME : BARRACKS] < rule(10, what)) {
      refuse(
        `Necesitás ${cart ? "la comandancia" : "el cuartel"} en nivel ${rule(10, what)}.`
      );
    }
    if (this.jobs(town.id, "tropa").length >= 5) {
      refuse("La cola está llena.");
    }
    const room = rule(6, town.levels[HOUSES], town.levels[HOME]);
    if (this.mouths(town) + count > room) {
      refuse(`No hay lugar: tus casas alojan a ${room}. Ampliá las casas.`);
    }
    if (cart) {
      const { limit, planned } = this.reach(player.id);
      if (planned + count > limit) {
        refuse(
          "Subí otra comandancia a nivel 5 o 10 para poder fundar uno más."
        );
      }
    }
    const { faction } = player.leader;
    this.pay(
      town,
      goods((r) => rule(8, what, r, faction) * count)
    );
    this.queue(
      town.id,
      "tropa",
      what,
      count,
      rule(9, what, town.levels[BARRACKS]) * (1 - this.boost(faction, DRILL)),
      now
    );
  }

  private pace(player: Player, troops: Army, hero: boolean) {
    const guide = hero ? player.leader.skill : 0;
    const kinds = troops.flatMap((n, i) => (n ? [i + 2] : []));
    const slowest = Math.max(
      ...[...kinds, ...(hero ? [4] : [])].map((k) =>
        rule(12, k, player.leader.faction, guide)
      )
    );
    return slowest * (1 - this.boost(player.leader.faction, ROADS));
  }

  private depart(
    march: Omit<March, "arrive" | "depart" | "foeplay" | "id">,
    pace: number,
    now: number,
    lasts?: number
  ) {
    const far = Math.hypot(march.x - march.fx, march.y - march.fy);
    this.sql.exec(
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      march.owner,
      march.kind,
      march.origin,
      march.x,
      march.y,
      march.fx,
      march.fy,
      JSON.stringify(march.troops),
      march.hero,
      JSON.stringify(march.loot),
      march.name,
      march.play,
      now,
      now +
        Math.max(1000, lasts ?? Math.round((far * pace * 1000) / this.haste))
    );
  }

  /** Who can be fought on an open cell. Smugglers only wait for their client. */
  private bandAt(x: number, y: number, now: number, client = "") {
    const [cart] = this.rows<Happening>(
      "SELECT * FROM happening WHERE kind='trato' AND owner=? AND x=? AND y=?",
      client,
      x,
      y
    );
    if (cart) {
      return cart.level;
    }
    const level = rule(15, x, y);
    const gone = this.rows(
      "SELECT 1 FROM band WHERE x=? AND y=? AND until>?",
      x,
      y,
      now
    ).length;
    return level && !gone ? level : 0;
  }

  private sendOff(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { x, y } = order;
    const hero = order.hero === true;
    if (!(natural(x, rule(23, 0) - 1) && natural(y, rule(23, 1) - 1))) {
      return refuse("Elegí un destino.");
    }
    if (order.kind === "fundar") {
      return this.settlers(player, town, x, y, readName(order.name), now);
    }
    if (!naturals(order.troops, 3, 1000)) {
      return refuse("Elegí las tropas.");
    }
    const troops = [...(order.troops as Troops), 0] as Army;
    if (troops.some((n, i) => n > town.troops[i])) {
      refuse("No tenés tantas tropas ahí.");
    }
    if (hero && (player.home !== town.id || player.healed > now)) {
      refuse("Tu caudillo no está disponible en ese asentamiento.");
    }
    if (!(sum(troops) || hero)) {
      refuse("Elegí al menos un soldado.");
    }
    if (sum(troops) > rule(26, 0)) {
      refuse(`Un ejército lleva hasta ${rule(26, 0)} soldados.`);
    }
    const target = this.townAt(x, y);
    const own = target?.owner === player.id;
    if (target?.id === town.id) {
      refuse("Ya están ahí.");
    }
    if (order.kind === "refuerzo" && !own) {
      refuse("Solo podés reforzar asentamientos tuyos.");
    }
    if (order.kind === "ataque") {
      this.declare(player, target, this.bandAt(x, y, now, player.id), now);
    } else if (order.kind !== "refuerzo") {
      refuse("Orden desconocida.");
    }
    town.troops = town.troops.map((n, i) => n - troops[i]) as Army;
    this.store(town);
    if (hero) {
      const { shield } = this.player(player.id) ?? player;
      this.storeHero({ ...player, home: 0, shield });
    }
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: Number(hero),
        kind: order.kind as Errand,
        loot: nothing(),
        name: "",
        origin: town.id,
        owner: player.id,
        play: Number(order.play === true),
        troops,
        x,
        y,
      },
      this.pace(player, troops, hero),
      now
    );
  }

  /** Whether an attack is allowed, and what it costs the attacker's shield. */
  private declare(
    player: Player,
    target: Town | undefined,
    band: number,
    now: number
  ) {
    if (!(target || band)) {
      refuse("Ahí no hay a quién atacar.");
    }
    if (target?.owner === player.id) {
      refuse("Ese asentamiento es tuyo.");
    }
    const foe = this.player(target?.owner ?? null);
    if (!foe) {
      return;
    }
    if (foe.leader.faction === player.leader.faction) {
      refuse(`${foe.user} es de tu misma facción.`);
    }
    if (foe.shield > now && !target?.city) {
      refuse(`${foe.user} todavía está bajo protección de principiante.`);
    }
    if (player.shield > now) {
      this.storeHero({ ...player, shield: now });
    }
  }

  private settlers(
    player: Player,
    town: Town,
    x: number,
    y: number,
    name: string,
    now: number
  ) {
    if (town.troops[3] < 1) {
      refuse("Necesitás una caravana de colonos en ese asentamiento.");
    }
    if (!rule(24, x, y) || this.crowded(x, y)) {
      refuse("Ahí no se puede fundar. Buscá un lugar libre, sin vecinos.");
    }
    town.troops[3] -= 1;
    this.store(town);
    const troops: Army = [0, 0, 0, 1];
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "fundar",
        loot: nothing(),
        name,
        origin: town.id,
        owner: player.id,
        play: 0,
        troops,
        x,
        y,
      },
      this.pace(player, troops, false),
      now
    );
  }

  private trade(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const target = natural(order.to, 1e9) ? this.town(order.to) : undefined;
    if (!target || target.owner !== player.id || target.id === town.id) {
      return refuse("Elegí otro asentamiento tuyo.");
    }
    // A page that was open before the hides still sends four.
    const load = Array.isArray(order.goods)
      ? [...order.goods, 0].slice(
          0,
          Math.max(YIELDS.length, order.goods.length)
        )
      : [];
    if (!(naturals(load, YIELDS.length, 1e6) && sum(load))) {
      return refuse("Elegí cuánto mandar.");
    }
    this.haul(town, sum(load));
    this.pay(town, load);
    this.depart(
      {
        fx: town.x,
        fy: town.y,
        hero: 0,
        kind: "comercio",
        loot: load as Goods,
        name: "",
        origin: town.id,
        owner: player.id,
        play: 0,
        troops: [0, 0, 0, 0],
        x: target.x,
        y: target.y,
      },
      rule(12, 0, player.leader.faction, 0),
      now
    );
  }

  /** What the carts of a market can still take. Those on the road, and those
   * loaded with what is on offer, are busy. */
  private carts(town: Town) {
    if (!town.levels[SHOP]) {
      return 0;
    }
    const away = this.rows<{ loot: Goods }>(
      "SELECT loot FROM march WHERE origin=? AND kind IN ('comercio','venta')",
      town.id
    );
    return Math.max(
      0,
      rule(21, town.levels[SHOP]) -
        sum(away.map(({ loot }) => sum(loot))) -
        sum(this.offersOf(town.id).map(({ terms }) => terms[1]))
    );
  }

  private haul(town: Town, load: number) {
    const free = this.carts(town);
    if (load > free) {
      refuse(
        town.levels[SHOP]
          ? `Tus carretas pueden llevar ${free} más.`
          : "Necesitás un mercado."
      );
    }
  }

  private exchange(town: Town, order: Record<string, unknown>) {
    const { amount, give, take } = order;
    if (
      !(
        natural(give, HIDES) &&
        natural(take, HIDES) &&
        give !== take &&
        natural(amount, 1e6) &&
        amount
      )
    ) {
      return refuse("Elegí qué cambiar.");
    }
    if (!town.levels[SHOP]) {
      refuse("Necesitás un mercado.");
    }
    this.pay(town, only(give, amount));
    town.res[take] = Math.max(
      town.res[take],
      Math.min(
        rule(4, town.levels[STORE]),
        town.res[take] + Math.floor(amount * rule(20, town.levels[SHOP]))
      )
    );
    this.store(town);
  }

  // Markets -------------------------------------------------------------------

  private offersOf(town: number) {
    return this.rows<Happening>(
      "SELECT * FROM happening WHERE town=? AND kind='oferta'",
      town
    );
  }

  private offer(id: unknown) {
    const [found] = natural(id, 1e12)
      ? this.rows<Happening>(
          "SELECT * FROM happening WHERE id=? AND kind='oferta'",
          id
        )
      : [];
    return found ?? refuse("Ese trato ya no está.");
  }

  private take(offer: Happening) {
    this.sql.exec("DELETE FROM happening WHERE id=?", offer.id);
    this.stalls = undefined;
  }

  /** Whether the carts of a market go as far as another town. */
  private near(
    from: { faction: number; level: number; x: number; y: number },
    town: Town,
    faction: number
  ) {
    const far = Math.hypot(from.x - town.x, from.y - town.y);
    return far <= rule(49, from.level, Number(from.faction === faction));
  }

  private dealer(town: Town) {
    if (town.levels[SHOP] < DEALER) {
      refuse(`Necesitás el mercado en nivel ${DEALER}.`);
    }
  }

  private propose(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const { ask, asked, give, given } = order;
    if (
      !(
        natural(give, HIDES) &&
        natural(ask, HIDES) &&
        give !== ask &&
        natural(given, 1e6) &&
        natural(asked, 1e6) &&
        given &&
        asked
      )
    ) {
      return refuse("Elegí qué das y qué pedís.");
    }
    this.dealer(town);
    if (Math.max(given / asked, asked / given) > rule(50)) {
      refuse(`Un trato es, como mucho, de ${rule(50)} a uno.`);
    }
    if (this.offersOf(town.id).length >= OFFERS) {
      refuse(`Ese mercado ya tiene ${OFFERS} tratos ofrecidos.`);
    }
    const target = order.to ? this.client(player, town, order.to) : undefined;
    this.haul(town, given);
    this.pay(town, only(give, given));
    const terms: Terms = [give, given, ask, asked];
    this.put({
      kind: "oferta",
      level: target?.id,
      owner: player.id,
      since: now,
      terms,
      town: town.id,
      until: now + Math.round(OPEN / this.haste),
      x: town.x,
      y: town.y,
    });
    this.stalls = undefined;
    this.note("oferta", now);
    if (target?.owner) {
      this.report(target.owner, now, {
        from: town.name,
        kind: "oferta",
        place: target.name,
        terms,
        user: player.user,
      });
    }
  }

  /** The town of somebody else that an offer is meant for. */
  private client(player: Player, town: Town, to: unknown) {
    const target = natural(to, 1e9) ? this.town(to) : undefined;
    const other = this.player(target?.owner ?? null);
    if (!(target && other) || other.id === player.id) {
      return refuse("Elegí el pueblo de otro caudillo.");
    }
    const { faction } = player.leader;
    const from = { faction, level: town.levels[SHOP], x: town.x, y: town.y };
    if (!this.near(from, target, other.leader.faction)) {
      refuse(`${target.name} queda demasiado lejos para tu mercado.`);
    }
    if (target.levels[SHOP] < DEALER) {
      refuse(`${target.name} no tiene un mercado de nivel ${DEALER}.`);
    }
    return target;
  }

  private accept(
    player: Player,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const offer = this.offer(order.offer);
    if (offer.owner === player.id) {
      refuse("Ese trato es tuyo.");
    }
    if (offer.level && offer.level !== town.id) {
      refuse("Ese trato es para otro pueblo.");
    }
    this.dealer(town);
    const seller = this.player(offer.owner);
    const from = this.town(offer.town);
    if (!(seller && from) || from.owner !== seller.id) {
      return refuse("Ese trato ya no está.");
    }
    const { faction } = seller.leader;
    const stall = { faction, level: from.levels[SHOP], x: from.x, y: from.y };
    if (!this.near(stall, town, player.leader.faction)) {
      refuse(`${from.name} queda demasiado lejos.`);
    }
    const [give, given, ask, asked] = offer.terms;
    this.haul(town, asked);
    this.pay(town, only(ask, asked));
    this.take(offer);
    this.sell(seller, from, town, only(give, given), now);
    this.sell(player, town, from, only(ask, asked), now);
    this.note("trato:cerrado", now);
  }

  private sell(
    seller: Player,
    from: { id: number; x: number; y: number },
    to: { x: number; y: number },
    loot: Goods,
    now: number
  ) {
    this.depart(
      {
        fx: from.x,
        fy: from.y,
        hero: 0,
        kind: "venta",
        loot,
        name: "",
        origin: from.id,
        owner: seller.id,
        play: 0,
        troops: [0, 0, 0, 0],
        x: to.x,
        y: to.y,
      },
      rule(12, 0, seller.leader.faction, 0),
      now
    );
  }

  private retract(id: string, order: Record<string, unknown>, now: number) {
    const offer = this.offer(order.offer);
    if (offer.owner !== id) {
      refuse("Ese trato no es tuyo.");
    }
    this.giveBack(offer, now);
  }

  /** Nobody took it. The goods go back, even if the store is full. */
  private giveBack(offer: Happening, now: number) {
    this.take(offer);
    const town = this.town(offer.town);
    if (!town || town.owner !== offer.owner) {
      return;
    }
    const [give, given] = offer.terms;
    const loot = only(give, given);
    this.settle(town, now);
    town.res = add(town.res, loot);
    this.store(town);
    return { loot, place: town.name };
  }

  private expire(offer: Happening, now: number) {
    const back = this.giveBack(offer, now);
    if (back) {
      this.report(offer.owner, now, { kind: "vencida", ...back });
    }
  }

  /** What a town was offering stays in it when it changes hands. The caller
   * stores it. */
  private withdraw(town: Town) {
    for (const offer of this.offersOf(town.id)) {
      const [give, given] = offer.terms;
      town.res[give] += given;
      this.take(offer);
    }
  }

  /** Paid goods are for the town they were sent to, whoever rules it. */
  private deliver(march: March, target: Town | undefined, now: number) {
    const seller = this.player(march.owner);
    if (target) {
      this.settle(target, now);
      target.res = add(target.res, march.loot);
      this.store(target);
      if (target.owner) {
        const own = target.owner === march.owner;
        this.report(target.owner, now, {
          kind: own ? "comercio" : "venta",
          loot: march.loot,
          place: target.name,
          ...(own
            ? { troops: march.troops }
            : { user: seller?.user ?? march.name }),
        });
      }
      return;
    }
    // Nobody lives there any more, so they turn round.
    const towns = seller ? this.townsOf(seller.id) : [];
    const home = towns.find((t) => t.id === march.origin) ?? towns[0];
    if (seller && home) {
      const from = { id: home.id, x: march.x, y: march.y };
      this.sell(seller, from, home, march.loot, now);
    }
  }

  /** The open offers with whoever makes them. */
  private market() {
    this.stalls ??= this.rows<Stall>(
      "SELECT happening.*, town.name, town.levels, player.user, player.leader FROM happening JOIN town ON town.id=happening.town JOIN player ON player.id=happening.owner WHERE happening.kind='oferta' ORDER BY happening.until"
    );
    return this.stalls;
  }

  /** What a caudillo offers, and what the towns of theirs could take. */
  private offers(player: Player | undefined, towns: Town[]) {
    const markets = towns.filter((t) => t.levels[SHOP] >= DEALER);
    if (!(player && markets.length)) {
      return [];
    }
    return this.market().flatMap((stall) => {
      const { id, leader, level: to, levels, name, town, until, user } = stall;
      const { x, y } = stall;
      const { faction } = leader;
      const own = stall.owner === player.id;
      const from = { faction, level: levels[SHOP], x, y };
      const takers = markets
        .filter(
          (t) =>
            !own &&
            (!to || to === t.id) &&
            this.near(from, t, player.leader.faction)
        )
        .map((t) => t.id);
      if (!(own || takers.length)) {
        return [];
      }
      const [give, given, ask, asked] = stall.terms;
      const terms = { ask, asked, give, given };
      const who = { faction, mine: own, name, town, user, x, y };
      return [{ ...terms, ...who, id, takers, to, until }];
    });
  }

  // Marches -------------------------------------------------------------------

  private arrive(id: number) {
    const [march] = this.rows<March>("SELECT * FROM march WHERE id=?", id);
    const now = march.arrive;
    const origin = this.town(march.origin);
    if (origin) {
      this.settle(origin, now);
    }
    this.sql.exec("DELETE FROM march WHERE id=?", id);
    const player = this.player(march.owner);
    const target = this.townAt(march.x, march.y);
    if (march.kind === "venta") {
      this.deliver(march, target, now);
      return;
    }
    if (outsider(march.owner) && target?.owner) {
      this.besiege(march, target, now);
    }
    if (!player) {
      return;
    }
    if (march.kind === "ataque" && target?.owner !== march.owner) {
      this.siege(player, march, target, now);
    } else if (march.kind === "fundar") {
      this.arriveSettlers(player, march, now);
    } else if (target?.owner === march.owner) {
      this.receive(player, march, target, now);
    } else if (march.kind === "vuelta") {
      // Home changed hands while they were away. They join the first town left.
      const [refuge] = this.townsOf(player.id);
      if (refuge) {
        this.receive(player, march, refuge, now);
      }
    } else {
      this.goHome(player, march, march.troops, march.loot, now);
    }
  }

  private receive(player: Player, march: March, town: Town, now: number) {
    this.settle(town, now);
    town.troops = add(town.troops, march.troops);
    this.stow(town, march.loot);
    if (march.hero) {
      this.storeHero({ ...player, home: town.id });
    }
    if (march.kind === "comercio" || march.kind === "refuerzo") {
      this.report(player.id, now, {
        kind: march.kind,
        loot: march.loot,
        place: town.name,
        troops: march.troops,
      });
    }
  }

  private arriveSettlers(player: Player, march: March, now: number) {
    const { limit, towns } = this.reach(player.id);
    if (
      towns < limit &&
      rule(24, march.x, march.y) &&
      !this.crowded(march.x, march.y)
    ) {
      const { land } = this.found(player.id, march.name, march.x, march.y, now);
      this.report(player.id, now, { kind: "fundar", land, place: march.name });
      return;
    }
    this.report(player.id, now, { kind: "ocupado", place: march.name });
    this.goHome(player, march, march.troops, march.loot, now);
  }

  private goHome(
    player: Player,
    from: { hero: number; origin: number; x: number; y: number },
    troops: Army,
    loot: Goods,
    now: number,
    lasts?: number
  ) {
    const home = this.town(from.origin);
    const own = home?.owner === player.id ? home : this.townsOf(player.id)[0];
    if (!(own && sum(troops) + from.hero)) {
      return;
    }
    this.depart(
      {
        fx: from.x,
        fy: from.y,
        hero: from.hero,
        kind: "vuelta",
        loot,
        name: "",
        origin: own.id,
        owner: player.id,
        play: 0,
        troops,
        x: own.x,
        y: own.y,
      },
      this.pace(player, troops, from.hero > 0),
      now,
      own === home ? lasts : undefined
    );
  }

  /** An attack turns round halfway. The road back takes what it had walked. */
  private recall(player: Player, order: Record<string, unknown>, now: number) {
    if (!natural(order.march, 1e12)) {
      return refuse("Elegí qué ataque cancelar.");
    }
    const [march] = this.rows<March>(
      "SELECT * FROM march WHERE id=?",
      order.march
    );
    if (!march) {
      return refuse("Esa marcha ya llegó.");
    }
    if (march.owner !== player.id) {
      refuse("Esa tropa no es tuya.");
    }
    if (march.kind === "vuelta") {
      refuse("Ya están volviendo.");
    }
    if (march.kind !== "ataque") {
      refuse("Solo podés cancelar un ataque.");
    }
    const origin = this.town(march.origin);
    if (origin) {
      this.settle(origin, now);
    }
    this.sql.exec("DELETE FROM march WHERE id=?", march.id);
    const { arrive, depart, fx, fy, hero, x, y } = march;
    const walked = Math.max(0, now - depart);
    const share = walked / (arrive - depart);
    this.goHome(
      player,
      {
        hero,
        origin: march.origin,
        // Between two cells, so the map shows them where they turned.
        x: fx + (x - fx) * share,
        y: fy + (y - fy) * share,
      },
      march.troops,
      march.loot,
      now,
      walked
    );
  }

  // Battles -------------------------------------------------------------------

  private siege(
    player: Player,
    march: March,
    target: Town | undefined,
    now: number
  ) {
    const band = target ? 0 : this.bandAt(march.x, march.y, now, player.id);
    if (!(target || band)) {
      this.report(player.id, now, { kind: "vacio", x: march.x, y: march.y });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    const foe = this.player(target?.owner ?? null);
    if (
      foe &&
      (foe.leader.faction === player.leader.faction ||
        (foe.shield > now && !target?.city))
    ) {
      this.report(player.id, now, { kind: "protegido", place: target?.name });
      this.goHome(player, march, march.troops, march.loot, now);
      return;
    }
    this.besiege(march, target, now);
  }

  /** Two hosts face each other, for as long as somebody wants to lead one. */
  private besiege(march: March, target: Town | undefined, now: number) {
    const foe = this.player(target?.owner ?? null);
    const [cart] = target
      ? []
      : this.rows<Happening>(
          "SELECT * FROM happening WHERE kind='trato' AND owner=? AND x=? AND y=?",
          march.owner,
          march.x,
          march.y
        );
    if (cart) {
      // Nobody trades with whoever sent soldiers.
      this.sql.exec("DELETE FROM happening WHERE id=?", cart.id);
    }
    this.sql.exec(
      "INSERT INTO battle (id,owner,origin,town,x,y,troops,hero,foeowner,foe,foehero,play,foeplay,until,since) VALUES (?,?,?,?,?,?,?,?,?,'[0,0,0]',0,?,?,?,0)",
      crypto.randomUUID(),
      march.owner,
      march.origin,
      target?.id ?? 0,
      march.x,
      march.y,
      JSON.stringify(march.troops),
      march.hero,
      cart ? smugglers(cart.level) : (target?.owner ?? null),
      march.play,
      Number(foe !== undefined && march.foeplay > 0),
      // Without anyone who wants to lead it, luck decides on the spot.
      now + (march.play || (foe && march.foeplay) ? this.patience() : 0)
    );
  }

  /** The hasty worlds of the tests also leave time to walk in. */
  private patience() {
    return Math.max(3000, Math.round(WAIT / this.haste));
  }

  /** Each side says whether it means to be there in person. */
  private stance(id: string, order: Record<string, unknown>, now: number) {
    const play = Number(order.play === true);
    if (natural(order.march, 1e12)) {
      const [march] = this.rows<March>(
        "SELECT * FROM march WHERE id=? AND kind='ataque'",
        order.march
      );
      const mine = march?.owner === id;
      if (!(march && (mine || this.townAt(march.x, march.y)?.owner === id))) {
        return refuse("Esa marcha ya llegó.");
      }
      this.sql.exec(
        `UPDATE march SET ${mine ? "play" : "foeplay"}=? WHERE id=?`,
        play,
        march.id
      );
      return;
    }
    const battle = this.battleOf(id, order.battle);
    if (battle.since) {
      refuse("Esa batalla ya empezó. Entrá para dirigirla.");
    }
    const mine = battle.owner === id;
    this.sql.exec(
      `UPDATE battle SET ${mine ? "play" : "foeplay"}=? WHERE id=?`,
      play,
      battle.id
    );
    if (!(play || (mine ? battle.foeplay : battle.play))) {
      this.decide(battle.id, now);
    }
  }

  private battleOf(player: string, id: unknown): Battle {
    const [battle] =
      typeof id === "string"
        ? this.rows<Battle>("SELECT * FROM battle WHERE id=?", id)
        : [];
    if (!battle || (battle.owner !== player && battle.foeowner !== player)) {
      return refuse("Esa batalla ya terminó.");
    }
    return battle;
  }

  /** Fixes who fights and takes the defenders out of their settlement. */
  private open(battle: Battle, now: number) {
    const town = battle.town ? this.town(battle.town) : undefined;
    if (
      town &&
      this.rows("SELECT 1 FROM battle WHERE town=? AND since>0", town.id).length
    ) {
      refuse("Ya hay otra batalla en ese lugar. Esperá a que termine.");
    }
    if (town) {
      this.settle(town, now);
      if (!town.owner && now - town.rest > MILITIA_BACK / this.haste) {
        town.troops = [...this.garrison(town.city), 0] as Army;
        town.res = this.coffers(town.city);
      }
      battle.foe = this.defenders(town);
      battle.foeowner = town.owner;
      const chief = this.player(town.owner);
      if (chief && chief.home === town.id && chief.healed <= now) {
        battle.foehero = 1;
      }
      town.troops = town.troops.map((n, i) => n - (battle.foe[i] ?? 0)) as Army;
      this.store(town);
    } else {
      const level = this.outlaws(battle);
      battle.foe = [2, 3, 4].map((k) => rule(16, level, k)) as Troops;
    }
    battle.since = now;
    battle.until = now + FIGHT_LIMIT;
    this.sql.exec(
      "UPDATE battle SET foe=?, foeowner=?, foehero=?, since=?, until=? WHERE id=?",
      JSON.stringify(battle.foe),
      battle.foeowner,
      battle.foehero,
      battle.since,
      battle.until,
      battle.id
    );
    return battle;
  }

  private outlaws({ foeowner, x, y }: Battle) {
    return outsider(foeowner) ? Number(foeowner?.slice(2)) : rule(15, x, y);
  }

  /** The walls have a limit; past it, everyone sends a fair share. */
  private defenders(town: Town): Troops {
    const all = town.troops.slice(0, 3) as Troops;
    const share = Math.min(1, rule(26, 1) / Math.max(1, sum(all)));
    return all.map((n) => Math.floor(n * share)) as Troops;
  }

  private fight(battle: Battle): Fight {
    const town = battle.town ? this.town(battle.town) : undefined;
    const attacker = this.player(battle.owner);
    const defender = this.player(battle.foeowner);
    const land = province(battle.x, battle.y);
    const empire = land >= EMPIRE;
    const side = (player: Player | undefined, name: string): Side => ({
      leader: player ? { ...player.leader } : null,
      name: player?.user ?? name,
    });
    const militia = empire ? "Imperio del Brasil" : "Milicia de la ciudad";
    const patrol = empire ? "Patrulla imperial" : "Bandoleros";
    const cart = outsider(battle.foeowner);
    const band = cart ? alias(cart) : patrol;
    return {
      id: battle.id,
      place: town?.name ?? band,
      setup: [
        rule(18, battle.x, battle.y),
        // Without a caudillo they fight like the outlaws of the country.
        attacker?.leader.faction ?? 4,
        attacker?.leader.skill ?? 0,
        battle.hero,
        ...battle.troops.slice(0, 3),
        defender?.leader.faction ?? (empire && !cart ? 1 : 4),
        defender?.leader.skill ?? 0,
        battle.foehero,
        ...battle.foe,
        town ? 1 : 0,
        ...(town?.levels.slice(0, WORKS) ?? new Array(WORKS).fill(0)),
      ],
      sides: [
        side(attacker, alias(battle.owner)),
        {
          ...side(defender, town ? militia : band),
          ...(empire && !cart && { empire }),
        },
      ],
    };
  }

  private enter(seat: Seat, id: string, now: number) {
    let battle = this.battleOf(seat.id, id);
    if (!battle.since) {
      battle = this.open(battle, now);
    }
    this.see(seat, now, "batalla");
    return {
      fight: this.fight(battle),
      player: seat.id,
      team: battle.owner === seat.id ? 0 : 1,
    };
  }

  /** Nobody came to lead: strength and luck settle it. */
  private decide(id: string, now: number) {
    let [battle] = this.rows<Battle>("SELECT * FROM battle WHERE id=?", id);
    if (!battle.since) {
      try {
        battle = this.open(battle, now);
      } catch (cause) {
        if (!(cause instanceof Refusal)) {
          throw cause;
        }
        // Another battle holds the place. Try again in a minute.
        this.sql.exec("UPDATE battle SET until=? WHERE id=?", now + 60_000, id);
        return;
      }
    }
    this.settleBattle(id, reckon(this.fight(battle).setup), now);
  }

  private settleBattle(id: string, outcome: Outcome, now: number, led = false) {
    const [battle] = this.rows<Battle>("SELECT * FROM battle WHERE id=?", id);
    if (!battle?.since) {
      return;
    }
    const origin = this.town(battle.origin);
    if (origin) {
      this.settle(origin, now);
    }
    const town = battle.town ? this.town(battle.town) : undefined;
    if (town) {
      this.settle(town, now);
    }
    this.sql.exec("DELETE FROM battle WHERE id=?", id);
    const attacker = this.player(battle.owner);
    const place = this.fight(battle).place;
    const conquered = Boolean(outcome.won && town?.city && attacker);
    this.note(led ? "batalla:dirigida" : "batalla:sola", now);
    if (conquered) {
      this.note("conquista", now);
    }
    this.tellBattle(battle, town, outcome.won, now);
    let loot = nothing();
    if (outcome.won && !conquered) {
      loot = this.plunder(battle, town, outcome);
    }
    if (town) {
      this.afterDefence(battle, town, outcome, conquered, now);
    }
    const common = {
      conquered,
      foe: battle.foe,
      foeHero: battle.foehero > 0,
      foeHeroFell: battle.foehero > 0 && !outcome.foeHero,
      foeLeft: outcome.foe,
      foeName: this.player(battle.foeowner)?.user ?? place,
      hero: battle.hero > 0,
      heroFell: battle.hero > 0 && !outcome.hero,
      kind: "batalla",
      left: outcome.left,
      loot,
      name: attacker?.user ?? alias(battle.owner),
      place,
      raid: outsider(battle.owner) !== undefined,
      sent: battle.troops.slice(0, 3),
      x: battle.x,
      y: battle.y,
    };
    if (battle.foeowner && !outsider(battle.foeowner)) {
      this.report(battle.foeowner, now, {
        ...common,
        spoils:
          common.raid && town && !outcome.won
            ? this.spoils(battle, town.id)
            : undefined,
        side: 1,
        won: !outcome.won,
      });
    }
    if (!attacker) {
      return;
    }
    this.report(attacker.id, now, { ...common, side: 0, won: outcome.won });
    this.afterAttack(attacker, battle, outcome, { conquered, loot }, now);
  }

  /** Who fought whom and who won, for the numbers of the staff. */
  private tellBattle(
    { foeowner, owner }: Battle,
    town: Town | undefined,
    won: boolean,
    now: number
  ) {
    let rival = town?.city ? "ciudad" : "pueblo";
    if (outsider(owner)) {
      rival = "malon";
    } else if (!town) {
      rival = "campo";
    }
    this.note(`pelea:${rival}:${won ? "ataque" : "defensa"}`, now);
    for (const [id, triumph] of [
      [owner, won],
      [foeowner, !won],
    ] as const) {
      if (id && !outsider(id)) {
        deed(this.sql, id, "batalla", now);
        if (triumph) {
          deed(this.sql, id, "victoria", now);
        }
      }
    }
  }

  /** The cattle a beaten raid leaves behind goes to whoever stood up to it. */
  private spoils(battle: Battle, id: number) {
    const town = this.town(id);
    const cattle = goods((r) => rule(36, sum(battle.troops), r));
    if (town) {
      this.stow(town, cattle);
    }
    return cattle;
  }

  /** Puts away what fits. What was already over the limit stays. */
  private stow(town: Town, load: number[]) {
    const cap = rule(4, town.levels[STORE]);
    town.res = town.res.map((v, r) =>
      Math.max(v, Math.min(cap, v + load[r]))
    ) as Goods;
    this.store(town);
  }

  private plunder(
    battle: Battle,
    town: Town | undefined,
    outcome: Outcome
  ): Goods {
    if (!town) {
      const v = rule(17, this.outlaws(battle));
      return goods(() => v);
    }
    const safe = rule(5, town.levels[STORE]);
    const loose = town.res.map((v) => Math.max(0, Math.floor(v - safe)));
    const carry =
      sum(outcome.left.map((n, i) => n * rule(11, i + 2))) +
      (outcome.hero ? rule(11, 4) : 0);
    const share = Math.min(1, carry / Math.max(1, sum(loose)));
    return loose.map((v) => Math.floor(v * share)) as Goods;
  }

  private afterDefence(
    battle: Battle,
    town: Town,
    outcome: Outcome,
    conquered: boolean,
    now: number
  ) {
    town.rest = now;
    if (outcome.won && !conquered) {
      const taken = this.plunder(battle, town, outcome);
      town.res = town.res.map((v, r) => v - taken[r]) as Goods;
    }
    const chief = this.player(battle.foeowner);
    const attackerFaction = this.player(battle.owner)?.leader.faction;
    if (conquered) {
      this.sql.exec("DELETE FROM job WHERE town=?", town.id);
      this.withdraw(town);
      this.settleAll(
        [attackerFaction, chief?.leader.faction].filter((f) => f !== undefined),
        now
      );
      this.gains.clear();
      this.picture = undefined;
      // The militia of a city nobody had claimed joins whoever proves worthy.
      const joins = [2, 3, 4].map((k) => (chief ? 0 : rule(31, town.city, k)));
      town.owner = battle.owner;
      town.troops = add([...outcome.left, 0] as Army, joins);
      if (chief && chief.home === town.id) {
        this.escape(chief, town.id, outcome.foeHero ? 0 : now + this.wound());
      }
    } else {
      town.troops = add(town.troops, outcome.foe);
      if (chief && battle.foehero && !outcome.foeHero) {
        this.storeHero({ ...chief, healed: now + this.wound() });
      }
    }
    this.store(town);
    if (conquered) {
      this.redirect(town, now);
    }
  }

  /** Armies still waiting outside a city meet its new owner. */
  private redirect(town: Town, now: number) {
    const master = this.player(town.owner);
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE town=? AND since=0",
      town.id
    )) {
      const chief = this.player(battle.owner);
      if (chief && chief.leader.faction !== master?.leader.faction) {
        this.sql.exec(
          "UPDATE battle SET foeowner=?, until=? WHERE id=?",
          town.owner,
          now + this.patience(),
          battle.id
        );
        continue;
      }
      this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
      if (chief) {
        this.goHome(chief, battle, battle.troops, nothing(), now);
      }
    }
  }

  /** A city that changes hands changes the output of whole factions. */
  private settleAll(factions: number[], now: number) {
    for (const town of this.rows<Town>(
      `SELECT town.* FROM town JOIN player ON player.id=town.owner WHERE json_extract(leader,'$.faction') IN (${factions.map(Number).join(",")})`
    )) {
      this.settle(town, now);
    }
  }

  private wound() {
    return Math.round(WOUND / this.haste);
  }

  /** The leader of a lost city reappears in another settlement. */
  private escape(chief: Player, lost: number, healed: number) {
    const refuge = this.townsOf(chief.id).find((t) => t.id !== lost);
    this.storeHero({ ...chief, healed, home: refuge?.id ?? 0 });
  }

  private afterAttack(
    attacker: Player,
    battle: Battle,
    outcome: Outcome,
    { conquered, loot }: { conquered: boolean; loot: Goods },
    now: number
  ) {
    if (outcome.won && !(battle.town || outsider(battle.foeowner))) {
      const back = Math.round((BAND_BACK * (1 + Math.random())) / this.haste);
      this.sql.exec(
        "INSERT INTO band (x,y,until) VALUES (?1,?2,?3) ON CONFLICT(x,y) DO UPDATE SET until=?3",
        battle.x,
        battle.y,
        now + back
      );
      this.picture = undefined;
    }
    if (battle.hero && !outcome.hero) {
      const home = this.town(battle.origin);
      const refuge = home?.owner === attacker.id ? home : undefined;
      this.storeHero({
        ...attacker,
        healed: now + this.wound(),
        home: refuge?.id ?? this.townsOf(attacker.id)[0]?.id ?? 0,
      });
    }
    if (conquered) {
      if (outcome.hero) {
        this.storeHero({ ...attacker, home: battle.town });
      }
      return;
    }
    this.goHome(
      attacker,
      { ...battle, hero: Number(outcome.hero) },
      [...outcome.left, 0] as Army,
      loot,
      now
    );
  }

  // Events --------------------------------------------------------------------

  /** Counts what happens in the world, day by day and without names. */
  private note(what: string, now: number) {
    this.sql.exec(
      "INSERT INTO annal (day,what,n) VALUES (?,?,1) ON CONFLICT(day,what) DO UPDATE SET n=n+1",
      dayOf(now),
      what
    );
  }

  /** Every row of the world, to keep somewhere else. */
  private copy(now: number) {
    return { at: now, tables: pack(this.sql) };
  }

  /** The faction of each one, and the screen they were at, if it is known. */
  private sights(ids: string[]) {
    return ids.map((id) => {
      const known = this.seen.get(id);
      const faction = known?.faction ?? this.player(id)?.leader.faction;
      if (!known && faction !== undefined) {
        this.seen.set(id, { at: 0, faction, where: "" });
      }
      return { at: 0, where: "", ...known, faction, id };
    });
  }

  private see({ caudillo: { faction }, id }: Seat, at: number, where: unknown) {
    if (this.seen.size > GUESTS) {
      this.seen.clear();
    }
    const known = typeof where === "string" && SCREENS.has(where) ? where : "";
    this.seen.set(id, { at, faction, where: known });
  }

  /** Milliseconds of one of the spans the rules give in hours. */
  private spell(which: number) {
    return Math.round((rule(40, which) * HOUR) / this.haste);
  }

  private happening(
    kind: Happening["kind"],
    field: "owner" | "province" | "town",
    value: number | string
  ): Happening | undefined {
    return this.rows<Happening>(
      `SELECT * FROM happening WHERE kind=? AND ${field}=?`,
      kind,
      value
    )[0];
  }

  private begin(
    data: Partial<Happening> & Pick<Happening, "kind" | "since" | "until">
  ) {
    this.note(`evento:${data.kind}`, data.since);
    this.put(data);
  }

  private put(
    data: Partial<Happening> & Pick<Happening, "kind" | "since" | "until">
  ) {
    this.sql.exec(
      "INSERT INTO happening (kind,owner,town,province,x,y,level,terms,since,until) VALUES (?,?,?,?,?,?,?,?,?,?)",
      data.kind,
      data.owner ?? "",
      data.town ?? 0,
      data.province ?? 0,
      data.x ?? 0,
      data.y ?? 0,
      data.level ?? 0,
      JSON.stringify(data.terms ?? [0, 0, 0, 0]),
      data.since,
      data.until
    );
  }

  /** About once a day something happens to everyone who plays. */
  private visit(owner: string, now: number) {
    const [{ seen }] = this.rows<{ seen: number }>(
      "SELECT seen FROM fate WHERE owner=?",
      owner
    );
    const player = this.player(owner);
    const towns = this.townsOf(owner);
    if (!(player && towns.length) || now - seen > ASLEEP / this.haste) {
      this.sql.exec("DELETE FROM fate WHERE owner=?", owner);
      return;
    }
    this.sql.exec(
      "UPDATE fate SET at=? WHERE owner=?",
      now + this.spell(REST) + Math.round(this.spell(WHIM) * Math.random()),
      owner
    );
    const town = towns[Math.floor(Math.random() * towns.length)];
    const omen =
      this.omens.shift() ??
      rule(39, Math.random(), Number(player.shield > now));
    // Whatever cannot happen now leaves its turn to the smugglers.
    if (
      !(
        (omen === RAID && this.raid(town, now)) ||
        (omen === DROUGHT && this.parch(town, now))
      )
    ) {
      this.smuggle(owner, town, now);
    }
  }

  private raid(town: Town, now: number) {
    if (
      this.rows(
        "SELECT 1 FROM march WHERE owner LIKE '~%' AND x=? AND y=?",
        town.x,
        town.y
      ).length
    ) {
      return false;
    }
    const cols = rule(23, 0);
    const border = rule(41, town.x, town.y);
    const cell =
      border < 0 ? rule(42, town.x, town.y, 8, 14, Math.random()) : border;
    if (cell < 0) {
      return false;
    }
    const [fx, fy] = [cell % cols, Math.floor(cell / cols)];
    const luck = Math.random();
    const owner = raiders(border < 0 ? 0 : province(fx, fy));
    const troops = [2, 3, 4].map((k) =>
      rule(32, bulk(town), k, Number(border >= 0), luck)
    );
    this.sql.exec(
      "INSERT INTO march (owner,kind,origin,x,y,fx,fy,troops,hero,loot,name,play,depart,arrive) VALUES (?,'ataque',0,?,?,?,?,?,0,'[0,0,0,0,0]','',0,?,?)",
      owner,
      town.x,
      town.y,
      fx,
      fy,
      JSON.stringify([...troops, 0]),
      now,
      now + this.spell(WARNING)
    );
    this.note("evento:malon", now);
    this.report(town.owner ?? "", now, {
      kind: "malon",
      name: alias(owner),
      place: town.name,
    });
    return true;
  }

  /** They know what is missing in a town, and what there is too much of. */
  private smuggle(owner: string, town: Town, now: number) {
    if (this.happening("trato", "owner", owner)) {
      return;
    }
    this.settle(town, now);
    const cols = rule(23, 0);
    for (let n = 0; n < 12; n++) {
      const cell = rule(42, town.x, town.y, 3, 6, Math.random());
      const [x, y] = [cell % cols, Math.floor(cell / cols)];
      if (cell < 0 || this.crowded(x, y)) {
        continue;
      }
      const [least, most] = [Math.min(...town.res), Math.max(...town.res)];
      const give = town.res.indexOf(least);
      const ask = town.res.lastIndexOf(most);
      const store = town.levels[STORE];
      this.begin({
        kind: "trato",
        level: rule(33, bulk(town)),
        owner,
        since: now,
        terms: [
          give,
          rule(34, store, 1),
          ask === give ? (give + 1) % YIELDS.length : ask,
          rule(34, store, 0),
        ],
        town: town.id,
        until: now + this.spell(STAY),
        x,
        y,
      });
      this.report(owner, now, { kind: "trato", place: town.name });
      return;
    }
  }

  private parch(town: Town, now: number) {
    const land = province(town.x, town.y);
    if (this.happening("sequia", "province", land)) {
      return false;
    }
    const until = now + this.spell(DRY);
    this.settleLand(land, now, { kind: "sequia", until });
    this.begin({ kind: "sequia", province: land, since: now, until });
    this.picture = undefined;
    return true;
  }

  /** Brings a whole province up to date and tells its caudillos why. */
  private settleLand(land: number, now: number, news: object) {
    const told = new Set<string>();
    for (const town of this.rows<Town>(
      "SELECT * FROM town WHERE owner IS NOT NULL"
    )) {
      if (province(town.x, town.y) !== land) {
        continue;
      }
      this.settle(town, now);
      if (town.owner && !told.has(town.owner)) {
        told.add(town.owner);
        this.report(town.owner, now, { ...news, province: land });
      }
    }
  }

  /** Smugglers leave, rain returns and offers get old. */
  private pass(id: number, now: number) {
    const [gone] = this.rows<Happening>(
      "SELECT * FROM happening WHERE id=?",
      id
    );
    if (gone?.kind === "oferta") {
      this.expire(gone, now);
      return;
    }
    if (gone?.kind === "sequia") {
      this.settleLand(gone.province, now, { kind: "lluvia" });
      this.sql.exec(
        "DELETE FROM happening WHERE kind='pozos' AND province=?",
        gone.province
      );
      this.picture = undefined;
    }
    this.sql.exec("DELETE FROM happening WHERE id=?", id);
  }

  private barter(id: string, town: Town, order: Record<string, unknown>) {
    const deal = this.happening("trato", "owner", id);
    if (!deal || deal.town !== town.id) {
      return refuse("Los contrabandistas ya se fueron.");
    }
    if (order.play === true) {
      const [give, given, ask, asked] = deal.terms;
      this.pay(town, only(ask, asked));
      this.stow(town, only(give, given));
    }
    this.sql.exec("DELETE FROM happening WHERE id=?", deal.id);
  }

  /** Rations and silver, as so many treaties of the frontier. */
  private parley(
    id: string,
    town: Town,
    order: Record<string, unknown>,
    now: number
  ) {
    const [march] = natural(order.march, 1e12)
      ? this.rows<March>(
          "SELECT * FROM march WHERE id=? AND owner LIKE '~%' AND x=? AND y=?",
          order.march,
          town.x,
          town.y
        )
      : [];
    if (!march) {
      return refuse("Ya es tarde para parlamentar.");
    }
    this.pay(town, this.tribute(town));
    this.sql.exec("DELETE FROM march WHERE id=?", march.id);
    this.report(id, now, {
      kind: "pacto",
      name: alias(march.owner),
      place: town.name,
    });
  }

  private tribute(town: Town) {
    return goods((r) => rule(35, bulk(town), r));
  }

  private dig(town: Town, now: number) {
    const land = province(town.x, town.y);
    const drought = this.happening("sequia", "province", land);
    if (!drought) {
      return refuse("Ya volvió la lluvia.");
    }
    if (this.happening("pozos", "town", town.id)) {
      refuse("Los pozos ya están hechos.");
    }
    this.pay(
      town,
      goods((r) => rule(38, town.levels[FARM], r))
    );
    this.begin({
      kind: "pozos",
      owner: town.owner ?? "",
      province: land,
      since: now,
      town: town.id,
      // They outlast the drought, whose end counts what they saved.
      until: drought.until + 1000,
    });
  }

  private report(owner: string, at: number, data: unknown) {
    this.news.delete(owner);
    this.sql.exec(
      "INSERT INTO report (owner,at,data,seen) VALUES (?,?,?,0)",
      owner,
      at,
      JSON.stringify(data)
    );
    this.sql.exec(
      "DELETE FROM report WHERE owner=?1 AND id NOT IN (SELECT id FROM report WHERE owner=?1 ORDER BY id DESC LIMIT 40)",
      owner
    );
  }

  private forget(id: string, now: number) {
    this.distrust(id);
    const lost = this.townsOf(id);
    const cities = lost.filter((t) => t.city);
    const { leader, user } = this.player(id) ?? {};
    const faction = leader?.faction;
    if (cities.length && faction !== undefined) {
      this.settleAll([faction], now);
    }
    this.gains.clear();
    this.picture = undefined;
    for (const town of cities) {
      this.withdraw(town);
      this.store({ ...town, at: now, owner: null, rest: now });
      this.sql.exec("DELETE FROM job WHERE town=?", town.id);
    }
    this.sql.exec(
      "DELETE FROM job WHERE town IN (SELECT id FROM town WHERE owner=?)",
      id
    );
    this.sql.exec("DELETE FROM town WHERE owner=?", id);
    // What they had sold was already paid for, and goes on without them.
    this.sql.exec(
      "UPDATE march SET owner='', name=? WHERE owner=? AND kind='venta'",
      user ?? "",
      id
    );
    this.sql.exec("DELETE FROM march WHERE owner=?", id);
    this.sql.exec("DELETE FROM battle WHERE owner=?", id);
    this.sql.exec("DELETE FROM report WHERE owner=?", id);
    this.news.delete(id);
    this.sql.exec("DELETE FROM fate WHERE owner=?", id);
    this.sql.exec("DELETE FROM happening WHERE owner=?", id);
    this.sql.exec("DELETE FROM hazana WHERE owner=?", id);
    this.seen.delete(id);
    this.sql.exec("DELETE FROM player WHERE id=?", id);
    this.stalls = undefined;
    // Nobody will answer what others had proposed to them.
    const gone = new Set(lost.map((t) => t.id));
    for (const offer of this.rows<Happening>(
      "SELECT * FROM happening WHERE kind='oferta' AND level>0"
    )) {
      if (gone.has(offer.level)) {
        this.expire(offer, now);
      }
    }
    // Whoever was fighting them goes home with everyone who had set out.
    for (const battle of this.rows<Battle>(
      "SELECT * FROM battle WHERE foeowner=?",
      id
    )) {
      this.sql.exec("DELETE FROM battle WHERE id=?", battle.id);
      const attacker = this.player(battle.owner);
      if (attacker) {
        this.goHome(attacker, battle, battle.troops, nothing(), now);
      }
    }
  }

  /** When the season began and how many chapters of its history have. */
  private era(now: number) {
    const [era] = this.rows<{ start: number }>("SELECT start FROM era");
    const day = Math.max(0, ((now - era.start) * this.haste) / (24 * HOUR));
    return { chapter: rule(71, day), start: era.start };
  }

  // What a player sees ----------------------------------------------------------

  private view(id: string, now: number, withMap: boolean) {
    const player = this.player(id);
    const towns = this.townsOf(id).map((town) => {
      const rates = this.grow(town, now);
      return {
        ...town,
        carts: this.carts(town),
        jobs: this.rows<Job>(
          "SELECT * FROM job WHERE town=? ORDER BY id",
          town.id
        ),
        // Until when it does not rain, and whether there are wells.
        dry: this.happening("sequia", "province", province(town.x, town.y))
          ?.until,
        mouths: this.mouths(town),
        rates,
        wells: this.happening("pozos", "town", town.id) !== undefined,
      };
    });
    const label = (x: number, y: number) => this.townAt(x, y)?.name ?? "";
    const marches = this.rows<March>(
      "SELECT * FROM march WHERE owner=? ORDER BY arrive",
      id
    ).map(({ foeplay: _, owner: __, ...m }) => ({
      ...m,
      from: label(m.fx, m.fy),
      to: label(m.x, m.y) || m.name,
    }));
    const visitors = towns.flatMap((town) =>
      this.rows<March>(
        "SELECT * FROM march WHERE kind IN ('ataque','venta') AND owner<>? AND x=? AND y=? ORDER BY arrive",
        id,
        town.x,
        town.y
      ).map((m) => ({
        march: m,
        seen: {
          arrive: m.arrive,
          depart: m.depart,
          fx: m.fx,
          fy: m.fy,
          from: label(m.fx, m.fy),
          id: m.id,
          town: town.id,
          x: m.x,
          y: m.y,
        },
        town,
      }))
    );
    const threats = visitors
      .filter(({ march }) => march.kind === "ataque")
      .map(({ march: m, seen, town }) => ({
        ...seen,
        play: m.foeplay > 0,
        // Only those without a caudillo can be bought off.
        price: outsider(m.owner) ? this.tribute(town) : null,
        // A watchtower lets you count them on the road.
        size: town.levels[TOWER] ? sum(m.troops) + m.hero : null,
        user: this.player(m.owner)?.user ?? alias(m.owner),
      }));
    const incoming = visitors
      .filter(({ march }) => march.kind === "venta")
      .map(({ march: m, seen }) => ({
        ...seen,
        loot: m.loot,
        user: this.player(m.owner)?.user ?? m.name,
      }));
    const battles = this.rows<Battle>(
      "SELECT * FROM battle WHERE owner=?1 OR foeowner=?1 ORDER BY until",
      id
    ).map((b) => ({
      hero: b.hero,
      id: b.id,
      live: b.since > 0,
      place: this.fight(b).place,
      play: (b.owner === id ? b.play : b.foeplay) > 0,
      raid: outsider(b.owner) !== undefined,
      side: b.owner === id ? 0 : 1,
      troops: b.owner === id ? b.troops : null,
      until: b.until,
      user: this.player(b.owner)?.user ?? alias(b.owner),
      x: b.x,
      y: b.y,
    }));
    return {
      battles,
      deals: this.rows<Happening>(
        "SELECT * FROM happening WHERE kind='trato' AND owner=?",
        id
      ).map(({ id: key, level, terms, town, until, x, y }) => ({
        id: key,
        level,
        terms,
        town,
        until,
        x,
        y,
      })),
      boosts: player
        ? [0, 1, 2, 3, DRILL, ROADS].map((g) =>
            this.boost(player.leader.faction, g)
          )
        : [],
      incoming,
      era: this.era(now),
      hero: player && { healed: player.healed, home: player.home },
      map: withMap ? this.chart(now) : undefined,
      marches,
      now,
      offers: this.offers(player, towns),
      prisa: this.haste,
      reach: this.reach(id),
      reports: this.told(id),
      shield: player?.shield ?? 0,
      threats,
      towns,
    };
  }

  private told(owner: string): Told[] {
    let news = this.news.get(owner);
    if (!news) {
      news = this.rows<{ at: number; data: string; id: number }>(
        "SELECT id, at, data, seen FROM report WHERE owner=? ORDER BY id DESC",
        owner
      ).map(({ data, ...r }) => ({ ...r, ...JSON.parse(data) }));
      if (this.news.size > 500) {
        this.news.clear();
      }
      this.news.set(owner, news);
    }
    return news;
  }

  /** The whole country in short rows. Everyone sees the same one. */
  private chart(now: number) {
    if (this.picture && now - this.picture.at < 60_000) {
      return this.picture.data;
    }
    const players = new Map(
      this.rows<Player>("SELECT * FROM player").map((p) => [p.id, p])
    );
    const data = {
      cleared: this.rows<{ x: number; y: number }>(
        "SELECT x, y FROM band WHERE until>?",
        now
      ).map(({ x, y }) => [x, y]),
      dry: this.rows<Happening>(
        "SELECT * FROM happening WHERE kind='sequia'"
      ).map(({ province: land, until }) => [land, until]),
      // id, column, row, city, faction, name, player, size, protected
      towns: this.rows<Town>("SELECT * FROM town").map((t) => {
        const owner = players.get(t.owner ?? "");
        return [
          t.id,
          t.x,
          t.y,
          t.city,
          owner?.leader.faction ?? -1,
          t.name,
          owner?.user ?? "",
          bulk(t),
          Number(owner !== undefined && owner.shield > now),
        ];
      }),
    };
    this.picture = { at: now, data };
    return data;
  }
}
