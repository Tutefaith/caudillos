// The paper of the interface: a letter by day, or smoked and by candlelight.
const KEEP = "caudillos-papel";
export const PAPERS = [
  ["Claro", "Papel de carta y cuero marrón"],
  ["Oscuro", "Papel ahumado y cuero negro, para jugar de noche"],
];
let night = false;
const painters = [];
export const isNight = () => night;
/** What is drawn by hand, as the map, is drawn again with the other paper. */
export const onWear = (paint) => painters.push(paint);
export function wear(dark, page = document.documentElement) {
  night = !!dark;
  page.toggleAttribute("data-noche", night);
  for (const paint of painters) paint();
}
/** What this person chose the last time. */
export function wearKept() {
  try {
    wear(localStorage.getItem(KEEP) === "oscuro");
  } catch {}
}
export function wearChosen(dark) {
  wear(dark);
  try {
    localStorage.setItem(KEEP, night ? "oscuro" : "claro");
  } catch {}
}
