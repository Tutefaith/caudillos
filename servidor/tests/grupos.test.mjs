import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import test from "node:test";
import { Miniflare } from "miniflare";
import { prepare } from "../src/charla.ts";
import { answered, heard, plaza, said, warned } from "./plaza.mjs";

const DAY = 86_400_000;
const groups = (m) => m.t === "grupos";
const names = (g) => g.people.map((p) => p.user);

/** Everything a page was sent until now that is not its own rooms again. */
async function got(seat, other = seat.user === "Rosa" ? "Beto" : "Rosa") {
  const all = new Set();
  seat.send({ t: "escuchar", who: other });
  const hello = await seat.next((m) => {
    if (m.t !== "hola") {
      all.add(m);
    }
    return m.t === "hola";
  });
  return { all: [...all], hello };
}
async function open(seat, name) {
  seat.send({ name, t: "crear" });
  const { room } = await seat.next((m) => m.t === "creado");
  return room;
}
async function bring(owner, seat, room) {
  owner.send({ room, t: "invitar", who: seat.user });
  await seat.next((m) => groups(m) && m.invites.some((i) => i.room === room));
  seat.send({ on: true, room, t: "contestar" });
  await owner.next(
    (m) =>
      groups(m) &&
      names(m.groups.find((g) => g.room === room)).includes(seat.user)
  );
}
/** Rosa has a group with Beto. Lauro, of their faction, is not in it. */
async function gang(t) {
  const site = await plaza(t);
  const [rosa, beto, lauro] = await Promise.all(
    ["Rosa", "Beto", "Lauro"].map((n) => site.enter(n))
  );
  const room = await open(rosa, "Los de siempre");
  await bring(rosa, beto, room);
  return { ...site, beto, lauro, room, rosa };
}
const say = async (seat, room, text, other = seat) => {
  seat.send({ room, t: "decir", text });
  return (await other.next(heard(text))).message.id;
};

test("Nobody is in a group without accepting, and who is in it talks", async (t) => {
  const { enter } = await plaza(t);
  const [rosa, beto] = await Promise.all(["Rosa", "Beto"].map((n) => enter(n)));
  assert.deepEqual([rosa.hello.groups, rosa.hello.invites], [[], []]);
  const room = await open(rosa, "  Los   de siempre  ");
  rosa.send({ room, t: "invitar", who: "beto" });
  const { groups: none, invites } = await beto.next(groups);
  assert.deepEqual(none, []);
  assert.deepEqual(invites, [
    { faction: 1, n: 1, name: "Los de siempre", room, user: "Rosa" },
  ]);
  const mine = await rosa.next((m) => groups(m) && m.groups[0]?.asked.length);
  assert.deepEqual(mine.groups[0].asked, ["Beto"]);

  // Invited is not yet inside.
  beto.send({ room, t: "decir", text: "¿Entré?" });
  await beto.next(warned("ya no está"));
  rosa.send({ room, t: "decir", text: "Antes de que llegues" });
  await rosa.next(heard("Antes de que llegues"));
  beto.send({ on: true, room, t: "contestar" });
  const inside = await beto.next(groups);
  // The same is said of each one as in the chat, and nothing else.
  assert.deepEqual(inside.groups, [
    {
      name: "Los de siempre",
      people: [
        { faction: 1, name: "Ana Rosa", owner: true, user: "Rosa" },
        { faction: 1, name: "Ana Beto", user: "Beto" },
      ],
      room,
    },
  ]);
  assert.deepEqual(inside.invites, []);
  const id = await say(beto, room, "Acá estoy", rosa);
  rosa.send({ id, kind: "mate", on: true, t: "reaccionar" });
  assert.equal((await beto.next((m) => m.t === "reaccion")).id, id);
  rosa.send({ t: "decir", text: "Bienvenido @Beto", thread: id });
  assert.deepEqual(
    (await beto.next(answered("Bienvenido @Beto"))).message.names,
    ["Beto"]
  );
  const { hello } = await got(beto);
  assert.deepEqual(
    hello.rooms.map((r) => r.room),
    ["mundo", "faccion", room]
  );
  assert.deepEqual(said(hello, room), ["Acá estoy"]);
  assert.equal(hello.mentions.length, 1);

  // Saying no leaves it as it was, and it cannot be insisted upon at once.
  const caro = await enter("Caro");
  rosa.send({ room, t: "invitar", who: "Caro" });
  await caro.next(groups);
  caro.send({ on: false, room, t: "contestar" });
  assert.deepEqual((await caro.next(groups)).groups, []);
  caro.send({ on: true, room, t: "contestar" });
  await caro.next(warned("invitación ya no está"));
  rosa.send({ room, t: "invitar", who: "Caro" });
  await rosa.next(warned("hace poco"));
});

