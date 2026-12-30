// The medal of those who give a hand with the game: silver, on a ribbon. It is
// honour alone. It belongs to the account and only the team gives it. The large
// one comes out of tools/insignia.mjs.
import { safe } from "./game.js";

const TITLE = "Colaborador";
/** Whoever has one, by their name in lower case, with what they did. */
let worn = new Map();
/** The server says who has them, all at once: they are few. */
export const award = (medals) => {
  worn = new Map(
    (medals ?? []).map(({ text, user }) => [user.toLowerCase(), text]),
  );
};
/** What their medal says, or nothing if they have none. */
export function meritOf(user) {
  const text = worn.get(user?.toLowerCase());
  return text === undefined ? "" : TITLE + (text && `: ${text}`);
}

const DRAWN = `<path d="M3.5 0h9v5L8 8 3.5 5Z" fill="#4f8db8"/><path d="M6.3 0h3.4v6.5H6.3Z" fill="#fbf6e8"/><circle cx="8" cy="10.6" r="4.9" fill="#e9e6dd" stroke="#3a332a"/><path d="M5.1 11.7A3.2 3.2 0 0 0 10.9 11.7" fill="none" stroke="#9a958a"/><path d="M6 12.9Q6.2 9.3 10 8.3 10 11.6 6 12.9Z" fill="#4a4338"/>`;
/** The small one, to go next to their name. Its words come out with the mouse
 * and with the finger. */
export const insignia = (user) => {
  const said = safe(meritOf(user));
  return said
    ? `<i class="insignia" role="img" aria-label="${said}" data-tip="${said}"><svg viewBox="0 0 16 16" aria-hidden="true">${DRAWN}</svg></i>`
    : "";
};
/** Their picture in a silver frame, with the medal hanging from it. */
export const decorated = (user, picture) =>
  meritOf(user)
    ? `<span class="condecorado">${picture}${insignia(user)}</span>`
    : picture;
/** The same in words, where there is room for them. With the large medal, if
 * asked for: `.medalla` draws it at any size. */
export const merit = (user, large = false) =>
  meritOf(user)
    ? `<p class="merito">${large ? '<i class="medalla"></i>' : insignia(user)}<span>${safe(meritOf(user))}</span></p>`
    : "";
