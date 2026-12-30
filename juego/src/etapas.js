// Orders given one after the other, with Shift held down. They wait here, in the
// browser, and each one is sent when those who go have nearly done the one
// before. The rules and the server only see common orders.
const GENERATION = 19;
/** How near his place somebody is almost there, and how many have to be. */
const NEAR = 1.2,
  ENOUGH = 0.75;
/** Match seconds that an order usually takes to come back from the server, and
 * how long to wait to see somebody obey it, on a bad line. */
const TRIP = 0.8,
  PATIENCE = 4;
const MOST = 12;

export class Stages {
  lists = [];
  /** When the last common order left. */
  sent = -PATIENCE;
  /** Another order for the same people ends what they had waiting. */
  drop(ids, w) {
    if (w) this.sent = w[1];
    const gone = new Set(ids);
    for (const list of this.lists)
      list.men = list.men.filter(([i]) => !gone.has(i));
    this.lists = this.lists.filter((list) => list.men.length);
  }
  /** Adds an order, as game.act wants it, after those that they have. Says
   * whether it fits. */
  add(ids, order, w) {
    const same = (list) =>
      list.men.length === ids.length &&
      list.men.every(
        ([i, born]) => ids.includes(i) && w[i + GENERATION] === born,
      );
    let list = this.lists.find(same);
    if (list?.orders.length >= MOST) return false;
    if (!list) {
      this.drop(ids);
      list = {
        men: ids.map((i) => [i, w[i + GENERATION]]),
        orders: [],
        since: this.sent,
        begun: false,
      };
      this.lists.push(list);
    }
    list.orders.push(order);
    return true;
  }
  /** Those whose turn has come, ready for game.act. */
  due(w) {
    const out = [];
    for (const list of this.lists) {
      list.men = list.men.filter(
        ([i, born]) => w[i + GENERATION] === born && w[i],
      );
      const ids = list.men.map(([i]) => i);
      if (!ids.length || w[1] - list.since < TRIP) continue;
      if (ids.filter((i) => there(w, i)).length < ids.length * ENOUGH) {
        list.begun = true;
        continue;
      }
      // Nobody moved yet: the order may still be on its way.
      if (!list.begun && w[1] - list.since < PATIENCE) continue;
      // Who was to be attacked may be dead by now.
      let next = list.orders.shift();
      while (next && next[2] && w[next[2] + GENERATION] !== next.born)
        next = list.orders.shift();
      if (!next) continue;
      list.since = w[1];
      list.begun = false;
      out.push([next[0], ids, ...next.slice(2)]);
    }
    this.lists = this.lists.filter((l) => l.men.length && l.orders.length);
    return out;
  }
  /** Places still to come for any of these, in order. */
  ahead(ids) {
    return this.lists
      .filter(({ men }) => men.some(([i]) => ids.includes(i)))
      .flatMap(({ orders }) =>
        orders.map(([op, , j, , x, z]) => [x, z, j || op === 10]),
      );
  }
}
/** Whether somebody ended what he was told, or is about to. Who fights on the
 * way is not there yet. */
function there(w, i) {
  if (w[i + 7]) return false;
  if (!w[i + 22] || w[i + 22] === 3) return true;
  return Math.hypot(w[i + 8] - w[i + 2], w[i + 9] - w[i + 3]) < NEAR;
}
/** Where each soldier of yours who marches will stand. A rival can be selected
 * too, and where he goes is his secret. */
export const posts = (w, ids, me) =>
  ids
    .filter(
      (i) =>
        w[i + 1] === me &&
        w[i] > 1 &&
        w[i] <= 4 &&
        (w[i + 22] === 1 || w[i + 22] === 2),
    )
    .map((i) => [w[i + 8], w[i + 9], w[i + 22] === 2]);