test("From outside a group cannot be seen, read nor touched", async (t) => {
  const { beto, enter, lauro, room, rosa } = await gang(t);
  await got(lauro);
  const id = await say(rosa, room, "El plan, @Lauro y @Beto", beto);
  rosa.send({ t: "decir", text: "Sigue el plan", thread: id });
  const { message } = await beto.next(answered("Sigue el plan"));
  beto.send({ id, kind: "risa", on: true, t: "reaccionar" });
  await rosa.next((m) => m.t === "reaccion");
  rosa.send({ name: "Otro nombre", room, t: "renombrar" });
  await beto.next((m) => groups(m) && m.groups[0].name === "Otro nombre");
  // Nor when they are taken out of where they never were.
  rosa.send({ room, t: "sacar", who: "Lauro" });
  await got(rosa);
  const quiet = await got(lauro);
  assert.deepEqual(quiet.all, [], "nothing arrives");
  assert.ok(!JSON.stringify(quiet.hello).includes("plan"));
  assert.ok(!JSON.stringify(quiet.hello).includes(room));

  for (const [order, answer] of [
    [{ room, t: "decir", text: "Los leo" }, "grupo ya no está"],
    [{ t: "decir", text: "Los leo", thread: id }, "mensaje ya no está"],
    [{ id, t: "abrir" }, "mensaje ya no está"],
    [{ id: message.id, t: "abrir" }, "mensaje ya no está"],
    [{ id, t: "denunciar", why: "spam" }, "mensaje ya no está"],
    [{ room, t: "denunciar", why: "spam" }, "grupo ya no está"],
    [{ id, room, t: "visto" }, "grupo ya no está"],
    [{ on: true, room, t: "contestar" }, "invitación ya no está"],
    [{ room, t: "salir" }, "grupo ya no está"],
    [{ room, t: "cerrar" }, "grupo ya no está"],
    [{ room, t: "sacar", who: "Beto" }, "grupo ya no está"],
    [{ room, t: "invitar", who: "Lauro" }, "grupo ya no está"],
  ]) {
    lauro.send(order);
    const heardBack = await lauro.next(() => true);
    assert.equal(heardBack.t, "aviso", JSON.stringify(order));
    assert.ok(heardBack.text.includes(answer), JSON.stringify(order));
  }
  const late = await enter("Lauro");
  late.send({ id, kind: "bien", on: true, t: "reaccionar" });
  assert.equal((await late.next((m) => m.t === "reaccion")).on, false);
  await late.next(warned("mensaje ya no está"));
  late.send({ room, t: "nombres", text: "be" });
  // The same room written another way is not another room.
  rosa.send({ room: room.replace(":", ":00"), t: "decir", text: "Con ceros" });
  assert.equal((await beto.next(heard("Con ceros"))).message.room, room);
  assert.deepEqual((await got(late)).all, []);
  // Mentions only reach who is inside.
  assert.deepEqual((await got(lauro)).hello.mentions, []);
  assert.equal((await got(beto)).hello.mentions.length, 1);

  // Inside, only who leads it changes it.
  for (const order of [
    { room, t: "cerrar" },
    { name: "Mío", room, t: "renombrar" },
    { room, t: "sacar", who: "Rosa" },
    { room, t: "invitar", who: "Lauro" },
  ]) {
    beto.send(order);
    await beto.next(warned("solo lo puede hacer"));
  }
});

