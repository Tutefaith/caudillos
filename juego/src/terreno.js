// The ground of the map: painted tiles of relief, with the water, the rivers,
// the borders and the roads drawn on top at the resolution of the screen. What
// is ready stays in square blocks, so that moving the map only copies them.
import missing from "../art/mapa-faltan.json";
import { banks, curve, meet, read, surface, through } from "./lineas.js";

const AT = "caudillos/mapa/1/", // a new painting takes a new number
  LINES = "caudillos/mapa/lineas-2/"; // and so do new lines
const LEVELS = [8, 16, 32, 64]; // pixels per cell of each set of tiles
const TILE = 512,
  BLOCK = 256, // pixels of the screen: small, so none of them holds a frame
  REGION = 64, // cells of each file of near lines
  LOADS = 6;
const NOTHING = new Set(
  LEVELS.flatMap((p) => missing[p].map(([x, y]) => `${p}/${x}-${y}`)),
);
const INK = "#2b1d12",
  WATER = "#577783",
  DEEP = "#2e424a";

/** Set of tiles that looks sharp with so many pixels per cell. */
export const levelFor = (density) =>
  LEVELS.find((p) => p >= density * 0.8) ?? LEVELS.at(-1);
/** Which lines: far, middle or near. */
export const detailFor = (density) => (density < 9 ? 0 : density < 33 ? 1 : 2);

/** Pixels, on the page, of a river of a size when a cell takes `s`. */
const RIVERS = [0.55, 0.8, 1.1, 1.5, 2.1, 3, 4.2];
export const riverWidth = (size, s) =>
  RIVERS[size] * Math.min(2.1, Math.max(0.55, (s / 15) ** 0.5));

export class Ground {
  constructor({ cols, rows, kinds, refresh }) {
    Object.assign(this, { cols, rows, kinds, refresh });
    this.tiles = new Map(); // each one in memory, the last used at the end
    this.asked = new Map();
    this.wanted = [];
    this.lines = {};
    this.regions = new Map();
    this.roads = [];
    this.sea = "#263740"; // beyond the country
    this.now = this.before = null;
    this.spare = [];
    this.stamp = 0;
    const load = () => this.load().catch(() => setTimeout(load, 5000));
    load();
  }
  async load() {
    const [lines, water, country] = await Promise.all([
      this.file("lejos.bin"),
      this.picture("mar"),
      this.picture("pais"),
    ]);
    this.lines[0] = lines;
    Object.assign(this, { water, country });
    this.dirty();
  }
  async file(name) {
    const answer = await fetch(LINES + name);
    if (!answer.ok) throw new Error("Falta el mapa");
    return read(await answer.arrayBuffer());
  }
  async picture(name) {
    const answer = await fetch(`${AT}${name}.webp`);
    if (!answer.ok) throw new Error(answer.status);
    return createImageBitmap(await answer.blob());
  }
  /** Colours of who rules, one pixel per cell, and the roads as cells. */
  tint(canvas) {
    this.colours = canvas;
    this.small = null;
    this.dirty();
  }
  lay(roads) {
    this.roads = roads.map((cells) => {
      const path = new Path2D();
      through(cells, path);
      const xs = cells.map(([x]) => x),
        ys = cells.map(([, y]) => y);
      return {
        path,
        box: [
          Math.min(...xs),
          Math.min(...ys),
          Math.max(...xs) + 1,
          Math.max(...ys) + 1,
        ],
      };
    });
    this.dirty();
  }
  /** Blocks to be drawn again. Meanwhile the old ones stay on the screen. */
  dirty(which = () => true) {
    for (const layer of [this.now, this.before])
      for (const b of layer?.blocks.values() ?? [])
        if (which(b)) b.stale = true;
    this.refresh();
  }

