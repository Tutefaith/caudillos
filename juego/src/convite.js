// The link of a friend: caudillos.xyz/?con=abcdefgh23. The browser keeps it for
// a month, until there is an account, because signing up may take several pages.
const KEY = "caudillos-con",
  KEEP = 30 * 864e5;

const valid = (code) => /^[a-hj-np-z2-9]{10}$/.test(code ?? "");
export const linkOf = (code) => `https://caudillos.xyz/?con=${code}`;

/** Takes the code out of the address and remembers it. The last link wins. */
export function invited() {
  const url = new URL(location.href);
  if (!url.searchParams.has("con")) return;
  const code = url.searchParams.get("con").trim().toLowerCase();
  url.searchParams.delete("con");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
  if (!valid(code)) return;
  try {
    localStorage.setItem(KEY, `${code}:${Date.now()}`);
  } catch {}
}
/** The code a new account is owed to, if any. */
export function invitation(now = Date.now()) {
  try {
    const [code, at] = (localStorage.getItem(KEY) ?? "").split(":"),
      age = now - Number(at);
    if (valid(code) && age >= 0 && age < KEEP) return code;
    localStorage.removeItem(KEY);
  } catch {}
}
/** There is an account already: the link has nothing else to say. */
export function answered() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
/** The name of whoever sent the link, or nothing if it is of no use. */
export async function sender() {
  const code = invitation();
  if (!code) return;
  try {
    const answer = await fetch("/api/dominios/convite", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      signal: AbortSignal.timeout(8000),
    });
    return answer.ok ? (await answer.json()).host?.user : undefined;
  } catch {}
}