test("Whoever arrives reads only from then on", async (t) => {
  const { beto, lauro, room, rosa } = await gang(t);
  const old = await say(rosa, room, "Lo de antes", beto);
  beto.send({ t: "decir", text: "Respuesta de antes", thread: old });
  await rosa.next(answered("Respuesta de antes"));
  await bring(rosa, lauro, room);
  await got(lauro);
  // What goes on in what was there before is not for them either.
  beto.send({ t: "decir", text: "Respuesta nueva @Lauro", thread: old });
  const { message } = await rosa.next(answered("Respuesta nueva @Lauro"));
  assert.equal(message.names, undefined);
  beto.send({ id: old, kind: "amor", on: true, t: "reaccionar" });
  await rosa.next((m) => m.t === "reaccion");
  const { all, hello } = await got(lauro);
  assert.deepEqual(all, []);
  assert.deepEqual(said(hello, room), []);
  assert.deepEqual([hello.mentions, hello.threads], [[], []]);
  for (const id of [old, message.id]) {
    for (const order of [
      { id, t: "abrir" },
      { t: "decir", text: "¿Qué era?", thread: id },
      { id, t: "denunciar", why: "otro" },
    ]) {
      lauro.send(order);
      await lauro.next(warned("ya no está"));
    }
  }
  await say(rosa, room, "Lo de ahora", lauro);
  assert.deepEqual(said((await got(lauro)).hello, room), ["Lo de ahora"]);
  assert.deepEqual(said((await got(beto)).hello, room), [
    "Lo de antes",
    "Lo de ahora",
  ]);

  // Leaving and coming back starts again.
  lauro.send({ room, t: "salir" });
  await lauro.next((m) => groups(m) && !m.groups.length);
  await say(rosa, room, "Sin Lauro", beto);
  assert.deepEqual((await got(lauro)).all, []);
});

test("Who leaves or is taken out stops hearing at once, in every tab", async (t) => {
  const { beto, enter, lauro, room, rosa } = await gang(t);
  await bring(rosa, lauro, room);
  const other = await enter("Lauro");
  assert.ok(said(other.hello, room));
  const id = await say(rosa, room, "Con @Lauro adentro", lauro);
  lauro.send({ t: "decir", text: "Acá", thread: id });
  await rosa.next(answered("Acá"));
  await got(other);
  rosa.send({ room, t: "sacar", who: "Lauro" });
  for (const tab of [lauro, other]) {
    assert.deepEqual((await tab.next(groups)).groups, []);
  }
  assert.deepEqual(names((await beto.next(groups)).groups[0]), [
    "Rosa",
    "Beto",
  ]);
  await say(rosa, room, "Ya sin Lauro", beto);
  rosa.send({ t: "decir", text: "Tampoco en el hilo", thread: id });
  await beto.next(answered("Tampoco en el hilo"));
  for (const tab of [lauro, other]) {
    const { all, hello } = await got(tab);
    assert.deepEqual(all, []);
    assert.equal(hello.rooms.length, 2);
    assert.deepEqual([hello.mentions, hello.threads], [[], []]);
    tab.send({ room, t: "decir", text: "¿Sigo?" });
    await tab.next(warned("ya no está"));
  }

  // Who leads it leaves: it passes to who has been there the longest.
  const caro = await enter("Caro");
  await bring(rosa, caro, room);
  rosa.send({ room, t: "invitar", who: "Dora" });
  await rosa.next(warned("todavía no entró"));
  const dora = await enter("Dora");
  rosa.send({ room, t: "invitar", who: "Dora" });
  assert.equal((await dora.next(groups)).invites.length, 1);
  rosa.send({ room, t: "salir" });
  assert.deepEqual((await dora.next(groups)).invites, [], "nobody invites");
  const left = await beto.next((m) => groups(m) && m.groups[0].asked);
  assert.deepEqual(names(left.groups[0]), ["Beto", "Caro"]);
  assert.ok(left.groups[0].people[0].owner);
  await say(caro, room, "Seguimos", beto);

  // Closed, it is gone for all with what was said.
  beto.send({ room, t: "cerrar" });
  for (const seat of [beto, caro]) {
    await seat.next((m) => groups(m) && !m.groups.length);
    seat.send({ id, t: "abrir" });
    await seat.next(warned("mensaje ya no está"));
  }
});

