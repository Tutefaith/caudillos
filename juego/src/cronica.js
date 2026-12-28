// The history of the world being played: what moment it goes through, which
// chapters have begun and which of them this browser was already shown. The book
// itself (src/historia.js) and its texts are only fetched when it opens.
import { OVER } from "./epoca.js";

const DAY = 86_400_000;
const KEY = "caudillos-cronica";
const MONTHS =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );

/** The day of the season, counted from its start and at the pace of the world. */
export const dayOf = (era, now, pace = 1) =>
  Math.max(0, ((now - era.start) * pace) / DAY);
/** "mayo de 1810", from the months that rule 70 gives. */
export function dateOf(months) {
  const whole = Math.floor(months + 1e-6);
  return `${MONTHS[whole % 12]} de ${Math.floor(whole / 12)}`;
}

/** What this browser remembers: how many chapters it opened by itself, and the
 * ones that were read to the end. */
export function memory(store) {
  try {
    const kept = JSON.parse(store().getItem(KEY)) ?? {};
    return {
      shown: Number.isInteger(kept.shown) && kept.shown > 0 ? kept.shown : 0,
      read: Array.isArray(kept.read)
        ? kept.read.filter((id) => typeof id === "string")
        : [],
    };
  } catch {
    return { shown: 0, read: [] };
  }
}
/** Keeps it, and says whether it was really kept. */
export function remember(store, change) {
  try {
    const next = { ...memory(store), ...change };
    store().setItem(KEY, JSON.stringify(next));
    return memory(store).shown === next.shown;
  } catch {
    return false;
  }
}
/** The chapter to open by itself, or -1. Whoever never opened the book during
 * the first days starts at its first page, and later on at what is happening:
 * the rest waits in the Crónica. */
export function due(shown, { begun, prologue }) {
  if (begun <= shown) return -1;
  return shown || begun > prologue + 1 ? begun - 1 : 0;
}

/** `era()` gives { begun, day, rule } of the world on screen, or nothing with a
 * server that has no calendar yet. `enter` takes over the screen and `leave`
 * gives it back. */
export function chronicle({
  icon,
  era,
  enter,
  leave,
  calm,
  sound,
  store = () => localStorage,
  ending = () => null,
}) {
  let book = null,
    asked = 0;
  async function show(open) {
    enter();
    const mine = ++asked;
    try {
      const [{ bookOf }, last] = await Promise.all([
        // After a new version this file may have another name.
        import("./historia.js").catch(() => {
          throw new Error("No pudimos abrir el libro. Recargá la página.");
        }),
        era().reign === OVER ? ending() : null,
      ]);
      book ??= bookOf({
        icon,
        era,
        calm,
        sound,
        leave: () => {
          book.close();
          leave();
        },
        read: (id) =>
          remember(store, {
            read: [...new Set([...memory(store).read, id])],
          }),
        memory: () => memory(store),
      });
      book.end(last);
      if (mine === asked) open(book);
    } catch (err) {
      if (mine !== asked) return;
      leave();
      throw err;
    }
  }
  return {
    /** How many chapters began and were not opened yet. */
    get waiting() {
      const now = era();
      return now ? Math.max(0, now.begun - memory(store).shown) : 0;
    },
    /** Opens the new chapter, if there is one, and only once: a browser that
     * cannot remember would open it every time, so there it waits. */
    greet() {
      const now = era();
      if (!now) return false;
      const { shown } = memory(store),
        chapter = due(shown, now);
      if (chapter < 0 || !remember(store, { shown: now.begun })) return false;
      // Without a connection it is left for the next time.
      show((b) => b.read(chapter)).catch(() => remember(store, { shown }));
      return true;
    },
    /** From the date in the header: the chapter that waits, or all of them. */
    open() {
      const now = era();
      if (!now) return;
      const chapter = due(memory(store).shown, now);
      remember(store, { shown: now.begun });
      return show((b) => (chapter < 0 ? b.index() : b.read(chapter)));
    },
    index: () => era() && show((b) => b.index()),
    /** The last pages: how this world ended. */
    end() {
      const now = era();
      if (!now) return;
      remember(store, { shown: now.begun });
      return show((b) => b.read(now.begun - 1));
    },
    /** Something else took the screen. */
    left() {
      asked++;
      book?.close();
    },
  };
}
