// What history changes in the world, told in words. Blood decides the numbers
// (reglas/epoca.blood) and this file only says them, so they cannot disagree.
export const MARCHES = 1,
  PLUNDER = 2,
  TRAINING = 3,
  WORKS = 4,
  VOLUNTEERS = 5,
  SHOP = 6,
  MAIL = 7;
/** Of the Restorer's place: nobody has it yet, somebody does, it is over. */
export const [EARLY, REIGN, OVER] = [0, 1, 2];

const ZONES = [
  "",
  "del norte",
  "de Cuyo y Chile",
  "del Litoral",
  "del interior",
  "de Buenos Aires y el Litoral",
];
// The sign never goes alone to the next line.
const percent = (times) => `${Math.round(Math.abs(1 - times) * 100)}\u00a0%`;
const from = (zone) => (zone ? ` ${ZONES[zone]}` : "");

/** What a chapter changes, as a sentence, or nothing. */
export function effect(rule, chapter) {
  const [kind, times, zone] = [0, 1, 2].map((what) => rule(79, chapter, what));
  if (!kind) return "";
  return {
    [MARCHES]: `Las marchas que salen ${zone ? ZONES[zone] : "de cualquier lado"} tardan un ${percent(times)} menos.`,
    [PLUNDER]: `Los saqueos a pueblos${from(zone)} se llevan ${times === 0.5 ? "la mitad" : `un ${percent(times)} menos`}.`,
    [TRAINING]: `Los cuarteles${from(zone)} entrenan un ${percent(times)} más rápido.`,
    [WORKS]: `Las obras${from(zone)} tardan un ${percent(times)} menos.`,
    [VOLUNTEERS]: `Al tomar una ciudad sin caudillo se te suman ${times === 2 ? "el doble de" : "más"} voluntarios.`,
    [SHOP]:
      times < 1
        ? `La pulpería da un ${percent(times)} menos y pasan más contrabandistas.`
        : `La pulpería da un ${percent(times)} más.`,
    [MAIL]: `Los chasquis tardan un ${percent(times)} menos.`,
  }[kind];
}
/** The one of now, if it is of a kind and reaches a province. */
export function because(rule, day, kind, province = 0) {
  return rule(78, kind, day, province) === 1
    ? ""
    : effect(rule, rule(71, day) - 1);
}
/** What the customs do to somebody: 0 nothing yet, 1 theirs, 2 they pay. */
export const customs = (power, mine) =>
  power ? (power.faction === mine ? 1 : 2) : 0;

const many = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const count = (n, one, all) => `${many.format(n)} ${n === 1 ? one : all}`;
const list = (names) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`;

/** The factions as they are named in the middle of a sentence. */
export const THEM = [
  "los Unitarios porteños",
  "la Liga del Interior",
  "los Federales bonaerenses",
  "los Federales del Litoral",
  "los Federales del Interior",
];

/** The chapter that nobody could write before: how this world ended. `score` is
 * what the server tells once the season is over. */
export function ending({ facciones, final }, mine) {
  const [first, second] = facciones,
    ours = facciones.find((f) => f.faction === mine),
    place = ours && 1 + facciones.filter((f) => f.points > ours.points).length,
    names = final.ganadores.map((g) => g.user);
  const own =
    place === 1
      ? "Es tu facción."
      : place
        ? `Tu facción terminó en el puesto ${place}.`
        : "";
  return {
    id: "final",
    titulo: "El final",
    epoca: "1852",
    lugar: "Lo que pasó",
    paginas: [
      {
        obra: "penuti-caseros",
        lamina: "caseros-3.webp",
        texto:
          "En la historia, Urquiza le ganó a Rosas en Caseros. Rosas renunció, se embarcó hacia Inglaterra y nunca volvió. Al año siguiente hubo una Constitución, pero Buenos Aires quedó aparte hasta 1860.",
      },
      {
        obra: "urquiza-1852",
        lamina: "caseros-1.webp",
        texto: first.points
          ? `En este mundo la victoria fue para ${THEM[first.faction]}, con ${count(first.points, "punto", "puntos")}. ${second.points ? `El segundo puesto, para ${THEM[second.faction]}, con ${many.format(second.points)}. ` : ""}${own}`.trim()
          : "En este mundo nadie gobernó una ciudad histórica el tiempo suficiente. El país quedó sin dueño.",
      },
      {
        obra: "paso-parana",
        lamina: "caseros-2.webp",
        texto: `${
          names.length
            ? `${names.length === 1 ? "Quien más puntos le dio fue" : "Quienes más puntos le dieron fueron"} ${list(names)}. `
            : ""
        }Hubo ${count(final.batallas, "batalla", "batallas")}, ${final.conquistas === 1 ? "una ciudad histórica cambió" : `las ciudades históricas cambiaron ${many.format(final.conquistas)} veces`} de manos y ${final.pueblos === 1 ? "quedó" : "quedaron"} en pie ${count(final.pueblos, "pueblo", "pueblos")}.`,
      },
    ],
  };
}
