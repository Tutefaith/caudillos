// The page of the chat: rooms, lines and where to write. Threads, what was said
// to you and your choices open in the same place, with a way back.
import {
  AtSign,
  ChevronLeft,
  createElement,
  MessageSquareReply,
  Settings,
  SmilePlus,
} from "lucide";
import { calling, KINDS } from "./charla.js";
import { civs, safe } from "./game.js";
import { honour, titleOf } from "./invitaciones.js";
import { livery } from "./world.js";

const WHY = [
  ["insultos", "Insultos"],
  ["spam", "Spam"],
  ["otro", "Otra cosa"],
];
const LETTERS = [
  ["todos", "Todos", ""],
  [
    "aliados",
    "Solo aliados",
    "Los de tu facción y las personas a las que les escribiste en los últimos 30 días.",
  ],
  [
    "nadie",
    "Nadie",
    "Tampoco vas a poder escribir vos. Lo que ya hablaron queda para leer.",
  ],
];
const face = Object.fromEntries(KINDS.map(([id, drawn]) => [id, drawn])),
  mood = Object.fromEntries(KINDS.map(([id, , label]) => [id, label]));

const icon = (what, size = 18) =>
  createElement(what, {
    width: size,
    height: size,
    "stroke-width": 1.7,
    "aria-hidden": "true",
  }).outerHTML;
const count = (n) => (n > 99 ? "99+" : n);
const answers = (n) => (n === 1 ? "1 respuesta" : `${n} respuestas`);
const roomName = (r) =>
  r.room === "mundo"
    ? "Mundo"
    : r.room === "faccion"
      ? "Facción"
      : safe(r.other.user);
const place = (m) => (m.room === "mundo" ? "Mundo" : "Facción");
const flag = (faction) =>
  `<i class="flag" style="background:${livery[faction].css}"></i>`;
/** Those who brought friends to the game wear laurels next to their name. */
const laurel = ({ brought }) =>
  brought
    ? `<svg class="laurel" viewBox="0 0 24 24" role="img" aria-label="${titleOf(brought)}"><title>${titleOf(brought)}</title>${honour(brought) > 1 ? '<path d="M12 21C5 20 2 15 3 8M12 21c7-1 10-6 9-13" fill="none" stroke="currentColor" stroke-width="1.6"/>' : ""}<path d="M12 21C7 19 4 15 5 9c4 1 6 4 7 9 1-5 3-8 7-9 1 6-2 10-7 12z" fill="currentColor"/></svg>`
    : "";
const faces = (r) =>
  r.who.map(safe).join(", ") +
  (r.n > r.who.length ? ` y ${r.n - r.who.length} más` : "");
/** What was said, with the names it calls. They are only letters and numbers. */
function said(m, user) {
  const text = safe(m.text);
  return m.names?.length
    ? text.replace(
        new RegExp(`(^|[^\\w@])@(${m.names.join("|")})(?!\\w)`, "gi"),
        (_, before, name) =>
          `${before}<mark${name.toLowerCase() === user?.toLowerCase() ? ' class="me"' : ""}>@${name}</mark>`,
      )
    : text;
}

/** Leaves as they are the lines that did not change, and the focus with them. */
function fill(box, items) {
  const old = new Map([...box.children].map((n) => [n.dataset.key, n])),
    mold = document.createElement("template");
  let at = box.firstElementChild;
  for (const [key, html] of items) {
    let n = old.get(String(key));
    old.delete(String(key));
    if (n?.source !== html) {
      mold.innerHTML = html;
      const made = mold.content.firstElementChild,
        held = n?.contains(document.activeElement) && document.activeElement;
      made.dataset.key = key;
      made.source = html;
      if (n) {
        if (at === n) at = made;
        n.replaceWith(made);
        if (held) {
          const same = Object.entries(held.dataset)
            .map(([k, v]) => `[data-${k}="${v}"]`)
            .join("");
          made.querySelector(same || "." + held.classList[0])?.focus({
            preventScroll: true,
          });
        }
      }
      n = made;
    }
    if (n === at) at = at.nextElementSibling;
    else box.insertBefore(n, at);
  }
  for (const n of old.values()) n.remove();
}

