// The people of a settlement: who looks after the works, who is hired and who
// was recruited, and what they all eat and are paid. The sums are the same the
// server makes, in reglas/poblacion.blood, so that whoever is about to give an
// order can be told first what will come of it.
import { placesOf } from "./tierra.js";

const HOUSES = 6,
  HOME = 0,
  STORE = 5,
  FOOD = 0,
  GOLD = 2,
  CART = 5;
/** Numbers that a settlement takes in the memory of the rules. */
const LIFE = 64;
const FIVE = [0, 1, 2, 3, 4];
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** Levels of the works that give each of the goods. */
const crops = (t, levels = t.levels) =>
  FIVE.map((r) => sum(placesOf(r, t.land).map((n) => levels[n])));

/** Makes the sums of a settlement as it is now, or as it would be with other
 * `hands`, with `recruits` of each kind [lancers, riflemen, riders, carts], and
 * with those who are still in `training` already at their posts. */
export function ledger(module) {
  const { memory, live, rule } = new WebAssembly.Instance(module).exports,
    page = memory.grow(1) * 65_536;
  return (t, { hands, recruits = [0, 0, 0, 0], training = false } = {}) => {
    const queued = [0, 0, 0, 0];
    if (training)
      for (const j of t.jobs)
        if (j.kind === "tropa") queued[j.what - 2] += j.qty;
    const extra = recruits.map((n, i) => n + queued[i]);
    const taken = sum(recruits.map((n, i) => n * rule(89, i + 2, 0, 0, 0, 0)));
    const people = t.people - taken;
    const a = new Float64Array(memory.buffer, page, LIFE);
    a.fill(0);
    a.set([
      ...t.gives,
      ...crops(t),
      ...(hands ?? t.hands),
      ...t.res,
      t.meat,
      t.sky,
      t.room,
      rule(4, t.levels[STORE], 0, 0, 0, 0),
      people,
      t.mouths + sum(recruits),
      ...t.troops.slice(0, 3).map((n, i) => n + extra[i]),
      t.rations + extra[3] * rule(7, CART, 0, 0, 0, 0),
      t.wages,
    ]);
    live(page, LIFE);
    const needed = a[55],
      at = [...a.slice(50, 55)];
    return {
      people,
      /** What comes in, and what is left after eating and paying. */
      gross: [...a.slice(40, 45)],
      net: [...a.slice(45, 50)],
      /** Hired hands that are working, for each of the goods. */
      hands: at,
      needed,
      covered: Math.min(people, needed),
      /** Villagers with nothing to do. */
      idle: Math.max(0, people - needed - sum(at)),
      /** Part of the harvest that is left when hands are missing. */
      share: rule(85, people, needed, 0, 0, 0),
      eaten: { people: a[56], troops: a[57] },
      paid: { hands: a[58], troops: a[59] },
    };
  };
}
/** How many people would fit with a work at another level. */
export function roomAt(rule, t, site, level) {
  const levels = t.levels.with(site, level);
  return rule(82, levels[HOUSES], levels[HOME], sum(crops(t, levels)));
}
/** Hired hands that fit in the works of a good. */
export const jobsFor = (rule, t, good) => rule(84, crops(t)[good]);
/** How many of a kind can be recruited, as far as people go. */
export const recruitable = (rule, t, kind) =>
  Math.max(0, Math.floor((t.people - rule(120, 0)) / rule(89, kind)));
/** Villagers who come to live in an hour: none if there is no room, or nothing
 * for them to eat. */
export function arriving(rule, t, sums) {
  if (t.res[FOOD] <= 0 && sums.net[FOOD] < 0) return 0;
  const bread = Math.max(
    sums.needed - t.people,
    Math.floor(sums.net[FOOD] / rule(88) + 1e-6),
  );
  return Math.max(
    0,
    Math.min(rule(83, t.room), bread, t.room - t.people - t.mouths),
  );
}
/** What is being spent faster than it comes in, and the hours it will last. */
export const shortages = (sums, stock) =>
  [FOOD, GOLD].flatMap((good) =>
    sums.net[good] < -0.01
      ? [{ good, hours: Math.max(0, stock[good]) / -sums.net[good] }]
      : [],
  );

