// The matters that the neighbours bring to the first town of a caudillo: what
// each one is about and what comes of either answer. The numbers come from the
// world, and what they are is in servidor/src/cabildo.ts, in the same order.
export const MATTERS = [
  {
    title: "Hacienda sin marca",
    text: "Los peones juntaron ganado suelto y preguntan qué hacer.",
    say: ["Cuerearlo", "Carnearlo"],
  },
  {
    title: "El maestro de obras",
    text: "Puede apurar la obra más larga, o ir con cuidado y devolver lo que sobre.",
    say: ["Que la apure", "Que ahorre"],
  },
  {
    title: "Familias en el camino",
    text: "Piden quedarse en un terreno que también quiere comprar un vecino.",
    say: ["Que se queden", "Vender el terreno"],
  },
  {
    title: "Puestos en la plaza",
    text: "Los puesteros quieren pagar su lugar.",
    say: ["Cobrar en oro", "Cobrar en materiales"],
  },
  {
    title: "Vecinos que se ofrecen",
    text: "Quieren servir en la tropa, pero hay cosecha por levantar.",
    say: ["Darles lanzas", "Que levanten la cosecha"],
  },
  {
    title: "Pleito por los bueyes",
    text: "Los piden el que saca madera y el que saca piedra.",
    say: ["Para la madera", "Para la piedra"],
  },
  {
    title: "Un año flojo",
    text: "Hay vecinos que no pueden pagar el impuesto.",
    say: ["Perdonarlo", "Cobrarlo"],
  },
];

/** The panel. It knows the board through what it is given. */
export function council({
  faces,
  fmt,
  family,
  icon,
  pace,
  safe,
  span,
  state,
  tile,
  wares,
}) {
  const gain = (n, face, name) =>
    `<span title="${name}">${tile(face)}+${fmt(n)} ${name}</span>`;
  /** What an answer brings, in the words of whoever has to choose. */
  function favour({ fame, families, goods, hours, lancers }) {
    if (goods)
      return goods
        .map((n, r) => (n ? gain(n, faces[r], wares[r].toLowerCase()) : ""))
        .join("");
    if (hours) return `Termina ${span((hours / pace()) * 3600)} antes`;
    if (families) return `Se suman ${fmt(families * family())} personas`;
    if (lancers) return `${fmt(lancers)} de tus hombres pasan a ser lanceros`;
    return `+${fmt(fame)} de respeto`;
  }
  /** The matter that is waiting, or nothing. */
  function hearing(t) {
    const now = state().cabildo;
    const matter = now?.waiting && MATTERS[now.kind];
    if (!matter) return "";
    const place = state().towns.find((o) => o.id === now.town);
    return `<section class="alarm event council">${icon}<div><h3>${matter.title}</h3>
      <small>${place && place !== t ? `En ${safe(place.name)}. ` : ""}${matter.text}${now.waiting > 1 ? ` ${now.waiting === 2 ? "Espera otro asunto más." : `Esperan ${now.waiting - 1} asuntos más.`}` : ""}</small>
      ${matter.say.map((words, n) => `<button class="quiet" data-verdict="${n}" data-matter="${now.kind}"><b>${words}</b><span class="party">${favour(now.answers[n])}</span></button>`).join("")}</div></section>`;
  }
  return { hearing };
}
