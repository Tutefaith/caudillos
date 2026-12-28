// caudillos.xyz shows the game to whoever has a session open and the page that
// tells about it to everybody else. The server chooses, and the cookie of the
// session only travels to the accounts, so it needs a mark it can read: another
// cookie, that says nothing about who it is. The game corrects it if it lies.
const MARK = "caudillos-juega";
const keep = (age) => {
  document.cookie = `${MARK}=1; Max-Age=${age}; Path=/; SameSite=Lax; Secure`;
};

/** There is a session in this browser: next time, straight to the game. A
 * session lasts two weeks. */
export const plays = () => keep(1209600);
/** The session is over, or the account is gone. */
export const forgets = () => keep(0);
export const marked = () => document.cookie.includes(`${MARK}=1`);

/** The landing has counted this visit: the game that opens next must not. */
export function counted() {
  try {
    sessionStorage.setItem(MARK, "1");
  } catch {}
}
/** Whether it was counted, told only once: coming back later is a new visit. */
export function seen() {
  try {
    const was = sessionStorage.getItem(MARK) === "1";
    sessionStorage.removeItem(MARK);
    return was || undefined;
  } catch {}
}

/** Signing in has its own address and the game has the plain one. Neither
 * loads anything again, and an invitation stays. */
export function at(path) {
  if (location.pathname !== path)
    history.replaceState(null, "", path + location.search + location.hash);
}
/** Out of the game, to the page that tells about it. */
export function leaves() {
  forgets();
  location.replace("/");
}