  // Tiles ----------------------------------------------------------------------
  tile(p, x, y) {
    const key = `${p}/${x}-${y}`,
      got = this.tiles.get(key);
    if (got) {
      this.tiles.delete(key);
      this.tiles.set(key, got);
      return got;
    }
    if (!this.asked.has(key)) {
      this.asked.set(key, this.stamp);
      this.wanted.push(key);
      this.pump();
    } else this.asked.set(key, this.stamp);
    return null;
  }
  async pump() {
    if ((this.loading ?? 0) >= LOADS || !this.wanted.length) return;
    // The last things asked for are the ones on the screen now.
    let key = this.wanted.pop();
    while (this.wanted.length && this.asked.get(key) < this.stamp - 40) {
      this.asked.delete(key);
      key = this.wanted.pop();
    }
    this.loading = (this.loading ?? 0) + 1;
    try {
      const answer = await fetch(`${AT}${key}.webp`);
      if (!answer.ok) throw new Error(answer.status);
      this.tiles.set(key, await createImageBitmap(await answer.blob()));
      const most = Math.max(40, this.need * 1.6);
      for (const [old, image] of this.tiles) {
        if (this.tiles.size <= most) break;
        image.close();
        this.tiles.delete(old);
      }
      this.dirty((b) => b.waits?.has(key));
      this.asked.delete(key);
    } catch {
      setTimeout(() => this.asked.delete(key), 8000);
    } finally {
      this.loading--;
      this.pump();
    }
  }
  async middle() {
    if (this.half) return;
    this.half = true;
    try {
      this.lines[1] = await this.file("medio.bin");
      this.dirty((b) => b.rough);
    } catch {
      setTimeout(() => (this.half = false), 8000);
    }
  }
  /** Lines of a part of the country, from the coarse ones if the near ones have
   * not arrived yet. */
  strokes(detail, box) {
    let late = false;
    if (detail === 2) {
      const sets = [];
      const end = (v, most) => Math.min(Math.floor(v / REGION), most);
      for (let y = end(Math.max(0, box[1]), 3); y <= end(box[3], 3); y++)
        for (let x = end(Math.max(0, box[0]), 3); x <= end(box[2], 3); x++) {
          const key = `${x}-${y}`;
          if (!this.regions.has(key)) {
            this.regions.set(key, null);
            this.file(`cerca-${key}.bin`).then(
              (lines) => {
                this.regions.set(key, lines);
                this.dirty((b) => b.rough);
              },
              () => setTimeout(() => this.regions.delete(key), 8000),
            );
          }
          const lines = this.regions.get(key);
          if (lines) sets.push(lines);
          else late = true;
        }
      if (!late) return { sets, late };
      detail = this.lines[1] ? 1 : 0;
    } else if (detail && !this.lines[1]) this.middle();
    const lines = this.lines[detail] ?? this.lines[0];
    late ||= !this.lines[detail];
    return { sets: lines ? [lines] : [], late: late || !lines };
  }

