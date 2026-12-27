import assert from "node:assert/strict";
import test from "node:test";
import { origin, site } from "./site.mjs";

const PASSWORD = "una clave bien larga";
const RENAMED = /Juana/;
const LEADER = {
  emblem: 0,
  faction: 2,
  first: "Ana",
  last: "Sosa",
  portrait: 0,
  skill: 1,
  story: "",
};

/** Somebody with a browser of their own. */
function browser(mf, name) {
  const jar = { cookie: "" };
  const ask = async (action, body = {}) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name, ...body }),
      headers: {
        "cf-connecting-ip": `10.0.0.${name.length}`,
        "content-type": "application/json",
        cookie: jar.cookie,
        origin,
      },
      credentials: "omit",
      method: "POST",
    });
    const cookie = res.headers.get("set-cookie");
    if (cookie && res.ok) {
      jar.cookie = cookie.split(";")[0];
    }
    return { data: await res.json(), status: res.status };
  };
  return { ask, jar, look: () => ask("mundo", { order: { op: "estado" } }) };
}

test("The world trusts a checked session until its owner leaves", async (t) => {
  const { db, mf } = await site(t);
  const ana = browser(mf, "ana_sosa");
  const { data } = await ana.ask("register", { password: PASSWORD });
  await ana.ask("caudillo", { caudillo: LEADER, caudilloRevision: 0 });
  const first = await ana.look();
  assert.equal(first.status, 200, first.data.error);

  // Without the accounts at hand, the known session goes on playing.
  await db.prepare("ALTER TABLE session RENAME TO ausente").run();
  const known = await ana.look();
  assert.equal(known.status, 200, known.data.error);
  assert.deepEqual(Object.keys(known.data), Object.keys(first.data));
  assert.equal(known.data.user, "ana_sosa");
  // Nobody else gets in through the same door.
  const thief = browser(mf, "ana_sosa");
  thief.jar.cookie = `${ana.jar.cookie.slice(0, -4)}AAAA`;
  assert.notEqual((await thief.look()).status, 200);
  const other = browser(mf, "otra_cuenta");
  other.jar.cookie = ana.jar.cookie;
  assert.notEqual((await other.look()).status, 200);
  await db.prepare("ALTER TABLE ausente RENAME TO session").run();
  assert.equal((await other.look()).status, 409);

  // A changed caudillo is seen at once.
  const changed = await ana.ask("caudillo", {
    caudillo: { ...LEADER, first: "Juana" },
    caudilloRevision: 1,
  });
  assert.equal(changed.status, 200, changed.data.error);
  await ana.look();
  const worlds = await mf.getDurableObjectNamespace("DOMINIOS_MUNDO");
  const copy = await worlds
    .get(worlds.idFromName("virreinato-1"))
    .fetch("https://mundo/respaldo", { body: "{}", method: "POST" });
  assert.match(await copy.text(), RENAMED);

  // Recovering the account throws out whoever was inside.
  const owner = browser(mf, "ana_sosa");
  const back = await owner.ask("recover", {
    code: data.recoveryCode,
    password: `${PASSWORD} nueva`,
  });
  assert.equal(back.status, 200, back.data.error);
  assert.equal((await ana.look()).status, 401);
  assert.equal((await owner.look()).status, 200);

  // And a closed session is closed, although its cookie was kept.
  const { cookie } = owner.jar;
  assert.equal((await owner.ask("logout")).status, 200);
  owner.jar.cookie = cookie;
  assert.equal((await owner.look()).status, 401);
});
