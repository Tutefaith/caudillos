// Soldiers that a friend lends to defend a town: who has whose, how to send
// them back and what the reports say. The numbers are in reglas/auxilio.blood
// and the reasons in docs/auxilio.md.

/** What a request asks for when it is not one of the goods. */
export const SOLDIERS = 5;
const KINDS = [
  ["lancero", "lanceros"],
  ["fusilero", "fusileros"],
  ["jinete", "jinetes"],
];
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Soldiers of friends in a town, with those who are on their way. */
export const helpers = ({ auxilio, incoming }, t) =>
  sum(
    [...(auxilio?.aca ?? []), ...(incoming ?? []).filter((m) => m.ayuda)]
      .filter((g) => g.town === t.id && g.troops)
      .map((g) => sum(g.troops)),
  );
/** Soldiers of one's own that are in the towns of others. */
export const abroad = ({ auxilio }) =>
  [0, 1, 2].map((k) =>
    sum((auxilio?.afuera ?? []).map(({ troops }) => troops[k])),
  );
/** "3 lanceros y 1 jinete". */
export function crowd(troops, fmt = String) {
  const parts = KINDS.flatMap(([one, many], k) =>
    troops[k] ? `${fmt(troops[k])} ${troops[k] === 1 ? one : many}` : [],
  );
  return [parts.slice(0, -1).join(", "), parts.at(-1)]
    .filter(Boolean)
    .join(" y ");
}
/** The order to send some of them back, from either side. */
export const sendBack = (id) => ({ op: "devolver", prestada: Number(id) });
/** Why they went home, for whoever lent them and for whoever had them. */
const WHY = {
  bando: ["Ya no son de la misma facción.", "Ya no son de la misma facción."],
  comida: ["Allá se quedaron sin comida.", "No quedaba comida para darles."],
  plazo: ["Se cumplió el tiempo.", "Se cumplió el tiempo."],
  pueblo: [
    "Ese pueblo ya no es de quien los pidió.",
    "Ese pueblo ya no es tuyo.",
  ],
  sueldo: ["No quedaba oro para el sueldo.", "Les dejaron de pagar el sueldo."],
};

/** The lists and the reports. `on` gives what the board already knows. */
export function guests(on) {
  const { clockTag, plural, safe } = on;

  function line(g, mine) {
    const face = KINDS[g.troops.indexOf(Math.max(...g.troops))][0],
      sure = on.draft.lent === g.id,
      word = mine ? "Que vuelvan" : "Mandar de vuelta";
    const title = mine
      ? `En ${safe(g.place)}, de ${safe(g.user)}`
      : `De ${safe(g.user)}`;
    const orders = g.busy
      ? "<p>Están peleando.</p>"
      : sure
        ? `<div class="recall"><p>${mine ? `${safe(g.place)} se queda sin ellos.` : "Dejan de defender tu pueblo."} Si no, se van solos cuando se cumpla el tiempo.</p><button class="go" data-dismiss="${g.id}">Sí, que vuelvan</button><button class="quiet" data-lent="0">Que se queden</button></div>`
        : `<div class="orders"><button class="quiet" data-lent="${g.id}">${word}</button></div>`;
    return `<div class="line"${mine ? ` data-go="${g.x},${g.y}"` : ""}>${on.tile(face)}<span>${title}<small>${crowd(g.troops, on.fmt)}</small></span>${clockTag(g.until)}</div>${orders}`;
  }
  /** Those who came to help a town, and those one has in the towns of others. */
  function list(t) {
    const { aca = [], afuera = [] } = on.state.auxilio ?? {},
      here = aca.filter((g) => g.town === t.id);
    return `${
      here.length
        ? `<section class="lent"><h3>Tropa de amigos en ${safe(t.name)}</h3>${here.map((g) => line(g, false)).join("")}<p class="why">Defienden el pueblo con los tuyos y comen de tu galpón. No podés atacar con ellos.</p></section>`
        : ""
    }${
      afuera.length
        ? `<section class="lent"><h3>Tu tropa en otros pueblos</h3>${afuera.map((g) => line(g, true)).join("")}<p class="why">Allá les dan de comer. El sueldo lo seguís pagando vos.</p></section>`
        : ""
    }`;
  }

  function headline(r) {
    if (r.kind !== "auxilio") return;
    const [place, user] = [safe(r.place ?? ""), safe(r.user ?? "")];
    if (r.que === "llegada")
      return r.side
        ? `Llegó tropa de ${user} a defender ${place}`
        : `Tu tropa llegó a ${place}`;
    if (r.que === "siguen") return `Tu tropa se queda en ${place}`;
    if (r.que === "batalla")
      return r.won
        ? `Tu tropa ayudó a defender ${place}`
        : `Tu tropa perdió en ${place}`;
    return r.side
      ? `La tropa de ${user} se fue de ${place}`
      : `Tu tropa vuelve de ${place}`;
  }
  function detail(r) {
    if (r.kind !== "auxilio") return;
    const troops = `<p>${crowd(r.troops, on.fmt)}.</p>`,
      left = r.until && on.left(r.until) > 0;
    if (r.que === "batalla") {
      const alive = sum(r.left);
      return `<p>Pelearon ${crowd(r.troops, on.fmt)}. ${alive ? `Quedan en pie ${crowd(r.left, on.fmt)}.` : "No quedó nadie en pie."}</p>${on.wounded(r)}${r.horses ? `<p>${plural(r.horses, "caballo de los caídos vuelve", "caballos de los caídos vuelven")} a tu pueblo.</p>` : ""}`;
    }
    if (r.que === "llegada" || r.que === "siguen")
      return `${troops}${r.que === "siguen" ? `<p>${safe(r.user ?? "")} volvió a pedir ayuda.</p>` : ""}${left ? `<p>Se ${r.side ? "van" : "vuelven"} en ${clockTag(r.until)}.</p>` : ""}`;
    const why = WHY[r.why]?.[r.side ? 1 : 0];
    return `${troops}${why ? `<p>${why}</p>` : ""}`;
  }
  /** What the report of whoever has them says about them. */
  function stood({ lent }) {
    if (!lent) return "";
    const [came, left] = lent,
      fell = came - left;
    return `<p>${plural(came, "soldado era", "soldados eran")} de tus amigos. ${fell ? `${fell === 1 ? "Cayó" : "Cayeron"} ${on.fmt(fell)}.` : "No cayó ninguno."}</p>`;
  }
  return { detail, headline, list, stood };
}