  // Blocks ---------------------------------------------------------------------
  compose(block, density, s) {
    const canvas = (block.canvas ??= this.spare.pop() ?? this.sheet()),
      c = canvas.getContext("2d", { alpha: false }),
      side = BLOCK / density,
      [x0, y0] = [block.x * side, block.y * side],
      box = [x0, y0, x0 + side, y0 + side],
      ratio = density / s;
    block.stale = false;
    block.waits = new Set();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    c.fillStyle = DEEP;
    c.fillRect(0, 0, BLOCK, BLOCK);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    // Relief, from the coarsest up while the sharp one travels.
    const best = levelFor(density);
    const lay = (p) => {
      let whole = true;
      const n = TILE / p;
      const [w, h] = [
        Math.ceil((this.cols * p) / TILE),
        Math.ceil((this.rows * p) / TILE),
      ];
      for (let y = Math.max(0, Math.floor(y0 / n)); y < h; y++) {
        if (y * n >= box[3]) break;
        for (let x = Math.max(0, Math.floor(x0 / n)); x < w; x++) {
          if (x * n >= box[2]) break;
          const key = `${p}/${x}-${y}`;
          if (NOTHING.has(key)) continue;
          const image = this.tile(p, x, y);
          if (!image) {
            whole = false;
            block.waits.add(key);
            continue;
          }
          const z = density / p;
          // Half a pixel of overlap, so that no seam shows.
          c.drawImage(
            image,
            (x * n - x0) * density - 0.25,
            (y * n - y0) * density - 0.25,
            image.width * z + 0.5,
            image.height * z + 0.5,
          );
        }
      }
      return whole;
    };
    const ready = [...this.tiles.keys()];
    const under = LEVELS.filter((p) => p < best);
    if (!lay(best)) {
      if (this.country)
        c.drawImage(
          this.country,
          -x0 * density,
          -y0 * density,
          this.cols * density,
          this.rows * density,
        );
      for (const p of under)
        if (ready.some((k) => k.startsWith(p + "/"))) lay(p);
      lay(best);
    }
    this.wash(c, [
      -x0 * density,
      -y0 * density,
      this.cols * density,
      this.rows * density,
    ]);
    this.grain(c, block, density);
    if (s > 18 && this.kinds) this.groves(c, box, density, s);

    const { sets, late } = this.strokes(detailFor(density), box);
    block.rough = late;
    const margin = 6 / density,
      wide = [x0 - margin, y0 - margin, box[2] + margin, box[3] + margin];
    c.setTransform(density, 0, 0, density, -x0 * density, -y0 * density);
    c.lineCap = c.lineJoin = "round";
    const px = 1 / s; // one pixel of the page
    const shape = new Path2D(),
      shore = new Path2D(),
      rivers = RIVERS.map(() => new Path2D());
    let sea = false;
    for (const set of sets) {
      for (const w of set.water)
        if (meet(w.box, wide)) {
          surface(w, shape);
          banks(w, shore);
          sea = true;
        }
      for (const r of set.rivers)
        if (meet(r.box, wide)) curve(r.list, rivers[r.size]);
    }
    c.strokeStyle = INK;
    c.globalAlpha = 0.34;
    c.lineWidth = 2.2 * px;
    c.stroke(shore);
    rivers.forEach((path, size) => {
      c.lineWidth = (riverWidth(size, s) + 1.1) * px;
      c.stroke(path);
    });
    c.globalAlpha = 1;
    c.strokeStyle = WATER;
    rivers.forEach((path, size) => {
      c.lineWidth = riverWidth(size, s) * px;
      c.stroke(path);
    });
    if (sea && this.water) {
      const colour = c.createPattern(this.water, "no-repeat");
      const n = this.water.width / this.cols;
      colour.setTransform(new DOMMatrix([1 / n, 0, 0, 1 / n, 0, 0]));
      c.fillStyle = colour;
      c.fill(shape);
      // The old engravers followed the shore with lines, each one fainter.
      c.save();
      c.clip(shape);
      c.strokeStyle = "#1d2f33";
      for (const [width, alpha] of [
        [11, 0.1],
        [6, 0.13],
        [2.4, 0.3],
      ]) {
        c.globalAlpha = alpha;
        c.lineWidth = width * px * Math.min(1, 0.45 + s / 30);
        c.stroke(shore);
      }
      c.restore();
    }
    this.borders(c, sets, wide, s, px);
    this.ways(c, wide, s, px);
    c.setTransform(1, 0, 0, 1, 0, 0);
    block.ratio = ratio;
  }
  /** The colours of who rules, as a wash over the relief. */
  wash(c, place) {
    if (!this.colours) return;
    c.imageSmoothingQuality = "low"; // it is a blur already
    c.globalCompositeOperation = "multiply";
    c.globalAlpha = 0.52;
    c.drawImage(this.colours, ...place);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 0.15;
    c.drawImage(this.colours, ...place);
    c.globalAlpha = 1;
  }
  sheet() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = BLOCK;
    return canvas;
  }
  borders(c, sets, box, s, px) {
    const paths = [new Path2D(), new Path2D(), new Path2D()];
    for (const { borders } of sets)
      for (const b of borders)
        if (meet(b.box, box)) curve(b.list, paths[b.size]);
    const line = (path, color, alpha, width, dash) => {
      c.strokeStyle = color;
      c.globalAlpha = alpha;
      c.lineWidth = width * px;
      c.setLineDash(dash.map((v) => v * px));
      c.stroke(path);
    };
    // Washed by hand along the edge, and then the pen.
    const near = Math.min(1, 0.4 + s / 24);
    line(paths[0], "#5b3a22", 0.13, 7 * near, []);
    line(paths[0], INK, 0.6, 1.2 * near, [6 * near, 4 * near]);
    line(paths[1], "#8a3a24", 0.2, 11 * near, []);
    line(paths[1], "#3d160d", 0.78, 1.9 * near, [
      11 * near,
      4 * near,
      1.5 * near,
      4 * near,
    ]);
    line(paths[2], "#a8662a", 0.17, 10 * near, []);
    line(paths[2], "#54290f", 0.75, 2.4 * near, [0.1, 6.5 * near]);
    c.setLineDash([]);
    c.globalAlpha = 1;
  }
  /** Roads: two banks of ink and the trodden earth between them. */
  ways(c, box, s, px) {
    const seen = this.roads.filter((r) => meet(r.box, box));
    if (!seen.length) return;
    const wide = Math.min(
      3.6 + Math.max(0, s - 40) * 0.06,
      Math.max(1, s * 0.13),
    );
    for (const [color, alpha, width] of [
      ["#3a2413", 0.72, wide + 1.7],
      ["#e2c892", 1, wide],
    ]) {
      c.strokeStyle = color;
      c.globalAlpha = alpha;
      c.lineWidth = width * px;
      for (const r of seen) c.stroke(r.path);
    }
    c.globalAlpha = 1;
  }
  /** Tooth of the paper and marks of the brush, always at the size of the eye. */
  grain(c, block, density) {
    this.paper ??= paper();
    const p = (this.cloth ??= c.createPattern(this.paper, "repeat"));
    p.setTransform(
      new DOMMatrix([
        1,
        0,
        0,
        1,
        -(block.x * BLOCK) % 256,
        -(block.y * BLOCK) % 256,
      ]),
    );
    c.globalAlpha = Math.min(0.42, 0.14 + density / 150);
    c.fillStyle = p;
    c.fillRect(0, 0, BLOCK, BLOCK);
    c.globalAlpha = 1;
  }
  /** Little trees where the land of the game is woodland. */
  groves(c, box, density, s) {
    const size = density * 0.2;
    c.globalAlpha = Math.min(0.62, (s - 18) / 7);
    for (let y = Math.max(0, Math.floor(box[1]) - 1); y <= box[3]; y++)
      for (let x = Math.max(0, Math.floor(box[0]) - 1); x <= box[2]; x++) {
        if (this.kinds[x + y * this.cols] !== 1 || x >= this.cols) continue;
        const luck = (n) => {
          const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5;
          return v - Math.floor(v);
        };
        for (let n = 0; n < 4; n++) {
          if (luck(n + 20) < 0.3) continue;
          const a = (x + 0.12 + luck(n) * 0.76 - box[0]) * density,
            b = (y + 0.2 + luck(n + 9) * 0.7 - box[1]) * density,
            r = size * (0.34 + luck(n + 5) * 0.2);
          c.fillStyle = "#1f1a0c59";
          c.beginPath();
          c.ellipse(a + r * 0.7, b + r * 0.75, r * 1.25, r * 0.4, 0, 0, 7);
          c.fill();
          c.fillStyle = "#454f2a";
          c.beginPath();
          c.arc(a, b, r, 0, 7);
          c.arc(a + r * 0.8, b + r * 0.25, r * 0.75, 0, 7);
          c.fill();
          c.fillStyle = "#7a7f47";
          c.beginPath();
          c.arc(a - r * 0.25, b - r * 0.3, r * 0.55, 0, 7);
          c.fill();
        }
      }
    c.globalAlpha = 1;
  }

  // Screen ---------------------------------------------------------------------
  /** Draws what the screen shows. `ox` and `oy` say where the map begins and `s`
   * how many pixels of the page a cell takes. */
  draw(c, { ox, oy, s, width, height, ratio }) {
    this.stamp++;
    const density = s * ratio;
    if (!this.now) this.now = { density, s, blocks: new Map() };
    else if (Math.abs(this.now.density / density - 1) > 1e-6) {
      // While the hand is zooming, what there is stretches.
      if (this.aim !== density) {
        this.aim = density;
        clearTimeout(this.rest);
        this.rest = setTimeout(() => this.settle(density, s), 110);
      }
    }
    const [W, H] = [width * ratio, height * ratio];
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "medium";
    this.below(c, ox * ratio, oy * ratio, density);
    // Blocks go past the edge of the country, but there is nothing there.
    c.save();
    c.beginPath();
    c.rect(ox * ratio, oy * ratio, this.cols * density, this.rows * density);
    c.clip();
    // Milliseconds for new blocks in this frame: few while the map moves.
    const still = this.from?.[0] === ox && this.from[1] === oy;
    this.from = [ox, oy];
    // A slow screen shows few frames, so each of them has to bring more.
    const now = performance.now(),
      gap = this.whole === false ? now - this.last : 0;
    this.last = now;
    let left = still ? Math.min(400, Math.max(40, gap / 2)) : 9;
    let whole = true;
    for (const layer of [this.before, this.now]) {
      if (!layer) continue;
      const z = density / layer.density,
        n = BLOCK * z,
        exact = Math.abs(z - 1) < 1e-6;
      const [x0, y0] = exact
        ? [Math.round(ox * ratio), Math.round(oy * ratio)]
        : [ox * ratio, oy * ratio];
      const most = [
        Math.ceil((this.cols * layer.density) / BLOCK) - 1,
        Math.ceil((this.rows * layer.density) / BLOCK) - 1,
      ];
      const from = [Math.floor(-x0 / n), Math.floor(-y0 / n)].map((v) =>
          Math.max(0, v),
        ),
        to = [Math.floor((W - x0) / n), Math.floor((H - y0) / n)].map((v, i) =>
          Math.min(most[i], v),
        );
      const seen = [];
      for (let y = from[1]; y <= to[1]; y++)
        for (let x = from[0]; x <= to[0]; x++) seen.push([x, y]);
      if (exact) {
        // From the middle outwards.
        const [mx, my] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
        seen.sort(
          (a, b) =>
            Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my),
        );
        this.need = Math.max(
          12,
          seen.length * (levelFor(density) / density) ** 2,
        );
      }
      for (const [x, y] of seen) {
        const key = x + "," + y;
        let b = layer.blocks.get(key);
        if (exact && (!b || b.stale)) {
          if (left > 0) {
            const began = performance.now();
            b ??= { x, y };
            layer.blocks.set(key, b);
            this.compose(b, density, s);
            left -= performance.now() - began;
          } else whole = false;
        }
        if (!b?.canvas) continue;
        b.used = this.stamp;
        if (exact) c.drawImage(b.canvas, x0 + x * BLOCK, y0 + y * BLOCK);
        else c.drawImage(b.canvas, x0 + x * n, y0 + y * n, n + 0.6, n + 0.6);
      }
      if (exact) this.forget(layer, seen.length * 2 + 8);
    }
    c.restore();
    if (!whole) this.refresh();
    else if (this.before && Math.abs(this.now.density / density - 1) < 1e-6)
      this.drop("before");
    this.whole = whole;
  }
  /** The entire country, small, under everything: nothing is ever empty. */
  below(c, x, y, density) {
    c.fillStyle = this.sea;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    if (!this.lines[0] || !this.water) return;
    if (!this.small) {
      const N = 4;
      const canvas = document.createElement("canvas");
      canvas.width = this.cols * N;
      canvas.height = this.rows * N;
      const k = canvas.getContext("2d", { alpha: false });
      k.drawImage(this.country, 0, 0, canvas.width, canvas.height);
      this.wash(k, [0, 0, canvas.width, canvas.height]);
      const shape = new Path2D();
      for (const w of this.lines[0].water) surface(w, shape);
      k.scale(N, N);
      const colour = k.createPattern(this.water, "no-repeat"),
        n = this.water.width / this.cols;
      colour.setTransform(new DOMMatrix([1 / n, 0, 0, 1 / n, 0, 0]));
      k.fillStyle = colour;
      k.fill(shape);
      this.small = canvas;
    }
    c.drawImage(this.small, x, y, this.cols * density, this.rows * density);
  }
  settle(density, s) {
    this.aim = 0;
    this.drop("before");
    this.before = this.now;
    this.now = { density, s, blocks: new Map() };
    this.refresh();
  }
  drop(name) {
    for (const b of this[name]?.blocks.values() ?? [])
      if (b.canvas && this.spare.length < 80) this.spare.push(b.canvas);
    this[name] = null;
  }
  forget(layer, most) {
    if (layer.blocks.size <= most) return;
    const old = [...layer.blocks].sort((a, b) => a[1].used - b[1].used);
    for (const [key, b] of old.slice(0, layer.blocks.size - most)) {
      if (b.used === this.stamp) break;
      if (b.canvas) this.spare.push(b.canvas);
      layer.blocks.delete(key);
    }
  }
}

