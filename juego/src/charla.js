// Talking with other players: the whole world, your faction and letters to one
// person. The server decides who hears what; here it is only kept and shown.

const HISTORY = 80,
  PING = 50_000;

/** The rooms, the messages and the connection. Knows nothing about the page. */
export class Talk {
  constructor({ change, warn, socket = (url) => new WebSocket(url) }) {
    this.change = change;
    this.warn = warn;
    this.make = socket;
    this.reset();
  }
  reset() {
    this.rooms = new Map();
    this.muted = [];
    this.on = false;
    this.wanted = false;
    this.tries = 0;
    this.sent = null;
  }
  open(url) {
    this.url = url;
    this.wanted = true;
    if (!this.socket) this.connect();
  }
  close() {
    this.wanted = false;
    this.on = false;
    clearTimeout(this.timer);
    clearInterval(this.beat);
    const socket = this.socket;
    this.socket = null;
    socket?.close(1000);
  }
  connect() {
    clearTimeout(this.timer);
    const socket = (this.socket = this.make(this.url));
    let heard = true;
    clearInterval(this.beat);
    this.beat = setInterval(() => {
      // Nothing came back since the last one: the line is dead.
      if (!heard) return this.lost(socket);
      heard = false;
      if (socket.readyState === 1) socket.send("p");
    }, PING);
    socket.onmessage = (e) => {
      if (socket !== this.socket) return;
      heard = true;
      if (e.data !== "p") this.receive(JSON.parse(e.data));
    };
    socket.onclose = (e) => this.lost(socket, e?.reason);
  }
  lost(socket, reason) {
    if (socket !== this.socket) return;
    this.socket = null;
    this.on = false;
    clearInterval(this.beat);
    socket.onclose = null;
    socket.close(1000);
    this.change("line");
    // Another tab took this place: come back only when this one is looked at.
    if (!this.wanted || reason) return;
    this.timer = setTimeout(
      () => this.connect(),
      Math.min(30_000, 1000 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6),
    );
  }
  /** Whoever comes back to the page should not wait for the next try. */
  wake() {
    if (this.wanted && !this.socket) this.connect();
  }
  receive(m) {
    if (m.t === "hola") {
      const before = this.rooms;
      this.rooms = new Map(m.rooms.map((r) => [r.room, r]));
      // A letter not yet written is only known here.
      for (const [id, r] of before)
        if (r.draft && !this.rooms.has(id)) this.rooms.set(id, r);
      this.muted = m.muted;
      this.user = m.user;
      this.on = true;
      this.tries = 0;
      this.change("all");
    } else if (m.t === "mensaje") {
      const { room, mine, id } = m.message;
      let r = this.rooms.get(room);
      if (!r)
        this.rooms.set(
          room,
          (r = { room, other: m.other, messages: [], seen: 0 }),
        );
      if (r.messages.some((o) => o.id === id)) return;
      r.draft = false;
      r.messages.push(m.message);
      r.messages.splice(0, r.messages.length - HISTORY);
      if (mine) this.sent = null;
      this.change("message", m.message);
    } else if (m.t === "borrado") {
      for (const r of this.rooms.values())
        r.messages = r.messages.filter((o) => o.id !== m.id);
      this.change("all");
    } else if (m.t === "aviso") {
      const back = this.sent;
      this.sent = null;
      this.warn(m.text, back);
    }
  }
  tell(message) {
    if (!this.on || this.socket?.readyState !== 1) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }
  say(room, text) {
    if (!text.trim() || !this.tell({ t: "decir", room, text })) return false;
    this.sent = { room, text };
    return true;
  }
  /** A new letter, before the first word. */
  write(other) {
    const room = "@" + other.user;
    if (!this.rooms.has(room))
      this.rooms.set(room, { room, other, messages: [], seen: 0, draft: true });
    return room;
  }
  read(room) {
    const r = this.rooms.get(room),
      last = r?.messages.at(-1)?.id ?? 0;
    if (!r || last <= r.seen) return;
    if (this.tell({ t: "visto", room, id: last })) r.seen = last;
  }
  unread(room) {
    const r = this.rooms.get(room);
    // What was said before your first visit is not news.
    if (!r || (!r.seen && room[0] !== "@")) return 0;
    return r.messages.filter((m) => !m.mine && m.id > r.seen).length;
  }
  /** What deserves a number outside: your people, not the whole world. */
  get waiting() {
    let n = 0;
    for (const id of this.rooms.keys())
      if (id !== "mundo") n += this.unread(id);
    return n;
  }
}
