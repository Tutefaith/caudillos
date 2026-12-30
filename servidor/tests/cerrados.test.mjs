import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { prepare } from "../src/charla.ts";
import { heard, plaza, said } from "./plaza.mjs";

const ASKS = /^\s*(PRAGMA|SELECT)/;
const letters = ({ hello }) =>
  hello.rooms.filter((r) => r.room.startsWith("@")).map((r) => r.room);
const shutIn = ({ hello }, room) =>
  hello.rooms.find((r) => r.room === room)?.shut;
const closed = (room) => (m) => m.t === "cerrado" && m.room === room;
/** One says something to another, and both hear it. */
async function write(from, to, text) {
  from.send({ room: `@${to.user}`, t: "decir", text });
  const [{ message }] = await Promise.all(
    [from, to].map((seat) => seat.next(heard(text)))
  );
  return message.id;
}
/** Whatever they were told up to now, without waiting for what never comes. */
async function quiet(seat, other) {
  const text = `Eco ${Math.random()}`;
  const news = [];
  other.send({ room: "mundo", t: "decir", text });
  await seat.next((m) => {
    news.push(m.t);
    return heard(text)(m);
  });
  return news;
}

test("A closed letter hides only for who closed it, on every screen", async (t) => {
  const { enter } = await plaza(t);
  const ana = await enter("Ana");
  const phone = await enter("Ana");
  const beto = await enter("Beto", 3);
  const last = await write(ana, beto, "¿Vendés cueros?");
  ana.send({ id: last, room: "@Beto", t: "guardar" });
  for (const screen of [ana, phone]) {
    const { id } = await screen.next(closed("@Beto"));
    assert.equal(id, last);
  }
  // The other end hears nothing, now or later, and still has it as it was.
  assert(!(await quiet(beto, ana)).includes("cerrado"));
  const again = await enter("Beto", 3);
  assert.equal(shutIn(again, "@Ana"), undefined);
  assert.deepEqual(said(again.hello, "@Ana"), ["¿Vendés cueros?"]);
  assert(!JSON.stringify(again.hello.rooms).includes("shut"));

  // Coming back it is still closed, and nothing of it was lost.
  const back = await enter("Ana");
  assert.equal(shutIn(back, "@Beto"), last);
  assert.deepEqual(said(back.hello, "@Beto"), ["¿Vendés cueros?"]);

  // With the next message it is in sight by itself.
  const next = await write(beto, back, "Sí, tengo 200");
  const third = await enter("Ana");
  assert(shutIn(third, "@Beto") < next);
  assert.equal(said(third.hello, "@Beto").length, 2);

  // And who closed it can open it before that.
  third.send({ id: next, room: "@Beto", t: "guardar" });
  assert.equal((await third.next(closed("@Beto"))).id, next);
  third.send({ id: 0, room: "@Beto", t: "guardar" });
  assert.equal((await third.next(closed("@Beto"))).id, 0);
  assert.equal(shutIn(await enter("Ana"), "@Beto"), undefined);
});

test("Only letters are closed, and never what was not said yet", async (t) => {
  const { enter } = await plaza(t);
  const ana = await enter("Ana");
  const beto = await enter("Beto");
  const last = await write(ana, beto, "Buenas");
  for (const id of [undefined, -1, 1.5, "9", null]) {
    ana.send({ id, room: "@Beto", t: "guardar" });
  }
  for (const room of ["mundo", "faccion"]) {
    ana.send({ id: last, room, t: "guardar" });
  }
  assert(!(await quiet(ana, beto)).includes("cerrado"));
  // From a page that lies, the next message is seen all the same.
  ana.send({ id: 1e12, room: "@Beto", t: "guardar" });
  const { id } = await ana.next(closed("@Beto"));
  assert(id < last + 5);
  const next = await write(beto, ana, "¿Estás?");
  assert(next > id);
  assert(shutIn(await enter("Ana"), "@Beto") < next);
});

