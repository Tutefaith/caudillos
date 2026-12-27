import assert from "node:assert/strict";
import test from "node:test";
import { origin, site } from "./site.mjs";

test("Eight characters are enough for a password", async (t) => {
  const { mf } = await site(t);
  const call = async (action, password) => {
    const res = await mf.dispatchFetch(`${origin}/api/dominios/${action}`, {
      body: JSON.stringify({ name: "Breve", password }),
      headers: { "content-type": "application/json", origin },
      method: "POST",
    });
    return res.status;
  };
  assert.equal(await call("register", "Papel_1"), 400);
  assert.equal(await call("register", "       1"), 400);
  assert.equal(await call("register", "Papel_12"), 200);
  assert.equal(await call("login", "Papel_12"), 200);
  assert.equal(await call("login", "Papel_13"), 403);
});
