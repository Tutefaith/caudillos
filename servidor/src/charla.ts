import type {
  DurableObjectState,
  SqlStorage,
  SqlStorageValue,
  WebSocket,
} from "@cloudflare/workers-types";
import type { Bindings } from "./cuentas";

declare const WebSocketPair: new () => { 0: WebSocket; 1: WebSocket };
declare const WebSocketRequestResponsePair: new (
  request: string,
  response: string
) => never;

// Where players talk: the whole world, each faction and pairs of people. In the
// first two a message can be answered in its own thread, which is one level deep:
// an answer is a message of the same room with the number of the first. The
// sockets sleep with the object, so a quiet room costs nothing.
const NAME = "virreinato-1";
const LONGEST = 280;
const HISTORY = 60;
const LETTERS = 40;
const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const KEEP = 30 * DAY;
/** So many different people hide a message until somebody looks at it. */
const ENOUGH = 3;
const TABS = 4;
const WHY = new Set(["insultos", "spam", "otro"]);
/** What a reaction can be. Each page draws them its own way. */
const KINDS = new Set([
  "bien",
  "amor",
  "risa",
  "aplauso",
  "asombro",
  "mate",
  "caballo",
  "espadas",
]);
/** Names sent along with a reaction, of all who reacted. */
const FACES = 12;
const ANSWERS = 100;
const THREADS = 30;
const MENTIONS = 20;
/** People one message may name, and one person every ten minutes. */
const NAMES = 3;
const CALLS = 12;
const REALM = /^[a-z]+(?:-t\d+)?$/;
const START = /^\w{2,20}$/;
const WHO = new Set(["todos", "aliados", "nadie"]);

const SCHEMA = `
CREATE TABLE IF NOT EXISTS person (id TEXT PRIMARY KEY, user TEXT NOT NULL COLLATE NOCASE, name TEXT NOT NULL, faction INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS person_user ON person (user);
CREATE TABLE IF NOT EXISTS message (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS message_room ON message (room, id);
CREATE INDEX IF NOT EXISTS message_author ON message (author, at);
CREATE TABLE IF NOT EXISTS mute (person TEXT NOT NULL, other TEXT NOT NULL, PRIMARY KEY (person, other));
CREATE TABLE IF NOT EXISTS seen (person TEXT NOT NULL, room TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (person, room));
CREATE TABLE IF NOT EXISTS side (person TEXT NOT NULL, world TEXT NOT NULL, faction INTEGER NOT NULL, PRIMARY KEY (person, world)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS ban (person TEXT PRIMARY KEY, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS report (message INTEGER NOT NULL, reporter TEXT NOT NULL, author TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, text TEXT NOT NULL, room TEXT NOT NULL, before TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (message, reporter));
CREATE TABLE IF NOT EXISTS reaction (message INTEGER NOT NULL, person TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY (message, person, kind)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS mention (person TEXT NOT NULL, message INTEGER NOT NULL, PRIMARY KEY (person, message)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS follow (thread INTEGER NOT NULL, person TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY (thread, person)) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS follow_person ON follow (person);
`;
// Came later. A column with a default does not write the rows already there.
const COLUMNS = [
  ["message", "thread", "INTEGER NOT NULL DEFAULT 0"],
  ["message", "names", "TEXT NOT NULL DEFAULT ''"],
  ["person", "world", "INTEGER NOT NULL DEFAULT 1"],
  ["person", "mentions", "INTEGER NOT NULL DEFAULT 1"],
  ["person", "letters", "TEXT NOT NULL DEFAULT 'todos'"],
  ["person", "brought", "INTEGER NOT NULL DEFAULT 0"],
];
/** Creates what is missing and keeps everything that was said. */
export function prepare(sql: Pick<SqlStorage, "exec">) {
  sql.exec(SCHEMA);
  for (const table of ["message", "person"]) {
    const has = new Set(
      sql
        .exec(`PRAGMA table_info(${table})`)
        .toArray()
        .map((c) => c.name)
    );
    for (const [where, column, type] of COLUMNS) {
      if (where === table && !has.has(column)) {
        sql.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
      }
    }
  }
  sql.exec(
    "CREATE INDEX IF NOT EXISTS message_thread ON message (thread, id) WHERE thread>0"
  );
}

export interface Guest {
  /** The world they come from and its season, or nothing if it is the first of
   * the first. */
  at?: string;
  /** How many friends they brought to the game. */
  brought?: number;
  caudillo: { faction: number; first: string; last: string };
  id: string;
  user: string;
}
interface Person {
  /** The world on screen: "" is the first one. */
  at: string;
  /** How many friends they brought to the game. */
  brought: number;
  /** Their side in that world. */
  faction: number;
  id: string;
  /** Who may write to them: "todos", "aliados" or "nadie". */
  letters: string;
  /** Whether others may name them with @ in the world. */
  mentions: number;
  name: string;
  user: string;
  /** Whether they take part in the world. */
  world: number;
}
interface Message {
  at: number;
  author: string;
  brought?: number;
  faction: number;
  hidden: number;
  id: number;
  name: string;
  names: string;
  room: string;
  text: string;
  /** The message this one answers, or 0. */
  thread: number;
  user: string;
}
interface Told {
  id?: unknown;
  kind?: unknown;
  letters?: unknown;
  mentions?: unknown;
  on?: unknown;
  room?: unknown;
  t?: unknown;
  text?: unknown;
  thread?: unknown;
  who?: unknown;
  why?: unknown;
  world?: unknown;
}

