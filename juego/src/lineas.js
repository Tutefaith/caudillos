// Water, rivers and borders of the map as lines, in cells, so that every screen
// draws them at its own resolution. Written by tools/relieve/lineas.py.
const UNIT = 256,
  NIGH = 0.03; // cells: what simplifying moves the edge of a frame

/** Reads one of its files: a list of varints. */
export function read(buffer) {
  const bytes = new Uint8Array(buffer),
    water = [],
    rivers = [],
    borders = [];
  let at = 0;
  const next = () => {
    let v = 0,
      by = 1,
      b;
    do {
      b = bytes[at++];
      v += (b & 127) * by;
      by *= 128;
    } while (b > 127);
    return v % 2 ? -(v + 1) / 2 : v / 2;
  };
  const points = () => {
    const list = new Float32Array(next() * 2);
    let x = 0,
      y = 0;
    for (let n = 0; n < list.length; n += 2) {
      list[n] = (x += next()) / UNIT;
      list[n + 1] = (y += next()) / UNIT;
    }
    return list;
  };
  while (at < bytes.length) {
    const kind = next();
    if (kind) {
      const list = points();
      const line = { size: kind % 10, box: around(list), list };
      if (kind < 10) line.size -= 2;
      (kind < 10 ? rivers : borders).push(line);
      continue;
    }
    // A piece of water, cut by a frame.
    const box = [0, 0, 0, 0].map(() => next() / UNIT),
      rings = [];
    for (let n = next(); n > 0; n--) {
      next();
      rings.push(points());
    }
    water.push({ box, rings });
  }
  return { water, rivers, borders };
}
function around(list) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let n = 0; n < list.length; n += 2) {
    box[0] = Math.min(box[0], list[n]);
    box[1] = Math.min(box[1], list[n + 1]);
    box[2] = Math.max(box[2], list[n]);
    box[3] = Math.max(box[3], list[n + 1]);
  }
  return box;
}
export const meet = (a, b) =>
  a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** The surface of a piece of water. */
export function surface({ rings }, path) {
  for (const r of rings) {
    path.moveTo(r[0], r[1]);
    for (let n = 2; n < r.length; n += 2) path.lineTo(r[n], r[n + 1]);
    path.closePath();
  }
}
/** Its banks: the edge of the surface, without the cuts of the frame. */
export function banks({ box, rings }, path) {
  const by = (v, w, a, b) =>
    (Math.abs(v - a) < NIGH && Math.abs(w - a) < NIGH) ||
    (Math.abs(v - b) < NIGH && Math.abs(w - b) < NIGH);
  const cut = (x, y, a, b) =>
    by(x, a, box[0], box[2]) || by(y, b, box[1], box[3]);
  for (const r of rings) {
    let down = false;
    for (let n = 0; n < r.length; n += 2) {
      const m = (n + 2) % r.length;
      if (cut(r[n], r[n + 1], r[m], r[m + 1])) {
        down = false;
        continue;
      }
      if (!down) path.moveTo(r[n], r[n + 1]);
      path.lineTo(r[m], r[m + 1]);
      down = true;
    }
  }
}
/** A line that turns softly at each of its points. */
export function curve(list, path) {
  const last = list.length - 2;
  path.moveTo(list[0], list[1]);
  for (let n = 2; n < last; n += 2)
    path.quadraticCurveTo(
      list[n],
      list[n + 1],
      (list[n] + list[n + 2]) / 2,
      (list[n + 1] + list[n + 3]) / 2,
    );
  path.lineTo(list[last], list[last + 1]);
}
/** The same through the middle of a list of cells, for the roads. */
export const through = (cells, path) =>
  curve(
    cells.flatMap(([x, y]) => [x + 0.5, y + 0.5]),
    path,
  );
