// The paper of the interface: a letter by day, or smoked and by candlelight.
// Without choosing it is the one of the system, and it changes with it. The page
// (index.html) already puts it on before anything is drawn.
const KEEP = "caudillos-papel",
  DARK = "(prefers-color-scheme: dark)";
export const PAPERS = [
  ["Automático", "Claro u oscuro, como tu equipo", "auto"],
  ["Claro", "Papel de carta y cuero marrón", "claro"],
  ["Oscuro", "Papel ahumado y cuero negro, para jugar de noche", "oscuro"],
];
/** What the bar of the browser is painted with: the leather of each. */
export const BARS = ["#3b2212", "#170e08"];
let night = false,
  chosen = "auto",
  system = null;
const painters = [];
export const isNight = () => night;
/** Which of PAPERS is chosen. */
export const paperOf = () => PAPERS.findIndex(([, , key]) => key === chosen);
/** What is drawn by hand, as the map, is drawn again with the other paper. */
export const onWear = (paint) => painters.push(paint);
function wear() {
  const before = night;
  night = chosen === "auto" ? !!system?.matches : chosen === "oscuro";
  document.documentElement.toggleAttribute("data-noche", night);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", BARS[Number(night)]);
  if (night !== before) for (const paint of painters) paint();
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