test("An invitation goes only where a letter would", async (t) => {
  const { enter } = await plaza(t);
  const [rosa, beto, lauro] = await Promise.all([
    enter("Rosa", 1),
    enter("Beto", 1),
    enter("Lauro", 3),
  ]);
  const room = await open(rosa, "Los de siempre");
  const invite = (seat) => rosa.send({ room, t: "invitar", who: seat.user });
  const choose = async (seat, letters) => {
    seat.send({ letters, t: "ajustar" });
    await seat.next((m) => m.t === "ajustes");
  };
  await choose(beto, "nadie");
  invite(beto);
  await rosa.next(warned("prefiere no recibir"));
  await choose(beto, "aliados");
  await choose(lauro, "aliados");
  invite(lauro);
  await rosa.next(warned("solo recibe mensajes privados de sus aliados"));
  // Somebody they wrote to is an ally, also from another faction.
  await say(lauro, "@Rosa", "Hola", rosa);
  invite(lauro);
  assert.equal((await lauro.next(groups)).invites[0].faction, 1);

  // Muted: it is not told, and it waits in case they are heard again.
  beto.send({ t: "silenciar", who: "Rosa" });
  await beto.next((m) => m.t === "hola");
  invite(beto);
  const { groups: mine } = await rosa.next(
    (m) => groups(m) && m.groups[0]?.asked.length === 2
  );
  assert.deepEqual(mine[0].asked.sort(), ["Beto", "Lauro"]);
  beto.send({ on: true, room, t: "contestar" });
  await beto.next(warned("invitación ya no está"));
  beto.send({ t: "silenciar", who: "Lauro" });
  assert.deepEqual((await beto.next((m) => m.t === "hola")).invites, []);
  beto.send({ t: "escuchar", who: "Rosa" });
  assert.equal((await beto.next((m) => m.t === "hola")).invites.length, 1);

  // Inside, who is muted is not heard, as in the rest of the chat.
  beto.send({ on: true, room, t: "contestar" });
  await beto.next((m) => groups(m) && m.groups.length);
  lauro.send({ on: true, room, t: "contestar" });
  await lauro.next((m) => groups(m) && m.groups.length);
  await say(lauro, room, "¿Me escuchan?", rosa);
  const { all, hello } = await got(beto);
  assert.ok(!all.some((m) => m.t === "mensaje"));
  assert.deepEqual(said(hello, room), []);
});