test("Letters come with the newest first and those closed at the end", async (t) => {
  const { ask, enter } = await plaza(t);
  const ana = await enter("Ana");
  const others = [];
  for (const user of ["Beto", "Ciro", "Dora"]) {
    const seat = await enter(user);
    others.push(seat);
    await write(seat, ana, `Soy ${user}`);
  }
  const [beto, ciro, dora] = others;
  assert.deepEqual(letters(await enter("Ana")), ["@Dora", "@Ciro", "@Beto"]);
  await write(beto, ana, "Vuelvo a escribir");
  const seat = await enter("Ana");
  assert.deepEqual(letters(seat), ["@Beto", "@Dora", "@Ciro"]);
  const { id } = seat.hello.rooms.find((r) => r.room === "@Beto").messages[1];
  seat.send({ id, room: "@Beto", t: "guardar" });
  await seat.next(closed("@Beto"));
  assert.deepEqual(letters(await enter("Ana")), ["@Dora", "@Ciro", "@Beto"]);

  // What somebody muted says later does not bring it back.
  seat.send({ t: "silenciar", who: "Beto" });
  await seat.next((m) => m.t === "hola");
  beto.send({ room: "@Ana", t: "decir", text: "¿Me leés?" });
  await beto.next(heard("¿Me leés?"));
  seat.send({ t: "escuchar", who: "Ciro" });
  assert(
    !letters({ hello: await seat.next((m) => m.t === "hola") }).includes(
      "@Beto"
    )
  );

  // An account that goes takes with it what it closed, and what others closed
  // of their letters with it.
  ciro.send({ id: 1e12, room: "@Ana", t: "guardar" });
  await ciro.next(closed("@Ana"));
  await ask("olvidar", { id: "id-ana" });
  await enter("Ana");
  const found = await enter("Ciro");
  assert.deepEqual(letters(found), []);
  await write(await enter("Ana"), found, "Soy otra vez Ana");
  assert.equal(shutIn(await enter("Ciro"), "@Ana"), undefined);
  assert.equal(letters(await enter("Dora")).length, 0);
  dora.close();
});

test("What people had chosen and read before stays as it was", async (t) => {
  const db = new DatabaseSync(":memory:");
  const sql = {
    exec(query, ...values) {
      if (!ASKS.test(query)) {
        db.exec(query);
        return { toArray: () => [] };
      }
      return { toArray: () => db.prepare(query).all(...values) };
    },
  };
  prepare(sql);
  const tables = () =>
    db.prepare("SELECT name, sql FROM sqlite_master ORDER BY name").all();
  const before = tables();
  db.exec(
    "INSERT INTO seen VALUES ('ana','mundo',7),('ana','d:ana:beto',5),('ana','menciones',3); INSERT INTO person (id,user,name,faction,letters,mentions,world) VALUES ('ana','Ana','Ana Paz',1,'aliados',0,1)"
  );
  prepare(sql);
  assert.deepEqual(tables(), before);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM seen").get().n, 3);

  // And in the rooms themselves: choices and what was read, after closing one.
  const { enter } = await plaza(t);
  const ana = await enter("Ana");
  const beto = await enter("Beto");
  const last = await write(beto, ana, "Hola");
  ana.send({ letters: "aliados", mentions: false, t: "ajustar" });
  await ana.next((m) => m.t === "ajustes");
  ana.send({ id: last, room: "mundo", t: "visto" });
  ana.send({ id: last, room: "@Beto", t: "guardar" });
  await ana.next(closed("@Beto"));
  const { hello } = await enter("Ana");
  assert.equal(hello.settings.letters, "aliados");
  assert.equal(hello.settings.mentions, false);
  const read = (room) => hello.rooms.find((r) => r.room === room).seen;
  assert.equal(read("mundo"), last);
  assert.equal(read("@Beto"), last, "closing it is also having read it");
  assert.equal(hello.mentionsSeen, 0);
});

test("Every night, what was closed goes with the last message", async (t) => {
  const { ask, enter } = await plaza(t);
  const ana = await enter("Ana");
  const beto = await enter("Beto");
  const last = await write(ana, beto, "Hasta luego");
  ana.send({ id: last, room: "@Beto", t: "guardar" });
  await ana.next(closed("@Beto"));
  await ask("limpiar", { now: Date.now() });
  assert.equal(shutIn(await enter("Ana"), "@Beto"), last);
  await ask("limpiar", { now: Date.now() + 31 * 86_400_000 });
  assert.deepEqual(letters(await enter("Ana")), []);
  await write(beto, ana, "Volví");
  assert.equal(shutIn(await enter("Ana"), "@Beto"), undefined);
});
