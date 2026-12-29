// How many soldiers fit among all the towns of somebody, what each town adds and
// why no more can be trained. The server counts them (servidor/src/limite.ts),
// by the numbers of reglas/limite.blood. A single town has no limit but its men.

/** Soldiers that can still be trained, whatever the men of a town are. */
export const spareRanks = (state) => state.tropa?.left ?? Infinity;

/** The panels. `on` gives what the rest of the board already knows how to do. */
export function ranks({ fmt, percent, plural, rule, safe, state }) {
  const soldiers = (n) => plural(n, "soldado", "soldados");
  const row = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;

  /** The same for whoever is choosing soldiers, who already saw the reasons. */
  const full = () =>
    spareRanks(state())
      ? ""
      : "No entran más: llegaste al límite de tropa entre todos tus pueblos.";
  /** Why there is no place for more, in one line. */
  function stop() {
    const { left, most, used } = state().tropa ?? {};
    if (left !== 0) return "";
    return used > most
      ? `Tenés ${soldiers(used - most)} de más para tus pueblos. Nadie se va por eso, pero no podés entrenar hasta bajar de ${fmt(most)}.`
      : `Llegaste al límite de ${soldiers(most)} entre todos tus pueblos.`;
  }
  /** In the barracks: how many there are, what each town adds and what to do. */
  function panel(t) {
    const { most, parts, used } = state().tropa ?? {};
    if (!most) return "";
    const why = stop();
    const names = new Map(state().towns.map((o) => [o.id, safe(o.name)]));
    return `<section class="ranks"><h3>Tu tropa entre todos los pueblos</h3>
      ${row("Soldados", `${fmt(used)} de ${fmt(most)}`)}
      ${why ? `<p class="why"><b>${why}</b> Para poder sumar, ampliá las casas de ${names.get(parts[0].town)}, el pueblo que más cuenta, o licenciá a algunos.</p>` : ""}
      <h3>Cuánto suma cada pueblo</h3>
      ${parts
        .map(({ n, town }, k) =>
          row(
            `${names.get(town)}${town === t.id ? ", este pueblo" : ""}`,
            `+${fmt(n)}`,
            k
              ? `El ${percent(rule()(351))} de sus hombres`
              : "Donde entra más gente: todos sus hombres",
          ),
        )
        .join("")}
      <p>Suma más si ampliás las casas, la comandancia o las obras del campo.</p>
      <p>Cuentan los que se están entrenando, los heridos, los que están en camino o de guardia y los que le prestaste a un amigo. Cada cañón cuenta por sus ${rule()(311)} artilleros. No cuentan la partida de tu caudillo, los auxiliares ni la tropa que te prestan.</p></section>`;
  }
  /** What another town would change, for whoever is about to found it. */
  function another(rank) {
    const { most, parts, used } = state().tropa ?? {};
    if (!parts?.length) return "";
    const more = rule()(350, rule()(82, rule()(287, rank), 1, 1), 1);
    return row(
      "Tropa entre todos",
      `hasta ${fmt((most ?? parts[0].n) + more)}`,
      `Hoy tenés ${fmt(used)}. El pueblo nuevo suma solo el ${percent(rule()(351))} de sus hombres, y más a medida que crece`,
    );
  }
  return { another, full, panel, stop };
}