test("Groups and invitations have a limit", async (t) => {
  const now = Date.now();
  const id = (n) => `id-peon${n}`;
  const rows = (table, list) =>
    `INSERT INTO ${table} VALUES ${list.map((r) => `(${r.map((v) => (typeof v === "string" ? `'${v}'` : v)).join()})`).join()};`;
  const some = (n, make) => Array.from({ length: n }, (_, i) => make(i));
  const folder = await kept(
    t,
    tables() +
      rows(
        "person (id,user,name,faction,teams)",
        some(60, (n) => [id(n), `Peon${n}`, `Ana ${n}`, 1, 1])
      ) +
      rows("team", [
        // The first is full with who was invited, and the second is not theirs.
        ...some(3, (n) => [n + 1, `Grupo ${n}`, id(n), id(n), n + 1, 0]),
        ...some(10, (n) => [n + 11, `Otro ${n}`, id(3), id(3), n + 11, 0]),
      ]) +
      rows("member", [
        ...some(18, (n) => [1, id(n === 0 ? 0 : n + 20), 0, now]),
        [2, id(1), 0, now],
        [3, id(2), 0, now],
        ...some(10, (n) => [n + 11, id(3), 0, now + n]),
      ]) +
      rows("invite", [
        [1, id(50), id(0), now - 2 * DAY, 1],
        // All but one of a day, half of them of groups that are gone.
        ...some(19, (n) => [n < 9 ? 900 + n : 3, id(n + 20), id(2), now, 0]),
        [3, id(51), id(2), now - 2 * DAY, 0],
        ...some(9, (n) => [n + 11, id(4), id(3), now, 1]),
      ])
  );
  const { enter } = await plaza(t, { durableObjectsPersist: folder });
  const [full, one, busy, many, asked] = await Promise.all(
    some(5, (n) => enter(`Peon${n}`))
  );
  const invite = (seat, team, n) =>
    seat.send({ room: `g:${team}`, t: "invitar", who: `Peon${n}` });
  // Twenty with who has not answered yet.
  invite(full, 1, 50);
  await full.next(warned("ya tiene la invitación"));
  invite(full, 1, 21);
  await full.next(warned("ya está en el grupo"));
  invite(full, 1, 52);
  await full.next((m) => groups(m) && m.groups[0].asked.length === 2);
  invite(full, 1, 53);
  await full.next(warned("hasta 20, contando a los invitados"));
  full.send({ room: "g:1", t: "sacar", who: "Peon50" });
  await full.next((m) => groups(m) && m.groups[0].asked.length === 1);
  invite(full, 1, 53);
  await full.next((m) => groups(m) && m.groups[0].asked.length === 2);

  // Twenty a day, whatever became of them.
  invite(busy, 3, 51);
  await busy.next((m) => groups(m) && m.groups[0].asked.length === 1);
  invite(busy, 3, 54);
  await busy.next(warned("muchas invitaciones"));

  // Ten waiting for the same person.
  invite(one, 2, 4);
  const { invites } = await asked.next(groups);
  assert.equal(invites.length, 10);
  invite(full, 1, 4);
  await full.next(warned("hasta 20"));
  invite(many, 20, 4);
  await many.next(warned("sin contestar"));

  // Ten groups each, made or joined.
  many.send({ name: "Uno más", t: "crear" });
  await many.next(warned("hasta 10 grupos"));
  invite(one, 2, 3);
  await many.next((m) => groups(m) && m.invites.length);
  many.send({ on: true, room: "g:2", t: "contestar" });
  await many.next(warned("hasta 10 grupos"));
  many.send({ room: "g:11", t: "salir" });
  await many.next((m) => groups(m) && m.groups.length === 9);
  many.send({ on: true, room: "g:2", t: "contestar" });
  await many.next((m) => groups(m) && m.groups.length === 10);

  const last = await enter("Peon5");
  for (const name of ["", " \u202e ", "...", 7]) {
    last.send({ name, t: "crear" });
    await last.next(warned("Ponele un nombre"));
  }
  last.send({ name: "ñ".repeat(80), t: "crear" });
  const { groups: made } = await last.next(groups);
  assert.equal(made[0].name, "ñ".repeat(30));
  // And not all at once.
  for (let n = 0; n < 10; n++) {
    last.send({ name: `Nombre ${n}`, room: made[0].room, t: "renombrar" });
  }
  await last.next(warned("muy rápido"));
});

test("Messages and names of groups can be reported", async (t) => {
  const { ask, beto, enter, lauro, room, rosa } = await gang(t);
  await say(rosa, room, "Lo de antes", beto);
  const id = await say(rosa, room, "Un insulto", beto);
  beto.send({ id, t: "denunciar", why: "insultos" });
  await beto.next(warned("Gracias"));
  // Who was only invited can report the name, which is what they were shown.
  rosa.send({ name: "Nombre feo", room, t: "renombrar" });
  rosa.send({ room, t: "invitar", who: "Lauro" });
  await lauro.next(groups);
  lauro.send({ room, t: "denunciar", why: "insultos" });
  await lauro.next(warned("Gracias"));
  rosa.send({ room, t: "denunciar", why: "spam" });
  const { reports } = await ask("denuncias");
  assert.deepEqual(
    reports.map((r) => [r.room, r.place, r.text, r.user, r.hidden]),
    [
      ["g", "Los de siempre", "Un insulto", "Rosa", 0],
      ["g", "Nombre feo", "Nombre feo", "Rosa", 0],
    ]
  );
  assert.equal(reports[0].before.at(-1).text, "Lo de antes");
  const [message, name] = reports.map((r) => r.message);
  await ask("resolver", { act: "borrar", days: 0, message });
  await beto.next((m) => m.t === "borrado" && m.id === id);

  // Its name is covered until it gets another, and its author may be silenced.
  await ask("resolver", { act: "callar", days: 1, message: name });
  for (const seat of [rosa, beto]) {
    await seat.next(
      (m) => groups(m) && m.groups[0]?.name === "Grupo sin nombre"
    );
  }
  const covered = await lauro.next(groups);
  assert.equal(covered.invites[0].name, "Grupo sin nombre");
  for (const order of [
    { name: "Otro", room, t: "renombrar" },
    { name: "Otro", t: "crear" },
    { room, t: "invitar", who: "Beto" },
    { room, t: "decir", text: "¿Y ahora?" },
  ]) {
    rosa.send(order);
    await rosa.next(warned("No podés escribir por 24 h"));
  }
  assert.deepEqual((await ask("denuncias")).reports, []);

  // Three people cover it at once, and the staff can bring it back.
  const [caro, dora] = [await enter("Caro"), await enter("Dora")];
  const own = await open(caro, "Nombre dudoso");
  for (const seat of [beto, lauro, dora]) {
    caro.send({ room: own, t: "invitar", who: seat.user });
    await seat.next((m) => groups(m) && m.invites.some((i) => i.room === own));
    seat.send({ room: own, t: "denunciar", why: "otro" });
    await seat.next(warned("Gracias"));
  }
  const first = (m) => m.groups?.[0]?.name;
  await caro.next((m) => first(m) === "Grupo sin nombre");
  const [report] = (await ask("denuncias")).reports;
  assert.deepEqual([report.n, report.hidden], [3, 1]);
  await ask("resolver", { act: "nada", message: report.message });
  await caro.next((m) => first(m) === "Nombre dudoso");
});

