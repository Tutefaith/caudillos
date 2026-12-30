import { expect, test } from "bun:test";
import { mostSize, rearrange, scaledQuery, size } from "../src/tamano.js";

test("A bigger interface only grows as far as its menu fits", () => {
  expect(mostSize(1366, 768)).toBe(130);
  expect(mostSize(1024, 768)).toBe(115);
  expect(mostSize(820, 1180)).toBe(130);
  expect(mostSize(390, 844)).toBe(120);
  expect(mostSize(360, 640)).toBe(110);
  // Whatever the screen, the size it was drawn at is always there.
  expect(mostSize(300, 200)).toBe(100);
});

test("The header makes room according to the size, and goes back", () => {
  expect(scaledQuery("(max-width: 1160px)", 1.3)).toBe("(max-width: 1508px)");
  // The arrangement of the phone does not depend on it.
  expect(scaledQuery("(max-width: 860px)", 1.3)).toBe("(max-width: 860px)");
  // A narrow phone, and not a low one.
  expect(scaledQuery("(max-width: 380px) and (max-height: 480px)", 1.2)).toBe(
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
  expect(all[0].media.mediaText).toBe("(width <= 1508px)");
  size.now = 0.7;
  rearrange();
  expect(all[0].media.mediaText).toBe("(width <= 861px)");
  size.now = 1;
  rearrange();
  expect(all.map((r) => r.media?.mediaText)).toEqual([
    "(width <= 1160px)",
    "(width <= 860px)",
    undefined,
  ]);
});
