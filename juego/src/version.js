// Which version of the game this page is. A page may stay open, or come back
// from the memory of a phone, long after another version was published, and the
// rules and the data of today can break it. The server says in every answer
// which one is published, and a page from before loads again when it is safe.
const FILE = /\/assets\/([^/?]+)\.js/,
  KEY = "caudillos-version";

export function edition({
  file = globalThis.document?.querySelector('script[type="module"][src]')?.src,
  store = () => sessionStorage,
  reload = () => location.reload(),
} = {}) {
  const page = FILE.exec(file ?? "")?.[1] ?? "";
  let published = page;
  const recall = () => {
    try {
      return store().getItem(KEY) ?? "";
    } catch {
      // Whoever cannot remember it would go round and round.
      return page + ">" + published;
    }
  };
  return {
    page,
    /** What goes with whoever asks for the rules. If it loaded again and is
     * still this one, that is what there is for now. */
    get told() {
      return { page, sure: recall().startsWith(page + ">") || undefined };
    },
    /** Takes note of what the server has. */
    hear(name) {
      if (page && name) published = name;
    },
    /** There is another version than this one, whoever went for it. */
    get waiting() {
      return published !== page;
    },
    /** There is another version, and nobody has gone for it from here yet. */
    get old() {
      return published !== page && recall() !== page + ">" + published;
    },
    renew() {
      try {
        if (published !== page) store().setItem(KEY, page + ">" + published);
      } catch {}
      reload();
    },
  };
}
export const version = edition();
