// Soldiers who learn something else, and those who take horses of the town for
// an errand. The numbers are in reglas/montados.blood, and the server has the
// last word (servidor/src/montados.ts).
import { GUNS, kindOf } from "./artilleria.js";
import { herdOf, STABLE } from "./establo.js";

const LANCER = 2;
const RIDER = 4;
const onFoot = ([lancers, riflemen]) => lancers + riflemen;

/** How many horses go with some soldiers, out of the ones that were asked for.
 * Riders have their own. */
export const saddled = (t, troops, asked = 0) =>
  Math.max(0, Math.min(asked, herdOf(t).horses, onFoot(troops)));
/** The kinds that set the pace. Whoever rides is no slower than a rider. */
export const paceOf = (troops, mounts) => {
  const ridden = mounts > 0 && mounts >= onFoot(troops);
  return [
    ...new Set(
      troops.flatMap((n, i) =>
        n ? [ridden && i < 2 ? RIDER : kindOf(i)] : [],
      ),
    ),
  ];
};
/** What it takes to make a lancer into something else. */
export const lesson = (rule, what, faction, barracks) => ({
  price: [0, 1, 2, 3, 4].map((r) => rule(321, what, r, faction)),
  seconds: rule(322, what, barracks),
});

export function horsemen(on) {
  const { fmt, plural, tile } = on;
  const some = (n) => plural(n, "lancero", "lanceros");

  /** The row of the horses in the form of an army, and what it means. */
  function row(t, { all, mounts }, attack = false) {
    const { horses } = herdOf(t),
      foot = onFoot(all);
    // Without soldiers of the line at home there is nobody to ride them.
    if (!(horses && onFoot(t.troops))) return "";
    const shown = foot ? mounts : Math.min(on.draft.horses, horses);
    return `<label>${tile("caballo")}<span>Caballos</span><input type="number" name="horses" min="0" max="${horses}" value="${shown}"><button type="button" data-horses="${horses}">de ${fmt(horses)}</button></label>${foot ? told(all, mounts, attack) : ""}`;
  }
  function told(all, mounts, attack) {
    const [lancers, riflemen] = all,
      foot = lancers + riflemen,
      ride = on.rule(323, lancers, mounts);
    if (!mounts)
      return `<p class="riding">${all[GUNS] ? "Con cañones, los caballos no apuran la marcha." : "Con un caballo para cada uno de a pie, van más rápido."}</p>`;
    const pace =
      mounts >= foot
        ? `Van todos a caballo, al paso de los ${all[GUNS] ? "cañones" : "jinetes"}.`
        : `${fmt(mounts)} a caballo y ${fmt(foot - mounts)} a pie: van al paso de los de a pie.`;
    const fight = [
      ride &&
        "Los lanceros montados pelean a caballo: mejor contra fusileros, peor contra lanceros.",
      mounts > ride && "Los fusileros se bajan para pelear.",
    ].filter(Boolean);
    return `<p class="riding"><b>${pace}</b>${attack ? ` ${fight.join(" ")}` : ""}</p>`;
  }

  /** How many could learn something, with what there is. */
  function most(t, what) {
    const { price } = lesson(on.rule, what, on.faction(), on.barracks(t));
    return Math.max(
      0,
      Math.min(
        50,
        on.spare(t)[LANCER - 2],
        what === RIDER ? herdOf(t).horses : 50,
        ...price.map((v, r) => (v ? Math.floor(on.has(t, r) / v) : 50)),
      ),
    );
  }
  /** What lancers can become, in the window of the barracks. */
  function school(t) {
    const open = [3, RIDER].filter((k) => on.barracks(t) >= on.rule(10, k)),
      lancers = on.spare(t)[LANCER - 2];
    if (!(open.length && lancers)) return "";
    const what = open.includes(on.draft.oficio) ? on.draft.oficio : open[0],
      max = most(t, what),
      count = Math.max(1, Math.min(50, on.draft.alumnos ?? 1)),
      { price, seconds } = lesson(on.rule, what, on.faction(), on.barracks(t));
    const { horses } = herdOf(t);
    return `<form data-form="especializar" class="school"><h3>Especializar lanceros</h3>
      <p>Aprenden otro oficio y pagás solo la diferencia. Tenés ${some(lancers)} para elegir.</p>
      <div class="counter"><div role="group" aria-label="Qué aprenden">${open.map((k) => `<button type="button" data-oficio="${k}" aria-pressed="${k === what}">${k === RIDER ? "Jinetes" : "Fusileros"}</button>`).join("")}</div></div>
      ${on.priceTag(t, price)}<small>${on.takes(t, seconds)} cada uno${what === RIDER ? `. Cada uno se queda con un caballo: tenés ${fmt(horses)}` : ""}</small>
      <div class="count"><input type="number" name="alumnos" min="1" max="50" value="${count}" aria-label="Cuántos lanceros"><button type="button" data-alumnos="${max}">Máx. ${max}</button><button class="go" ${max ? "" : "disabled"}>Especializar</button></div>
      ${what === RIDER && !horses ? `<button type="button" class="quiet" data-site="${STABLE}">Criar caballos</button>` : ""}</form>`;
  }
  /** The order that the form of the barracks gives, and what to say after. */
  const order = (t) => {
    const open = [3, RIDER].filter((k) => on.barracks(t) >= on.rule(10, k)),
      what = open.includes(on.draft.oficio) ? on.draft.oficio : open[0],
      count = Math.max(1, Math.min(50, on.draft.alumnos ?? 1));
    return [
      { op: "especializar", town: t.id, what, count },
      `${some(count)} ${count === 1 ? "empezó" : "empezaron"} a aprender.`,
    ];
  };

  /** The line of those who are on their way. */
  const line = ({ montados }) =>
    montados
      ? `<small>${plural(montados, "caballo", "caballos")} para los de a pie</small>`
      : "";
  /** What a report says of the lancers who fought on horseback. */
  function detail({ astride, side }) {
    if (!astride) return "";
    const [sent, left] = astride,
      whose = side ? "de sus lanceros" : "de tus lanceros";
    return `<p>${sent === 1 ? `Uno ${whose} peleó` : `${fmt(sent)} ${whose} pelearon`} a caballo. ${left ? `${left === 1 ? "Quedó" : "Quedaron"} ${fmt(left)}.` : "No quedó ninguno."}</p>`;
  }
  return { detail, line, order, row, school };
}