test("A deleted account leaves nothing in its groups", async (t) => {
  const { ask, beto, enter, lauro, room, rosa } = await gang(t);
  await say(rosa, room, "De Rosa", beto);
  await say(beto, room, "De Beto", rosa);
  rosa.send({ room, t: "invitar", who: "Lauro" });
  await lauro.next(groups);
  const alone = await open(rosa, "Solo mío");
  await ask("olvidar", { id: rosa.id });
  assert.deepEqual((await lauro.next(groups)).invites, []);
  const { hello } = await got(beto, "Lauro");
  assert.deepEqual(said(hello, room), ["De Beto"]);
  assert.deepEqual(names(hello.groups[0]), ["Beto"]);
  assert.ok(hello.groups[0].people[0].owner);

  // The same person again would be somebody new.
  const back = await enter("Rosa");
  assert.deepEqual(back.hello.groups, []);
  for (const old of [room, alone]) {
    back.send({ room: old, t: "decir", text: "¿Estoy?" });
    await back.next(warned("ya no está"));
  }
  // Without anybody, neither the group nor what was said there.
  await ask("olvidar", { id: beto.id });
  const now = Date.now() - DAY;
  const { days } = await ask("cuenta", { now });
  assert.deepEqual(
    days.filter((d) => d.kind === "g"),
    []
  );
});

test("Every night the old goes, and the groups stay", async (t) => {
  const { ask, beto, lauro, room, rosa } = await gang(t);
  await say(rosa, room, "Hace mucho", beto);
  rosa.send({ room, t: "invitar", who: "Lauro" });
  await lauro.next(groups);
  await ask("limpiar", { now: Date.now() + 29 * DAY });
  assert.deepEqual(said((await got(beto)).hello, room), ["Hace mucho"]);
  assert.equal((await got(lauro)).hello.invites.length, 1);
  await ask("limpiar", { now: Date.now() + 31 * DAY });
  assert.deepEqual(said((await got(beto)).hello, room), []);
  assert.deepEqual((await got(lauro)).hello.invites, []);
  await say(beto, room, "Seguimos", rosa);
});

test("A group is the same in every world", async (t) => {
  const { enter } = await plaza(t);
  const [rosa, beto] = [await enter("Rosa", 1), await enter("Beto", 1)];
  const room = await open(rosa, "Los de siempre");
  await bring(rosa, beto, room);
  const there = await enter("Beto", 4, "doble");
  assert.deepEqual(
    there.hello.groups[0].people.map((p) => p.faction),
    [1, 4]
  );
  await say(rosa, room, "¿Se oye allá?", there);
  await say(there, room, "Se oye", rosa);
});

