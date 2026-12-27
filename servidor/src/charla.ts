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

// Where players talk: the whole world, each faction and pairs of people. The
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

const SCHEMA = `
CREATE TABLE IF NOT EXISTS person (id TEXT PRIMARY KEY, user TEXT NOT NULL COLLATE NOCASE, name TEXT NOT NULL, faction INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS person_user ON person (user);
CREATE TABLE IF NOT EXISTS message (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS message_room ON message (room, id);
CREATE INDEX IF NOT EXISTS message_author ON message (author, at);
CREATE TABLE IF NOT EXISTS mute (person TEXT NOT NULL, other TEXT NOT NULL, PRIMARY KEY (person, other));
CREATE TABLE IF NOT EXISTS seen (person TEXT NOT NULL, room TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (person, room));
CREATE TABLE IF NOT EXISTS ban (person TEXT PRIMARY KEY, until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS report (message INTEGER NOT NULL, reporter TEXT NOT NULL, author TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, text TEXT NOT NULL, room TEXT NOT NULL, before TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (message, reporter));
`;

export interface Guest {
  caudillo: { faction: number; first: string; last: string };
  id: string;
  user: string;
}
interface Person {
  faction: number;
  id: string;
  name: string;
  user: string;
}
interface Message {
  at: number;
  author: string;
  faction: number;
  hidden: number;
  id: number;
  name: string;
  room: string;
  text: string;
  user: string;
}
interface Told {
  id?: unknown;
  room?: unknown;
  t?: unknown;
  text?: unknown;
  who?: unknown;
  why?: unknown;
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
const inside = (room: string, person: Person) =>
  room === "mundo" ||
  room === `f:${person.faction}` ||
  (room.startsWith("d:") && room.slice(2).split(":").includes(person.id));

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

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sql.exec(SCHEMA);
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

  /** What was said does not stay forever. Runs every night. */
  private sweep(now: number) {
    this.sql.exec("DELETE FROM message WHERE at<?", now - KEEP);
    this.sql.exec("DELETE FROM report WHERE done=1 AND at<?", now - KEEP);
  }

  private rows<T>(query: string, ...values: SqlStorageValue[]) {
    return this.sql.exec(query, ...values).toArray() as unknown as T[];
  }

  // Coming and going ----------------------------------------------------------

  private enter(request: Request) {
    const { caudillo, id, user }: Guest = JSON.parse(
      decodeURIComponent(request.headers.get("x-seat") ?? "null")
    );
    const name = clean(`${caudillo.first} ${caudillo.last}`);
    this.sql.exec(
      "INSERT INTO person (id,user,name,faction) VALUES (?1,?2,?3,?4) ON CONFLICT(id) DO UPDATE SET user=?2, name=?3, faction=?4",
      id,
      user,
      name,
      caudillo.faction
    );
    for (const old of this.ctx.getWebSockets(id).slice(TABS - 1)) {
      old.close(1000, "Otra pestaña");
    }
    const sockets = new WebSocketPair();
    this.ctx.acceptWebSocket(sockets[1], [id]);
    const person: Person = { faction: caudillo.faction, id, name, user };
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
    const person = socket.deserializeAttachment() as Person;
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

  private hear(socket: WebSocket, person: Person, told: Told) {
    switch (told.t) {
      case "decir":
        return this.say(person, told);
      case "visto":
        return this.mark(person, told);
      case "silenciar":
      case "escuchar": {
        const other =
          this.find(told.who) ?? refuse("No encontramos a esa persona.");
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
          this.welcome(tab, person);
        }
        return;
      }
      case "denunciar":
        return this.report(socket, person, told);
      default:
    }
  }

  private find(user: unknown) {
    return typeof user === "string"
      ? this.rows<Person>("SELECT * FROM person WHERE user=?", user)[0]
      : undefined;
  }

  // Talking -------------------------------------------------------------------

