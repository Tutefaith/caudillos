// Rain as it is seen. How much of it falls, and where, is decided by
// reglas/lluvia.blood with the date of the world, so that everybody sees the
// same. All the drops are one call to the graphics card, that also moves them.
import { FLAT } from "./luz.js";

/** How hard it rains in a province and how wet its ground is, from 0 to 1. It
 * never rains where there is a drought. */
export const skyOf = (rule, province, day, dry = false, storm = false) =>
  dry || !(day >= 0)
    ? { rain: 0, wet: 0 }
    : {
        rain: rule(480, province, day, +storm),
        wet: rule(481, province, day, +storm),
      };
/** Every province where it rains, as [province, how hard], by quarters. */
export function showers(rule, day, dry = [], storm = 0) {
  const list = [];
  for (let p = 1; p < 32; p++) {
    const { rain } = skyOf(rule, p, day, dry.includes(p), p === storm);
    if (rain > 0.05) list.push([p, Math.ceil(rain * 4) / 4]);
  }
  return list;
}

/** Drops and splashes for a screen of so many paces across. Light graphics get
 * a few drops, and neither the lightest nor those who want no motion get any. */
export function drops(rain, area, { light = false, still = false } = {}) {
  if (still || rain <= 0.02) return [0, 0];
  const full = Math.min(420, area * 0.62) * (0.35 + 0.65 * rain);
  return light
    ? [Math.round(full * 0.22), 0]
    : [Math.round(full), Math.round(full * 0.45)];
}

const vs = `#version 300 es
precision highp float;
uniform vec2 cam,ext;uniform float clock,px,rain,falling;out vec2 st;flat out vec2 how;
vec3 roll(float n){return fract(sin(n*vec3(12.9898,78.233,37.719)+vec3(.3,1.7,4.1))*43758.5453);}
void main(){
 float n=float(gl_InstanceID);vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),room=ext*2.+2.,p;
 vec3 r=roll(n+1.);st=c*2.-1.;
 if(n<falling){
  // The near ones are longer, faster and easier to see.
  float near=r.z*r.z,long_=mix(.42,.95,near),fall=mix(11.,17.,near);
  vec2 at=vec2(r.x*room.x+clock*fall*.14-cam.x,r.y*room.y-clock*fall+cam.y*${FLAT.toFixed(5)});
  p=mod(at,room)-ext-1.;
  p+=vec2((c.x-.5)*max(px*1.7,.024)-(c.y-.5)*long_*.14,(c.y-.5)*long_);
  how=vec2(0.,mix(.15,.42,near)*(.55+.45*rain));
 }else{
  // A splash stays where it fell until it is over.
  float t=clock*(2.2+r.z)+r.x*9.,k=fract(t);vec3 q=roll(n*1.37+floor(t)*3.1);
  p=mod(vec2(q.x*room.x-cam.x,q.y*room.y+cam.y*${FLAT.toFixed(5)}),room)-ext-1.;
  float wide=.05+.13*k;p+=(c*2.-1.)*wide*vec2(1.,${FLAT.toFixed(5)});
  how=vec2(max(.16,px*2.2/wide),.34*(1.-k)*(.5+.5*rain));
 }
 gl_Position=vec4(p/ext,0,1);}`;
const fs = `#version 300 es
precision mediump float;in vec2 st;flat in vec2 how;out vec4 color;
void main(){
 float a=how.x>0.?smoothstep(how.x,0.,abs(length(st)-1.+how.x)):(1.-st.x*st.x)*(1.-st.y*st.y);
 a*=how.y;color=vec4(vec3(.83,.88,.91)*a,a);}`;

export class Rain {
  constructor(gl, program) {
    this.gl = gl;
    this.program = program(gl, vs, fs);
    this.vao = gl.createVertexArray();
  }
  show(world) {
    const { gl, program } = this,
      { ex, ey, light, still } = world,
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches,
      // In a battle there is more to look at.
      rain = world.rain * (world.game.life ? 1 : 0.6) * (world.drowsy ? 0 : 1),
      [falling, splashes] = drops(rain, ex * ey * 4, {
        light,
        still: still || calm,
      });
    if (!falling) return;
    gl.useProgram(program.p);
    gl.bindVertexArray(this.vao);
    world.view(program);
    gl.uniform1f(program.u.rain, rain);
    gl.uniform1f(program.u.falling, falling);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, falling + splashes);
  }
}
