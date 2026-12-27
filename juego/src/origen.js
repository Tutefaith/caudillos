// Which link somebody came by: caudillos.xyz/?de=x-video. The browser keeps the
// label for a month, so whoever signs up a few days later still counts.
const KEY = "caudillos-de",
  KEEP = 30 * 864e5;

/** The label of a link, or nothing if it cannot be one. */
export function label(text) {
  const name = String(text ?? "")
    .trim()
    .toLowerCase();
  return /^[a-z0-9][a-z0-9-]{0,29}$/.test(name) ? name : "";
}
/** What the browser remembers: which link, since when and if it has served. */
export function recall(kept, now) {
  const [link, at, used] = String(kept ?? "").split(":"),
    age = now - Number(at);
  return label(link) && age >= 0 && age < KEEP
    ? { link, at: Number(at), used: used === "1" }
    : null;
}
function read() {
  try {
    const known = recall(localStorage.getItem(KEY), Date.now());
    if (!known) localStorage.removeItem(KEY);
    return known;
  } catch {
    return null;
  }
}
function write(link, at, used) {
  try {
    localStorage.setItem(KEY, `${link}:${at}:${used ? 1 : 0}`);
  } catch {}
}
/** Takes the label out of the address, so that whoever copies it shares a clean
 * one. Gives it back only the first time this browser comes by that link. */
export function arrive() {
  const url = new URL(location.href);
  if (!url.searchParams.has("de")) return "";
  const link = label(url.searchParams.get("de"));
  url.searchParams.delete("de");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  if (!link || read()?.link === link) return "";
  write(link, Date.now(), false);
  return link;
}
/** The link a new account is owed to, if any. */
export function origin() {
  const known = read();
  return known && !known.used ? known.link : undefined;
}
/** There is an account already: the link has nothing else to say. */
export function settle() {
  const known = read();
  if (known && !known.used) write(known.link, known.at, true);
}
