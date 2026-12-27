// caudillos.xyz shows the page that tells about the game to whoever is new, and
// the game to whoever has played in this browser. The server chooses, so it
// needs a mark it can read: a cookie that says nothing about who it is. The
// copy in localStorage is for browsers that throw cookies away.
const MARK = "caudillos-juega";
const keep = (age) => {
  document.cookie = `${MARK}=1; Max-Age=${age}; Path=/; SameSite=Lax; Secure`;
};

/** There is an account in this browser: next time, straight to the game. */
export function plays() {
  keep(31536000);
  try {
    localStorage.setItem(MARK, "1");
  } catch {}
}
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
/** The account is gone. */
export function forgets() {
  keep(0);
  try {
    localStorage.removeItem(MARK);
  } catch {}
}
