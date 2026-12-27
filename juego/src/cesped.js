// The ground for machines that cannot paint it for every picture. It is painted
// once, a good stretch beyond the screen, and shown from there until the camera
// leaves that stretch. Nothing moves on it meanwhile, neither water nor wind.
import { FLAT } from "./luz.js";

const BEYOND = 1.35; // how much more than the screen, each way
const UNIT = 7; // of the textures

const vs = `#version 300 es
precision highp float;uniform vec4 from;out vec2 uv;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);uv=from.xy+c*from.zw;gl_Position=vec4(c*2.-1.,0,1);}`;
const fs = `#version 300 es
precision mediump float;in vec2 uv;uniform sampler2D turf;out vec4 color;
void main(){color=texture(turf,uv);}`;

/** Which part of the painted stretch is on screen, as [x, y, width, height]
 * from 0 to 1, or null if it has to be painted again. */
export function piece(kept, eye) {
  if (!kept) return null;
  const zoom = kept.ex / eye.ex / BEYOND;
  // Zooming stretches it a little before it is worth painting it again.
  if (zoom < 0.7 || zoom > 1.35) return null;
  const w = eye.ex / kept.ex,
    h = eye.ey / kept.ey,
    x = 0.5 + (eye.x - kept.x) / kept.ex / 2 - w / 2,
    y = 0.5 - ((eye.z - kept.z) * FLAT) / kept.ey / 2 - h / 2;
  const slack = 1e-6;
  if (x < -slack || y < -slack || x + w > 1 + slack || y + h > 1 + slack)
    return null;
  return [x, y, w, h];
}

export class Turf {
  constructor(gl, program) {
    this.gl = gl;
    this.shown = program(gl, vs, fs);
    this.vao = gl.createVertexArray();
    this.target = gl.createFramebuffer();
    this.size = "";
  }
  forget() {
    this.kept = null;
  }
  /** `eye` is the world: its camera moves aside while `paint` does its work. */
  show(eye, paint) {
    const { gl } = this,
      { canvas } = eye;
    const size = `${canvas.width} ${canvas.height}`;
    if (size !== this.size) {
      this.size = size;
      this.fit(
        Math.min(4096, Math.ceil(canvas.width * BEYOND)),
        Math.min(4096, Math.ceil(canvas.height * BEYOND)),
      );
    }
    let part = piece(this.kept, eye);
    if (!part) {
      const { ex, ey } = eye;
      this.kept = { x: eye.x, z: eye.z, ex: ex * BEYOND, ey: ey * BEYOND };
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
      gl.viewport(0, 0, this.wide, this.tall);
      eye.ex = this.kept.ex;
      eye.ey = this.kept.ey;
      paint();
      eye.ex = ex;
      eye.ey = ey;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      part = piece(this.kept, eye);
    }
    gl.useProgram(this.shown.p);
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.picture);
    gl.uniform1i(this.shown.u.turf, UNIT);
    gl.uniform4f(this.shown.u.from, ...part);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  fit(wide, tall) {
    const { gl } = this;
    this.forget();
    this.wide = wide;
    this.tall = tall;
    if (this.picture) gl.deleteTexture(this.picture);
    this.picture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + UNIT);
    gl.bindTexture(gl.TEXTURE_2D, this.picture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, wide, tall);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.picture,
      0,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  close() {
    this.gl.deleteTexture(this.picture ?? null);
    this.gl.deleteFramebuffer(this.target);
  }
}
