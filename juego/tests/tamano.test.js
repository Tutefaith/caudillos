import assert from "node:assert/strict";
import test from "node:test";
import { mostSize, rearrange, scaledQuery, size } from "../src/tamano.js";

test("A bigger interface only grows as far as its menu fits", () => {
  assert.deepEqual(mostSize(1366, 768), 130);
  assert.deepEqual(mostSize(1024, 768), 115);
  assert.deepEqual(mostSize(820, 1180), 130);
  assert.deepEqual(mostSize(390, 844), 120);
  assert.deepEqual(mostSize(360, 640), 110);
  // Whatever the screen, the size it was drawn at is always there.
  assert.deepEqual(mostSize(300, 200), 100);
});

test("The header makes room according to the size, and goes back", () => {
  assert.deepEqual(
    scaledQuery("(max-width: 1160px)", 1.3),
    "(max-width: 1508px)",
  );
  // The arrangement of the phone does not depend on it.
  assert.deepEqual(
    scaledQuery("(max-width: 860px)", 1.3),
    "(max-width: 860px)",
  );
  // A narrow phone, and not a low one.
  assert.deepEqual(
    scaledQuery("(max-width: 380px) and (max-height: 480px)", 1.2),
    "(max-width: 456px) and (max-height: 480px)",
  );
  const rule = (mediaText) => ({ media: { mediaText } });
  const all = [rule("(width <= 1160px)"), rule("(width <= 860px)"), {}];
  const locked = {
    get cssRules() {
      throw new Error("of another site");
    },
  };
  size.now = 1.3;
  rearrange([locked, { cssRules: all }]);
  assert.deepEqual(all[0].media.mediaText, "(width <= 1508px)");
  size.now = 0.7;
  rearrange();
  assert.deepEqual(all[0].media.mediaText, "(width <= 861px)");
  size.now = 1;
  rearrange();
  assert.deepEqual(
    all.map((r) => r.media?.mediaText),
    ["(width <= 1160px)", "(width <= 860px)", undefined],
  );
});
