// The mist over whatever nobody of yours is looking at. The country stays
// readable below it. It is painted small, once, and only when the eyes change.
const DETAIL = 3; // points for each cell

export class Mist {
  constructor(cols, rows) {
    Object.assign(this, { cols, rows, key: "" });
    this.canvas = document.createElement("canvas");
    this.canvas.width = cols * DETAIL;
    this.canvas.height = rows * DETAIL;
    this.blank = this.weather();
  }
  /** Soft banks of fog, the same ones every day. */
  weather() {
    const { width, height } = this.canvas,
      small = document.createElement("canvas"),
      [w, h] = [Math.ceil(width / 12), Math.ceil(height / 12)];
    small.width = w;
    small.height = h;
    const s = small.getContext("2d"),
      img = s.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const [x, y] = [i % w, Math.floor(i / w)];
      const wave =
        Math.sin(x * 0.61 + Math.sin(y * 0.37) * 2.1) +
        Math.sin(y * 0.53 + Math.sin(x * 0.29) * 2.4) +
        Math.sin((x + y) * 0.27);
      img.data.set([46, 50, 52, 138 + wave * 15], i * 4);
    }
    s.putImageData(img, 0, 0);
    const full = document.createElement("canvas");
    full.width = width;
    full.height = height;
    const c = full.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.drawImage(small, 0, 0, width, height);
    return full;
  }
  /** Opens it around each pair of eyes: [column, row, how far]. */
  lift(sight) {
    const key = sight.join(";");
    if (key === this.key) return;
    this.key = key;
    const c = this.canvas.getContext("2d");
    c.globalCompositeOperation = "copy";
    c.drawImage(this.blank, 0, 0);
    c.globalCompositeOperation = "destination-out";
    for (const [x, y, far] of sight) {
      const [a, b, r] = [x + 0.5, y + 0.5, far + 0.7].map((v) => v * DETAIL),
        g = c.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, "#000");
      g.addColorStop(0.86, "#000");
      g.addColorStop(1, "#0000");
      c.fillStyle = g;
      c.fillRect(a - r, b - r, r * 2, r * 2);
    }
  }
}

export const clear = (sight, x, y) =>
  sight.some(([a, b, far]) => Math.hypot(a - x, b - y) <= far);

/** "hace 3 días", for a place that was seen some time ago. */
export function ago(ms) {
  const minutes = Math.max(0, ms) / 60_000,
    say = (n, one, many) => `hace ${n} ${n === 1 ? one : many}`;
  if (minutes < 2) return "recién";
  if (minutes < 60) return say(Math.floor(minutes), "minuto", "minutos");
  if (minutes < 60 * 36) return say(Math.floor(minutes / 60), "hora", "horas");
  return say(Math.round(minutes / 1440), "día", "días");
}
