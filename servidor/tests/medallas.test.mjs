import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { origin, site } from "./site.mjs";

const TEXT = "hizo la interfaz y el arte de las obras";

async function town(t) {
  const { db, mf } = await site(t, { DOMINIOS_SUERTE: "calma" });
  const call = async (action, body, who, expected = 200) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name: who?.name ?? "nobody", ...body }),
      headers: {
        "cf-connecting-ip": randomBytes(4).join("."),
        "content-type": "application/json",
        cookie: who?.cookie ?? "",
        origin,
      },
      // Otherwise it tries again on its own when it is told who are you.
      credentials: "omit",
      method: "POST",
    });
    const data = await res.json();
    assert.equal(res.status, expected, `${action} ${data.error ?? ""}`);
    return { ...data, cookie: res.headers.get("set-cookie")?.split(";")[0] };
  };
  const join = async (name) => {
    const password = randomBytes(18).toString("hex");
    const { cookie } = await call("register", { name, password });
    return { cookie, name, password };
  };
  const seen = async (who) => (await call("session", {}, who)).medals;
  return { call, db, join, seen };
}

test("Only the team gives the medal, and everybody sees it", async (t) => {
  const { call, db, join, seen } = await town(t);
  const [rosa, juan, boss, chatty, carrier] = await Promise.all(
    ["Rosa", "Juan", "Jefe", "Vocero", "Lector"].map(join)
  );
  const put = (table, name) =>
    db
      .prepare(
        `INSERT INTO ${table} (user_id) SELECT id FROM "user" WHERE name=?`
      )
      .bind(name)
      .run();
  await Promise.all([
    put("staff", "Jefe"),
    put("admin", "Vocero"),
    put("cartero", "Lector"),
  ]);
  const give = (by, more, expected) =>
    call(
      "medalla",
      { act: "dar", merit: TEXT, who: "rosa", ...more },
      by,
      expected
    );

  // Neither themselves, nor the admins of the chat, nor who reads the notes.
  for (const who of [rosa, juan, chatty, carrier]) {
    await give(who, {}, 404);
  }
  await call("medalla", { act: "dar", who: "rosa" }, undefined, 401);
  assert.deepEqual(await seen(rosa), []);

  assert.equal((await give(boss)).medal, TEXT);
  const worn = [{ text: TEXT, user: "Rosa" }];
  for (const who of [rosa, juan, boss]) {
    assert.deepEqual(await seen(who), worn);
  }
  const page = await call("jugador", { who: "Rosa" }, boss);
  assert.equal(page.player.medal, TEXT);
  assert.equal(
    (await call("jugador", { who: "Juan" }, boss)).player.medal,
    null
  );

  // Again it only changes what it says, which is short and plain.
  assert.equal(
    (await give(boss, { merit: "  dos\n líneas " })).medal,
    "dos líneas"
  );
  assert.equal((await give(boss, { merit: "a".repeat(500) })).medal.length, 80);
  assert.equal((await give(boss, { merit: { a: 1 } })).medal, "");
  assert.deepEqual(await seen(juan), [{ text: "", user: "Rosa" }]);
  // Nobody has that name, and nobody gets it.
  assert.equal((await give(boss, { who: "Nadie" })).medal, null);
  assert.equal((await give(boss, { who: { a: 1 } })).medal, null);
  assert.equal((await seen(juan)).length, 1);

  assert.equal((await give(boss, { act: "quitar" })).medal, null);
  assert.deepEqual(await seen(rosa), []);
});

test("It leaves with the account", async (t) => {
  const { call, db, join, seen } = await town(t);
  const [rosa, juan] = await Promise.all(["Rosa", "Juan"].map(join));
  await db
    .prepare(
      `INSERT INTO medal (user_id,text,at) SELECT id,'',1 FROM "user" WHERE name='Rosa'`
    )
    .run();
  assert.equal((await seen(juan)).length, 1);
  await call("delete", { password: rosa.password }, rosa);
  assert.deepEqual(await seen(juan), []);
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM medal").first()).n,
    0
  );
});

test("Without the table everybody still gets in", async (t) => {
  const { db, join, seen } = await town(t);
  const rosa = await join("Rosa");
  await db.exec("DROP TABLE medal");
  assert.deepEqual(await seen(rosa), []);
});
