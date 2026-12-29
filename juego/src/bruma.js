// The fog over a battlefield: what your people do not see. The rules decide who
// is in sight; this only paints it, five times per second, and the graphics card
// goes from one picture to the next.
//
// It hides things on this screen and nothing else. Every browser runs the whole
// battle, so one that somebody modified could show the other side.
import { SCREEN } from "./monte.js";
export const COLS = 80,
  ROWS = 64; // one point for each pace of the field
const EVERY = 200; // ms between looks
const EDGE = 1.6; // paces that the border takes to close

/** How much of each point the eyes reach, from 0 to 255. Each one is
 * [x, z, how far], in paces of the field. `trees` marks the points of a wood,
 * where nobody sees far. */
export function lift(eyes, out = new Uint8Array(COLS * ROWS), trees = null) {
  out.fill(0);
  const done = new Set();
  for (const [x, z, far] of eyes) {
    const a = Math.round((x + COLS / 2) * 2) / 2,
      b = Math.round((z + ROWS / 2) * 2) / 2,
      key = `${a} ${b} ${far.toFixed(1)}`;
    // In a crowd many see the same.
    if (done.has(key)) continue;
    done.add(key);
    const most = far + EDGE / 2;
    for (
      let row = Math.max(0, Math.floor(b - most));
      row < Math.min(ROWS, b + most);
      row++
    )
      for (
        let col = Math.max(0, Math.floor(a - most));
        col < Math.min(COLS, a + most);
        col++
      ) {
        const i = row * COLS + col;
        if (out[i] === 255) continue;
        const d = Math.hypot(col + 0.5 - a, row + 0.5 - b),
          reach = trees?.[i] ? Math.min(most, SCREEN + EDGE / 2) : most,
          v = Math.min(1, (reach - d) / EDGE) * 255;
        if (v > out[i]) out[i] = v;
      }
  }
  return out;
}

export class Veil {
  constructor(game) {
    this.game = game;
    this.now = new Uint8Array(COLS * ROWS);
    /** Before and after, side by side, for the graphics card. */
    this.pair = new Uint8Array(COLS * ROWS * 2);
    this.at = -Infinity;
    this.fresh = false;
    this.share = 1;
    this.trees = game.woods.length
      ? Uint8Array.from({ length: COLS * ROWS }, (_, i) =>
          game.wood(
            (i % COLS) + 0.5 - COLS / 2,
            Math.floor(i / COLS) + 0.5 - ROWS / 2,
          ),
        )
      : null;
  }
  /** Looks again if it is time. Says whether the picture changed. */
  look(t) {
    const past = t - this.at;
    this.share = Math.min(1, past / EVERY);
    if (past < EVERY) return false;
    const first = this.at === -Infinity,
      { game, now, pair } = this;
    this.at = t;
    this.share = first ? 1 : 0;
    for (let i = 0; i < now.length; i++) pair[i * 2] = now[i];
    if (game.over) now.fill(255);
    else lift(game.eyes(), now, this.trees);
    for (let i = 0; i < now.length; i++) pair[i * 2 + 1] = now[i];
    this.fresh = true;
    return true;
  }
  /** Is this place in sight? For shots, dust and noises. */
  clear(x, z) {
    const col = Math.floor(x + COLS / 2),
      row = Math.floor(z + ROWS / 2);
    return (this.now[row * COLS + col] ?? 0) > 100;
  }
  /** The same, small, to lay over the chart. */
  shade() {
    if (!this.fresh) return this.canvas;
    this.fresh = false;
    if (!this.canvas) {
      this.canvas = document.createElement("canvas");
      this.canvas.width = COLS;
      this.canvas.height = ROWS;
      this.brush = this.canvas.getContext("2d");
      this.image = this.brush.createImageData(COLS, ROWS);
    }
    const { data } = this.image;
    for (let i = 0; i < this.now.length; i++) {
      data[i * 4] = 24;
      data[i * 4 + 1] = 27;
      data[i * 4 + 2] = 28;
      data[i * 4 + 3] = (255 - this.now[i]) * 0.58;
    }
    this.brush.putImageData(this.image, 0, 0);
    return this.canvas;
  }
}

// Low mist, not a black curtain: the country is always known.
export const veilFS = `#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 pos;out vec4 color;
uniform sampler2D mist;uniform sampler2DArray tile;uniform float share,clock,grain;
void main(){
 vec2 v=texture(mist,pos/vec2(${COLS}.,${ROWS}.)+.5).rg;
 float hid=1.-mix(v.r,v.g,share);
 if(hid<.004)discard;
 float soft=textureLod(tile,vec3((pos-vec2(clock*.35,clock*.1))*.021,grain),2.).b;
 float a=hid*(.5+(soft-.5)*.22);
 color=vec4(vec3(.17,.19,.2)*a,a);}`;