  /** The name of a room as this person sees it, and the other way around. */
  private roomOf(person: Person, room: unknown) {
    if (room === "mundo") {
      return room;
    }
    if (room === "faccion") {
      return `f:${person.faction}`;
    }
    const other =
      typeof room === "string" && room.startsWith("@")
        ? this.find(room.slice(1))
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
      return room === "mundo" ? room : "faccion";
    }
    const other = this.otherIn(person, room);
    return other ? `@${other.user}` : null;
  }
  private otherIn(person: Person, room: string) {
    const id = room
      .slice(2)
      .split(":")
      .find((k) => k !== person.id);
    return this.rows<Person>("SELECT * FROM person WHERE id=?", id ?? "")[0];
  }

  private say(person: Person, { room, text }: Told) {
    const now = Date.now();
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
    const line = clean(text);
    if (!line) {
      return;
    }
    const where = this.roomOf(person, room);
    const [{ burst, total }] = this.rows<{ burst: number; total: number }>(
      "SELECT COALESCE(SUM(at>?2),0) AS burst, COUNT(*) AS total FROM message WHERE author=?1 AND at>?3",
      person.id,
      now - 10_000,
      now - MINUTE
    );
    if (burst >= 5 || total >= 15) {
      refuse("Vas muy rápido. Esperá unos segundos.");
    }
    const [last] = this.rows<{ at: number; room: string; text: string }>(
      "SELECT room,text,at FROM message WHERE author=? ORDER BY id DESC LIMIT 1",
      person.id
    );
    if (
      last?.text === line &&
      last.room === where &&
      now - last.at < MINUTE / 2
    ) {
      refuse("Ya dijiste eso.");
    }
    const [{ id }] = this.rows<{ id: number }>(
      "INSERT INTO message (room,author,text,at) VALUES (?,?,?,?) RETURNING id",
      where,
      person.id,
      line,
      now
    );
    this.spread({
      ...person,
      at: now,
      author: person.id,
      hidden: 0,
      id,
      room: where,
      text: line,
    });
  }

  private spread(message: Message) {
    const deaf = new Set(
      this.rows<{ person: string }>(
        "SELECT person FROM mute WHERE other=?",
        message.author
      ).map((r) => r.person)
    );
    const sockets = message.room.startsWith("d:")
      ? message.room
          .slice(2)
          .split(":")
          .flatMap((id) => this.ctx.getWebSockets(id))
      : this.ctx.getWebSockets();
    for (const socket of sockets) {
      const person = socket.deserializeAttachment() as Person;
      if (inside(message.room, person) && !deaf.has(person.id)) {
        this.tell(socket, {
          t: "mensaje",
          message: this.show(person, message),
          ...(message.room.startsWith("d:") && {
            other: this.card(this.otherIn(person, message.room)),
          }),
        });
      }
    }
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
    };
  }

  private welcome(socket: WebSocket, person: Person) {
    const past = (room: string) =>
      this.rows<Message>(
        `SELECT m.*, p.user, p.name, p.faction FROM message m JOIN person p ON p.id=m.author
         WHERE m.room=?1 AND m.hidden=0 AND m.author NOT IN (SELECT other FROM mute WHERE person=?2)
         ORDER BY m.id DESC LIMIT ${HISTORY}`,
        room,
        person.id
      )
        .reverse()
        .map((m) => this.show(person, m));
    const seen = new Map(
      this.rows<{ last: number; room: string }>(
        "SELECT room,last FROM seen WHERE person=?",
        person.id
      ).map((r) => [r.room, r.last])
    );
    const open = (room: string) => ({
      messages: past(room),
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
      muted: this.rows<{ user: string }>(
        "SELECT p.user FROM mute m JOIN person p ON p.id=m.other WHERE m.person=? ORDER BY p.user",
        person.id
      ).map((r) => r.user),
      rooms: [open("mundo"), open(`f:${person.faction}`), ...letters],
      user: person.user,
    });
  }

  private mark(person: Person, { id, room }: Told) {
    if (Number.isSafeInteger(id) && (id as number) > 0) {
      this.sql.exec(
        "INSERT INTO seen (person,room,last) VALUES (?1,?2,?3) ON CONFLICT(person,room) DO UPDATE SET last=max(last,?3)",
        person.id,
        this.roomOf(person, room),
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
    const before = this.rows<{ text: string; user: string }>(
      "SELECT p.user, m.text FROM message m JOIN person p ON p.id=m.author WHERE m.room=? AND m.id<? ORDER BY m.id DESC LIMIT 5",
      message.room,
      message.id
    ).reverse();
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
    this.sql.exec("UPDATE message SET hidden=1 WHERE id=?", id);
    for (const socket of this.ctx.getWebSockets()) {
      this.tell(socket, { t: "borrado", id });
    }
  }

  /** What is waiting for a decision, the most reported first. */
  private reports() {
    return this.rows<Record<string, SqlStorageValue>>(
      `SELECT r.message, r.text, r.room, r.before, MIN(r.at) AS at, COUNT(*) AS n, GROUP_CONCAT(DISTINCT r.why) AS why,
         p.user, COALESCE(m.hidden,1) AS hidden,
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
    this.sql.exec("DELETE FROM person WHERE id=?", id);
    this.sql.exec("DELETE FROM mute WHERE person=?1 OR other=?1", id);
    this.sql.exec("DELETE FROM seen WHERE person=?", id);
    this.sql.exec("DELETE FROM ban WHERE person=?", id);
    this.sql.exec("DELETE FROM report WHERE author=?1 OR reporter=?1", id);
  }
}
