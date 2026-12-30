// The rain on the map: a faint grey cloud over each province where it falls,
// with some strokes in it. It is painted once and only when something changes.
const GREY = [92, 108, 122];
const REACH = 3; // cells that the edge of a cloud takes to fade
const APART = 30; // pixels between strokes, more or less

const roll = (x, y, n) => {
  const v = Math.sin(x * 12.9898 + y * 78.233 + n * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
/** Each cell with the mean of those around it, in both directions. */
export function blur(from, cols, rows, reach) {
  const pass = (list, wide, tall, at) => {
    const out = new Float32Array(list.length);
    for (let j = 0; j < tall; j++) {
      let sum = 0;
      for (let i = -reach; i < wide; i++) {
        if (i + reach < wide) sum += list[at(i + reach, j)];
        if (i - reach > 0) sum -= list[at(i - reach - 1, j)];
        if (i >= 0) out[at(i, j)] = sum / (reach * 2 + 1);
      }
    }
    return out;
  };
  const across = pass(from, cols, rows, (i, j) => j * cols + i);
  return pass(across, rows, cols, (i, j) => i * cols + j);
}

export class Showers {
  constructor(cols, rows, land) {
    Object.assign(this, { cols, rows, land, key: "" });
  }
  /** `rain` is a list of [province, how hard]. Says whether it changed. */
  set(rain) {
    const key = rain.join(";");
    if (key === this.key) return false;
    this.key = key;
    const { cols, rows, land } = this;
    if (!rain.length) {
      this.cloud = null;
      return true;
    }
    const hard = new Map(rain),
      sharp = Float32Array.from(land, (p) => hard.get(p) ?? 0);
    this.cloud = blur(blur(sharp, cols, rows, REACH), cols, rows, REACH);
    this.canvas ??= Object.assign(document.createElement("canvas"), {
      width: cols,
      height: rows,
    });
    const c = this.canvas.getContext("2d"),
      img = c.createImageData(cols, rows);
    this.cloud.forEach((v, i) => {
      // The sea next to it has none, or it would hide where the land ends.
      if (!v || !land[i]) return;
      const [x, y] = [i % cols, Math.floor(i / cols)],
        bank =
          Math.sin(x * 0.33 + Math.sin(y * 0.21) * 2) +
          Math.sin(y * 0.29 + Math.sin(x * 0.17) * 2.3);
      img.data.set([...GREY, v * (92 + bank * 20)], i * 4);
    });
    c.putImageData(img, 0, 0);
    return true;
  }
  draw(c, { ox, oy, s, width, height }) {
    const { cloud, cols, rows, land } = this;
    if (!cloud) return;
    c.drawImage(this.canvas, ox, oy, cols * s, rows * s);
    // The strokes keep to their place on the map while it moves. Closer there
    // are more of them.
    const step = 2 ** Math.round(Math.log2(APART / s));
    c.beginPath();
    for (
      let j = Math.max(0, Math.floor(-oy / s / step));
      j < Math.min(rows, (height - oy) / s) / step;
      j++
    )
      for (
        let i = Math.max(0, Math.floor(-ox / s / step));
        i < Math.min(cols, (width - ox) / s) / step;
        i++
      ) {
        const x = (i + 0.15 + 0.7 * roll(i, j, 1)) * step,
          y = (j + 0.15 + 0.7 * roll(i, j, 2)) * step,
          at = Math.floor(y) * cols + Math.floor(x);
        if (!land[at] || !(cloud[at] > 0.2 + 0.5 * roll(i, j, 3))) continue;
        const [a, b] = [ox + x * s, oy + y * s],
          long = 6 + 5 * roll(i, j, 4);
        c.moveTo(a, b);
        c.lineTo(a - long * 0.28, b + long);
      }
    c.strokeStyle = "#dfe9f0";
    c.globalAlpha = s > 20 ? 0.3 : 0.42;
    c.lineWidth = 1.2;
    c.lineCap = "round";
    c.stroke();
    c.lineCap = "butt";
    c.globalAlpha = 1;
  }
}
