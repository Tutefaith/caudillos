import { test } from "node:test";
import assert from "node:assert/strict";
import { piece } from "../src/cesped.js";
import { FLAT } from "../src/luz.js";

const kept = { x: 0, z: 0, ex: 13.5, ey: 13.5 },
  eye = (x, z, zoom = 1) => ({ x, z, ex: 10 / zoom, ey: 10 / zoom });

test("El suelo pintado sirve mientras la cámara no se sale de él", () => {
  assert.equal(piece(null, eye(0, 0)), null);
  const [x, y, w, h] = piece(kept, eye(0, 0));
  assert(Math.abs(x + w / 2 - 0.5) < 1e-9 && Math.abs(y + h / 2 - 0.5) < 1e-9);
  assert(piece(kept, eye(3.4, 0)));
  assert.equal(piece(kept, eye(3.6, 0)), null);
  assert(piece(kept, eye(0, -3.4 / FLAT)));
  assert.equal(piece(kept, eye(0, 3.6 / FLAT)), null);
});
test("Hacia el sur se ve lo de más abajo, y un zoom grande se vuelve a pintar", () => {
  assert(piece(kept, eye(0, 2))[1] < piece(kept, eye(0, 0))[1]);
  assert(piece(kept, eye(2, 0))[0] > piece(kept, eye(0, 0))[0]);
  assert(piece(kept, eye(0, 0, 1.2)));
  assert.equal(piece(kept, eye(0, 0, 1.6)), null);
  assert.equal(piece(kept, eye(0, 0, 0.6)), null);
});
