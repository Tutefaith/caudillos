import { random } from "./game.js";
import { gustGLSL } from "./viento.js";
import { FLAT, toneGLSL } from "./luz.js";
import { layGLSL } from "./lomas.js";
// The ground and the water, in one quad. The tiles are photographs of a field
// taken with the camera of the game (see art/blender/suelos.py), so their
// blades already stand up and catch the sun from the left.
/** Layer of the tile array that holds the numbers below. */
export const GRAIN = 4;

/**
 * A square of noise that repeats: the slope of the ripples (red and green),
 * soft clouds (blue) and fine grain (alpha).
 */
export function grain(n = 512) {
  const r = random(77),
    out = new Uint8Array(n * n * 4),
    mask = n - 1;
  const noise = (octaves) => {
    const sum = new Float32Array(n * n);
    let total = 0;
    for (const [cells, weight] of octaves) {
      const lattice = Float32Array.from({ length: cells * cells }, r),
        step = n / cells,
        ease = Float32Array.from({ length: step }, (_, k) => {
          const t = k / step;
          return t * t * (3 - 2 * t);
        });
      total += weight;
      for (let y = 0; y < n; y++) {
        const j = Math.floor(y / step),
          v = ease[y % step],
          a = j * cells,
          b = ((j + 1) % cells) * cells;
        for (let x = 0; x < n; x++) {
          const i = Math.floor(x / step),
            k = (i + 1) % cells,
            u = ease[x % step];
          const top = lattice[a + i] + (lattice[a + k] - lattice[a + i]) * u,
            low = lattice[b + i] + (lattice[b + k] - lattice[b + i]) * u;
          sum[y * n + x] += (top + (low - top) * v) * weight;
        }
      }
    }
    for (let i = 0; i < sum.length; i++) sum[i] /= total;
    return sum;
  };
  const soft = noise([
      [4, 1],
      [8, 0.55],
      [16, 0.3],
      [32, 0.16],
      [64, 0.08],
    ]),
    fine = noise([
      [16, 0.7],
      [32, 0.8],
      [64, 0.8],
      [128, 0.6],
    ]);
  // Waves pushed by the wind, with some of them crossing.
  const wave = Float32Array.from({ length: n }, (_, k) =>
    Math.cos((k / n) * Math.PI * 2),
  );
  const swell = Array.from({ length: 40 }, () => {
    const turn = (r() - 0.5) * 2.9,
      size = 6 + r() * 30;
    const a = Math.round(Math.cos(turn) * size),
      b = Math.round(Math.sin(turn) * size),
      long = Math.hypot(a, b) || 1;
    return [a, b, Math.floor(r() * n), a / long, b / long, 1 / (1 + long / 40)];
  });
  const scale = 1 / Math.sqrt(swell.reduce((s, w) => s + w[5] ** 2, 0) / 2);
  const byte = (v) => Math.max(0, Math.min(255, v * 255));
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      let sx = 0,
        sy = 0;
      for (const [a, b, f, p, q, k] of swell) {
        const s = wave[(a * x + b * y + f) & mask] * k;
        sx += p * s;
        sy += q * s;
      }
      out[i * 4] = byte(0.5 + sx * scale * 0.17);
      out[i * 4 + 1] = byte(0.5 + sy * scale * 0.24);
      out[i * 4 + 2] = byte((soft[i] - 0.5) * 1.35 + 0.5);
      out[i * 4 + 3] = byte((fine[i] - 0.5) * 1.7 + 0.5);
    }
  return out;
}

/** The net that follows the hills: a knot for every pace of the field in view,
 * which on the gentlest of them is less than half a pixel off. Each instance is
 * a row of it. Where all is level, one quad is enough. */
