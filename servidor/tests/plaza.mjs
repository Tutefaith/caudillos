import { chatRoom } from "../src/charla.ts";
import { listen, site } from "./site.mjs";

/** The chat alone, with a way in for whoever the site would let through. */
export async function plaza(t, more = {}) {
  const { db, mf } = await site(t, {}, 150, undefined, more);
  const rooms = await mf.getDurableObjectNamespace("DOMINIOS_CHARLA");
  const room = rooms.get(rooms.idFromName(chatRoom));
  /** What the rest of the site asks it. */
  const ask = async (action, body = {}) => {
    const res = await room.fetch(`https://charla/${action}`, {
      body: JSON.stringify(body),
      method: "POST",
    });
    return await res.json();
  };
  const enter = async (user, faction = 1, at = "", more = {}) => {
    const id = `id-${user.toLowerCase()}`;
    const seat = listen(
      await room.fetch("https://charla/", {
        headers: {
          upgrade: "websocket",
          "x-seat": encodeURIComponent(
            JSON.stringify({
              at,
              born: Date.now() - 30 * 86_400_000,
              settled: true,
              ...more,
              caudillo: { faction, first: "Ana", last: user },
              id,
              user,
            })
          ),
        },
      })
    );
    const hello = await seat.next((m) => m.t === "hola");
    return { ...seat, hello, id, user };
  };
  /** Makes somebody an admin where only the server can write it. */
  const crown = async (user) => {
    const id = `id-${user.toLowerCase()}`;
    await db
      .prepare(
        `INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt",username) VALUES (?1,?2,?1,0,'2026','2026',?3)`
      )
      .bind(id, user, user.toLowerCase())
      .run();
    await db.prepare("INSERT INTO admin (user_id) VALUES (?)").bind(id).run();
  };
  return { ask, crown, db, enter };
}

export const heard = (text) => (m) =>
  m.t === "mensaje" && m.message.text === text;
export const answered = (text) => (m) =>
  m.t === "respuesta" && m.message.text === text;
export const warned = (text) => (m) => m.t === "aviso" && m.text.includes(text);
export const said = (hello, room) =>
  hello.rooms.find((r) => r.room === room)?.messages.map((m) => m.text);