// The tables of before groups, as they are in production.
const BEFORE = `
CREATE TABLE person (id TEXT PRIMARY KEY, user TEXT NOT NULL COLLATE NOCASE, name TEXT NOT NULL, faction INTEGER NOT NULL, world INTEGER NOT NULL DEFAULT 1, mentions INTEGER NOT NULL DEFAULT 1, letters TEXT NOT NULL DEFAULT 'todos', brought INTEGER NOT NULL DEFAULT 0);
CREATE TABLE message (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, author TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, thread INTEGER NOT NULL DEFAULT 0, names TEXT NOT NULL DEFAULT '');
CREATE TABLE mute (person TEXT NOT NULL, other TEXT NOT NULL, PRIMARY KEY (person, other));
CREATE TABLE seen (person TEXT NOT NULL, room TEXT NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (person, room));
CREATE TABLE report (message INTEGER NOT NULL, reporter TEXT NOT NULL, author TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, text TEXT NOT NULL, room TEXT NOT NULL, before TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (message, reporter));
INSERT INTO person (id,user,name,faction,letters) VALUES ('id-rosa','Rosa','Ana Rosa',1,'aliados'), ('id-beto','Beto','Ana Beto',1,'todos');
INSERT INTO message (room,author,text,at) VALUES ('mundo','id-rosa','Del mundo',${Date.now()}), ('f:1','id-beto','De la facción',${Date.now()}), ('d:id-beto:id-rosa','id-beto','En privado',${Date.now()});
INSERT INTO seen VALUES ('id-rosa','mundo',1);
INSERT INTO report VALUES (1,'id-beto','id-rosa','spam',1,'Del mundo','m','[]',0);`;

/** A chat with these rows from before, in a folder. */
async function kept(t, sql) {
  const folder = await mkdtemp(`${tmpdir()}/grupos-`);
  t.after(() => rm(folder, { force: true, recursive: true }));
  const old = new Miniflare({
    compatibilityDate: "2025-09-02",
    durableObjects: {
      DOMINIOS_CHARLA: { className: "Charla", useSQLite: true },
    },
    durableObjectsPersist: folder,
    modules: true,
    script: `export class Charla {
      constructor(ctx) { this.sql = ctx.storage.sql; }
      async fetch(request) { this.sql.exec(await request.text()); return new Response("ok"); }
    }
    export default { fetch: () => new Response() }`,
  });
  const rooms = await old.getDurableObjectNamespace("DOMINIOS_CHARLA");
  const made = await rooms
    .get(rooms.idFromName("virreinato-1"))
    .fetch("https://charla/", { body: sql, method: "POST" });
  assert.equal(await made.text(), "ok");
  await old.dispose();
  return folder;
}
/** The tables of now, as the chat makes them. */
function tables() {
  let all = "";
  prepare({
    exec(query) {
      all += query.startsWith("PRAGMA") ? "" : `${query};`;
      return { toArray: () => [] };
    },
  });
  return all;
}

test("The chat that was already there opens with all it had", async (t) => {
  const folder = await kept(t, BEFORE);
  const { ask, enter } = await plaza(t, { durableObjectsPersist: folder });
  const [rosa, beto] = [await enter("Rosa"), await enter("Beto")];
  assert.deepEqual(
    rosa.hello.rooms.map((r) => [r.room, r.seen, r.messages[0].text]),
    [
      ["mundo", 1, "Del mundo"],
      ["faccion", 0, "De la facción"],
      ["@Beto", 0, "En privado"],
    ]
  );
  assert.equal(rosa.hello.settings.letters, "aliados");
  const { reports } = await ask("denuncias");
  assert.deepEqual([reports[0].text, reports[0].place], ["Del mundo", ""]);
  const room = await open(rosa, "Los de siempre");
  await bring(rosa, beto, room);
  await say(beto, room, "Llegué", rosa);
});

test("A call reaches who has not come back since before calls existed", async (t) => {
  const folder = await kept(t, BEFORE);
  const { crown, enter } = await plaza(t, { durableObjectsPersist: folder });
  await crown("Rosa");
  const rosa = await enter("Rosa", 1, "", { admin: true });
  assert.deepEqual(rosa.hello.mentions, []);
  const id = await say(rosa, "mundo", "Hola @todos");
  const beto = await enter("Beto");
  assert.deepEqual(
    beto.hello.mentions.map((m) => m.id),
    [id]
  );
});
