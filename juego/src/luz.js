// Screen height of one unit of ground depth, as in world.js.
export const FLAT = 38 / Math.hypot(38, 41);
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

// All of it is soft, so a net of points is enough and the pixels in between
// cost nothing.
const COLS = 64,
  ROWS = 40;
export const LIGHT = COLS * ROWS * 6;
export const lightVS = `#version 300 es
precision highp float;precision highp sampler2DArray;
uniform vec2 cam,ext,day;uniform float clock,grain,gloom;uniform sampler2DArray tile;out vec3 light;
float sky(vec2 p,float far){return textureLod(tile,vec3(p,grain),far).b;}
void main(){
 int cell=gl_VertexID/6,k=gl_VertexID%6;
 vec2 c=vec2(cell%${COLS},cell/${COLS})+vec2(k==1||k>2&&k<5,k==2||k>3);
 vec2 at=c/vec2(${COLS},${ROWS})*2.-1.,pos=cam+vec2(at.x*ext.x,-at.y*ext.y/${FLAT.toFixed(5)});
 vec2 p=(pos-vec2(clock*.55,clock*.12))*.0125;
 float cover=sky(p,1.)*.62+sky(p*2.7+.31-clock*.0011,2.)*.27+sky(p*7.3+.7,3.5)*.11;
 float cloud=smoothstep(.53,.645,cover);
 light=mix(vec3(1.06,1.015,.94),vec3(.7,.74,.79),cloud*day.x);
 // The sun comes from the left and stains that side.
 light*=mix(vec3(1.03,1.,.95),vec3(.975,.99,1.015),smoothstep(-1.1,1.1,at.x-at.y*.25));
 // Under the rain there is no sun: an even grey, with darker clouds in it.
 light=mix(light,mix(vec3(.85,.885,.92),vec3(.73,.775,.825),cloud),gloom);
 light*=(1.-.17*smoothstep(.55,1.75,dot(at,at)))*.5*day.y;
 gl_Position=vec4(at,0,1);}`;
export const lightFS = `#version 300 es
precision highp float;in vec3 light;out vec4 color;
void main(){
 float grit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
 color=vec4(light+grit/255.,1.);}`;
