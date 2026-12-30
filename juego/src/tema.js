// Which of the two interfaces is worn, the one of 1810 or the first one, and the
// paper of the one of 1810: a letter by day, or smoked and by candlelight.
// Without choosing it is the one of the system, and it changes with it. The page
// (index.html) already puts it on before anything is drawn.
const KEEP = "caudillos-papel",
  KEEP_LOOK = "caudillos-interfaz",
  DARK = "(prefers-color-scheme: dark)";
export const PAPERS = [
  ["Automático", "Claro u oscuro, como tu equipo", "auto"],
  ["Claro", "Papel de carta y cuero marrón", "claro"],
  ["Oscuro", "Papel ahumado y cuero negro, para jugar de noche", "oscuro"],
];
export const LOOKS = [
  ["De época", "Papel, cuero y lacre", "epoca"],
  ["Clásica", "La primera: oscura y sin adornos", "clasica"],
];
/** What the bar of the browser is painted with: the leather of each paper, and
 * the first interface. */
export const BARS = ["#3b2212", "#170e08", "#171411"];
let night = false,
  plain = false,
  chosen = "auto",
  look = "epoca",
  system = null;
const painters = [];
export const isNight = () => night;
/** The first interface is worn, without paper nor leather. */
export const isPlain = () => plain;
let dress;
/** Puts on or takes off all that vestido.css brings. */
function undress(sheets) {
  dress ??= [...sheets].flatMap((s) => {
    try {
      return [...s.cssRules].filter(
        (r) => r.media && /height\D*\b1px/.test(r.media.mediaText),
      );
    } catch {
      return []; // of another site, put there by an extension
    }
  });
  for (const r of dress) r.media.mediaText = plain ? "not all" : "all";
}
/** Which of PAPERS is chosen. */
export const paperOf = () => PAPERS.findIndex(([, , key]) => key === chosen);
/** What is drawn by hand, as the map, is drawn again with the other paper. */
export const onWear = (paint) => painters.push(paint);
function wear() {
  const before = [night, plain].join();
  plain = look === "clasica";
  night =
    !plain && (chosen === "auto" ? !!system?.matches : chosen === "oscuro");
  undress(document.styleSheets);
  document.documentElement.toggleAttribute("data-noche", night);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", BARS[plain ? 2 : Number(night)]);
  if ([night, plain].join() !== before) for (const paint of painters) paint();
}
/** What this person chose the last time, or what the system says. */
export function wearKept() {
  if (!system) {
    system = matchMedia(DARK);
    // With the game open too. What was chosen by hand stays.
    system.addEventListener("change", wear);
  }
  try {
    const kept = localStorage.getItem(KEEP);
    chosen = PAPERS.some(([, , key]) => key === kept) ? kept : "auto";
    look = localStorage.getItem(KEEP_LOOK) === "clasica" ? "clasica" : "epoca";
  } catch {}
  wear();
}
export function wearChosen(which) {
  chosen = PAPERS[which][2];
  wear();
  try {
    localStorage.setItem(KEEP, chosen);
  } catch {}
}
export function wearLook(which) {
  look = LOOKS[which][2];
  wear();
  try {
    localStorage.setItem(KEEP_LOOK, look);
  } catch {}
}