/** The panels about the people. They know the board through what they are given. */
export function household({
  fmt,
  goods,
  has,
  icon,
  now,
  pace,
  plural,
  rule,
  safe,
  span,
  state,
  sums,
  tile,
  wares,
  clockTag,
  works,
}) {
  /** An amount each real hour, with its sign. */
  const each = (n) => fmt(Math.round(Math.abs(n) * pace()));
  const signed = (n) => `${n * pace() < -0.5 ? "−" : "+"}${each(n)}`;
  const row = (name, value, note = "") =>
    `<div class="step"><span>${name}${note ? `<small>${note}</small>` : ""}</span><b>${value}</b></div>`;
  const lacking = (s) => {
    const n = Math.ceil(s.needed - s.covered);
    return n > 0
      ? `<p class="why">${n === 1 ? "Falta un peón" : `Faltan ${fmt(n)} peones`}: todo el pueblo rinde un ${Math.round((1 - s.share) * 100)} % menos.</p>`
      : "";
  };
  /** Until when nobody leaves for lack of pay. */
  const calm = (t) => Math.max(t.calm, state().shield);
  const ending = (t) =>
    calm(t) > now()
      ? `Hasta dentro de ${clockTag(calm(t))} no se va nadie. Después, la tropa que no cobra o no come vuelve a su casa.`
      : "Cuando no quede, la tropa se va yendo de a poco.";

  const growth = (t, s) => {
    const n = arriving(rule(), t, s) * pace();
    if (t.people + t.mouths >= t.room)
      return "Está lleno. Para que venga más gente, ampliá las casas.";
    return n
      ? `${n === 1 ? "Llega un aldeano" : `Llegan ${fmt(n)} aldeanos`} por hora mientras haya lugar y comida.`
      : "No viene nadie más: no alcanza el alimento.";
  };
  function census(t) {
    const s = sums()(t);
    return `<header>${tile("casa")}<div><h2>La gente</h2><small>${plural(t.people + t.mouths, "habitante", "habitantes")} en ${safe(t.name)}. Hay lugar para ${fmt(t.room)}.</small></div></header>
      ${row("Aldeanos sin tarea", fmt(s.idle))}
      ${row("Peones", `${fmt(s.covered)} de ${fmt(s.needed)}`, "Trabajan las obras. No cobran.")}
      ${row("Conchabados", fmt(sum(s.hands)), "Aldeanos a sueldo, para que una obra rinda más.")}
      ${row("Tropa", fmt(t.mouths), "También la que está en camino o entrenando.")}
      ${lacking(s)}
      <p>${growth(t, s)}</p>
      <section><h3>Cada hora</h3>
      <button class="line" data-good="${FOOD}">${tile(goods[FOOD])}<span>Comen</span><b>${each(s.eaten.people + s.eaten.troops)}</b></button>
      <button class="line" data-good="${GOLD}">${tile(goods[GOLD])}<span>Cobran</span><b>${each(s.paid.hands + s.paid.troops)}</b></button></section>
      <p>Los soldados salen de los aldeanos. Si reclutás de más, faltan brazos en el campo.</p>`;
  }
  /** Everything that comes in and goes out of a good. */
  function account(t, r) {
    const s = sums()(t),
      bare = sums()(t, { hands: [0, 0, 0, 0, 0] }),
      limit = rule()(4, t.levels[STORE]),
      kept = has(t, r),
      net = s.net[r];
    const out = [
      ...(r === FOOD
        ? [
            ["Comen los aldeanos", s.eaten.people],
            ["Come la tropa", s.eaten.troops],
          ]
        : []),
      ...(r === GOLD
        ? [
            ["Cobran los conchabados", s.paid.hands],
            ["Cobra la tropa", s.paid.troops],
          ]
        : []),
    ].filter(([, n]) => n * pace() >= 0.5);
    const more = s.gross[r] - bare.gross[r],
      site = placesOf(r, t.land).find((n) => t.levels[n]);
    const wanted = sum(t.hands),
      working = sum(s.hands);
    return `<header>${tile(goods[r])}<div><h2>${wares[r]}</h2><small>${fmt(kept)} en el galpón, entran ${fmt(limit)}.</small></div></header>
      ${row("Dan las obras", signed(bare.gross[r]))}
      ${more * pace() >= 0.5 ? row("Suman los conchabados", signed(more)) : ""}
      ${out.map(([name, n]) => row(name, signed(-n))).join("")}
      <div class="step total"><span>Queda por hora</span><b>${signed(net)}</b></div>
      ${lacking(s)}
      <p>${
        net < -0.01
          ? `${kept < 1 ? "Ya no queda nada." : `Se termina en ${span((kept / -net / pace()) * 3600)}.`} ${ending(t)}`
          : kept >= limit
            ? "El galpón está lleno: lo que entra se pierde."
            : net > 0.01
              ? `El galpón se llena en ${span(((limit - kept) / net / pace()) * 3600)}.`
              : ""
      }</p>
      ${r === GOLD && working < wanted - 0.5 && kept < 1 ? `<p class="why">No alcanza para pagar a todos los conchabados: trabajan ${fmt(working)} de ${fmt(wanted)}.</p>` : ""}
      ${site === undefined ? "" : `<button class="quiet" data-site="${site}">Conchabar gente para ${works[r].the}</button>`}`;
  }
  /** What so many hired hands add to what a kind of work gives, and cost. */
  function deal(t, good, count) {
    const hands = t.hands.with(good, count),
      s = sums()(t, { hands }),
      none = sums()(t, { hands: hands.with(good, 0) });
    const more = s.gross.flatMap((n, r) => {
      const plus = (n - none.gross[r]) * pace();
      return (r === good || r === FOOD) && plus >= 0.5
        ? [`${fmt(Math.round(plus))} de ${wares[r].toLowerCase()}`]
        : [];
    });
    const paid = s.hands[good] * rule()(87, 1) * pace(),
      out = count - Math.floor(s.hands[good] + 0.01);
    const why = !out
      ? ""
      : t.people - s.needed < sum(hands)
        ? `No alcanzan los aldeanos: trabajan ${fmt(s.hands[good] + 0.01)}.`
        : `No alcanza el oro: trabajan ${fmt(s.hands[good] + 0.01)}.`;
    return `<b>${fmt(count)} de ${fmt(jobsFor(rule(), t, good))}</b>${
      more.length
        ? `<span>Dan ${more.join(" y ")} más por hora. Cobran ${fmt(Math.round(paid))} de oro.</span>`
        : `<span>${count ? "" : `Cada uno cobra ${fmt(rule()(87, 1) * pace())} de oro por hora.`}</span>`
    }${why ? `<span class="lack">${why}</span>` : ""}`;
  }
  /** Who works in a kind of work, and how many are hired to get more of it. */
  function crew(t, good, count = t.hands[good]) {
    const most = jobsFor(rule(), t, good);
    if (!most) return "";
    const s = sums()(t),
      peons = Math.floor(most * (s.needed ? s.covered / s.needed : 1) + 0.01);
    return `<section class="crew">${row(`Peones ${works[good].at}`, `${fmt(peons)} de ${fmt(most)}`)}
      ${lacking(s)}
      <h3>Conchabados</h3><p>Son aldeanos a sueldo. Trabajan a la par de los peones y ${works[good].the} ${works[good].many ? "rinden" : "rinde"} hasta la mitad más.</p>
      <div class="hire"><button data-hire="-1" aria-label="Sacar un conchabado">−</button><input type="range" name="hire" data-good="${good}" min="0" max="${most}" value="${count}" aria-label="Conchabados ${works[good].at}"><button data-hire="1" aria-label="Sumar un conchabado">+</button></div>
      <p class="deal" aria-live="polite">${deal(t, good, count)}</p></section>`;
  }
  /** What recruiting some of a kind brings, before it is done. */
  function toll(t, kind, count) {
    const recruits = [0, 0, 0, 0];
    recruits[kind - 2] = count;
    const before = sums()(t, { training: true }),
      after = sums()(t, { recruits, training: true });
    const food = count * rule()(7, kind),
      gold = count * rule()(87, kind),
      many = count > 1;
    const left = Math.round(sum(before.hands) - sum(after.hands)),
      missing = Math.ceil(after.needed - after.covered),
      worse = Math.round((1 - after.share / before.share) * 100);
    const warnings = [
      missing > 0 && worse > 0
        ? `${missing === 1 ? "Va a faltar un peón" : `Van a faltar ${fmt(missing)} peones`}: el pueblo va a producir un ${worse} % menos.`
        : left > 0 &&
          `${left === 1 ? "Un conchabado deja" : `${fmt(left)} conchabados dejan`} su trabajo.`,
      ...[FOOD, GOLD].map(
        (r) =>
          after.net[r] < -0.01 &&
          `${r ? "El oro" : "El alimento"} va a quedar en ${signed(after.net[r])} por hora.`,
      ),
    ].filter(Boolean);
    const costs = `${each(food)} de alimento${gold ? ` y ${many ? "cobran" : "cobra"} ${each(gold)} de oro` : ""} por hora.`;
    return `${kind === CART ? `${many ? "Se llevan" : "Se lleva"} ${fmt(count * rule()(89, CART))} aldeanos. ` : ""}${many ? "Comen" : "Come"} ${costs}${warnings.length ? ` <b>${warnings.join(" ")}</b>` : ""}`;
  }
  /** A town that spends more than it makes, while there is time to do something. */
  function alarm(t, visiting) {
    const s = sums()(t),
      stock = [has(t, FOOD), 0, has(t, GOLD)],
      soon = shortages(s, stock).filter(
        ({ hours }) => calm(t) > now() || hours / pace() < 24,
      );
    if (!soon.length) return "";
    const what = soon.map(({ good }) => wares[good].toLowerCase()).join(" ni ");
    const [{ good, hours }] = soon.sort((a, b) => a.hours - b.hours);
    return `<section class="alarm event">${icon}<div><h3>En ${safe(t.name)} no alcanza el ${what}</h3>
      <small>${hours * 60 < 1 ? "Ya no queda." : `Entra menos de lo que se gasta: se acaba en ${span((hours / pace()) * 3600)}.`} ${ending(t)}</small>
      ${visiting ? `<button class="go" data-visit="${t.id}">Ir a ${safe(t.name)}</button>` : `<button class="go" data-good="${good}">Ver en qué se gasta</button>${sum(t.troops.slice(0, 3)) && t.levels[7] ? '<button class="quiet" data-site="7">Licenciar tropa en el cuartel</button>' : ""}`}</div></section>`;
  }
  return { account, alarm, census, crew, deal, toll };
}
