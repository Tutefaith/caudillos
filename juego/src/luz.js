import { gustGLSL } from "./viento.js";
// The light of a late afternoon, over everything at once: one more quad that
// multiplies the finished picture. It carries the shadows of the clouds, the
// warmth of the side where the sun is and a soft corner. Whatever is drawn
// before it, sprites or figures, ends up under the same sky.

/** For the shaders that paint art: a little more contrast and colour. */
export const toneGLSL = `
vec3 tone(vec3 c){
 float l=dot(c,vec3(.3,.56,.14));
 c=max(vec3(0),mix(vec3(l),c,1.03));
 return mix(c,c*c*(3.-2.*c),.3)*1.07;}`;

export const lightVS = `#version 300 es
in vec2 corner;out vec2 pos,at;uniform vec2 cam,ext;uniform float flat_;
void main(){at=corner*2.-1.;pos=cam+vec2(at.x*ext.x,-at.y*ext.y/flat_);gl_Position=vec4(at,0,1);}`;
export const lightFS = `#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 pos,at;out vec4 color;uniform sampler2DArray tile;uniform float clock,grain;uniform vec2 day;
${gustGLSL}
void main(){
 vec2 drift=vec2(clock*.55,clock*.12);
 vec2 p=(pos-drift)*.0125;
 float a=texture(tile,vec3(p,grain)).b,b=texture(tile,vec3(p*2.7+.31-clock*.0011,grain)).b,c=texture(tile,vec3(p*7.3+.7,grain)).b;
 float cover=a*.62+b*.27+c*.11;
 float cloud=smoothstep(.53,.645,cover);
 vec3 light=mix(vec3(1.06,1.015,.94),vec3(.7,.74,.79),cloud*day.x);
 // The sun comes from the left and stains that side.
 light*=mix(vec3(1.03,1.,.95),vec3(.975,.99,1.015),smoothstep(-1.1,1.1,at.x-at.y*.25));
 light*=1.-.17*smoothstep(.55,1.75,dot(at,at));
 float grit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
 color=vec4(light*.5*day.y+grit/255.,1.);}`;
