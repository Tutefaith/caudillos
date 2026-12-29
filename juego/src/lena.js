// The firewood that a town burns, told in words. How much, and in which part of
// the year, is decided by reglas/lena.blood, which the server also uses.
const SEASONS = ["verano", "otoño", "invierno", "primavera"];
const THE = ["el verano", "el otoño", "el invierno", "la primavera"];
const WOOD = 1;

/** Part of the pace at which people come that is lost for want of wood. */
export const chill = (rule, sums) => -rule(384) * sums.cold;
/** What time of the year it is, and how long until the next, in real hours. */
export function year(rule, day, pace = 1) {
  const now = rule(380, day),
    until = rule(381, day);
  return {
    now,
    next: (now + 1) % 4,
    hours: ((until - day) * 24) / pace,
    // After its last day the calendar stands still.
    over: until >= rule(73),
  };
}

export function hearth({
  clockTag,
  day,
  fmt,
  goods,
  now,
  pace,
  rule,
  safe,
  span,
  sums,
  tile,
}) {
  const each = (n) => fmt(Math.round(n * pace()));
  /** Neighbours who are not counted because they gather their own. */
  const free = () => rule()(383);
  const asked = (t, season) =>
    rule()(382, season) * Math.max(0, t.people - free());
  const hourly = (n) =>
    n * pace() < 0.5
      ? "menos de una de madera por hora"
      : `${each(n)} de madera por hora`;

  /** When it asks for more, or for less, in time to get ready. */
  function forecast(t) {
    const at = day();
    if (at === undefined) return "";
    const { hours, next, now: season, over } = year(rule(), at, pace());
    if (over) return "";
    const then = asked(t, next),
      change = then - asked(t, season),
      when = `En ${span(hours * 3600)} llega ${THE[next]}`;
    return `Es ${SEASONS[season]}. ${when}${
      !t.people || t.people <= free() || !change
        ? ""
        : ` y ${change > 0 ? "sube" : "baja"} a ${hourly(then)}`
    }.`;
  }
  /** What a town burns now, or will burn, and what it means. */
  function words(t) {
    const s = sums()(t);
    const small = t.people <= free();
    const own = `Los primeros ${fmt(free())} vecinos juntan la suya en el campo.`;
    if (t.warm > now())
      return `Todavía no gasta. Empieza en ${clockTag(t.warm)}${
        small
          ? ", y solo si pasa de esa cantidad"
          : `: en invierno serían ${hourly(asked(t, 2))}`
      }. ${own}`;
    if (small) return `Hoy no gasta madera. ${own}`;
    return s.cold
      ? `Falta leña: viene gente más despacio, un ${Math.round(-chill(rule(), s) * 100)} % menos. Nadie se va ni se enferma por eso, y se arregla solo cuando vuelve a haber madera.`
      : `${forecast(t)} ${own}`.trim();
  }
  return {
    /** In the panel of the people. */
    section(t) {
      const s = sums()(t);
      return `<section class="hearth"><h3>Leña por hora</h3>
      <button class="line" data-good="${WOOD}">${tile(goods[WOOD])}<span>Para cocinar y calentarse<small>Más en otoño, y el doble o más en invierno</small></span><b>${each(s.burnt)}</b></button>
      <p${s.cold ? ' class="why"' : ""}>${words(t)}</p></section>`;
    },
    /** In the account of the wood. */
    note(t) {
      const s = sums()(t);
      return `<p${s.cold ? ' class="why"' : ""}><b>Leña del pueblo.</b> ${words(t)}</p>`;
    },
    headline: (r) =>
      r.kind === "lena" ? "Tu gente va a necesitar leña" : undefined,
    detail: (r, towns) =>
      r.kind === "lena"
        ? `<p>${
            r.from > now()
              ? `Empieza en ${clockTag(r.from)}. Hasta entonces no se gasta nada.`
              : "Ya empezó."
          } Tus pueblos van a usar un poco de madera por hora para cocinar y calentarse, más en otoño e invierno. ${fmt(free())} vecinos de cada pueblo juntan la suya, así que los chicos no gastan.</p>
        <p>${towns
          .map((t) => `${safe(t.name)}: ${hearthOf(t)}`)
          .join("<br>")}</p>
        <p>Si falta, viene gente un poco más despacio hasta que vuelva a haber. Nadie se muere ni se va, y ninguna obra se frena. Lo ves al tocar la madera o la gente.</p>`
        : undefined,
  };
  function hearthOf(t) {
    return t.people <= free()
      ? "hoy no gastaría"
      : `con la gente de hoy, ${hourly(asked(t, 0))} en verano y ${each(asked(t, 2))} en invierno`;
  }
}
