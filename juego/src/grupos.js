// Groups of units that a person keeps under a number. They live in the browser
// and never reach the server. Slots are used again when somebody dies, so each
// unit is known by its slot and its generation.
const KEY = "caudillos-grupos";
const GENERATION = 19;
const MOST = 9;

export class Groups {
  /** `match` names what is being played, to find the groups again after going
   * back in. Without it they only last while it is on screen. */
  constructor(match = "", store = () => sessionStorage) {
    this.match = match;
    this.store = store;
    this.lists = {};
    if (!match) return;
    try {
      const kept = JSON.parse(store().getItem(KEY));
      if (kept?.match === match) this.lists = kept.lists;
    } catch {}
  }
  keep(n, ids, w) {
    this.lists[n] = ids.map((i) => [i, w[i + GENERATION]]);
    if (!this.match) return;
    try {
      const { match, lists } = this;
      this.store().setItem(KEY, JSON.stringify({ match, lists }));
    } catch {}
  }
  /** Those of the group who are still alive. */
  call(n, w) {
    return (this.lists[n] ?? [])
      .filter(([i, born]) => w[i] && w[i + GENERATION] === born)
      .map(([i]) => i);
  }
  /** The first number without anybody, or 0. */
  free(w) {
    for (let n = 1; n <= MOST; n++) if (!this.call(n, w).length) return n;
    return 0;
  }
  /** What there is to show: number, who is left and which kind there are most of. */
  all(w) {
    const list = [];
    for (let n = 1; n <= MOST; n++) {
      const ids = this.call(n, w);
      if (!ids.length) continue;
      const count = new Map();
      for (const i of ids) count.set(w[i], (count.get(w[i]) ?? 0) + 1);
      const [[kind]] = [...count].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      list.push({ n, ids, kind });
    }
    return list;
  }
}
/** The number of a key, wherever it is and whatever it writes with Shift. */
export const digit = ({ code }) =>
  Number(/^(?:Digit|Numpad)([1-9])$/.exec(code ?? "")?.[1] ?? 0);
