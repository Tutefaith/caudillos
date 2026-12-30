// Bringing friends to the game: the link, who came by it and who brought the
// most. What it gives is honour alone, a title and laurels, never goods.
import { linkOf } from "./convite.js";
import { civs, safe } from "./game.js";
import { insignia } from "./insignia.js";

/** From how many friends each title is. */
const TITLES = [
  [5, "Padrino de la causa"],
  [1, "Reclutador"],
];
/** 0 is none, and 2 the most. */
export const honour = (brought = 0) =>
  TITLES.filter(([n]) => brought >= n).length;
export const titleOf = (brought = 0) =>
  TITLES.find(([n]) => brought >= n)?.[1] ?? "";

const count = (n) => `${n} ${n === 1 ? "amigo" : "amigos"}`;
/** What is sent along with the link. */
export const letter = (code) =>
  `Estoy jugando a Caudillos, un juego de estrategia sobre las guerras civiles argentinas. Es gratis y se juega en el navegador. Entrá con mi link y fundá tu pueblo cerca del mío: ${linkOf(code)}`;

/** The whole panel. `shield` draws one, with laurels if they earned them. */
export function inviteSheet({ best, code, guests }, { icons, shield }) {
  const mine = best.find((b) => b.mine)?.n ?? 0,
    title = titleOf(mine),
    came = guests
      .map(
        ({ counts, user }) =>
          `<li><span>${safe(user)}</span><small>${counts ? "Ya cuenta" : "Todavía no cuenta"}</small></li>`,
      )
      .join(""),
    ranks = best
      .map(
        ({ emblem, faction, mine: own, n, place, user }) =>
          `<li${own ? ' class="mine"' : ""}><i>${place}</i>${shield(faction, emblem, honour(n))}<span>${safe(user)}${insignia(user)}<small>${titleOf(n)}. ${civs[faction][0]}</small></span><b>${count(n)}</b></li>`,
      )
      .join("");
  return `<p>Quien cree su cuenta con tu link puede sumarse a tu facción y fundar cerca de tu pueblo.</p>
    <label>Tu link<input id="invite-link" readonly value="${linkOf(code)}"></label>
    <div class="send"><button class="primary" id="invite-copy">${icons.copy}Copiar link</button><a id="invite-whatsapp" href="https://wa.me/?text=${encodeURIComponent(letter(code))}" target="_blank" rel="noopener">${icons.send}WhatsApp</a></div>
    <p class="how">Quien entre va a ver tu nombre, tu facción y tu provincia. Si funda al lado, va a saber dónde estás: compartilo con gente de confianza. <button id="invite-renew">Cambiar mi link</button></p>
    <h2>Quiénes vinieron</h2>
    ${came ? `<ul>${came}</ul>` : "<p>Todavía no entró nadie con tu link.</p>"}
    <p class="how">Un amigo cuenta cuando sigue jugando a la semana y su comandancia llegó al nivel 5. Se revisa una vez por día.</p>
    <h2>Los que más trajeron</h2>
    ${title ? `<p>Sos <b>${title}</b>.</p>` : ""}
    ${ranks ? `<ol>${ranks}</ol>` : "<p>Todavía no hay nadie en la lista. El primero que traiga a alguien la estrena.</p>"}
    <p class="how">Con un amigo sos ${TITLES[1][1]} y con ${TITLES[0][0]}, ${TITLES[0][1]}. El título y los laureles se ven en la charla y en tu escudo. No dan recursos ni tropa.</p>`;
}

/** `ask(act)` brings what the panel shows, and with "cambiar" a new link. */
export function inviting({ ask, icons, modal, notice, shield }) {
  let asked = 0;
  async function open(act) {
    const mine = ++asked;
    if (!act)
      modal(
        "Invitar amigos",
        "invitar",
        '<div><p role="status">Buscando tu link…</p></div>',
      );
    const sheet = document.querySelector("#dialog.invitar"),
      body = sheet?.querySelector(":scope > div");
    try {
      const all = await ask(act);
      if (mine !== asked || !body?.isConnected) return;
      body.innerHTML = inviteSheet(all, { icons, shield });
      if (act) notice("Listo: el link anterior ya no sirve.");
    } catch (err) {
      if (mine !== asked || !body?.isConnected) return;
      if (act) return notice(err.message);
      body.innerHTML = `<p>${safe(err.message)}</p>`;
      return;
    }
    const link = body.querySelector("#invite-link"),
      renew = body.querySelector("#invite-renew");
    link.onfocus = () => link.select();
    body.querySelector("#invite-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(link.value);
        notice("Link copiado");
      } catch {
        link.focus();
        notice("Copialo a mano: ya está seleccionado.");
      }
    };
    renew.onclick = () => {
      if (renew.dataset.sure) {
        renew.disabled = true;
        return open("cambiar");
      }
      renew.dataset.sure = 1;
      renew.textContent = "Tocá de nuevo: el link anterior deja de servir";
    };
  }
  return { open: () => open() };
}