class Refused extends Error {}
const refuse = (text: string): never => {
  throw new Refused(text);
};

/** One line of plain text, without marks that break the page or the order. */
export function clean(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }
  return [
    ...value
      .slice(0, 4 * LONGEST)
      .normalize("NFC")
      .replace(/\s+/g, " ")
      .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, (c) =>
        // Joins the parts of some emoji.
        c === "\u200d" ? c : ""
      )
      .replace(/(\p{M}{2})\p{M}+/gu, "$1")
      .trim(),
  ]
    .slice(0, LONGEST)
    .join("");
}
const pair = (a: string, b: string) => `d:${[a, b].sort().join(":")}`;
// The rooms of the first world have the names of when it was the only one.
const worldRoom = ({ at }: Person) => (at ? `mundo@${at}` : "mundo");
const factionRoom = ({ at, faction }: Person) =>
  at ? `f:${faction}@${at}` : `f:${faction}`;
const isWorld = (room: string) => room.startsWith("mundo");
const inside = (room: string, person: Person) =>
  (room === worldRoom(person) && person.world !== 0) ||
  room === factionRoom(person) ||
  (room.startsWith("d:") && room.slice(2).split(":").includes(person.id));

/** The names written with @, without repeating. */
export const called = (text: string) => [
  ...new Set(
    [...text.matchAll(/(?<![\w@])@(\w{3,20})(?!\w)/g)].map((m) =>
      m[1].toLowerCase()
    )
  ),
];
/** The side of `p` in a world and whom they brought, as columns. The side in
 * the first world is in their own row. */
const side = (at: string) => `${sideIn(at)}, p.brought`;
const sideIn = (at: string) =>
  REALM.test(at)
    ? `COALESCE((SELECT faction FROM side WHERE person=p.id AND world='${at}'),p.faction) AS faction`
    : "p.faction";
const seat = (socket: WebSocket): Person =>
  ({
    at: "",
    brought: 0,
    letters: "todos",
    mentions: 1,
    world: 1,
    ...(socket.deserializeAttachment() as Partial<Person>),
  }) as Person;
const SILENT = "SELECT other FROM mute WHERE person=";