/** The page of the chat. `day` writes a moment the way the rest of the game does. */
export function talkPage({ root, talk, day, notice, faction }) {
  root.innerHTML = `<div class="top"><nav aria-label="Conversaciones"></nav><button data-view="yours" aria-label="Para vos" title="Para vos">${icon(AtSign, 19)}<b hidden></b></button><button data-view="settings" aria-label="Ajustes de la charla" title="Ajustes de la charla">${icon(Settings, 19)}</button></div>
    <div class="bar" hidden><button>${icon(ChevronLeft)}Volver</button><h2></h2></div>
    <div class="lines" role="log" aria-live="polite" tabindex="0"></div>
    <div class="sheet" hidden></div>
    <p class="state" role="status" hidden>Reconectando…</p>
    <p class="closed" hidden>Elegiste que nadie te escriba en privado. <button data-view="settings">Cambiar</button></p>
    <ul id="talk-names" role="listbox" aria-label="A quién nombrar" hidden></ul>
    <form autocomplete="off"><input name="text" maxlength="280" enterkeyhint="send" autocapitalize="sentences" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="talk-names"><button>Enviar</button></form>`;
  const [top, bar, lines, sheet, state, closed, names, form] = root.children,
    nav = top.firstElementChild,
    input = form.elements.text;
  const drafts = new Map();
  let room = "mundo",
    view = "", // "", "thread", "yours" or "settings"
    open = 0, // message with its actions in sight
    why = false,
    seek = 0, // message to show as soon as it is here
    bottom = true, // whether the last line is in sight
    back = 0, // where the room was left to read a thread
    fresh = new Set(), // what was new when "Para vos" was opened
    people = [], // names offered to finish an @
    choice = 0,
    asked = "",
    timer;

  // The keyboard of a phone takes half of the room: the last line stays.
  new ResizeObserver(() => {
    if (bottom && !open) lines.scrollTop = lines.scrollHeight;
  }).observe(lines);
  lines.onscroll = () => {
    bottom = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60;
  };
  const letter = () => room[0] === "@";
  const here = () => (view === "thread" ? "#" + talk.thread?.id : room);

  // Lines -------------------------------------------------------------------
  function actions(m) {
    const inThread = view === "thread";
    if (why)
      return `<small>Quien lleva el juego va a leer este mensaje y ${inThread ? "cómo empezó el hilo" : "los cinco anteriores"}. ¿Qué pasó?</small>${WHY.map(([id, label]) => `<button data-why="${id}">${label}</button>`).join("")}`;
    const reply = inThread
      ? !m.mine
      : !letter() && Boolean(talk.settings) && !m.quiet;
    return `${
      talk.settings
        ? `<div class="kinds" role="group" aria-label="Reaccionar">${KINDS.map(([id, drawn, label]) => `<button data-kind="${id}" aria-label="${label}" title="${label}" aria-pressed="${Boolean(m.reactions?.some((r) => r.kind === id && r.mine))}">${drawn}</button>`).join("")}</div>`
        : ""
    }${(m.reactions ?? []).map((r) => `<small>${face[r.kind] ?? ""} ${faces(r)}</small>`).join("")}${reply ? `<button data-act="responder">Responder</button>` : ""}${
      m.mine
        ? ""
        : `${letter() ? "" : `<button data-act="escribir">Escribirle</button>`}<button data-act="silenciar">Silenciar</button><button data-act="denunciar">Denunciar</button>`
    }`;
  }
  function one(m) {
    if (m.quiet)
      return `<div class="line mine"><p><span class="quiet">Un mensaje de alguien que silenciaste.</span></p></div>`;
    const active = m.id === open,
      can = !m.mine || talk.settings,
      // Always in the same order, whoever came first.
      chips = KINDS.flatMap(
        ([id]) => m.reactions?.find((r) => r.kind === id) ?? [],
      ),
      { last, n } = m.answers ?? {};
    const own = view ? 0 : (talk.threads.get(m.id)?.unread ?? 0);
    return `<div class="line${m.mine ? " mine" : ""}${active ? " open" : ""}${can ? " can" : ""}${talk.forMe(m) ? " named" : ""}" data-id="${m.id}">
      <p>${flag(m.faction)}${can ? `<button class="who" aria-expanded="${active}">${safe(m.user)}</button>` : `<b>${safe(m.user)}</b>`}${laurel(m)} <span>${said(m, talk.user)}</span></p><time>${day(m.at)}</time>${
        talk.settings && !active
          ? `<div class="quick" aria-hidden="true"><button tabindex="-1" title="Reaccionar">${icon(SmilePlus)}</button>${view || letter() ? "" : `<button tabindex="-1" data-act="responder" title="Responder">${icon(MessageSquareReply)}</button>`}</div>`
          : ""
      }${
        chips.length
          ? `<div class="chips">${chips.map((r) => `<button data-kind="${r.kind}" aria-pressed="${Boolean(r.mine)}" aria-label="${mood[r.kind]}, ${r.n}: ${faces(r)}" title="${faces(r)}">${face[r.kind]} ${r.n}</button>`).join("")}</div>`
          : ""
      }${
        n && !view
          ? `<button class="answers" data-act="responder"><b>${answers(n)}</b>${last ? `<span>${safe(last.user)}: ${safe(last.text)}</span>` : ""}${own ? `<i>${count(own)}</i>` : ""}</button>`
          : ""
      }${
        active
          ? `<div class="acts"><small>${safe(m.name)}. ${civs[m.faction][0]}.${m.brought ? ` ${titleOf(m.brought)}.` : ""}</small>${actions(m)}</div>`
          : ""
      }</div>`;
  }
  const empty = (r) =>
    r.room === "mundo"
      ? "Nadie habló todavía. Acá te leen todos los caudillos."
      : r.room === "faccion"
        ? `Nadie habló todavía. Acá solo leen los de tu facción, ${civs[faction()][0]}.`
        : `Esto lo leen solo vos y ${safe(r.other.user)}.`;

  // The other pages ---------------------------------------------------------
  function yours() {
    const mentions = [...talk.mentions].reverse(),
      threads = [...talk.threads.values()].sort((a, b) => b.last - a.last);
    return (
      (mentions.length || threads.length
        ? ""
        : `<p class="empty">Cuando alguien te nombre con @ o responda en un hilo tuyo, lo vas a encontrar acá.</p>`) +
      (mentions.length
        ? `<h3>Te nombraron</h3>${mentions.map((m) => `<button class="row${fresh.has(m.id) ? " new" : ""}" data-jump="${m.id}"><small>${flag(m.faction)}<b>${safe(m.user)}</b> en ${m.thread ? "un hilo de " : ""}${place(m)}<time>${day(m.at)}</time></small><span>${said(m, talk.user)}</span></button>`).join("")}`
        : "") +
      (threads.length
        ? `<h3>Tus hilos</h3>${threads.map((o) => `<button class="row${o.unread ? " new" : ""}" data-unfold="${o.id}"><small>${flag(o.faction)}<b>${safe(o.user)}</b> en ${place(o)}${o.unread ? `<i class="fresh">${count(o.unread)} sin leer</i>` : ""}</small><span>${said(o, talk.user)}</span></button>`).join("")}`
        : "")
    );
  }
  function choices() {
    const { settings: s, muted } = talk;
    const box = (name, title, about, off) =>
      `<label class="switch"><span><b>${title}</b><small>${about}</small></span><input type="checkbox" role="switch" name="${name}"${s[name] && !off ? " checked" : ""}${off ? " disabled" : ""}></label>`;
    return (
      (s
        ? `${box("world", "Participar en Mundo", "Si lo apagás, dejás de recibir lo que se dice en Mundo y desaparece de tu lista. Podés volver cuando quieras.")}${box("mentions", "Que me nombren con @ en Mundo", "Si lo apagás, tu nombre queda como texto común y no te llega como mención.", !s.world)}
          <fieldset><legend>Quién me puede escribir en privado</legend>${LETTERS.map(([id, title, about]) => `<label><input type="radio" name="letters" value="${id}"${s.letters === id ? " checked" : ""}><span><b>${title}</b>${about ? `<small>${about}</small>` : ""}</span></label>`).join("")}</fieldset>`
        : "") +
      `<h3>Personas silenciadas</h3>${muted.length ? muted.map((u) => `<p class="muted"><span>${safe(u)}</span><button data-hear="${safe(u)}">Volver a escuchar</button></p>`).join("") : `<p class="empty">No silenciaste a nadie. Para hacerlo, tocá un mensaje suyo.</p>`}`
    );
  }
  function drawSheet() {
    const html = view === "yours" ? yours() : choices();
    if (sheet.source === html) return;
    const { activeElement: held } = document;
    const same =
      sheet.contains(held) &&
      held.name &&
      `[name="${held.name}"]${held.type === "radio" ? ":checked" : ""}`;
    sheet.innerHTML = sheet.source = html;
    if (same) sheet.querySelector(same)?.focus({ preventScroll: true });
  }

  // Drawing -----------------------------------------------------------------
  function rooms() {
    const mine = talk.yours;
    fill(
      nav,
      [...talk.rooms.values()].map((r) => {
        const now = r.room === room && (!view || view === "thread"),
          n = now && !view ? 0 : talk.unread(r.room);
        return [
          r.room,
          `<button data-room="${safe(r.room)}" aria-current="${now}">${r.other ? flag(r.other.faction) : ""}${roomName(r)}${n ? `<b>${count(n)}</b>` : ""}</button>`,
        ];
      }),
    );
    for (const b of top.querySelectorAll(":scope > [data-view]"))
      b.setAttribute("aria-pressed", b.dataset.view === view);
    const [at] = top.querySelectorAll("[data-view=yours]");
    at.hidden = !talk.settings;
    at.lastElementChild.hidden = !mine;
    at.lastElementChild.textContent = count(mine);
    at.setAttribute(
      "aria-label",
      mine ? `Para vos, ${mine} sin leer` : "Para vos",
    );
  }
  function draw(stay = false) {
    if (view === "thread" && !talk.thread) leave();
    if (!talk.rooms.has(room) && talk.rooms.size) {
      stash();
      room = talk.rooms.keys().next().value;
      open = 0;
      input.value = drafts.get(room) ?? "";
    }
    const r = talk.rooms.get(room),
      page = view === "yours" || view === "settings",
      thread = view === "thread" && talk.thread,
      shut = !page && letter() && talk.settings?.letters === "nadie";
    state.hidden = talk.on;
    state.textContent = r ? "Reconectando…" : "Entrando a la charla…";
    form.hidden = !r || page || shut;
    closed.hidden = !r || !shut;
    bar.hidden = !view;
    lines.hidden = page;
    sheet.hidden = !page;
    bar.lastElementChild.textContent = thread
      ? `Hilo en ${room === "mundo" ? "Mundo" : "Facción"}`
      : view === "yours"
        ? "Para vos"
        : "Ajustes de la charla";
    if (!r) {
      rooms();
      return void lines.replaceChildren();
    }
    if (page) {
      drawSheet();
      if (view === "yours" && !document.hidden) talk.saw(talk.mentions);
      return rooms();
    }
    const low = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60,
      was = lines.scrollTop,
      all = thread ? (thread.messages ?? []) : r.messages;
    const items = all.map((m) => [m.id, one(m)]);
    if (thread) {
      const { root: first } = thread;
      if (first) items.unshift([first.id, one(first)]);
      items.splice(1, 0, [
        "n",
        `<p class="rule">${thread.messages ? (all.length ? answers(all.length) : "Todavía no hay respuestas") : "Abriendo…"}</p>`,
      ]);
    } else if (!all.length)
      items.push(["empty", `<p class="empty">${empty(r)}</p>`]);
    fill(lines, items);
    lines.scrollTop = low && !stay ? lines.scrollHeight : was;
    bottom = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 60;
    const found = seek && lines.querySelector(`[data-id="${seek}"]`);
    if (found) {
      found.scrollIntoView({ block: "center" });
      found.classList.add("found");
      found.onanimationend = () => found.classList.remove("found");
      seek = 0;
    }
    input.placeholder = thread
      ? "Respondé en el hilo"
      : room === "mundo"
        ? "Escribile a todos"
        : room === "faccion"
          ? "Escribile a tu facción"
          : `Escribile a ${r.other.user}`;
    input.setAttribute("aria-label", input.placeholder);
    if (!document.hidden) {
      if (thread) talk.readThread();
      else talk.read(room);
      talk.saw(thread?.root ? [thread.root, ...all] : all);
    }
    rooms();
    offer();
  }

  // Going around ------------------------------------------------------------
  /** Keeps what was being written, each conversation its own. */
  function stash() {
    if (!view || (view === "thread" && talk.thread))
      drafts.set(here(), input.value);
  }
  /** Closes what covers the room, without drawing. */
  function leave() {
    stash();
    talk.fold();
    view = "";
    input.value = drafts.get(room) ?? "";
    open = 0;
    why = false;
  }
  function enter(id) {
    // Coming back to the tab finds it as it was.
    if (id) {
      leave();
      room = id;
      input.value = drafts.get(id) ?? "";
    }
    draw();
    if (!view || view === "thread") lines.scrollTop = lines.scrollHeight;
    nav
      .querySelector("[aria-current=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function show(what) {
    if (!view) back = lines.scrollTop;
    leave();
    view = what;
    if (what === "yours") fresh = new Set(talk.newMentions.map((m) => m.id));
    sheet.source = "";
    draw();
    sheet.scrollTop = 0;
    // What was pressed is hidden now. Escape has to come from in here.
    bar.firstElementChild.focus({ preventScroll: true });
  }
  function unfold(id, from = room) {
    if (!view) back = lines.scrollTop;
    leave();
    if (!talk.unfold(id))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    room = from;
    view = "thread";
    open = 0;
    why = false;
    input.value = drafts.get(here()) ?? "";
    draw();
    lines.scrollTop = lines.scrollHeight;
    bar.firstElementChild.focus({ preventScroll: true });
    focus();
  }
  function close() {
    const from = view === "thread" && talk.thread?.id;
    leave();
    draw();
    lines.scrollTop = back;
    const line = from ? lines.querySelector(`[data-id="${from}"]`) : undefined;
    const spot = line?.querySelector(".answers") ?? line?.querySelector(".who");
    (spot ?? lines).focus({ preventScroll: true });
  }
  /** Shows a message where it was said, even if it is older than the room. */
  function jump(m) {
    if (!m) return;
    seek = m.id;
    const near =
      !m.thread && talk.rooms.get(m.room)?.messages.some((o) => o.id === m.id);
    if (!near) return unfold(m.thread ?? m.id, m.room);
    enter(m.room);
    lines
      .querySelector(`[data-id="${m.id}"]`)
      ?.scrollIntoView({ block: "center" });
  }
  const focus = () => matchMedia("(hover: hover)").matches && input.focus();
  const find = (id) =>
    view === "thread"
      ? [talk.thread?.root, ...(talk.thread?.messages ?? [])].find(
          (m) => m?.id === id,
        )
      : talk.rooms.get(room)?.messages.find((m) => m.id === id);

  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    if (b.dataset.view === view) close();
    else show(b.dataset.view);
  });
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !(people.length || view)) return;
    // Otherwise the game would open its menu.
    e.stopPropagation();
    if (people.length) hush();
    else close();
  });
  bar.firstElementChild.onclick = close;
  nav.onclick = (e) => {
    const b = e.target.closest("[data-room]");
    if (b) enter(b.dataset.room);
  };
  sheet.onclick = (e) => {
    const {
      hear,
      jump: to,
      unfold: id,
    } = e.target.closest("button")?.dataset ?? {};
    if (hear) talk.tell({ t: "escuchar", who: hear });
    else if (to) jump(talk.mentions.find((m) => m.id === Number(to)));
    else if (id) unfold(Number(id), talk.threads.get(Number(id)).room);
  };
  sheet.onchange = ({ target }) => {
    const { name, value, checked, type } = target;
    // Whatever the server answers is drawn again from the start.
    sheet.source = "";
    if (!talk.adjust({ [name]: type === "radio" ? value : checked })) {
      notice("Se cortó la charla. Probá en unos segundos.", 3000);
      draw();
    }
  };
  lines.onclick = (e) => {
    const b = e.target.closest("button"),
      line = e.target.closest(".line");
    const m = line && find(Number(line.dataset.id));
    if (!m || (m.mine && !talk.settings)) return;
    const { act, kind, why: reason } = b?.dataset ?? {};
    if (kind) {
      // Choosing one is all there was to do.
      if (b.closest(".acts")) open = 0;
      talk.react(m.id, kind);
    } else if (act === "responder") {
      if (view !== "thread") return unfold(m.id);
      open = 0;
      input.value = `${input.value.trimEnd()} @${m.user} `.trimStart();
      input.focus();
    } else if (act === "escribir") {
      enter(talk.write({ user: m.user, name: m.name, faction: m.faction }));
      return input.focus();
    } else if (act === "silenciar") {
      if (talk.tell({ t: "silenciar", who: m.user }))
        notice(
          `Silenciaste a ${m.user}. Podés deshacerlo en Ajustes de la charla.`,
          4000,
        );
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
    // On a phone lying down they may not fit together with the message.
    now?.querySelector(".acts").scrollIntoView({ block: "nearest" });
    if (b && !kind) now?.querySelector(why ? "[data-why]" : ".who")?.focus();
  };

  // Writing -----------------------------------------------------------------
  /** Offers names while an @ is being written. */
  function offer() {
    const at =
      talk.settings && !letter() && document.activeElement === input
        ? calling(input.value, input.selectionStart)
        : null;
    people = at ? talk.meant(room, at.text) : [];
    choice = Math.min(choice, Math.max(0, people.length - 1));
    names.hidden = !people.length;
    names.innerHTML = people
      .map(
        (p, n) =>
          `<li id="talk-name-${n}" role="option" aria-selected="${n === choice}" data-user="${safe(p.user)}">${flag(p.faction)}<b>${safe(p.user)}</b><small>${safe(p.name)}</small></li>`,
      )
      .join("");
    input.setAttribute("aria-expanded", people.length > 0);
    if (people.length)
      input.setAttribute("aria-activedescendant", "talk-name-" + choice);
    else input.removeAttribute("aria-activedescendant");
    // Those connected who have not written are only known by the server.
    if (at?.text.length > 1 && asked !== room + at.text) {
      asked = room + at.text;
      clearTimeout(timer);
      timer = setTimeout(
        () => talk.tell({ t: "nombres", room, text: at.text }),
        200,
      );
    }
  }
  function hush() {
    people = [];
    choice = 0;
    names.hidden = true;
    input.setAttribute("aria-expanded", false);
    input.removeAttribute("aria-activedescendant");
  }
  function name(user) {
    const { start } = calling(input.value, input.selectionStart),
      rest = input.value.slice(input.selectionStart).trimStart();
    input.value = `${input.value.slice(0, start)}@${user} ${rest}`;
    input.selectionStart = input.selectionEnd = start + user.length + 2;
    hush();
  }
  input.oninput = () => {
    choice = 0;
    offer();
  };
  input.onblur = hush;
  input.onkeydown = (e) => {
    if (!people.length || e.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      choice = (choice + step + people.length) % people.length;
      offer();
    } else if (e.key === "Enter" || e.key === "Tab") {
      const { text } = calling(input.value, input.selectionStart) ?? {},
        { user } = people[choice];
      // The name is already whole: Enter sends, as always.
      if (text?.toLowerCase() === user.toLowerCase()) return hush();
      name(user);
    } else return;
    e.preventDefault();
  };
  // Keeps the keyboard of phones where it is.
  names.onpointerdown = (e) => e.preventDefault();
  names.onclick = (e) => {
    const li = e.target.closest("[data-user]");
    if (li) name(li.dataset.user);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    const thread = view === "thread" ? talk.thread?.id : undefined;
    if (!talk.say(room, input.value, thread))
      return notice("Se cortó la charla. Probá en unos segundos.", 3000);
    input.value = "";
    drafts.delete(here());
    hush();
    lines.scrollTop = lines.scrollHeight;
  };

  return {
    draw,
    enter,
    /** Opens what each one can choose, for a link from somewhere else. */
    settings: () => view !== "settings" && show("settings"),
    /** Gives back what the server did not take. */
    restore({ room: where, thread, text }) {
      const from = thread ? "#" + thread : where;
      if (from !== here() || form.hidden)
        drafts.set(from, drafts.get(from) || text);
      else if (!input.value) input.value = text;
    },
    forget() {
      leave();
      room = "mundo";
      drafts.clear();
      input.value = "";
      hush();
    },
    focus,
  };
}
