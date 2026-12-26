// The page of the chat: rooms, lines and where to write.
import { civs, safe } from "./game.js";
import { livery } from "./world.js";

const WHY = [
  ["insultos", "Insultos"],
  ["spam", "Spam"],
  ["otro", "Otra cosa"],
];

const count = (n) => (n > 99 ? "99+" : n);
const roomName = (r) =>
  r.room === "mundo"
    ? "Mundo"
    : r.room === "faccion"
      ? "Facción"
      : safe(r.other.user);
const flag = (faction) =>
  `<i class="flag" style="background:${livery[faction].css}"></i>`;

/** The page of the chat. `day` writes a moment the way the rest of the game does. */
export function talkPage({ root, talk, day, notice, faction }) {
  root.innerHTML = `<nav aria-label="Conversaciones"></nav><div class="lines" role="log" aria-live="polite" tabindex="0"></div><p class="state" role="status" hidden>Reconectando…</p><form autocomplete="off"><input name="text" maxlength="280" enterkeyhint="send" autocapitalize="sentences"><button>Enviar</button></form>`;
  const [nav, lines, state, form] = root.children,
    input = form.elements.text;
  const drafts = new Map();
  let room = "mundo",
    open = 0, // message with its actions in sight
    why = false;

  const one = (m) => {
    const active = m.id === open;
    return `<div class="line${m.mine ? " mine" : ""}${active ? " open" : ""}" data-id="${m.id}">
      <p>${flag(m.faction)}${m.mine ? `<b>${safe(m.user)}</b>` : `<button class="who" aria-expanded="${active}">${safe(m.user)}</button>`} <span>${safe(m.text)}</span></p><time>${day(m.at)}</time>
      ${
        active
          ? `<div class="acts"><small>${safe(m.name)}. ${civs[m.faction][0]}.</small>${
              why
                ? `<small>Quien lleva el juego va a leer este mensaje y los cinco anteriores. ¿Qué pasó?</small>${WHY.map(([id, label]) => `<button data-why="${id}">${label}</button>`).join("")}`
                : `${room[0] === "@" ? "" : `<button data-act="escribir">Escribirle</button>`}<button data-act="silenciar">Silenciar</button><button data-act="denunciar">Denunciar</button>`
            }</div>`
          : ""
      }</div>`;
  };
  const empty = (r) =>
    r.room === "mundo"
      ? "Nadie habló todavía. Acá te leen todos los caudillos."
      : r.room === "faccion"
        ? `Nadie habló todavía. Acá solo leen los de tu facción, ${civs[faction()][0]}.`
        : `Esto lo leen solo vos y ${safe(r.other.user)}.`;

  function rooms() {
    nav.innerHTML = [...talk.rooms.values()]
      .map((r) => {
        const n = r.room === room ? 0 : talk.unread(r.room);
        return `<button data-room="${safe(r.room)}" aria-pressed="${r.room === room}">${r.other ? flag(r.other.faction) : ""}${roomName(r)}${n ? `<b>${count(n)}</b>` : ""}</button>`;
      })
      .join("");
  }
  function draw(stay = false) {
    if (!talk.rooms.has(room)) {
      room = "mundo";
      open = 0;
      input.value = drafts.get(room) ?? "";
    }
    const r = talk.rooms.get(room);
    state.hidden = talk.on;
    state.textContent = r ? "Reconectando…" : "Entrando a la charla…";
    form.hidden = !r;
    rooms();
    if (!r) return void (lines.innerHTML = "");
    const low = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60,
      top = lines.scrollTop;
    lines.innerHTML =
      (room === "mundo" && talk.muted.length
        ? `<details class="muted"><summary>Silenciaste a ${talk.muted.length === 1 ? safe(talk.muted[0]) : talk.muted.length + " personas"}</summary>${talk.muted.map((u) => `<p><span>${safe(u)}</span><button data-hear="${safe(u)}">Volver a escuchar</button></p>`).join("")}</details>`
        : "") +
      (r.messages.length
        ? r.messages.map(one).join("")
        : `<p class="empty">${empty(r)}</p>`);
    lines.scrollTop = low && !stay ? lines.scrollHeight : top;
    input.placeholder =
      room === "mundo"
        ? "Escribile a todos"
        : room === "faccion"
          ? "Escribile a tu facción"
          : `Escribile a ${r.other.user}`;
    input.setAttribute("aria-label", input.placeholder);
    if (!document.hidden) talk.read(room);
  }
  function enter(id = room) {
    drafts.set(room, input.value);
    room = id;
    open = 0;
    why = false;
    input.value = drafts.get(id) ?? "";
    draw();
    lines.scrollTop = lines.scrollHeight;
    nav
      .querySelector("[aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  const find = (id) => talk.rooms.get(room)?.messages.find((m) => m.id === id);

  nav.onclick = (e) => {
    const b = e.target.closest("[data-room]");
    if (b) enter(b.dataset.room);
  };
  lines.onclick = (e) => {
    const b = e.target.closest("button"),
      line = e.target.closest(".line");
    if (b?.dataset.hear)
      return void talk.tell({ t: "escuchar", who: b.dataset.hear });
    const m = line && find(Number(line.dataset.id));
    if (!m || m.mine) return;
    const { act, why: reason } = b?.dataset ?? {};
    if (act === "escribir") {
      enter(talk.write({ user: m.user, name: m.name, faction: m.faction }));
      return input.focus();
    }
    if (act === "silenciar") {
      if (talk.tell({ t: "silenciar", who: m.user }))
        notice(`Silenciaste a ${m.user}. Podés deshacerlo desde Mundo.`, 4000);
      open = 0;
    } else if (act === "denunciar") why = true;
    else if (reason) {
      talk.tell({ t: "denunciar", id: m.id, why: reason });
      open = 0;
      why = false;
    } else {
      // Marking text to copy it is not asking for the actions.
      if (!b && (String(getSelection()) || e.target.closest(".acts"))) return;
      open = open === m.id ? 0 : m.id;
      why = false;
    }
    draw(true);
    const now = lines.querySelector(".line.open");
    now?.scrollIntoView({ block: "nearest" });
    if (b) now?.querySelector(why ? "[data-why]" : ".who")?.focus();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    if (!talk.say(room, input.value))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    input.value = "";
    drafts.delete(room);
    lines.scrollTop = lines.scrollHeight;
  };

  return {
    draw,
    enter,
    /** Gives back what the server did not take. */
    restore({ room: where, text }) {
      if (where !== room) drafts.set(where, drafts.get(where) || text);
      else if (!input.value) input.value = text;
    },
    forget() {
      room = "mundo";
      open = 0;
      drafts.clear();
      input.value = "";
    },
    focus: () => matchMedia("(hover: hover)").matches && input.focus(),
  };
}