/** Asks the rooms for something from another part of the site. */
export async function chat<T>(env: Bindings, action: string, body: unknown) {
  const rooms = env.DOMINIOS_CHARLA;
  const response = await rooms
    .get(rooms.idFromName(NAME))
    .fetch(`https://charla/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
  return (await response.json()) as T;
}
export const chatRoom = NAME;

export class Charla {
  private readonly ctx: DurableObjectState;
  private readonly sql: SqlStorage;
  // Lives as long as the object is awake, which is longer than it measures.
  private readonly recent = new Map<string, number[]>();

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    prepare(this.sql);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("p", "p"));
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("upgrade") === "websocket") {
      return this.enter(request);
    }
    const body = (await request.json()) as {
      act: string;
      days: number;
      id: string;
      message: number;
      now: number;
    };
    switch (new URL(request.url).pathname) {
      case "/denuncias":
        return Response.json({ reports: this.reports() });
      case "/resolver":
        this.settle(body.message, body.act, body.days);
        return Response.json({ reports: this.reports() });
      case "/cuenta":
        return Response.json({ days: this.volume(body.now) });
      case "/limpiar":
        this.sweep(body.now);
        return Response.json({});
      case "/olvidar":
        this.forget(body.id);
        return Response.json({});
      default:
        return Response.json({}, { status: 404 });
    }
  }

  /** How much is said each day and by how many. Never what, nor who. */
  private volume(since: number) {
    return this.rows<{ day: string; kind: string; n: number; people: number }>(
      "SELECT date(at/1000,'unixepoch','-3 hours') AS day, substr(room,1,1) AS kind, COUNT(*) AS n, COUNT(DISTINCT author) AS people FROM message WHERE at>=? GROUP BY 1,2",
      since
    );
  }

  /** What was said does not stay forever. Runs every night. */
  private sweep(now: number) {
    this.sql.exec("DELETE FROM message WHERE at<?", now - KEEP);
    this.sql.exec("DELETE FROM report WHERE done=1 AND at<?", now - KEEP);
    this.tidy();
  }

  /** What hung from messages that are gone: their threads leave with them. */
  private tidy() {
    this.sql.exec(
      "DELETE FROM message WHERE thread>0 AND thread NOT IN (SELECT id FROM message)"
    );
    for (const [table, column] of [
      ["reaction", "message"],
      ["mention", "message"],
      ["follow", "thread"],
    ]) {
      this.sql.exec(
        `DELETE FROM ${table} WHERE ${column} NOT IN (SELECT id FROM message)`
      );
    }
  }

  private rows<T>(query: string, ...values: SqlStorageValue[]) {
    return this.sql.exec(query, ...values).toArray() as unknown as T[];
  }

  // Coming and going ----------------------------------------------------------

  private enter(request: Request) {
    const {
      at = "",
      brought = 0,
      caudillo,
      id,
      user,
    }: Guest = JSON.parse(
      decodeURIComponent(request.headers.get("x-seat") ?? "null")
    );
    const name = clean(`${caudillo.first} ${caudillo.last}`);
    const { faction } = caudillo;
    const [row] = this.rows<Omit<Person, "at">>(
      `INSERT INTO person (id,user,name,faction,brought) VALUES (?1,?2,?3,?4,?5) ON CONFLICT(id) DO UPDATE SET user=?2, name=?3, brought=?5${at ? "" : ", faction=?4"} RETURNING *`,
      id,
      user,
      name,
      faction,
      brought
    );
    if (at) {
      this.sql.exec(
        "INSERT INTO side (person,world,faction) VALUES (?1,?2,?3) ON CONFLICT(person,world) DO UPDATE SET faction=?3",
        id,
        at,
        faction
      );
    }
    const person: Person = { ...row, at, faction };
    for (const old of this.ctx.getWebSockets(id).slice(TABS - 1)) {
      old.close(1000, "Otra pestaña");
    }
    const sockets = new WebSocketPair();
    this.ctx.acceptWebSocket(sockets[1], [id]);
    sockets[1].serializeAttachment(person);
    this.welcome(sockets[1], person);
    return new Response(null, {
      status: 101,
      webSocket: sockets[0],
    } as unknown as ResponseInit);
  }

  webSocketClose(socket: WebSocket, code: number) {
    // Codes the browser may not send back.
    socket.close(code === 1005 || code === 1006 ? 1000 : code);
  }

  webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    const person = seat(socket);
    try {
      const told = JSON.parse(String(data).slice(0, 4000)) as Told;
      this.ctx.storage.transactionSync(() => this.hear(socket, person, told));
    } catch (cause) {
      if (cause instanceof Refused) {
        this.tell(socket, { t: "aviso", text: cause.message });
      } else if (!(cause instanceof SyntaxError)) {
        throw cause;
      }
    }
  }

  /** Whether this has happened fewer than so many times in ten seconds. */
  private calm(key: string, most: number) {
    const now = Date.now();
    const times = (this.recent.get(key) ?? []).filter((t) => now - t < 10_000);
    if (times.length >= most) {
      return false;
    }
    if (this.recent.size > 4000) {
      this.recent.clear();
    }
    this.recent.set(key, [...times, now]);
    return true;
  }

  private hear(socket: WebSocket, person: Person, told: Told) {
    if (!this.calm(person.id, 60)) {
      return;
    }
    switch (told.t) {
      case "reaccionar":
        return this.react(socket, person, told);
      case "abrir":
        return this.unfold(socket, person, told);
      case "nombres":
        return this.suggest(socket, person, told);
      case "ajustar":
        return this.adjust(person, told);
      case "decir":
        return this.say(socket, person, told);
      case "visto":
        return this.mark(person, told);
      case "silenciar":
      case "escuchar": {
        const other =
          this.find(told.who, person.at) ??
          refuse("No encontramos a esa persona.");
        if (other.id === person.id) {
          return;
        }
        this.sql.exec(
          told.t === "silenciar"
            ? "INSERT OR IGNORE INTO mute (person,other) VALUES (?,?)"
            : "DELETE FROM mute WHERE person=? AND other=?",
          person.id,
          other.id
        );
        for (const tab of this.ctx.getWebSockets(person.id)) {
          this.welcome(tab, seat(tab));
        }
        return;
      }
      case "denunciar":
        return this.report(socket, person, told);
      default:
    }
  }

  private find(user: unknown, at: string) {
    return typeof user === "string"
      ? this.rows<Person>(
          `SELECT p.*, ${side(at)} FROM person p WHERE user=?`,
          user
        )[0]
      : undefined;
  }

  // Talking -------------------------------------------------------------------

  /** The name of a room as this person sees it, and the other way around. */
  private roomOf(person: Person, room: unknown) {
    if (room === "mundo") {
      return person.world
        ? worldRoom(person)
        : refuse("No estás en Mundo. Podés volver desde Ajustes de la charla.");
    }
    if (room === "faccion") {
      return factionRoom(person);
    }
    const other =
      typeof room === "string" && room.startsWith("@")
        ? this.find(room.slice(1), person.at)
        : undefined;
    if (!other) {
      return refuse("Esa persona todavía no entró a la charla.");
    }
    return other.id === person.id
      ? refuse("No hace falta que te escribas.")
      : pair(person.id, other.id);
  }

  private label(person: Person, room: string) {
    if (!room.startsWith("d:")) {
      return isWorld(room) ? "mundo" : "faccion";
    }
    const other = this.otherIn(person, room);
    return other ? `@${other.user}` : null;
  }
  private otherIn(person: Person, room: string) {
    const id = room
      .slice(2)
      .split(":")
      .find((k) => k !== person.id);
    return this.rows<Person>(
      `SELECT p.*, ${side(person.at)} FROM person p WHERE id=?`,
      id ?? ""
    )[0];
  }

  /** Those the staff silenced neither write nor react. */
  private silenced(person: Person, now: number) {
    const [ban] = this.rows<{ until: number }>(
      "SELECT until FROM ban WHERE person=? AND until>?",
      person.id,
      now
    );
    if (ban) {
      refuse(
        ban.until - now > 400 * DAY
          ? "No podés escribir en la charla."
          : `No podés escribir por ${Math.ceil((ban.until - now) / (60 * MINUTE))} h más.`
      );
    }
  }

  /** Letters only go to who wants them, and never without a way to answer. */
  private mayWrite(person: Person, room: string) {
    const other = room.startsWith("d:") && this.otherIn(person, room);
    if (!other) {
      return;
    }
    if (person.letters === "nadie") {
      refuse(
        "Elegiste que nadie te escriba en privado. Cambialo en Ajustes de la charla para poder escribir."
      );
    }
    if (other.letters === "nadie") {
      refuse(`${other.user} prefiere no recibir mensajes privados.`);
    }
    if (
      other.letters === "aliados" &&
      other.faction !== person.faction &&
      !this.rows(
        "SELECT 1 FROM message WHERE room=? AND author=? LIMIT 1",
        room,
        other.id
      ).length
    ) {
      refuse(`${other.user} solo recibe mensajes privados de sus aliados.`);
    }
  }

  /** A message this person can see now, by its number. */
  private visible(person: Person, id: unknown) {
    const [message] = Number.isSafeInteger(id)
      ? this.rows<Message>(
          `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
           LEFT JOIN message r ON r.id=m.thread AND m.thread>0
           WHERE m.id=? AND m.hidden=0 AND COALESCE(r.hidden,0)=0`,
          id as number
        )
      : [];
    return message && inside(message.room, person)
      ? message
      : refuse("Ese mensaje ya no está.");
  }

  private hurried(
    person: Person,
    line: string,
    where: string,
    thread: number,
    now: number
  ) {
    const [{ burst, total }] = this.rows<{ burst: number; total: number }>(
      "SELECT COALESCE(SUM(at>?2),0) AS burst, COUNT(*) AS total FROM message WHERE author=?1 AND at>?3",
      person.id,
      now - 10_000,
      now - MINUTE
    );
    if (burst >= 5 || total >= 15) {
      refuse("Vas muy rápido. Esperá unos segundos.");
    }
    const [last] = this.rows<Message>(
      "SELECT * FROM message WHERE author=? ORDER BY id DESC LIMIT 1",
      person.id
    );
    if (
      last?.text === line &&
      last.room === where &&
      last.thread === thread &&
      now - last.at < MINUTE / 2
    ) {
      refuse("Ya dijiste eso.");
    }
  }

  /** Who is named with @, apart from those who chose not to be. */
  private named(person: Person, where: string, line: string, now: number) {
    if (where.startsWith("d:")) {
      return { named: [], shy: [] };
    }
    const all = called(line)
      .slice(0, CALLS)
      .flatMap((user) => this.find(user, person.at) ?? [])
      .filter(
        (p) =>
          p.id !== person.id && (isWorld(where) || p.faction === person.faction)
      );
    if (all.length > NAMES) {
      refuse(`Podés nombrar hasta ${NAMES} personas por mensaje.`);
    }
    const reached = (p: Person) =>
      !isWorld(where) || Boolean(p.world && p.mentions);
    const named = all.filter(reached);
    if (named.length) {
      const before = this.rows<{ names: string }>(
        "SELECT names FROM message WHERE author=? AND at>? AND names<>''",
        person.id,
        now - 10 * MINUTE
      ).reduce((n, r) => n + r.names.split(",").length, 0);
      if (before + named.length > CALLS) {
        refuse(
          "Nombraste a mucha gente en poco tiempo. Sacá el @ o esperá unos minutos."
        );
      }
    }
    return { named, shy: all.filter((p) => !reached(p)) };
  }

  private say(socket: WebSocket, person: Person, told: Told) {
    const now = Date.now();
    this.silenced(person, now);
    const line = clean(told.text);
    if (!line) {
      return;
    }
    const root = told.thread ? this.visible(person, told.thread) : undefined;
    if (root && (root.thread || root.room.startsWith("d:"))) {
      return refuse("Ese mensaje no se puede responder en un hilo.");
    }
    const where = root?.room ?? this.roomOf(person, told.room);
    this.mayWrite(person, where);
    this.hurried(person, line, where, root?.id ?? 0, now);
    const { named, shy } = this.named(person, where, line, now);
    const names = named.map((p) => p.user).join(",");
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO message (room,author,text,at,thread,names) VALUES (?,?,?,?,?,?) RETURNING id",
      where,
      person.id,
      line,
      now,
      root?.id ?? 0,
      names
    );
    const deaf = this.deafTo(person.id);
    for (const other of named) {
      if (!deaf.has(other.id)) {
        this.sql.exec(
          "INSERT INTO mention (person,message) VALUES (?,?)",
          other.id,
          id
        );
      }
    }
    const message: Message = {
      ...person,
      at: now,
      author: person.id,
      hidden: 0,
      id,
      names,
      room: where,
      text: line,
      thread: root?.id ?? 0,
    };
    if (root) {
      this.answer(message, root, deaf);
    } else {
      for (const [to, who] of this.audience(where, deaf)) {
        this.tell(to, {
          t: "mensaje",
          message: this.show(who, message),
          ...(where.startsWith("d:") && {
            other: this.card(this.otherIn(who, where)),
          }),
        });
      }
    }
    if (shy.length) {
      const who = shy.map((p) => p.user).join(" y ");
      this.tell(socket, {
        t: "aviso",
        text: `${who} no ${shy.length > 1 ? "reciben" : "recibe"} menciones en Mundo. Tu mensaje salió igual.`,
      });
    }
  }

  // Threads -------------------------------------------------------------------

  /** Whoever starts a thread or answers in it follows it from then on. */
  private answer(message: Message, root: Message, deaf: Set<string>) {
    this.sql.exec(
      "INSERT INTO follow (thread,person,seen) VALUES (?1,?2,?3) ON CONFLICT(thread,person) DO UPDATE SET seen=max(seen,?3)",
      root.id,
      message.author,
      message.id
    );
    this.sql.exec(
      "INSERT OR IGNORE INTO follow (thread,person,seen) VALUES (?,?,0)",
      root.id,
      root.author
    );
    const yours = new Set(
      this.rows<{ person: string }>(
        "SELECT person FROM follow WHERE thread=?",
        root.id
      ).map((r) => r.person)
    );
    const away = this.deafTo(root.author);
    for (const [socket, who] of this.audience(root.room, deaf)) {
      this.tell(socket, {
        t: "respuesta",
        message: this.show(who, message),
        ...(yours.has(who.id) &&
          !away.has(who.id) && { root: this.show(who, root) }),
      });
    }
  }

  /** One thread, from the message that began it. */
  private unfold(socket: WebSocket, person: Person, { id }: Told) {
    const found = this.visible(person, id);
    const root = found.thread ? this.visible(person, found.thread) : found;
    const answers = this.rows<Message>(
      `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
       WHERE m.thread=?1 AND m.thread>0 AND m.hidden=0 AND m.author NOT IN (${SILENT}?2)
       ORDER BY m.id DESC LIMIT ${ANSWERS}`,
      root.id,
      person.id
    ).reverse();
    const [first, ...messages] = this.dress(person, [root, ...answers]);
    const quiet = this.deafTo(root.author).has(person.id);
    this.tell(socket, {
      t: "hilo",
      messages,
      root: quiet ? { ...first, reactions: undefined, quiet, text: "" } : first,
    });
  }

  // Reactions and names -------------------------------------------------------

  private react(socket: WebSocket, person: Person, told: Told) {
    const { id } = told;
    const kind = String(told.kind);
    const on = told.on === true;
    if (!KINDS.has(kind)) {
      return;
    }
    const had =
      this.rows(
        "SELECT 1 FROM reaction WHERE message=? AND person=? AND kind=?",
        Number(id) || 0,
        person.id,
        kind
      ).length > 0;
    const news = { id, kind, on, t: "reaccion", user: person.user };
    let message: Message;
    try {
      this.silenced(person, Date.now());
      message = this.visible(person, id);
      this.mayWrite(person, message.room);
      if (!this.calm(`r:${person.id}`, 10)) {
        refuse("Vas muy rápido. Esperá unos segundos.");
      }
    } catch (cause) {
      // The page had already drawn it.
      this.tell(socket, { ...news, on: had });
      throw cause;
    }
    if (had === on) {
      return;
    }
    this.sql.exec(
      on
        ? "INSERT INTO reaction (message,person,kind) VALUES (?,?,?)"
        : "DELETE FROM reaction WHERE message=? AND person=? AND kind=?",
      message.id,
      person.id,
      kind
    );
    for (const [to] of this.audience(message.room, this.deafTo(person.id))) {
      this.tell(to, news);
    }
  }

  /** Names to finish an @ with: only people connected now, a few at a time. */
  private suggest(socket: WebSocket, person: Person, { room, text }: Told) {
    const start = String(text).toLowerCase();
    if (!(START.test(start) && this.calm(`n:${person.id}`, 15))) {
      return;
    }
    const muted = new Set(
      this.rows<{ other: string }>(`${SILENT}?`, person.id).map((r) => r.other)
    );
    const found = new Map<string, Person>();
    for (const [, who] of this.audience(
      room === "faccion" ? factionRoom(person) : worldRoom(person),
      muted
    )) {
      if (
        who.id !== person.id &&
        who.user.toLowerCase().startsWith(start) &&
        (room === "faccion" || who.mentions)
      ) {
        found.set(who.id, who);
      }
    }
    this.tell(socket, {
      t: "nombres",
      people: [...found.values()]
        .sort((a, b) => a.user.localeCompare(b.user))
        .slice(0, 8)
        .map((p) => this.card(p)),
      text,
    });
  }

  // What each one chooses -----------------------------------------------------

  private settings({ letters, mentions, world }: Person) {
    return { letters, mentions: Boolean(mentions), world: Boolean(world) };
  }
  private adjust(person: Person, { letters, mentions, world }: Told) {
    const next: Person = {
      ...person,
      letters: WHO.has(String(letters)) ? String(letters) : person.letters,
      mentions:
        typeof mentions === "boolean" ? Number(mentions) : person.mentions,
      world: typeof world === "boolean" ? Number(world) : person.world,
    };
    if (!this.calm(`a:${person.id}`, 10)) {
      refuse("Vas muy rápido. Esperá unos segundos.");
    }
    this.sql.exec(
      "UPDATE person SET letters=?, mentions=?, world=? WHERE id=?",
      next.letters,
      next.mentions,
      next.world,
      person.id
    );
    for (const tab of this.ctx.getWebSockets(person.id)) {
      // Each page may be at another world.
      const there: Person = {
        ...seat(tab),
        letters: next.letters,
        mentions: next.mentions,
        world: next.world,
      };
      tab.serializeAttachment(there);
      if (next.world === person.world) {
        this.tell(tab, { settings: this.settings(there), t: "ajustes" });
      } else {
        this.welcome(tab, there);
      }
    }
  }

  // Who hears -----------------------------------------------------------------

  private deafTo(author: string) {
    return new Set(
      this.rows<{ person: string }>(
        "SELECT person FROM mute WHERE other=?",
        author
      ).map((r) => r.person)
    );
  }
  /** The open pages that can see a room. */
  private audience(room: string, deaf: Set<string>) {
    const sockets = room.startsWith("d:")
      ? room
          .slice(2)
          .split(":")
          .flatMap((id) => this.ctx.getWebSockets(id))
      : this.ctx.getWebSockets();
    return sockets
      .map((socket) => [socket, seat(socket)] as const)
      .filter(([, who]) => inside(room, who) && !deaf.has(who.id));
  }
  private tell(socket: WebSocket, data: unknown) {
    try {
      socket.send(JSON.stringify(data));
    } catch {
      // It was leaving.
    }
  }

  private card(person: Person | undefined) {
    return (
      person && {
        faction: person.faction,
        name: person.name,
        user: person.user,
      }
    );
  }
  private show(person: Person, m: Message) {
    return {
      at: m.at,
      faction: m.faction,
      id: m.id,
      mine: m.author === person.id,
      name: m.name,
      room: this.label(person, m.room),
      text: m.text,
      user: m.user,
      ...(m.brought && { brought: m.brought }),
      ...(m.names && { names: m.names.split(",") }),
      ...(m.thread && { thread: m.thread }),
    };
  }

  /** Messages as this person sees them, with reactions and answers. */
  private dress(person: Person, messages: Message[]) {
    const ids = JSON.stringify(messages.map((m) => m.id));
    const reactions = new Map<
      number,
      Map<string, { kind: string; mine?: boolean; n: number; who: string[] }>
    >();
    for (const { kind, message, user } of this.rows<{
      kind: string;
      message: number;
      user: string;
    }>(
      `SELECT r.message, r.kind, p.user FROM reaction r JOIN person p ON p.id=r.person
       WHERE r.message IN (SELECT value FROM json_each(?1)) AND r.person NOT IN (${SILENT}?2)`,
      ids,
      person.id
    )) {
      const all = reactions.get(message) ?? new Map();
      const one = all.get(kind) ?? { kind, n: 0, who: [] };
      one.n++;
      if (user === person.user) {
        one.mine = true;
      }
      if (one.who.length < FACES) {
        one.who.push(user);
      }
      reactions.set(message, all.set(kind, one));
    }
    const answers = new Map(
      this.rows<Message & { n: number }>(
        `SELECT t.n, m.*, p.user FROM (
           SELECT thread, COUNT(*) AS n, MAX(id) AS last FROM message
           WHERE thread IN (SELECT value FROM json_each(?1)) AND thread>0 AND hidden=0 AND author NOT IN (${SILENT}?2)
           GROUP BY thread
         ) t JOIN message m ON m.id=t.last JOIN person p ON p.id=m.author`,
        ids,
        person.id
      ).map((m) => [
        m.thread,
        { last: { at: m.at, id: m.id, text: m.text, user: m.user }, n: m.n },
      ])
    );
    return messages.map((m) => ({
      ...this.show(person, m),
      ...(reactions.has(m.id) && {
        reactions: [...(reactions.get(m.id)?.values() ?? [])],
      }),
      ...(answers.has(m.id) && { answers: answers.get(m.id) }),
    }));
  }

  /** The threads this person takes part in and what is new in each. */
  private following(person: Person) {
    return this.rows<Message & { last: number; unread: number }>(
      `SELECT r.*, p.user, p.name, ${side(person.at)},
         (SELECT MAX(id) FROM message WHERE thread=r.id AND thread>0 AND hidden=0) AS last,
         (SELECT COUNT(*) FROM message a WHERE a.thread=r.id AND a.thread>0 AND a.id>f.seen AND a.hidden=0 AND a.author<>?1
            AND a.author NOT IN (${SILENT}?1) AND a.id NOT IN (SELECT message FROM mention WHERE person=?1)) AS unread
       FROM follow f JOIN message r ON r.id=f.thread JOIN person p ON p.id=r.author
       WHERE f.person=?1 AND r.hidden=0 AND r.author NOT IN (${SILENT}?1)
       ORDER BY f.thread DESC LIMIT ${THREADS}`,
      person.id
    )
      .filter((r) => r.last && inside(r.room, person))
      .map((r) => ({
        ...this.show(person, r),
        last: r.last,
        unread: r.unread,
      }));
  }
  private mentionsOf(person: Person) {
    return this.rows<Message>(
      `SELECT m.*, p.user, p.name, ${side(person.at)} FROM mention x JOIN message m ON m.id=x.message JOIN person p ON p.id=m.author
       LEFT JOIN message r ON r.id=m.thread AND m.thread>0
       WHERE x.person=?1 AND m.hidden=0 AND COALESCE(r.hidden,0)=0 AND m.author NOT IN (${SILENT}?1)
       ORDER BY x.message DESC LIMIT ${MENTIONS}`,
      person.id
    )
      .filter((m) => inside(m.room, person))
      .reverse()
      .map((m) => this.show(person, m));
  }

  private welcome(socket: WebSocket, person: Person) {
    const past = (room: string) =>
      this.rows<Message>(
        `SELECT m.*, p.user, p.name, ${side(person.at)} FROM message m JOIN person p ON p.id=m.author
         WHERE m.room=?1 AND m.thread=0 AND m.hidden=0 AND m.author NOT IN (SELECT other FROM mute WHERE person=?2)
         ORDER BY m.id DESC LIMIT ${HISTORY}`,
        room,
        person.id
      ).reverse();
    const seen = new Map(
      this.rows<{ last: number; room: string }>(
        "SELECT room,last FROM seen WHERE person=?",
        person.id
      ).map((r) => [r.room, r.last])
    );
    const open = (room: string) => ({
      messages: this.dress(person, past(room)),
      room: this.label(person, room),
      seen: seen.get(room) ?? 0,
    });
    const letters = this.rows<{ room: string }>(
      `SELECT room FROM message WHERE room LIKE 'd:%' AND (room LIKE ?1 OR room LIKE ?2)
       GROUP BY room ORDER BY MAX(id) DESC LIMIT ${LETTERS}`,
      `d:${person.id}:%`,
      `d:%:${person.id}`
    )
      .map(({ room }) => ({
        ...open(room),
        other: this.card(this.otherIn(person, room)),
      }))
      .filter((r) => r.other && r.messages.length);
    this.tell(socket, {
      t: "hola",
      mentions: this.mentionsOf(person),
      mentionsSeen: seen.get("menciones") ?? 0,
      muted: this.rows<{ user: string }>(
        "SELECT p.user FROM mute m JOIN person p ON p.id=m.other WHERE m.person=? ORDER BY p.user",
        person.id
      ).map((r) => r.user),
      rooms: [
        ...(person.world ? [open(worldRoom(person))] : []),
        open(factionRoom(person)),
        ...letters,
      ],
      settings: this.settings(person),
      threads: this.following(person),
      user: person.user,
    });
  }

  private mark(person: Person, { id, room, thread }: Told) {
    if (!(Number.isSafeInteger(id) && (id as number) > 0)) {
      return;
    }
    if (Number.isSafeInteger(thread)) {
      this.sql.exec(
        "UPDATE follow SET seen=?3 WHERE thread=?1 AND person=?2 AND seen<?3",
        thread as number,
        person.id,
        id as number
      );
    } else {
      this.sql.exec(
        "INSERT INTO seen (person,room,last) VALUES (?1,?2,?3) ON CONFLICT(person,room) DO UPDATE SET last=max(last,?3)",
        person.id,
        room === "menciones" ? room : this.roomOf(person, room),
        id as number
      );
    }
  }

  // Order ---------------------------------------------------------------------

  private report(socket: WebSocket, person: Person, { id, why }: Told) {
    const [message] = Number.isSafeInteger(id)
      ? this.rows<Message>("SELECT * FROM message WHERE id=?", id as number)
      : [];
    if (!(message && inside(message.room, person))) {
      return refuse("Ese mensaje ya no está.");
    }
    if (message.author === person.id || !WHY.has(String(why))) {
      return;
    }
    // Inside a thread, how it began and the last answers before this one.
    const before = this.rows<{ text: string; user: string }>(
      `SELECT p.user, m.text FROM message m JOIN person p ON p.id=m.author WHERE m.id IN (
         SELECT * FROM (SELECT id FROM message WHERE room=?1 AND thread=?2 AND id<?3 ORDER BY id DESC LIMIT ?4)
         UNION SELECT ?2
       ) ORDER BY m.id`,
      message.room,
      message.thread,
      message.id,
      message.thread ? 4 : 5
    );
    this.sql.exec(
      "INSERT OR IGNORE INTO report (message,reporter,author,why,at,text,room,before) VALUES (?,?,?,?,?,?,?,?)",
      message.id,
      person.id,
      message.author,
      String(why),
      Date.now(),
      message.text,
      message.room.slice(0, 1),
      JSON.stringify(before)
    );
    const [{ n }] = this.rows<{ n: number }>(
      "SELECT COUNT(*) AS n FROM report WHERE message=? AND done=0",
      message.id
    );
    if (n >= ENOUGH) {
      this.hide(message.id);
    }
    this.tell(socket, {
      t: "aviso",
      text: "Gracias. Lo va a revisar quien lleva el juego.",
    });
  }

  private hide(id: number) {
    const [found] = this.rows<{ thread: number }>(
      "UPDATE message SET hidden=1 WHERE id=? RETURNING thread",
      id
    );
    for (const socket of this.ctx.getWebSockets()) {
      this.tell(socket, {
        id,
        t: "borrado",
        ...(found?.thread && { thread: found.thread }),
      });
    }
  }

  /** What is waiting for a decision, the most reported first. */
  private reports() {
    return this.rows<Record<string, SqlStorageValue>>(
      `SELECT r.message, r.text, r.room, r.before, MIN(r.at) AS at, COUNT(*) AS n, GROUP_CONCAT(DISTINCT r.why) AS why,
         p.user, COALESCE(m.hidden,1) AS hidden, COALESCE(m.thread,0) AS thread,
         (SELECT COUNT(DISTINCT message) FROM report WHERE author=r.author AND done=2) AS record,
         (SELECT until FROM ban WHERE person=r.author AND until>?) AS until
       FROM report r LEFT JOIN person p ON p.id=r.author LEFT JOIN message m ON m.id=r.message
       WHERE r.done=0 GROUP BY r.message ORDER BY n DESC, at LIMIT 100`,
      Date.now()
    ).map((r) => ({ ...r, before: JSON.parse(String(r.before)) }));
  }

  /** "nada" shows it again, "borrar" removes it and "callar" also its author. */
  private settle(message: number, act: string, days: number) {
    const [found] = this.rows<{ author: string }>(
      "SELECT author FROM report WHERE message=? AND done=0",
      message
    );
    if (!(found && ["nada", "borrar", "callar"].includes(act))) {
      return;
    }
    if (act === "nada") {
      this.sql.exec("UPDATE message SET hidden=0 WHERE id=?", message);
    } else {
      this.hide(message);
    }
    if (act === "callar" && days > 0) {
      this.sql.exec(
        "INSERT INTO ban (person,until) VALUES (?1,?2) ON CONFLICT(person) DO UPDATE SET until=max(until,?2)",
        found.author,
        Date.now() + Math.min(days, 36_500) * DAY
      );
    }
    this.sql.exec(
      "UPDATE report SET done=? WHERE message=?",
      act === "nada" ? 1 : 2,
      message
    );
  }

  private forget(id: string) {
    for (const socket of this.ctx.getWebSockets(id)) {
      socket.close(1000, "Cuenta borrada");
    }
    this.sql.exec(
      "DELETE FROM message WHERE author=?1 OR room LIKE ?2 OR room LIKE ?3",
      id,
      `d:${id}:%`,
      `d:%:${id}`
    );
    this.sql.exec("DELETE FROM reaction WHERE person=?", id);
    this.sql.exec("DELETE FROM mention WHERE person=?", id);
    this.sql.exec("DELETE FROM follow WHERE person=?", id);
    this.tidy();
    this.sql.exec("DELETE FROM person WHERE id=?", id);
    this.sql.exec("DELETE FROM side WHERE person=?", id);
    this.sql.exec("DELETE FROM mute WHERE person=?1 OR other=?1", id);
    this.sql.exec("DELETE FROM seen WHERE person=?", id);
    this.sql.exec("DELETE FROM ban WHERE person=?", id);
    this.sql.exec("DELETE FROM report WHERE author=?1 OR reporter=?1", id);
  }
}