/** A square of rough paper with strokes of a dry brush. */
function paper() {
  const N = 256,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const c = canvas.getContext("2d"),
    data = c.createImageData(N, N);
  let seed = 1829;
  const luck = () =>
    (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const field = (sx, sy) => {
    const a = Float32Array.from({ length: N * N }, luck),
      b = new Float32Array(N * N);
    for (const [from, to, dx, dy, r] of [
      [a, b, 1, 0, sx],
      [b, a, 0, 1, sy],
    ])
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          let sum = 0;
          for (let k = -r; k <= r; k++)
            sum +=
              from[((x + dx * k + N) % N) + ((y + dy * k + N) % N) * N] *
              (r + 1 - Math.abs(k));
          to[x + y * N] = sum / (r + 1) ** 2;
        }
    let sq = 0;
    for (const v of a) sq += (v - 0.5) ** 2;
    const k = 1 / Math.sqrt(sq / a.length);
    return a.map((v) => (v - 0.5) * k);
  };
  const fine = field(0, 0),
    tooth = field(1, 1),
    strokes = field(9, 1),
    blots = field(7, 6);
  for (let n = 0; n < N * N; n++) {
    const v = 128 + fine[n] * 7 + tooth[n] * 13 + strokes[n] * 7 + blots[n] * 9;
    // Light or shadow, more of it the farther from grey.
    const tone = v > 128 ? 255 : 0;
    data.data.set([tone, tone, tone, Math.abs(v - 128) * 2], n * 4);
  }
  c.putImageData(data, 0, 0);
  return canvas;
}
