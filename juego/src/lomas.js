import { FLAT } from "./luz.js";
// The hills of a battlefield, as the picture needs them. Their height is a rule
// (see lomas.blood): here it is only sampled once, for the graphics card and
// for whatever stands on the ground.

const TALL = 41 / Math.hypot(38, 41);
/** How far up the picture one unit of height goes, as units of ground. */
export const RISE = TALL / FLAT;
/** The ground that is sampled, and how finely. */
export const WIDE = 80,
  DEEP = 64,
  FINE = 2;
const COLS = WIDE * FINE,
  ROWS = DEEP * FINE;
export const SIZE = [COLS, ROWS];
/** From here up, somebody stands on high ground. */
export const HIGH = 0.6;

export class Relief {
  /** `height(x, z)` is that of the rules. */
  constructor(height) {
    this.grid = new Float32Array(COLS * ROWS);
    for (let row = 0; row < ROWS; row++)
      for (let col = 0; col < COLS; col++)
        this.grid[row * COLS + col] = height(
          (col + 0.5) / FINE - WIDE / 2,
          (row + 0.5) / FINE - DEEP / 2,
        );
  }
  cell(col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return 0;
    return this.grid[row * COLS + col];
  }
  /** Height of a place, between the samples as the card does it. */
  at(x, z) {
    const u = (x + WIDE / 2) * FINE - 0.5,
      v = (z + DEEP / 2) * FINE - 0.5,
      col = Math.floor(u),
      row = Math.floor(v),
      a = u - col,
      b = v - row;
    return (
      (this.cell(col, row) * (1 - a) + this.cell(col + 1, row) * a) * (1 - b) +
      (this.cell(col, row + 1) * (1 - a) + this.cell(col + 1, row + 1) * a) * b
    );
  }
  /** The ground that is seen where the plain would show (x, z). No slope is so
   * steep that it hides what is behind, so there is only one answer. */
  under(x, z) {
    let deep = z;
    for (let i = 0; i < 12; i++) deep = z + this.at(x, deep) * RISE;
    return [x, deep];
  }
  /** How the ground climbs there, towards the right and towards the front. */
  slope(col, row) {
    return [
      (this.cell(col + 1, row) - this.cell(col - 1, row)) * (FINE / 2),
      (this.cell(col, row + 1) - this.cell(col, row - 1)) * (FINE / 2),
    ];
  }
  /** Light on the slope: the sun of the sprites comes from the left, a little
   * from the front. From -1 to 1, 0 on the level: gentle slopes count for more
   * than they would, or nobody would see the swells of the plain. */
  light(col, row) {
    const [ax, az] = this.slope(col, row),
      sun = ax - az * 0.6;
    return sun / (Math.abs(sun) + 0.22);
  }
  /** Height, light and slope of each sample, for a texture. */
  texels() {
    const out = new Float32Array(COLS * ROWS * 4);
    for (let i = 0; i < this.grid.length; i++) {
      const col = i % COLS,
        row = Math.floor(i / COLS);
      out.set(
        [this.grid[i], this.light(col, row), ...this.slope(col, row)],
        i * 4,
      );
    }
    return out;
  }
}

/** Turns a point of the plain into the ground that covers it, and says what is
 * known of that place. `hills` is 0 where all is level. */
export const layGLSL = `
uniform sampler2D relief;uniform float hills;
vec2 lay(vec2 p,out vec4 r){
 r=vec4(0);float z=p.y;
 if(hills>.5)for(int i=0;i<7;i++){r=textureLod(relief,vec2(p.x,z)/vec2(${WIDE}.,${DEEP}.)+.5,0.);z=p.y+r.x*${RISE.toFixed(5)};}
 return vec2(p.x,z);}`;
