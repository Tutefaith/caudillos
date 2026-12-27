import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { listen, origin, site } from "./site.mjs";

test("Players talk, choose whom to hear and the staff keeps order", async (t) => {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, who, expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": who?.name ?? "nobody",
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin,
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const door = (who, from = origin) =>
    mf.dispatchFetch(`${origin}/api/dominios/charla`, {
      headers: {
        "cf-connecting-ip": who?.name ?? "nobody",
        cookie: who?.cookie ?? "",
        origin: from,
        upgrade: "websocket",
      },
      credentials: "omit",
    });
  const enter = async (who) => {
    const seat = listen(await door(who));
    const hello = await seat.next((m) => m.t === "hola");
    return { ...seat, hello };
  };
  const join = async (name, faction) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const who = { cookie, name, password };
    const caudillo = {
      emblem: 1,
      faction,
      first: "Ana",
      last: name,
      portrait: 1,
      skill: 1,
      story: "",
    };
    await call("caudillo", { caudillo, caudilloRevision: 0 }, who);
    return who;
  };
  const heard = (text) => (m) => m.t === "mensaje" && m.message.text === text;
  const said = (hello, room) =>
    hello.rooms.find((r) => r.room === room)?.messages.map((m) => m.text);

  assert.equal((await door(undefined)).status, 401);
  const people = await Promise.all([
    join("Rosario", 1),
    join("Benicio", 1),
    join("Lautaro", 3),
    join("Clemente", 3),
    join("Gobierno", 0),
  ]);
  const [rosario, benicio, lautaro, clemente, owner] = people;
  assert.equal((await door(rosario, "https://otro.example")).status, 403);
  const [ro, be, la] = await Promise.all(
    [rosario, benicio, lautaro].map(enter)
  );
  assert.deepEqual(
    ro.hello.rooms.map((r) => r.room),
    ["mundo", "faccion"]
  );

  // The world hears everything, a faction only its own.
  ro.send({ t: "decir", room: "mundo", text: "  Buen \n día\u202e " });
  const { message } = await la.next(heard("Buen día"));
  assert.equal(message.user, "Rosario");
  assert.equal(message.mine, false);
  assert.equal((await ro.next(heard("Buen día"))).message.mine, true);
  ro.send({ t: "decir", room: "faccion", text: "Ataquemos de noche" });
  await be.next(heard("Ataquemos de noche"));

  // Letters reach both ends and nobody else.
  ro.send({ t: "decir", room: "@lautaro", text: "¿Hacemos las paces?" });
  const letter = await la.next(heard("¿Hacemos las paces?"));
  assert.equal(letter.message.room, "@Rosario");
  assert.equal(letter.other.user, "Rosario");
  assert.equal(
    (await ro.next(heard("¿Hacemos las paces?"))).message.room,
    "@Lautaro"
  );
  ro.send({ t: "decir", room: "@Nadie", text: "¿Hola?" });
  await ro.next((m) => m.t === "aviso" && m.text.includes("todavía no entró"));

  // What was said is there for whoever arrives later, except other rooms.
  const cl = await enter(clemente);
  assert.deepEqual(said(cl.hello, "mundo"), ["Buen día"]);
  assert.deepEqual(said(cl.hello, "faccion"), []);
  assert.equal(cl.hello.rooms.length, 2);
  cl.send({ t: "denunciar", id: letter.message.id, why: "otro" });
  await cl.next((m) => m.t === "aviso" && m.text.includes("ya no está"));

  // Too fast, and the same again.
  be.send({ t: "decir", room: "mundo", text: "Vendo caballos" });
  be.send({ t: "decir", room: "mundo", text: "Vendo caballos" });
  await be.next((m) => m.t === "aviso" && m.text === "Ya dijiste eso.");
  for (let n = 0; n < 6; n++) {
    be.send({ t: "decir", room: "mundo", text: `Oferta ${n}` });
  }
  await be.next((m) => m.t === "aviso" && m.text.includes("muy rápido"));
  be.send({ t: "decir", room: "mundo", text: "x".repeat(900) });
  await be.next((m) => m.t === "aviso");

  // Not hearing somebody hides also the past.
  la.send({ t: "silenciar", who: "benicio" });
  const calm = await la.next((m) => m.t === "hola");
  assert.deepEqual(calm.muted, ["Benicio"]);
  assert.deepEqual(said(calm, "mundo"), ["Buen día"]);
  la.send({ t: "escuchar", who: "Benicio" });
  const again = await la.next((m) => m.t === "hola");
  assert.ok(said(again, "mundo").includes("Vendo caballos"));

  // Three different people hide a message at once.
  const offer = again.rooms[0].messages.find((m) => m.text === "Oferta 1");
  for (const seat of [ro, la, la, cl]) {
    seat.send({ t: "denunciar", id: offer.id, why: "spam" });
  }
  await be.next((m) => m.t === "borrado" && m.id === offer.id);

  // Only the staff sees the reports and decides.
  await call("denuncias", {}, rosario, 404);
  await call("resolver", { message: offer.id, act: "nada" }, rosario, 404);
  await db
    .prepare(
      `INSERT INTO staff SELECT id FROM "user" WHERE username='gobierno'`
    )
    .run();
  const { reports } = await call("denuncias", {}, owner);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].n, 3);
  assert.equal(reports[0].user, "Benicio");
  assert.equal(reports[0].hidden, 1);
  assert.equal(reports[0].before.at(-1).text, "Oferta 0");
  const left = await call(
    "resolver",
    { act: "callar", days: 1, message: offer.id },
    owner
  );
  assert.deepEqual(left.reports, []);
  be.send({ t: "decir", room: "mundo", text: "¿Me escuchan?" });
  await be.next((m) => m.t === "aviso" && m.text.includes("24 h"));

  // Whoever leaves takes their words along.
  await call("delete", { password: rosario.password }, rosario);
  la.send({ t: "escuchar", who: "Benicio" });
  const after = await la.next((m) => m.t === "hola");
  assert.ok(!said(after, "mundo").includes("Buen día"));
  assert.equal(after.rooms.length, 2);

  // Every night leaves out what is more than thirty days old.
  const rooms = await mf.getDurableObjectNamespace("DOMINIOS_CHARLA");
  const room = rooms.get(rooms.idFromName("virreinato-1"));
  const night = async (days) => {
    const now = Date.now() + days * 86_400_000;
    await room.fetch("https://charla/limpiar", {
      body: JSON.stringify({ now }),
      method: "POST",
    });
    la.send({ t: "escuchar", who: "Benicio" });
    return said(await la.next((m) => m.t === "hola"), "mundo").length;
  };
  assert.ok((await night(29)) > 0);
  assert.equal(await night(31), 0);
});
