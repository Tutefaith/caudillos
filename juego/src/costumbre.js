// How somebody likes to send their soldiers: who leads the battle, and whether
// they pay at the outposts on the way or go around them. The next form begins
// with the last ones that were sent. It stays in this device, and fighting an
// outpost is never remembered: that is always chosen by hand.
const KEY = "caudillos-salida",
  WAYS = ["pagar", "rodear"];

const first = () => ({ play: true, pass: "pagar" });
/** What was kept, or how everybody begins if there is nothing that makes sense. */
function read(store) {
  const usual = first();
  try {
    const { pass, play } = JSON.parse(store().getItem(KEY)) ?? {};
    if (typeof play === "boolean") usual.play = play;
    if (WAYS.includes(pass)) usual.pass = pass;
  } catch {}
  return usual;
}

/** `chosen` is what was touched in the form on screen: `play` and `pass`. */
export function habits(store = () => localStorage) {
  let usual = read(store);
  const play = (chosen) => chosen.play ?? usual.play,
    pass = (chosen) => chosen.pass ?? usual.pass;
  return {
    pass,
    play,
    /** Some soldiers left like this. `led` if there was a battle to lead. */
    sent(chosen, led) {
      const next = { ...usual };
      if (led) next.play = play(chosen);
      if (WAYS.includes(chosen.pass)) next.pass = chosen.pass;
      if (next.play === usual.play && next.pass === usual.pass) return;
      usual = next;
      try {
        store().setItem(KEY, JSON.stringify(usual));
      } catch {
        // It lasts until the game is closed.
      }
    },
    /** What nobody chose this time and is not how everybody begins, in words.
     * `asks` says which of the two are in the form. */
    note(chosen, asks) {
      const words = [
        asks.play &&
          chosen.play === undefined &&
          !usual.play &&
          "la batalla se resuelve sola",
        asks.pass &&
          chosen.pass === undefined &&
          usual.pass === "rodear" &&
          "rodean los puestos",
      ].filter(Boolean);
      return words.length
        ? `<p class="usual"><b>Como la última vez:</b> ${words.join(" y ")}.</p>`
        : "";
    },
  };
}
