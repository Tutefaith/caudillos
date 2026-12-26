import { test } from "node:test";
import assert from "node:assert/strict";
import { Talk } from "../src/charla.js";

const message = (id, room, extra = {}) => ({
  id,
  room,
  user: "Benicio",
  name: "Benicio Paz",
  faction: 1,
  text: "Texto " + id,
  at: id,
  mine: false,
  ...extra,
});
function start(t) {
  const lines = [],
    warnings = [];
  const talk = new Talk({
    change() {},
    warn: (...w) => warnings.push(w),
    socket() {
      const s = {
        readyState: 1,
        sent: [],
        send: (m) => s.sent.push(m === "p" ? m : JSON.parse(m)),
        close() {},
        hear: (m) => s.onmessage({ data: JSON.stringify(m) }),
      };
      lines.push(s);
      return s;
    },
  });
  t.after(() => talk.close());
  talk.open("ws://prueba");
  return { talk, lines, warnings };
}
const hello = (rooms, muted = []) => ({ t: "hola", user: "Ana", muted, rooms });

test("La charla cuenta lo que falta leer y lo marca", (t) => {
  const { talk, lines } = start(t);
  const [line] = lines;
  assert.equal(talk.say("mundo", "Hola"), false, "todavía no entró");
  line.hear(
    hello([
      { room: "mundo", messages: [message(1, "mundo")], seen: 0 },
      { room: "faccion", messages: [message(2, "faccion")], seen: 1 },
    ]),
  );
  assert.equal(talk.unread("mundo"), 0, "lo anterior a llegar no es novedad");
  assert.equal(talk.unread("faccion"), 1);
  talk.read("mundo");
  assert.deepEqual(line.sent.at(-1), { t: "visto", room: "mundo", id: 1 });
  line.hear({ t: "mensaje", message: message(3, "mundo") });
  line.hear({ t: "mensaje", message: message(3, "mundo") });
  assert.equal(talk.unread("mundo"), 1, "el mismo mensaje no llega dos veces");
  assert.equal(talk.waiting, 1, "el mundo no suma afuera");
  const other = { user: "Benicio", name: "Benicio Paz", faction: 1 };
  line.hear({ t: "mensaje", message: message(4, "@Benicio"), other });
  assert.equal(talk.waiting, 2);
  line.hear({ t: "borrado", id: 4 });
  assert.equal(talk.waiting, 1);
});

test("Lo que el servidor rechaza vuelve, y la línea se rehace", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  const { talk, lines, warnings } = start(t);
  const rooms = [{ room: "mundo", messages: [], seen: 0 }];
  lines[0].hear(hello(rooms));
  assert.ok(talk.say("mundo", "Muy rápido"));
  lines[0].hear({ t: "aviso", text: "Esperá." });
  assert.deepEqual(warnings, [
    ["Esperá.", { room: "mundo", text: "Muy rápido" }],
  ]);
  const letter = talk.write({ user: "Lautaro", name: "Lautaro", faction: 3 });
  lines[0].onclose({ reason: "" });
  assert.equal(talk.on, false);
  t.mock.timers.tick(1400);
  assert.equal(lines.length, 2);
  lines[1].hear(hello(rooms));
  assert.ok(talk.rooms.has(letter), "la carta sin empezar sigue ahí");
  // A line that stops answering is replaced too.
  t.mock.timers.tick(50_000);
  assert.equal(lines[1].sent.at(-1), "p");
  t.mock.timers.tick(50_000);
  t.mock.timers.tick(1400);
  assert.equal(lines.length, 3);
  // Another tab took the place: wait until somebody looks at this one.
  lines[2].onclose({ reason: "Otra pestaña" });
  t.mock.timers.tick(60_000);
  assert.equal(lines.length, 3);
  talk.wake();
  assert.equal(lines.length, 4);
});
