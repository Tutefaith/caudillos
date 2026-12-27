import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { origin, site } from "./site.mjs";

const PHONE = "Mozilla/5.0 (Linux; Android 14) Mobile";
const DAY = 86_400_000;
const dayOf = (time) => new Date(time - DAY / 8).toISOString().slice(0, 10);

test("The old addresses lead to the new ones", async (t) => {
  const { mf } = await site(t);
  const goes = async (from) => {
    const res = await mf.dispatchFetch(from, { redirect: "manual" });
    return [res.status, res.headers.get("location")];
  };
  assert.deepEqual(await goes(`${origin}/dominios?sala=ABCDE`), [
    301,
    `${origin}/?sala=ABCDE`,
  ]);
  assert.deepEqual(await goes(`${origin}/dominios/panel`), [
    301,
    `${origin}/panel`,
  ]);
  assert.deepEqual(await goes("http://caudillos.xyz/?sala=ABCDE"), [
    301,
    `${origin}/?sala=ABCDE`,
  ]);
  assert.deepEqual(await goes("https://www.caudillos.xyz/panel"), [
    301,
    `${origin}/panel`,
  ]);
});

test("Only the owner sees the numbers of the game", async (t) => {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, who, expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin,
        "user-agent": who?.agent ?? "Mozilla/5.0 (X11; Linux)",
      },
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name, agent) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    const who = { agent, cookie, name, password };
    await call(
      "caudillo",
      {
        caudillo: {
          emblem: 1,
          faction: 2,
          first: "Ana",
          last: "Paz",
          portrait: 1,
          skill: 1,
          story: "",
        },
        caudilloRevision: 0,
      },
      who
    );
    return who;
  };
  // Visits are written after the answer.
  const until = async (query, want) => {
    for (let n = 0; n < 50; n++) {
      const row = await db.prepare(query).first();
      if (want(row)) {
        return row;
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
    assert.fail(query);
  };

  await call("session", {});
  await until("SELECT n FROM tally WHERE what='puerta'", (r) => r?.n === 1);
  // The game that opens from the landing is still the same visit.
  await call("session", { from: "portada", seen: true });
  await until("SELECT n FROM arrival WHERE link='portada'", (r) => r?.n === 1);
  await until("SELECT n FROM tally WHERE what='puerta'", (r) => r?.n === 1);
  await db.exec("DELETE FROM arrival");

  const owner = await join("owner");
  const guest = await join("guest", PHONE);
  await call("metricas", {}, undefined, 401);
  await call("metricas", {}, guest, 404);
  await call("respaldo", {}, undefined, 401);
  await call("respaldo", {}, guest, 404);
  await db.exec(
    `INSERT INTO staff (user_id) SELECT id FROM "user" WHERE username='owner'`
  );
  assert.equal((await call("session", {}, guest)).staff, undefined);
  assert.equal((await call("session", {}, owner)).staff, true);

  // Looking is not playing, and asking twice in a minute is one minute.
  const order = (who, o) => call("mundo", { order: o }, who);
  await order(guest, { op: "estado" });
  await order(guest, { op: "estado" });
  await order(guest, { name: "Los Sauces", op: "fundacion", province: 5 });
  const seen = await until(
    `SELECT v.* FROM visit v JOIN "user" u ON u.id=v.user_id WHERE u.name='guest'`,
    (r) => r?.orders === 1
  );
  assert.deepEqual([seen.minutes, seen.mobile], [1, 1]);
  // A gap of two minutes inside a battle counts as two; an hour, as a new visit.
  for (const [gap, minutes] of [
    [2 * 60_000, 3],
    [3_600_000, 4],
  ]) {
    await db.exec(
      `UPDATE visit SET last=last-${gap} WHERE user_id='${seen.user_id}'`
    );
    await order(guest, { op: "estado" });
    await until(
      `SELECT minutes FROM visit WHERE user_id='${seen.user_id}'`,
      (r) => r.minutes === minutes
    );
  }

  const good = {
    cap: 60,
    fps: 59.5,
    low: 48,
    ping: 90,
    scene: "batalla",
    seconds: 200,
    work: 4.2,
  };
  await call(
    "pulso",
    {
      pulse: {
        errors: ["TypeError: x\n is not a function", "", 7],
        gpu: "Mali G57",
        scenes: [good, { ...good, fps: 22 }],
      },
    },
    guest
  );
  await call(
    "pulso",
    {
      pulse: {
        errors: "no",
        scenes: [
          { ...good, fps: "60" },
          { ...good, scene: "otra" },
        ],
      },
    },
    guest
  );
  await call("pulso", {}, guest);
  await call("pulso", {}, undefined, 401);

  // Somebody who arrived ten days ago and came back the next day.
  const born = Date.now() - 10 * DAY;
  await db
    .prepare(`UPDATE "user" SET "createdAt"=? WHERE name='guest'`)
    .bind(new Date(born).toISOString())
    .run();
  const insert = db.prepare(
    "INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile) VALUES (?,?,1,1,5,1,0)"
  );
  await insert.bind(dayOf(born), seen.user_id).run();
  const before = await call("metricas", {}, owner);
  assert.deepEqual(before.back[0], { back: 0, n: 1 });
  await insert.bind(dayOf(born + DAY), seen.user_id).run();

  const m = await call("metricas", {}, owner);
  const copy = await call("respaldo", {}, owner);
  assert.equal(copy.tables.town.filter((r) => r.owner).length, m.world.towns);
  assert.ok(copy.tables.player.length && copy.at > 0);

  // Every night the same copy stays in the database, for a week.
  for (let n = 1; n <= 8; n++) {
    await db
      .prepare("INSERT INTO backup (day,part,data) VALUES (?,0,'{}')")
      .bind(`2020-01-0${n}`)
      .run();
  }
  const worker = await mf.getWorker();
  await worker.scheduled({ cron: "17 7 * * *" });
  await until("SELECT COUNT(*) AS n FROM backup", (r) => r?.n === 7);
  const kept = await db
    .prepare("SELECT data FROM backup ORDER BY day DESC, part")
    .first();
  assert.deepEqual(JSON.parse(kept.data).tables.town, copy.tables.town);
  assert.deepEqual(m.back, [
    { back: 1, n: 1 },
    { back: 1, n: 1 },
  ]);
  const { accounts, day, leaders, month, online, week } = m.people;
  assert.deepEqual(
    { accounts, day, leaders, month, online, week },
    { accounts: 2, day: 2, leaders: 2, month: 2, online: 2, week: 2 }
  );
  assert.equal(m.people.today, 1);
  assert.equal(m.days.length, 3);
  assert.deepEqual(
    [m.days.at(-1).active, m.days.at(-1).fresh, m.days.at(-1).played],
    [2, 1, 1]
  );
  assert.deepEqual([m.world.rulers, m.world.towns], [1, 1]);
  assert.deepEqual(m.world.factions, [{ faction: 2, n: 1 }]);
  assert.ok(m.tallies.some((r) => r.what === "orden:fundacion" && r.n === 1));
  const [speed] = m.speed;
  assert.equal(m.speed.length, 1);
  assert.deepEqual([speed.name, speed.n, speed.slow], ["batalla:1", 2, 1]);
  assert.equal(m.machines[0].name, "Mali G57");
  assert.deepEqual(
    m.errors.map((e) => e.text),
    ["TypeError: x is not a function"]
  );
  assert.equal(m.latest[0].user_id, undefined);

  // Leaving takes the visits along.
  await call("delete", { password: guest.password }, guest);
  assert.equal(
    (
      await db
        .prepare("SELECT COUNT(*) AS n FROM visit WHERE user_id=?")
        .bind(seen.user_id)
        .first()
    ).n,
    0
  );

  // An account deleted while the world was away leaves its towns that night.
  const late = await join("late");
  await order(late, { name: "Tarde", op: "fundacion", province: 5 });
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const rulers = async () => {
    const res = await worlds
      .get(worlds.idFromName("virreinato-2"))
      .fetch("https://mundo/caudillos", { body: "{}", method: "POST" });
    return (await res.json()).ids.length;
  };
  assert.equal(await rulers(), 1);
  await worker.scheduled({ cron: "17 7 * * *" });
  await new Promise((resolve) => setTimeout(resolve, 500));
  assert.equal(await rulers(), 1);
  await db.prepare(`DELETE FROM "user" WHERE username='late'`).run();
  await worker.scheduled({ cron: "17 7 * * *" });
  for (let n = 0; n < 50 && (await rulers()); n++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(await rulers(), 0);
});

test("Each link says who came, who joined and who stays", async (t) => {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, cookie = "", expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", cookie, origin },
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  // Counting happens after the answer.
  const until = async (query, n) => {
    let seen;
    for (let k = 0; k < 50 && seen !== n; k++) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      seen = (await db.prepare(query).first()).n;
    }
    assert.equal(seen, n, query);
  };
  const password = randomBytes(18).toString("hex");
  const join = async (name, from) => {
    const { cookie } = await call("register", { from, name, password });
    return { cookie, name };
  };
  const total = "SELECT COALESCE(SUM(n),0) AS n FROM arrival";

  const owner = await join("owner");
  await db.exec(
    `INSERT INTO staff (user_id) SELECT id FROM "user" WHERE username='owner'`
  );
  const origins = async () =>
    (await call("metricas", { name: "owner" }, owner.cookie)).origins;
  assert.deepEqual(await origins(), []);

  for (const from of ["x-video", "x-video", "reddit", "x-video"]) {
    await call("session", { from });
  }
  await until(total, 4);
  // What is not a label counts as a visit and nothing else.
  for (const from of ["<b>", "X", "", 7, null, { a: 1 }, "a".repeat(31)]) {
    await call("session", { from });
  }
  await until("SELECT n FROM tally WHERE what='puerta'", 11);
  await until(total, 4);
  // Who is already in does not arrive.
  await call("session", { from: "x-video" }, owner.cookie);

  const stays = await join("stays", "x-video");
  await join("leaves", "x-video");
  await join("invents", "nunca-visto");
  await until("SELECT COUNT(*) AS n FROM origin", 2);

  const id = async (name) =>
    (
      await db
        .prepare(`SELECT id FROM "user" WHERE username=?`)
        .bind(name)
        .first()
    ).id;
  const born = Date.now() - 9 * DAY;
  await db.exec(`UPDATE arrival SET day='${dayOf(born)}' WHERE link='reddit'`);
  for (const name of ["stays", "leaves"]) {
    await db
      .prepare(`UPDATE "user" SET "createdAt"=? WHERE username=?`)
      .bind(new Date(born).toISOString(), name)
      .run();
  }
  const visit = db.prepare(
    "INSERT INTO visit (day,user_id,first,last,minutes,orders,mobile) VALUES (?,?,1,1,5,1,0)"
  );
  // Six days later is still the first week.
  await visit.bind(dayOf(born + 6 * DAY), await id("leaves")).run();
  await visit.bind(dayOf(born + 7 * DAY), await id("stays")).run();
  assert.deepEqual(await origins(), [
    { came: 3, due: 2, joined: 2, link: "x-video", stayed: 1 },
    { came: 1, due: 0, joined: 0, link: "reddit", stayed: 0 },
    { came: 0, due: 0, joined: 2, link: "", stayed: 0 },
  ]);

  // The label leaves with the account.
  await call("delete", { name: "stays", password }, stays.cookie);
  await until("SELECT COUNT(*) AS n FROM origin", 1);

  // Nobody can fill the panel with invented links.
  await db.exec(
    "WITH RECURSIVE k(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM k WHERE n<200) INSERT INTO arrival SELECT '2026-01-01','lleno-'||n,1 FROM k"
  );
  await call("session", { from: "otro-mas" });
  await call("session", { from: "reddit" });
  await until("SELECT SUM(n) AS n FROM arrival WHERE link='reddit'", 2);
  await until("SELECT COUNT(*) AS n FROM arrival WHERE link='otro-mas'", 0);
});
