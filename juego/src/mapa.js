import mapSrc from "../art/mapa.webp";
import iconSrc from "../art/iconos.webp";
import { roads, routeOf, stops, trace, whereabouts } from "./caminos.js";
import { clamp } from "./game.js";
import { ago, Mist } from "./niebla.js";
import { HOMES, isRaid, NATIONS, territories, WITHIN } from "./naciones.js";
import { livery, EMPIRE, NOBODY } from "./world.js";
import { dye, sheets, spot, COLS as SHEET } from "./icons.js";

export const provinces = [
  "",
  "Buenos Aires",
  "Santa Fe",
  "Entre Ríos",
  "Corrientes",
  "Córdoba",
  "Santiago del Estero",
  "Tucumán",
  "Salta",
  "Catamarca",
  "La Rioja",
  "San Juan",
  "Mendoza",
  "San Luis",
  "Banda Oriental",
  "Paraguay",
  "La Paz",
  "Cochabamba",
  "Chuquisaca",
  "Potosí",
  "Santa Cruz",
  "Coquimbo",
  "Santiago de Chile",
  "Concepción",
  "Rio Grande do Sul",
  "São Paulo",
  "Mato Grosso",
];
provinces[30] = "Gran Chaco";
provinces[31] = "Tierra Adentro";
const GOODS = ["alimento", "madera", "oro", "piedra", "cueros"];
const RICH = 11; // from this close the rich lands are marked
const GRID = 12; // and from this one the cells
export const terrains = ["Pampa", "Monte", "Sierra", "Costa de río"];

const CARTS = new Set(["comercio", "venta", "fundar", "abasto", "puesto"]);
/** The turns of a route, without the shares of time. */
const turns = (route) => {
  const points = [];
  for (let n = 0; n < route.length; n += 3)
    points.push([route[n], route[n + 1]]);
  return points;
};
/** Somebody seen on the move keeps going until their next turn. */
export const drift = ({ x, y, vx, vy, since, until }, now) => {
  const minutes = Math.max(0, Math.min(now, until) - since) / 60_000;
  return [x + vx * minutes, y + vy * minutes];
};