export const net = (ex, ey) => [Math.ceil(ex * 2), Math.ceil((ey * 2) / FLAT)];
export const groundVS = `#version 300 es
precision highp float;precision highp sampler2D;uniform vec2 cam,ext;uniform ivec2 net;out vec2 pos;out vec4 lift;
${layGLSL}
void main(){vec2 c=vec2(gl_VertexID/2,gl_InstanceID+gl_VertexID%2)/vec2(net)*2.-1.;
 pos=lay(cam+vec2(c.x*ext.x,-c.y*ext.y/${FLAT.toFixed(5)}),lift);gl_Position=vec4(c,0,1);}`;

export const groundFS = (span) => `#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 pos;in vec4 lift;out vec4 color;
uniform float clock,dry,fine,px,wet,rain;uniform sampler2D splat;uniform sampler2DArray tile;uniform vec4 river;
const mat2 TURN=mat2(.87,.49,-.49,.87);
const vec2 SPAN=vec2(${span}),SIZE=vec2(1.,${FLAT.toFixed(5)})/6.;
${gustGLSL}${toneGLSL}
vec3 tex(float k,vec2 p){return texture(tile,vec3(p,k),-.45).rgb;}
vec4 grain(vec2 p){return texture(tile,vec3(p,${GRAIN}.));}
// Inside a branch the card cannot guess the level of detail. The camera is
// flat, so it only depends on how much of the world fits in a pixel.
vec4 grainAt(vec2 p,float k){return textureLod(tile,vec3(p*k,${GRAIN}.),max(0.,log2(px*k*512.)));}
float lum(vec3 c){return dot(c,vec3(.35,.5,.15));}
// Follows the bends of the river, so that the current never tears.
float bed(float z){return 2.25*sin((z-14.)*.185)+1.15*sin((z-14.)*.27);}
// Rings that drops open on still water, from 0 to 1: one at a time in each
// cell, somewhere else every time.
float rings(vec2 p){
 vec2 cell=floor(p),at=fract(p);
 float n=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453),t=clock*(.9+n*.5)+n*7.,k=fract(t);
 vec2 mid=.3+.4*fract(sin(floor(t)*vec2(3.17,7.31)+n*vec2(91.7,57.3))*437.5);
 return smoothstep(.07,.0,abs(length(at-mid)-k*.3))*(1.-k)*step(n,.25+rain*.75);}
vec3 water(vec3 floor_,float depth,vec4 far,float clump){
 bool runs=river.w>.5;
 vec2 p=runs?vec2(pos.x-bed(pos.y),pos.y):pos;
 vec2 go=runs?vec2(.02,.62):vec2(.16,.05);
 float t=clock;
 vec2 a=grainAt(p-go*t,.19).rg-.5,b=(grainAt(TURN*p-TURN*go*t*1.35+1.3,.47).rg-.5)*TURN;
 vec2 n=a*1.15+b*.95;
 if(fine>.5)n+=(grainAt(p*TURN-go*TURN*t*1.7,1.05).rg-.5)*.6;
 float breeze=gust(pos,t),calm=smoothstep(.35,.7,far.b+(clump-.5)*.2);
 // Ripples die near the shore and in the sheltered patches.
 n*=mix(.3,1.,smoothstep(.1,1.6,depth))*mix(.3,1.,calm)*(.4+.6*breeze);
 vec3 body=mix(river.rgb*1.1,river.rgb*(runs?vec3(.72):vec3(.5,.58,.62)),smoothstep(.5,3.4,depth+(clump-.5)*.9+(far.b-.5)*1.5));
 // One sees the bottom only in a hand of water.
 vec3 w=mix(floor_*vec3(.66,.64,.56),body,smoothstep(-.1,runs?.6:.8,depth+n.x*.5));
 // What each ripple mirrors: pale sky low down, blue above, clouds between.
 float tilt=n.y*1.5+n.x*.35;
 float cloudy=smoothstep(.46,.62,grainAt(vec2(pos.x-t*.5,pos.y*.7)+n*3.+25.,.016).b);
 vec3 sky=mix(vec3(.49,.57,.63),vec3(.9,.85,.76),clamp(.38+tilt*1.5+cloudy*.35,0.,1.));
 float mirror=clamp(.15+tilt*.6,.03,.55)*smoothstep(.0,1.3,depth);
 // The far bank stands on its head in the water.
 float bank=textureLod(splat,(pos-vec2(n.x*1.6,1.35+n.y*2.4))/SPAN+.5,0.).a;
 float shade=smoothstep(.45,.54,bank);
 sky=mix(sky,vec3(.17,.2,.11),shade*.85);
 w=mix(w,sky,mirror*(1.+shade*.5));
 // Sparks where a facet looks at the sun.
 float spark=smoothstep(.17,.3,n.x*.6+n.y*.8)*smoothstep(.56,.8,grainAt(p-go*t*.6,.9).a)*smoothstep(.42,.62,far.a*.5+far.b*.5+(clump-.5)*.2);
 w+=vec3(1.,.87,.62)*spark*(runs?.5:.6)*(1.-shade)*smoothstep(.15,.9,depth)*(1.-wet);
 if(rain>.02&&fine>.5)w+=vec3(.2,.22,.22)*rings(p*1.7)*rain*smoothstep(.1,.5,depth);
 // A thin line of froth breathes on the edge. Rivers also drag some.
 float lap=.12+.09*sin(t*.8+pos.x*.9+pos.y*.6),lace=grainAt(p+go*t*.2,.8).a;
 float froth=smoothstep(.2,.0,abs(depth-lap))*smoothstep(.5,.72,lace)*.3;
 if(runs)froth+=smoothstep(.66,.8,grainAt((p-go*t)*vec2(1.,.28),.34).a)*smoothstep(1.5,.3,depth)*.2;
 return mix(w,vec3(.86,.83,.74),froth);}
void main(){
 vec4 s=texture(splat,pos/SPAN+.5);
 vec4 far=grain(pos*.019),mid=grain(pos*.083+.31);
 float clump=grain(pos*vec2(.21,.27)+.17).a;
 // The map ends there, but the country and its river go on.
 vec2 past=abs(pos)-SPAN*.5;
 float wild=smoothstep(-3.,-.5,max(past.x,past.y));
 if(wild>0.){
  s.rgb=mix(s.rgb,vec3(0.,clamp((far.b-.42)*1.6+.3,0.,1.),0.),wild);
  if(past.y>-1.)s.a=river.w>.5?clamp((abs(pos.x-bed(pos.y))+1.25-.32*sin(pos.y*.7))/8.,0.,1.):mix(s.a,1.,wild);
 }
 vec2 q=pos*SIZE;
 vec3 g=tex(0.,q),d=tex(1.,q*.94+.37),e=tex(2.,q*1.04+.11);
 // The same tile, turned to other numbers, hides that it repeats.
 if(fine>.5)g=mix(g,tex(0.,q*.83+vec2(.43,.19)),smoothstep(.4,.6,mid.b));
 float lg=lum(g),ld=lum(d),le=lum(e);
 float trod=s.r+(clump-.5)*.5+(mid.b-.5)*.36+(grain(pos*.73).a-.5)*.22;
 // Dry clumps grow through the green ones, never along a line.
 float hay=smoothstep(.2,.8,s.g+(clump-.5)*.62+(mid.b-.5)*.45+(ld-lg)*.5+smoothstep(.05,.45,trod)*.3);
 vec3 c=mix(g,d,hay);
 // Fields are never one colour: lush hollows, straw ridges, old rain.
 c*=mix(vec3(.86,.93,.82),vec3(1.13,1.06,1.02),smoothstep(.25,.75,far.b));
 c*=.93+.17*mid.b;
 // Blades show their pale side when a gust goes by.
 float wind=gust(pos,clock);c*=1.+(wind-.5)*(.1+.1*hay)*(.4+clump);
 // Earth: packed and pale where most feet go, with two ruts from the carts.
 vec3 dust=e*mix(vec3(.86,.87,.86),vec3(1.1,1.1,1.09),smoothstep(.55,.95,s.r+(mid.b-.5)*.3));
 float rut=smoothstep(.09,.0,abs(s.r-.7+(mid.a-.5)*.16+(clump-.5)*.2))*smoothstep(.42,.68,mid.b+far.a*.1);
 dust*=1.-.13*rut;
 float bare=smoothstep(.3,.68,trod+(le-.42)*.35-(mix(lg,ld,hay)-.36)*.95);
 c=mix(c,dust,bare);
 if(s.b>.02){vec3 r=tex(3.,q*.9);c=mix(c,r*.95,smoothstep(.28,.6,s.b+(lum(r)-.45)*.5+(clump-.5)*.3));}
 // A drought turns the grass to straw and cracks the bare ground.
 if(dry>0.)c=mix(c,vec3(1.19,.99,.67)*lum(c)*mix(.94,1.1,smoothstep(.3,.7,le)),dry);
 // Rain: everything darkens, and earth more than grass. Where feet go there are
 // puddles, that mirror a grey sky and are the last to dry.
 if(wet>0.){
  // Without sun the straw of the grass goes out.
  c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.94,1.03,.97),.34*wet*(1.-bare));
  c=mix(c,c*mix(vec3(.84,.88,.85),vec3(.66,.64,.62),bare),wet);
  float low=grain(pos*vec2(.12,.19)+.71).b+(mid.b-.5)*.16+(le-.42)*.05-(s.b>.02?.2:0.);
  float brim=mix(.82,.59,wet),trail=smoothstep(.55,.85,bare),pool=smoothstep(brim,brim+.035,low)*trail;
  // Mud around them, and a sky with clouds in them.
  c*=1.-.2*smoothstep(brim-.09,brim,low)*trail*wet;
  if(pool>0.){
   float sway=grainAt(pos+clock*.05,.3).r-.5,cloudy=grainAt(vec2(pos.x-clock*.12,pos.y*1.6)+sway*.5,.045).b;
   vec3 sky=mix(vec3(.25,.25,.24),vec3(.58,.61,.63),smoothstep(.3,.72,cloudy+sway*.35));
   if(rain>.02&&fine>.5)sky+=vec3(.17)*rings(pos*1.9)*rain;
   c=mix(c*.85,mix(c*.6,sky,.7),pool);
  }
 }
 float depth=(.5-s.a)*8.;
 if(depth>-1.3){
  depth+=(clump-.5)*.42+(mid.b-.5)*.5;
  // Mud: darker as it nears the water, with a gleam on the last hand of it.
  float wet=smoothstep(-.75,-.05,depth);
  c=mix(c,c*vec3(.6,.57,.53),wet);
  c+=vec3(.2,.2,.19)*smoothstep(-.3,-.02,depth)*smoothstep(.45,.75,clump)*.5;
  if(depth>-.06)c=mix(c,water(c,depth,far,clump),smoothstep(-.05,.07,depth));
 }
 // Hills: one side takes the sun, the other loses it, and tops are paler. As in
 // the maps of the time, short strokes run down from where the high ground is.
 float top=smoothstep(.2,1.3,lift.x+(clump-.5)*.3);
 c=mix(c,mix(c,lum(c)*vec3(1.22,1.06,.7),.6)*1.16,top*.8);
 c*=1.+lift.y*(lift.y>0.?.42:.56);
 if(lift.x>.2){
  float turn=atan(lift.w,lift.z)*${(104 / (2 * Math.PI)).toFixed(5)}+(mid.b-.5)*.5,n=fract(turn);
  float down=.6-.22*fract(sin(floor(turn)*12.99)*437.5);
  float stroke=smoothstep(.36,.1,abs(n-.5))*smoothstep(down-.07,down+.05,lift.x)*smoothstep(.76,.66,lift.x)*smoothstep(.05,.14,length(lift.zw));
  c*=1.-.4*stroke;c+=vec3(.17,.145,.085)*smoothstep(.1,.0,abs(lift.x-.82))*(.3+.7*clump);}
 color=vec4(tone(c),1);}`;
