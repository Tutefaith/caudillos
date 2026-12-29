// The book of the chronicle: an old book open on a table, with a picture on one
// page and the text on the other, read aloud when there is a voice for it. The
// texts and their pictures are in src/capitulos.js; src/cronica.js decides when
// it opens. Without a voice the words come in at the pace of somebody reading.
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  List,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide";
import "@fontsource/unna/latin-400.css";
import "@fontsource/unna/latin-400-italic.css";
import voices from "../art/voz.json" with { type: "json" };
import { CAPITULOS, ficha, lamina, OBRAS, PROLOGO } from "./capitulos.js";
import { dateOf } from "./cronica.js";
import { effect } from "./epoca.js";
import { safe } from "./game.js";
import { lasts, timeline } from "./linea.js";
import { reached, readingPace, voiceOf, words } from "./lectura.js";
import "./historia.css";

const FOLDER = "caudillos/historia/";
/** The page turns in this long; historia.css has the same number. */
const TURN = 900;
export function bookOf({ icon, era, calm, sound, leave, read, memory }) {
  const root = document.createElement("div");
  root.id = "libro";
  root.hidden = true;
  root.tabIndex = -1;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.innerHTML = `
    <button type="button" class="cerrar" aria-label="Cerrar el libro">${icon(X, 22)}</button>
    <div class="tomo"><div class="cama"></div><div class="paso" aria-hidden="true"></div></div>
    <nav aria-label="El libro">
      <button type="button" data-do="index">${icon(List, 19)}<span>Crónica</span></button>
      <button type="button" data-do="back" aria-label="Página anterior">${icon(ChevronLeft, 24)}</button>
      <button type="button" data-do="play"></button>
      <button type="button" data-do="next" aria-label="Página siguiente"></button>
      <button type="button" data-do="voice"></button>
      <i><b></b></i>
    </nav>`;
  document.body.append(root);
  const bed = root.querySelector(".cama"),
    leaf = root.querySelector(".paso"),
    $ = (what) => root.querySelector(`[data-do=${what}]`);
  let chapters = CAPITULOS, // and how it ended, once it is over
    chapter = -1, // -1 is the Crónica
    page = 0,
    playing = false,
    clock = null, // { at, end, t, voice }
    inked = 0,
    from = null, // who had the focus before
    voice = null, // the one of this chapter
    timer = 0,
    turning = 0,
    before = 0;

  const begun = () => era()?.begun ?? 0;
  const single = () => matchMedia("(max-aspect-ratio: 1/1)").matches;

  // Pages ---------------------------------------------------------------------
  const side = (name, html) => {
    const el = document.createElement("section");
    el.className = "hoja " + name;
    el.innerHTML = html;
    return el;
  };
  const picture = (n, p) =>
    FOLDER + (chapters[n].paginas[p].lamina ?? lamina(n, p));
  /** What a chapter changes in the world, under its last page. */
  function outcome(n, p) {
    if (chapters[n].sigue && p === chapters[n].paginas.length - 1)
      return `<p class="efecto"><b>Lo que sigue</b>${chapters[n].sigue}</p>`;
    const { rule, begun: all, reign } = era(),
      text = n < CAPITULOS.length && effect(rule, n);
    if (!text || p < chapters[n].paginas.length - 1) return "";
    return `<p class="efecto"><b>${n === all - 1 && reign !== 2 ? "Mientras dure este capítulo" : "Mientras duró"}</b>${text}</p>`;
  }
  function plate(n, p) {
    const { obra } = chapters[n].paginas[p],
      { autor, titulo, fecha, licencia } = OBRAS[obra];
    return side(
      "lamina",
      `<figure><div class="grabado"><img src="${picture(n, p)}" alt="${titulo}, ${autor}" decoding="async" draggable="false"></div>
      <figcaption>${titulo}. ${autor}, ${fecha}. <a href="${ficha(obra)}" target="_blank" rel="noopener">${licencia}</a>${licencia.startsWith("CC") ? ", modificada" : ""}</figcaption></figure>`,
    );
  }
  function prose(n, p) {
    const { titulo, epoca, lugar, paginas } = chapters[n];
    return side(
      "texto",
      `${
        p
          ? `<p class="corrido">${titulo}</p>`
          : `<header><p>${epoca}</p><h2>${titulo}</h2><p>${lugar}</p></header>`
      }
      <p class="relato${p ? "" : " capital"}">${words(paginas[p].texto)
        .map((word) => `<span>${safe(word)}</span>`)
        .join(" ")}</p>
      ${outcome(n, p)}
      <p class="folio">${p + 1} de ${paginas.length}</p>`,
    );
  }
  const years = (c) => c.epoca.replace(/^.* de (?=\d{4}$)/, "");
  /** What comes next has no name, only how long it will take. */
  function soon({ next, rest, last }) {
    if (!next) return "";
    return `<li class="falta"><b>En ${next}</b><span>Se abre otro capítulo<small>Qué trae, se sabe ese día.</small></span></li>
      ${rest ? `<li class="resto">Después ${rest > 1 ? `quedan ${rest} más. El último se abre` : "queda uno más, que se abre"} en ${last}.</li>` : ""}`;
  }
  function contents() {
    const known = memory().read,
      now = begun(),
      line = timeline(era()),
      { rule } = era();
    const row = (c, n) => {
      // The end of this world is not a chapter of the rules.
      const turn =
        n >= PROLOGO &&
        n < CAPITULOS.length &&
        (effect(rule, n) ||
          (lasts(rule, n) && `${lasts(rule, n)} Hasta el final.`) ||
          "Solo se cuenta: no cambia nada.");
      return `<li><button type="button" data-chapter="${n}" ${n === now - 1 ? 'aria-current="true"' : ""} class="${known.includes(c.id) ? "leido" : ""}"><b>${years(c)}</b><span>${c.titulo}${turn ? `<small>${turn}</small>` : ""}</span></button></li>`;
    };
    const part = (title, a, b) =>
      now > a
        ? `${title}<ol>${chapters
            .slice(a, Math.min(b, now))
            .map((c, i) => row(c, a + i))
            .join("")}${now <= b ? soon(line) : ""}</ol>`
        : "";
    return side(
      "indice",
      `${part("<h3>Antes de empezar</h3>", 0, PROLOGO)}
      ${now === PROLOGO ? "" : part("<h3>La partida</h3><p>Lo que cambia cada capítulo vale mientras dura.</p>", PROLOGO, chapters.length)}`,
    );
  }
  /** From 1810 to 1852 at a glance, and what rules today. */
  function line() {
    const { today, marks, years: signs, now, next, over } = timeline(era()),
      left = (at) => `left:${(at * 100).toFixed(2)}%`,
      done = marks.filter((m) => m.open).length;
    const rules = now
      .map(({ text, left }) => `<p>${text} <b>Por ${left} más.</b></p>`)
      .join("");
    return `<div class="linea" role="img" aria-label="De 1810 a 1852: se ${done === 1 ? "abrió 1 capítulo" : `abrieron ${done} capítulos`} de ${marks.length}.">
        <i class="ido" style="width:${(today * 100).toFixed(2)}%"></i>
        ${marks.map((m) => `<i class="${m.open ? "marca abierta" : "marca"}" style="${left(m.at)}"></i>`).join("")}
        ${over ? "" : `<i class="hoy" style="${left(today)}"></i>`}
        ${signs.map((y) => `<span style="${left(y.at)}">${y.year}</span>`).join("")}
      </div>
      <div class="rige"><h3>${over ? "La temporada terminó" : "Lo que rige ahora"}</h3>${
        rules ||
        (over
          ? ""
          : `<p>Nada fuera de lo común${next ? `, por ${next} más` : ""}.</p>`)
      }</div>`;
  }
  function cover(n) {
    const c = chapters[n],
      el = plate(n, 0);
    el.classList.add("tapa");
    el.insertAdjacentHTML(
      "afterbegin",
      `<header><h2>Crónica</h2><p>La partida va por ${dateOf(era().rule(70, era().day))}</p></header>${line()}`,
    );
    el.insertAdjacentHTML(
      "beforeend",
      `<button type="button" class="leer" data-chapter="${n}">${icon(BookOpen, 18)}<span>Leer «${c.titulo}»</span></button>`,
    );
    return el;
  }
  const spread = () => {
    if (chapter < 0) return [cover(begun() - 1), contents()];
    return [plate(chapter, page), prose(chapter, page)];
  };
  /** The picture comes in like ink as soon as it is there. */
  function soak(el) {
    const img = el.querySelector("img");
    if (!img) return;
    const show = () => img.classList.add("tinta");
    if (img.complete && img.naturalWidth) requestAnimationFrame(show);
    else img.onload = show;
    // The text can go on without it.
    img.onerror = () => el.classList.add("vacia");
  }
  /** The list opens at what is happening now, also on the leaf that turns. */
  function aim() {
    for (const now of root.querySelectorAll("[aria-current]")) {
      const list = now.closest(".indice"),
        row = now.parentNode;
      // With room below for what is coming.
      list.scrollTop =
        row.offsetTop + row.offsetHeight + 175 - list.clientHeight;
    }
  }
  /** Turns the leaf: `way` is 1 forward, -1 back and 0 to put it down at once. */
  function lay(way) {
    const [left, right] = spread(),
      old = [...bed.children];
    clearTimeout(turning);
    leaf.replaceChildren();
    leaf.className = "paso";
    const settle = () => {
      leaf.replaceChildren();
      leaf.className = "paso";
      bed.replaceChildren(left, right);
      soak(left);
      aim();
    };
    if (!way || calm() || old.length < 2) return settle();
    const still = (el) => {
      const copy = el.cloneNode(true);
      copy.inert = true;
      return copy;
    };
    const faces = single()
      ? // One page at a time: it goes away over the edge, with nothing behind.
        way > 0
        ? [still(old[0]), still(old[1])]
        : []
      : way > 0
        ? [still(old[1]), still(left)]
        : [still(old[0]), still(right)];
    if (!faces.length) {
      settle();
      bed.animate(
        [{ transform: "translateX(-24px)", opacity: 0 }, { opacity: 1 }],
        { duration: 320, easing: "ease-out" },
      );
      return;
    }
    if (single()) bed.replaceChildren(left, right);
    else if (way > 0) bed.replaceChildren(old[0], right);
    else bed.replaceChildren(left, old[1]);
    const [front, back] = [0, 1].map(() => document.createElement("div"));
    if (single()) {
      front.append(...faces);
      back.className = "hoja";
    } else {
      front.append(faces[0]);
      back.append(faces[1]);
    }
    leaf.append(front, back);
    leaf.classList.add(way > 0 ? "sigue" : "vuelve");
    turning = setTimeout(settle, TURN);
    if (single()) soak(left);
  }

  // Time ----------------------------------------------------------------------
  function ink(n, all = false) {
    const list = bed.querySelectorAll(".relato span");
    if (all) for (const el of list) el.classList.add("ya");
    else
      for (let i = inked; i < Math.min(n, list.length); i++)
        list[i].classList.add("ya");
    inked = all ? list.length : Math.max(inked, n);
  }
  function mark() {
    const at = chapter < 0 ? null : chapters[chapter].paginas.length,
      last = page === at - 1;
    root.classList.toggle("cronica", chapter < 0);
    $("index").hidden = chapter < 0;
    for (const what of ["back", "play", "next"]) $(what).hidden = chapter < 0;
    root.querySelector("nav i").hidden = chapter < 0;
    $("voice").innerHTML =
      icon(sound.on ? Volume2 : VolumeX, 19) + "<span>Voz</span>";
    $("voice").setAttribute("aria-pressed", sound.on);
    $("voice").hidden = !Object.keys(voices).length;
    if (chapter < 0) return;
    $("back").disabled = page === 0 && chapter === 0;
    $("play").innerHTML = icon(playing ? Pause : Play, 22);
    $("play").setAttribute("aria-label", playing ? "Pausar" : "Seguir leyendo");
    const more = chapter + 1 < begun();
    $("next").innerHTML = last
      ? `<span>${more ? "Otro capítulo" : "Cerrar"}</span>${more ? icon(ChevronRight, 20) : ""}`
      : icon(ChevronRight, 24);
    $("next").setAttribute(
      "aria-label",
      !last
        ? "Página siguiente"
        : more
          ? `Capítulo siguiente: ${chapters[chapter + 1].titulo}`
          : "Cerrar el libro",
    );
    $("next").classList.toggle("palabra", last);
  }
  function hush() {
    voice?.sound?.stop();
  }
  /** Starts or goes on with the voice of this page, if it can be heard. */
  async function talk() {
    const mine = clock;
    if (!mine?.part || mine.t >= mine.end) return;
    if (!sound.on) return quietly(mine);
    try {
      const { file, from: start, to } = mine.part;
      if (voice?.file !== file) {
        voice?.gone.abort();
        hush();
        voice = { file, gone: new AbortController() };
        voice.coming = sound.reader(file, voice.gone.signal);
      }
      const holder = voice;
      holder.sound = await holder.coming;
      if (mine !== clock || !playing) return;
      const heard = await holder.sound.play(start + mine.t, to);
      if (mine !== clock || !playing) return heard && holder.sound.stop();
      mine.heard = heard;
      // The words wait for the voice, unless it is not going to come.
      if (heard) mine.offset = start;
      else quietly(mine);
    } catch {
      if (mine === clock) quietly(mine);
    }
  }
  function quietly(mine) {
    if (mine.quiet) return;
    mine.quiet = true;
    Object.assign(mine, readingPace(chapters[chapter].paginas[page].texto));
  }
  function start() {
    const text = chapters[chapter].paginas[page].texto,
      part = voiceOf(chapters[chapter], page, voices);
    inked = 0;
    hush();
    clock = part
      ? { ...part, part, t: 0 }
      : { ...readingPace(text), quiet: true, t: 0 };
    if (calm()) ink(0, true);
    if (playing) setTimeout(() => clock && playing && talk(), calm() ? 0 : 650);
  }
  function beat(now) {
    const dt = Math.min(0.25, (now - before) / 1000);
    before = now;
    if (chapter < 0 || !clock) return;
    if (playing && !document.hidden) {
      if (clock.heard) {
        const t = voice.sound.time;
        // The browser may have put the sound to sleep: then it waits too.
        if (t >= 0) clock.t = Math.max(clock.t, t - clock.offset);
      } else if (clock.quiet) clock.t += dt;
    }
    ink(reached(clock.at, clock.t));
    const { paginas, id } = chapters[chapter];
    root.querySelector("nav b").style.transform =
      `scaleX(${(page + Math.min(1, clock.t / clock.end)) / paginas.length})`;
    if (!playing || clock.t < clock.end) return;
    // Whoever asked for stillness turns the pages, unless a voice leads.
    if (page < paginas.length - 1) {
      if (!calm() || clock.heard) go(chapter, page + 1);
      return;
    }
    playing = false;
    read(id);
    mark();
  }
  function tick(now) {
    if (root.hidden) return;
    timer = requestAnimationFrame(tick);
    if (now - before > 60) beat(now);
  }

  // Moving --------------------------------------------------------------------
  function go(n, p, way = 1) {
    chapter = n;
    page = p;
    root.setAttribute(
      "aria-label",
      n < 0 ? "Crónica" : `Crónica: ${chapters[n].titulo}`,
    );
    lay(way);
    if (n < 0) {
      aim();
      hush();
      clock = null;
      playing = false;
    } else {
      start();
      // The next picture, so that it is there when the leaf turns.
      const { length } = chapters[n].paginas;
      if (p + 1 < length) new Image().src = picture(n, p + 1);
    }
    mark();
  }
  function open() {
    if (!root.hidden) return;
    from = document.activeElement;
    root.hidden = false;
    bed.replaceChildren();
    root.focus({ preventScroll: true });
    before = performance.now();
    timer = requestAnimationFrame(tick);
  }
  function next() {
    const { paginas, id } = chapters[chapter];
    if (page < paginas.length - 1) return go(chapter, page + 1);
    read(id);
    if (chapter + 1 >= begun()) return leave();
    playing = true;
    go(chapter + 1, 0);
  }
  function back() {
    if (page) go(chapter, page - 1, -1);
    else if (chapter)
      go(chapter - 1, chapters[chapter - 1].paginas.length - 1, -1);
  }
  function pause() {
    playing = !playing;
    if (playing) {
      if (clock.t >= clock.end) start();
      else talk();
    } else {
      hush();
      clock.heard = false;
    }
    mark();
  }
  const orders = {
    index: () => go(-1, 0, -1),
    back,
    next,
    play: pause,
    voice() {
      sound.toggle();
      // Switched on halfway, the page is told again from its first word.
      if (sound.on && playing && clock?.part && !clock.heard) start();
      mark();
    },
  };
  root.addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button?.classList.contains("cerrar")) return leave();
    if (button?.dataset.chapter) {
      playing = true;
      return go(Number(button.dataset.chapter), 0);
    }
    if (button) return orders[button.dataset.do]?.();
    // The first tap may be the one that lets the voice be heard: it begins now,
    // if the page has not gone far. Another tap brings the whole text in.
    if (!e.target.closest(".relato") || !clock) return;
    ink(0, true);
  });
  // Until the first tap the browser keeps quiet. With it, the voice joins in.
  root.addEventListener("pointerup", () => {
    if (!playing || !clock?.part || clock.heard || !clock.quiet) return;
    if (clock.t < clock.end / 3) start();
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      return leave();
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopPropagation();
    if (e.key === "Tab") {
      // What is behind cannot be used, so the focus goes round in here.
      const stops = [...root.querySelectorAll("button, a")].filter(
          (b) => !b.disabled && !b.closest("[inert]") && b.checkVisibility(),
        ),
        edge = e.shiftKey ? stops[0] : stops.at(-1);
      if (document.activeElement !== edge && document.activeElement !== root)
        return;
      e.preventDefault();
      (e.shiftKey ? stops.at(-1) : stops[0]).focus();
    }
    if (chapter < 0) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") next();
    else if (e.key === "ArrowLeft" || e.key === "PageUp") back();
    else if (e.key === " " && !e.target.closest("button")) pause();
    else return;
    e.preventDefault();
  });
  // A finger can turn the pages too.
  let finger = null;
  root.addEventListener("pointerdown", (e) => {
    finger = e.pointerType === "mouse" ? null : [e.clientX, e.clientY];
  });
  root.addEventListener("pointerup", (e) => {
    if (!finger || chapter < 0) return;
    const dx = e.clientX - finger[0],
      dy = e.clientY - finger[1];
    finger = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    dx < 0 ? next() : back();
  });
  document.addEventListener("visibilitychange", () => {
    before = performance.now();
  });

  return {
    get on() {
      return !root.hidden;
    },
    /** How this world ended, for the last pages. */
    end(last) {
      chapters = last ? [...CAPITULOS, last] : CAPITULOS;
    },
    read(n) {
      open();
      playing = true;
      go(n, 0, 0);
    },
    index() {
      open();
      go(-1, 0, 0);
    },
    close() {
      if (root.hidden) return;
      hush();
      voice?.gone.abort();
      voice = clock = null;
      clearTimeout(turning);
      cancelAnimationFrame(timer);
      playing = false;
      root.hidden = true;
      bed.replaceChildren();
      leaf.replaceChildren();
      if (from?.isConnected) from.focus({ preventScroll: true });
    },
  };
}