/** The viceroyalty, painted once and drawn again only when something moves. */
export class Chart {
  constructor(canvas, rule, pick) {
    Object.assign(this, { canvas, rule, pick });
    this.c = canvas.getContext("2d");
    [this.cols, this.rows] = [rule(23, 0), rule(23, 1)];
    this.land = [];
    this.bands = [];
    const sums = [];
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const code = rule(13, x, y),
          p = code % 32,
          level = rule(15, x, y);
        this.land.push(p);
        if (level) this.bands.push([x, y, level]);
        const s = (sums[p] ??= [0, 0, 0]);
        s[0] += x + 0.5;
        s[1] += y + 0.5;
        s[2]++;
      }
    this.centres = sums.map(([x, y, n]) => [x / n, y / n]);
    this.x = this.cols / 2;
    this.y = this.rows / 2;
    this.scale = 0;
    this.inset = { right: 0, bottom: 0, top: 44 };
    this.towns = [];
    this.marches = [];
    this.deals = [];
    this.rich = [];
    this.dry = new Set();
    this.cleared = new Set();
    this.posts = [];
    this.armies = [];
    this.rides = [];
    this.camps = [];
    this.homelands = territories(rule);
    this.ring = null; // what would be seen or stopped from a place
    this.preview = null; // the way of whoever is about to be sent
    this.pointers = new Map();
    this.mist = new Mist(this.cols, this.rows);
    this.paths = new Path2D();
    for (const cells of roads) trace(this.paths, cells);
    this.tint = document.createElement("canvas");
    this.tint.width = this.cols;
    this.tint.height = this.rows;
    this.load();
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.moved = this.pointers.size > 1 ? 99 : 0;
    };
    canvas.onpointermove = (e) => this.move(e);
    canvas.onpointerup = canvas.onpointercancel = (e) => {
      if (!this.pointers.delete(e.pointerId) || e.type !== "pointerup") return;
      if (this.moved < 7 && e.button === 0) {
        const cell = this.near(e.clientX, e.clientY);
        if (cell) this.pick(...cell);
      }
    };
    // The board opens under the finger, and the click that browsers send after a
    // touch would press whatever is there by then.
    canvas.ontouchend = (e) => e.cancelable && e.preventDefault();
    canvas.onwheel = (e) => {
      e.preventDefault();
      this.zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY);
    };
  }
  async load() {
    const get = async (src) =>
      createImageBitmap(await (await fetch(src)).blob());
    const [map, icons] = await Promise.all([get(mapSrc), get(iconSrc)]);
    // The painting is only half opaque in weight: keep one copy, no mipmaps.
    this.map = map;
    this.icons = icons;
    this.redraw();
  }
  move(e) {
    const from = this.pointers.get(e.pointerId);
    if (!from) return;
    const to = [e.clientX, e.clientY];
    const other = [...this.pointers].find(([id]) => id !== e.pointerId)?.[1];
    this.pointers.set(e.pointerId, to);
    this.moved += Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (other) {
      const far = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      this.zoom(
        far(to) / far(from),
        (to[0] + other[0]) / 2,
        (to[1] + other[1]) / 2,
      );
    } else if (this.moved >= 7) {
      this.x -= (to[0] - from[0]) / this.scale;
      this.y -= (to[1] - from[1]) / this.scale;
      this.redraw();
    }
  }
  zoom(by, px, py) {
    const [x, y] = this.at(px, py);
    this.scale = clamp(this.scale * by, this.least, 40);
    const [a, b] = this.at(px, py);
    this.x += x - a;
    this.y += y - b;
    this.redraw();
  }
  /** Free part of the screen, between the bars and the board. */
  get box() {
    // Asking the window for its size is slow, and a drawing asks a lot.
    if (this.held) return this.held;
    const { right, bottom, top } = this.inset;
    return [innerWidth - right, innerHeight - bottom - top, top];
  }
  get least() {
    const [w, h] = this.box;
    return Math.min(w / this.cols, h / this.rows);
  }
  at(px, py) {
    const [w, h, top] = this.box;
    return [
      this.x + (px - w / 2) / this.scale,
      this.y + (py - top - h / 2) / this.scale,
    ];
  }
  screen(x, y) {
    const [w, h, top] = this.box;
    return [
      w / 2 + (x - this.x) * this.scale,
      top + h / 2 + (y - this.y) * this.scale,
    ];
  }
  go(x, y, scale) {
    this.x = x + 0.5;
    this.y = y + 0.5;
    if (scale) this.scale = clamp(Math.max(scale, this.scale), this.least, 40);
    this.redraw();
  }
  /** Close enough to see the rich lands. */
  closer() {
    if (this.scale > RICH) return;
    this.scale = RICH + 3;
    this.redraw();
  }
  /** The place somebody meant: a landmark close to the finger, or the cell. */
  near(px, py) {
    const [x, y] = this.at(px, py);
    let best = [Math.floor(x), Math.floor(y)],
      reach = Math.max(0.75, 19 / this.scale);
    const marks = [
      ...this.towns.map((t) => [t.x, t.y, t.city ? 0.7 : 0.85]),
      ...this.posts.map((p) => [p.x, p.y, 0.85]),
      ...this.deals.map((d) => [d.x, d.y, 0.8]),
      ...this.camps.map((p) => [p.x, p.y, 0.9]),
      ...(this.scale > 9 ? this.bands : []).map(([a, b]) => [a, b, 1.3]),
      ...(this.scale > RICH ? this.rich : []).map(([a, b]) => [a, b, 1.3]),
    ];
    for (const [a, b, weight] of marks) {
      const d = Math.hypot(a + 0.5 - x, b + 0.5 - y) * weight;
      if (d < reach) {
        reach = d;
        best = [a, b];
      }
    }
    const inside =
      best[0] >= 0 &&
      best[1] >= 0 &&
      best[0] < this.cols &&
      best[1] < this.rows;
    return inside ? best : null;
  }
  update({
    towns,
    cleared,
    marches,
    me,
    province = 0,
    deals = [],
    dry = [],
    posts = [],
    armies = [],
    rides = [],
    camps = [],
    sight = null,
  }) {
    this.deals = deals;
    this.dry = new Set(dry.map(([p]) => p));
    this.towns = towns;
    this.marches = marches;
    Object.assign(this, { posts, armies, rides, camps, sight });
    if (sight) this.mist.lift(sight);
    this.me = me;
    this.province = province;
    this.cleared = new Set(cleared.map(([x, y]) => x + y * this.cols));
    // Each province wears the colour of the faction that rules its city.
    const rulers = [];
    for (const t of towns) if (t.city) rulers[t.city] = t.faction;
    const c = this.tint.getContext("2d"),
      img = c.createImageData(this.cols, this.rows);
    this.land.forEach((p, i) => {
      const f = p && p < 27 ? (rulers[p] ?? -1) : -1;
      const chosen = province && p === province;
      // Dry land shows in stripes, over the colour of whoever rules it.
      const stripe =
        this.dry.has(p) &&
        ((i % this.cols) + Math.floor(i / this.cols)) % 6 < 3;
      if (f < 0 && !chosen && !stripe) return;
      const css = chosen ? "#ece4d2" : stripe ? "#e0a13c" : livery[f].css;
      for (let k = 0; k < 3; k++)
        img.data[i * 4 + k] = parseInt(css.slice(1 + k * 2, 3 + k * 2), 16);
      img.data[i * 4 + 3] = chosen ? 105 : stripe ? 150 : 92;
    });
    c.putImageData(img, 0, 0);
    this.redraw();
  }
  select(cell) {
    this.chosen = cell;
    this.redraw();
  }
  redraw() {
    if (this.waiting) return;
    this.waiting = true;
    requestAnimationFrame(() => {
      this.waiting = false;
      if (this.canvas.hidden) return;
      const began = performance.now();
      this.draw();
      this.cost = performance.now() - began;
    });
  }
  sheet(skin) {
    if (sheets[skin]) return sheets[skin];
    dye(skin).then(() => this.redraw());
    return this.icons;
  }
  icon(name, skin, x, y, size) {
    const sheet = this.sheet(skin),
      [u, v] = spot(name),
      n = sheet.width / SHEET;
    this.c.drawImage(
      sheet,
      u * n,
      v * n,
      n,
      n,
      x - size / 2,
      y - size * 0.62,
      size,
      size,
    );
  }
  plate(text, x, y, { bar, bold, alpha = 1 }) {
    const { c } = this;
    c.font = `${bold ? 700 : 500} ${bold ? 13 : 12}px Archivo, sans-serif`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    const w = c.measureText(text).width + 12,
      left = Math.round(x - w / 2),
      top = Math.round(y);
    c.globalAlpha = 0.86 * alpha;
    c.fillStyle = "#171411";
    c.fillRect(left, top, w, 18);
    c.globalAlpha = alpha;
    if (bar) {
      c.fillStyle = bar;
      c.fillRect(left, top + 16, w, 3);
    }
    c.fillStyle = bold ? "#fff8e8" : "#ece4d2";
    c.fillText(text, left + 6, top + 9);
    c.globalAlpha = 1;
  }
  draw() {
    const { c, canvas, map } = this;
    if (!map) return;
    this.held = null;
    this.held = this.box;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const [W, H] = [innerWidth, innerHeight];
    if (canvas.width !== Math.round(W * ratio)) canvas.width = W * ratio;
    if (canvas.height !== Math.round(H * ratio)) canvas.height = H * ratio;
    this.scale ||= this.least;
    this.scale = Math.max(this.scale, this.least);
    this.x = clamp(this.x, 0, this.cols);
    this.y = clamp(this.y, 0, this.rows);
    const s = this.scale,
      [ox, oy] = this.screen(0, 0);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Out there the sea is under the same mist.
    const sea = this.sight ? "#2a3439" : "#263740";
    c.fillStyle = sea;
    c.fillRect(0, 0, W, H);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    const size = [this.cols * s, this.rows * s];
    c.drawImage(map, ox, oy, ...size);
    c.globalCompositeOperation = "multiply";
    c.drawImage(this.tint, ox, oy, ...size);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 0.5;
    c.drawImage(this.tint, ox, oy, ...size);
    c.globalAlpha = 1;
    this.ways(s, ox, oy);
    if (this.sight) {
      c.imageSmoothingQuality = "medium";
      c.drawImage(this.mist.canvas, ox, oy, ...size);
    }
    if (s > GRID) this.grid(s);
    // The painting melts into the sea around it.
    const fade = Math.min(60, 7 * s);
    for (const [x, y, w, h, dx, dy] of [
      [ox, oy, fade, size[1], 1, 0],
      [ox + size[0], oy, -fade, size[1], -1, 0],
      [ox, oy, size[0], fade, 0, 1],
      [ox, oy + size[1], size[0], -fade, 0, -1],
    ]) {
      const g = c.createLinearGradient(x, y, x + dx * fade, y + dy * fade);
      g.addColorStop(0, sea);
      g.addColorStop(1, `${sea}00`);
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    }
    this.homes(s);
    this.names(s);
    if (s > 7) this.stages(s);
    if (s > RICH) this.wealth(s);
    if (s > 9) this.outlaws(s);
    if (this.chosen) {
      const [x, y] = this.screen(...this.chosen);
      c.strokeStyle = "#ece4d2";
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, s - 2, s - 2);
    }
    if (this.ring) {
      const { x, y, far, square } = this.ring,
        [a, b] = this.screen(x + 0.5, y + 0.5);
      c.beginPath();
      if (square)
        c.rect(
          a - (far + 0.5) * s,
          b - (far + 0.5) * s,
          (far * 2 + 1) * s,
          (far * 2 + 1) * s,
        );
      else c.arc(a, b, (far + 0.5) * s, 0, 7);
      c.fillStyle = "#f3d68c1c";
      c.fill();
      c.strokeStyle = "#f3d68c";
      c.lineWidth = 1.5;
      c.setLineDash([5, 5]);
      c.stroke();
      c.setLineDash([]);
    }
    for (const d of this.deals) {
      const [x, y] = this.screen(d.x + 0.5, d.y + 0.5);
      this.icon("carreta", NOBODY, x, y, clamp(s * 2, 24, 46));
      if (s > 9) this.plate("Contrabandistas", x, y + clamp(s, 12, 22), {});
    }
    this.labels = [];
    if (this.preview) this.way(this.preview, s);
    this.columns(s);
    for (const p of this.dry) {
      const [x, y] = this.screen(...this.centres[p]);
      this.labels.push({
        text: "Sequía",
        x,
        below: y + s * 2.4,
        above: y - s * 2.4 - 18,
        rank: 50,
        look: { bar: "#e0a13c" },
      });
    }
    for (const p of this.camps) this.toldos(p, s);
    for (const p of this.posts) this.lookout(p, s);
    for (const t of [...this.towns].sort(
      (a, b) => a.y - b.y || a.city - b.city,
    ))
      this.settlement(t, s);
    this.plates();
    this.held = null;
  }
  /** Names give way to more important ones instead of piling up. */
  plates() {
    const taken = [];
    this.c.font = "700 13px Archivo, sans-serif";
    const wide = this.labels.map((l) => this.c.measureText(l.text).width + 14);
    this.labels
      .map((l, i) => ({ ...l, w: wide[i] }))
      .sort((a, b) => b.rank - a.rank)
      .forEach(({ text, x, below, above, look, w }) => {
        const free = (top) =>
          !taken.some(
            ([a, b, n]) =>
              Math.abs(a - x) < (n + w) / 2 && Math.abs(b - top) < 21,
          );
        const top = [below, above].find(free);
        if (top === undefined) return;
        taken.push([x, top, w]);
        this.plate(text, x, top, look);
      });
  }
  names(s) {
    const { c } = this;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `700 ${clamp(s * 3.4, 13, 34)}px Unna, serif`;
    c.fillStyle = "#1b1712";
    c.globalAlpha = 0.4;
    if (s > 3.4)
      this.centres.forEach(([x, y], p) => {
        // Beyond the provinces the nations sign with their own name.
        if (!provinces[p] || p >= 30) return;
        c.fillText(provinces[p], ...this.screen(x, y));
      });
    c.globalAlpha = 1;
  }
  /** Free lands that give almost only one thing, with a token of what it is. */
  wealth(s) {
    const { c } = this,
      { innerWidth, innerHeight } = window,
      size = clamp(s * 1.25, 17, 32);
    for (const [x, y, kind] of this.rich) {
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -20 || b < -20 || a > innerWidth + 20 || b > innerHeight + 20)
        continue;
      c.beginPath();
      c.arc(a, b, size / 2, 0, 7);
      c.fillStyle = "#171411d8";
      c.fill();
      c.strokeStyle = "#e8b45c";
      c.lineWidth = 1.5;
      c.stroke();
      this.icon(GOODS[kind], this.me, a, b + size * 0.1, size * 0.84);
    }
  }
  outlaws(s) {
    const { c } = this,
      { innerWidth, innerHeight } = window,
      size = clamp(s * 2, 20, 46);
    for (const [x, y, level] of this.bands) {
      if (this.cleared.has(x + y * this.cols)) continue;
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -20 || b < -20 || a > innerWidth + 20 || b > innerHeight + 20)
        continue;
      if (s < 20) {
        c.fillStyle = "#3a1c15b0";
        c.beginPath();
        c.arc(a, b, 1.6 + level * 0.55, 0, 7);
        c.fill();
        continue;
      }
      const empire = this.land[x + y * this.cols] >= 24;
      this.icon(
        level > 3 ? "jinete" : "lancero",
        empire ? EMPIRE : NOBODY,
        a,
        b,
        size,
      );
      if (s > 23)
        this.plate(String(level), a + size * 0.34, b + size * 0.1, {});
    }
  }
  /** The roads of the time, as in the maps of the time. */
  ways(s, ox, oy) {
    const { c } = this,
      wide = clamp(0.13 + 0.5 / s, 0.16, 0.6);
    c.save();
    c.translate(ox, oy);
    c.scale(s, s);
    c.lineCap = c.lineJoin = "round";
    for (const [color, width] of [
      ["#3a2a1b8c", wide * 1.9],
      ["#d9bd8a", wide],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(this.paths);
    }
    c.restore();
  }
  /** The cells, that show up as one gets near. */
  grid(s) {
    const { c } = this,
      [x0, y0] = this.at(0, 0).map(Math.floor),
      [x1, y1] = this.at(innerWidth, innerHeight).map(Math.ceil);
    c.beginPath();
    for (let x = Math.max(0, x0); x <= Math.min(this.cols, x1); x++) {
      const [a] = this.screen(x, 0);
      c.moveTo(Math.round(a) + 0.5, 0);
      c.lineTo(Math.round(a) + 0.5, innerHeight);
    }
    for (let y = Math.max(0, y0); y <= Math.min(this.rows, y1); y++) {
      const [, b] = this.screen(0, y);
      c.moveTo(0, Math.round(b) + 0.5);
      c.lineTo(innerWidth, Math.round(b) + 0.5);
    }
    c.strokeStyle = "#1b1712";
    c.globalAlpha = clamp((s - GRID) / 12, 0, 1) * 0.2;
    c.lineWidth = 1;
    c.stroke();
    c.globalAlpha = 1;
  }
  /** Postas, fords and passes along the roads. */
  stages(s) {
    const { c } = this,
      { innerWidth, innerHeight } = window,
      r = clamp(s * 0.26, 2.6, 6.5);
    for (const [x, y, kind, name] of stops) {
      const [a, b] = this.screen(x + 0.5, y + 0.5);
      if (a < -60 || b < -20 || a > innerWidth + 60 || b > innerHeight + 20)
        continue;
      c.fillStyle = "#d9bd8a";
      c.strokeStyle = "#2a1d12";
      c.lineWidth = 1.6;
      c.beginPath();
      // A house with its roof, two waves or a gap between two hills.
      if (kind === 0) {
        c.moveTo(a - r, b + r * 0.8);
        c.lineTo(a - r, b - r * 0.2);
        c.lineTo(a, b - r);
        c.lineTo(a + r, b - r * 0.2);
        c.lineTo(a + r, b + r * 0.8);
        c.closePath();
        c.fill();
      } else if (kind === 1) {
        for (const d of [-0.45, 0.45]) {
          c.moveTo(a - r * 1.3, b + d * r);
          c.bezierCurveTo(
            a - r * 0.4,
            b + (d - 1) * r,
            a + r * 0.4,
            b + (d + 1) * r,
            a + r * 1.3,
            b + d * r,
          );
        }
      } else {
        c.moveTo(a - r * 1.5, b + r * 0.8);
        c.lineTo(a - r * 0.75, b - r);
        c.lineTo(a, b + r * 0.8);
        c.lineTo(a + r * 0.75, b - r);
        c.lineTo(a + r * 1.5, b + r * 0.8);
      }
      c.stroke();
      if (s > 19) {
        c.font = "italic 500 12px Unna, serif";
        c.textAlign = "center";
        c.textBaseline = "top";
        c.lineWidth = 3;
        c.strokeStyle = "#d8c49ecc";
        c.strokeText(name, a, b + r + 3);
        c.fillStyle = "#1b1712";
        c.fillText(name, a, b + r + 3);
      }
    }
  }
  /** Turns of a route, from one of them on, as a line on the screen. */
  line(points) {
    const { c } = this;
    c.beginPath();
    points.forEach(([x, y], n) => {
      const at = this.screen(x + 0.5, y + 0.5);
      if (!n) c.moveTo(...at);
      else if (n < points.length - 1) {
        const [a, b] = this.screen(
          (x + points[n + 1][0]) / 2 + 0.5,
          (y + points[n + 1][1]) / 2 + 0.5,
        );
        c.quadraticCurveTo(...at, a, b);
      } else c.lineTo(...at);
    });
  }
  dashes(points, css, alpha = 1) {
    const { c } = this;
    c.lineCap = c.lineJoin = "round";
    c.globalAlpha = alpha;
    this.line(points);
    for (const [color, width] of [
      ["#140f0daa", 5],
      [css, 2.2],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash([2, 7]);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;
  }
  /** The way somebody would take, before sending them. */
  way({ route, note, hostile }, s) {
    const points = turns(route);
    if (points.length < 2) return;
    this.line(points);
    const { c } = this;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = "#140f0d99";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = hostile ? "#ff8a6b" : "#f3d68c";
    c.lineWidth = 2.6;
    c.stroke();
    if (!note) return;
    const [x, y] = points[Math.floor(points.length / 2)],
      [a, b] = this.screen(x + 0.5, y + 0.5);
    this.labels.push({
      text: note,
      x: a,
      below: b + s * 0.3 + 6,
      above: b - s * 0.3 - 24,
      rank: 98,
      look: { bar: "#f3d68c", bold: true },
    });
  }
  /** Everybody on the move: mine by their route, the rest where they are. */
  columns(s) {
    const now = this.clock(),
      size = clamp(s * 2.2, 26, 48);
    for (const r of this.rides) {
      const { x, y, passed } = whereabouts(r, now);
      this.dashes(
        [[x, y], ...turns(r.route).slice(passed / 3)],
        "#d8e0b8",
        0.7,
      );
      this.rider(x, y, this.me, size * 0.72);
    }
    for (const m of this.marches) {
      // Whoever comes from an unknown place is not on the map until seen.
      if (m.unseen || m.depart > now) continue;
      const { x, y, passed } = whereabouts(m, now);
      const ahead = turns(routeOf(m)).slice(passed / 3);
      const chasqui = m.kind === "chasqui";
      this.dashes(
        [[x, y], ...ahead],
        m.hostile ? "#e0432c" : chasqui ? "#d8e0b8" : "#fff3d6",
        chasqui ? 0.75 : 1,
      );
      this.rider(
        x,
        y,
        m.hostile ? 2 : this.me,
        chasqui ? size * 0.72 : size,
        CARTS.has(m.kind) ? "carreta" : isRaid(m.user) ? "lanza" : "jinete",
      );
    }
    for (const a of this.armies) {
      const [x, y] = drift(a, now);
      this.rider(
        x,
        y,
        a.faction >= 0 ? a.faction : NOBODY,
        size,
        a.cart ? "carreta" : "jinete",
      );
      if (s < 9) continue;
      const [px, py] = this.screen(x + 0.5, y + 0.5);
      this.labels.push({
        text: a.size === null ? a.user : `${a.user}: ${a.size}`,
        x: px,
        below: py + size * 0.36,
        above: py - size * 0.6 - 18,
        rank: 60,
        look: { bar: a.faction >= 0 ? livery[a.faction].css : "" },
      });
    }
  }
  rider(x, y, skin, size, icon = "jinete") {
    this.icon(icon, skin, ...this.screen(x + 0.5, y + 0.5), size);
  }
  /** The lands of the nations: no line on the ground, only a wash that fades
   * and a name, because nobody had a fence there. */
  homes(s) {
    const { c } = this;
    c.lineJoin = "round";
    for (const { id, corners } of this.homelands) {
      c.beginPath();
      corners.forEach((from, i) => {
        const to = corners[(i + 1) % corners.length],
          half = this.screen((from[0] + to[0]) / 2, (from[1] + to[1]) / 2);
        if (i) c.quadraticCurveTo(...this.screen(...from), ...half);
        else c.moveTo(...half);
      });
      c.quadraticCurveTo(
        ...this.screen(...corners[0]),
        ...this.screen(
          (corners[0][0] + corners[1][0]) / 2,
          (corners[0][1] + corners[1][1]) / 2,
        ),
      );
      c.fillStyle = id === this.folk ? "#f0d9a838" : "#c98f4a1e";
      c.fill();
      c.strokeStyle = id === this.folk ? "#f3d68c" : "#7a4a22";
      c.globalAlpha = id === this.folk ? 0.9 : 0.42;
      c.lineWidth = clamp(s * 0.22, 1.2, 2.4);
      c.setLineDash([1, 6]);
      c.lineCap = "round";
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 1;
    }
    if (s < 3.4) return;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const write = (text, x, y, size, alpha) => {
      c.font = `italic 700 ${size}px Unna, serif`;
      c.globalAlpha = alpha;
      c.lineWidth = 3;
      c.strokeStyle = "#e3cfa6";
      c.strokeText(text, ...this.screen(x, y));
      c.fillStyle = "#54290f";
      c.fillText(text, ...this.screen(x, y));
    };
    for (const { id, x, y } of this.homelands)
      write(NATIONS[id].name, x, y, clamp(s * 2.3, 12, 26), 0.72);
    if (s > 6)
      for (const [name, x, y] of WITHIN)
        write(name, x, y, clamp(s * 1.5, 11, 19), 0.6);
    c.globalAlpha = 1;
  }
  /** Where some of them camp now, or did when somebody saw them. */
  toldos(p, s) {
    const [x, y] = this.screen(p.x + 0.5, p.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const size = clamp(s * 2.3, 20, 58),
      since = p.at ? this.clock() - p.at : 0;
    this.c.globalAlpha = p.at ? 0.62 : 1;
    this.icon(HOMES[this.rule(94, p.nation, 3)], NOBODY, x, y, size);
    this.c.globalAlpha = 1;
    if (s < 8) return;
    const { camp } = NATIONS[p.nation];
    this.labels.push({
      text: p.at ? `${camp}, ${ago(since)}` : camp,
      x,
      below: y + size * 0.33,
      above: y - size * 0.6 - 14,
      rank: 40,
      look: { bar: "#c98f4a", alpha: p.at ? 0.75 : 1 },
    });
  }
  /** A mangrullo or an outpost. */
  lookout(p, s) {
    const [x, y] = this.screen(p.x + 0.5, p.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const size = clamp(s * 2, 18, 50);
    this.c.globalAlpha = p.at || p.empty ? 0.6 : 1;
    this.icon(
      p.kind === 2 ? "cuartel" : "mangrullo",
      p.faction >= 0 ? p.faction : NOBODY,
      x,
      y,
      size,
    );
    this.c.globalAlpha = 1;
    if (!(s > 15 || (p.mine && s > 8))) return;
    this.labels.push({
      text: p.at ? `${p.name}, ${ago(this.clock() - p.at)}` : p.name,
      x,
      below: y + size * 0.33,
      above: y - size * 0.6 - 14,
      rank: p.mine ? 90 : 30,
      look: {
        bar: p.faction >= 0 ? livery[p.faction].css : "",
        alpha: p.at ? 0.75 : 1,
      },
    });
  }
  settlement(t, s) {
    const [x, y] = this.screen(t.x + 0.5, t.y + 0.5);
    if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80)
      return;
    const weight = t.city ? this.rule(28, t.city) : 0;
    const empire = this.land[t.x + t.y * this.cols] >= 24;
    const skin = t.faction >= 0 ? t.faction : empire ? EMPIRE : NOBODY;
    const size = t.city
      ? clamp(s * (2 + weight * 0.35), 16 + weight * 2.4, 74)
      : clamp(s * 1.9, 9, 48);
    // Places out of sight are drawn as they were, and paler.
    const { c } = this;
    c.globalAlpha = t.at > 0 ? 0.62 : t.at < 0 ? 0.8 : 1;
    this.icon(t.city ? "comandancia" : "casa", skin, x, y, size);
    c.globalAlpha = 1;
    const label = t.city
      ? s > 6 || (s > 4 && weight > 1) || weight > 3
      : t.mine || s > 17;
    if (label)
      this.labels.push({
        text:
          t.at > 0 && s > 15
            ? `${t.name}, ${ago(this.clock() - t.at)}`
            : t.name,
        x,
        below: y + size * 0.33,
        above: y - size * 0.55 - 14,
        rank: t.mine ? 99 : weight,
        look: {
          bar: t.faction >= 0 ? livery[t.faction].css : "",
          bold: t.mine,
          alpha: t.at > 0 ? 0.72 : t.city || t.mine ? 1 : 0.85,
        },
      });
  }
}
