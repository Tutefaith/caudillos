import { FLAT } from "./luz.js";
import { GRAIN } from "./suelo.js";
// How the ditch of a town looks, for the shader of the sprites. Each piece is
// painted on the ground: the earth that was thrown to the side of the stakes, a
// wall in the sun, another one in the shade and the damp bottom. The numbers of
// its edges are those of reglas/zanja.blood, from the line of the stakes on.
export const digFS = `
/** Of a point of the picture, from where the piece begins: how much of e and how
 * much of v take one there. */
vec2 split(vec2 q,vec2 e,vec2 v){float k=e.x*v.y-e.y*v.x;return vec2(q.x*v.y-q.y*v.x,e.x*q.y-e.y*q.x)/(abs(k)<1e-4?1e-4:k);}
vec4 ditch(vec2 q,vec2 e,vec4 ends,vec3 way,vec4 at){
 vec2 td=split(q,e,vec2(way.x,-way.y*${FLAT.toFixed(5)}));
 float s=td.x*ends.b,r=ends.b-s,d=td.y;
 bvec2 cap=greaterThan(ends.rg,vec2(50.));
 if(!cap.x&&s<-ends.r*d||!cap.y&&r<-ends.g*d)return vec4(0);
 float shut=smoothstep(0.,.7,min(cap.x?s:9.,cap.y?r:9.));
 vec2 g=at.xy+vec2(-way.y,way.x)*s+way.xy*d;
 float far=log2(max(px,1e-4)*float(textureSize(tile,0).x));
 vec4 n=textureLod(tile,vec3(g*.31,${GRAIN}.),max(0.,far-1.7)),m=textureLod(tile,vec3(g*1.1,${GRAIN}.),max(0.,far+.1));
 vec3 earth=textureLod(tile,vec3(g*vec2(1.,${FLAT.toFixed(5)})/5.2,2.),max(0.,far-2.4)).rgb;
 float u=d+(n.a-.45)*.34+(m.a-.5)*.12;
 float down=smoothstep(.5,.92,u)*smoothstep(2.2,1.78,u)*shut;
 // Sun from the left and from this side: which of the two walls it reaches.
 float sun=dot(way.xy,vec2(-.83,.56));
 float near=smoothstep(.45,.62,u)*smoothstep(1.28,.95,u),other=smoothstep(1.42,1.7,u)*smoothstep(2.25,2.08,u);
 float heap=smoothstep(-.42,.02,u)*smoothstep(.72,.42,u);
 float light=1.02-.42*down*(.75+.25*way.z/3.)+sun*(near-other)*.36*shut+sun*(smoothstep(.12,.5,u)-smoothstep(.2,-.3,u))*heap*.22;
 // The bottom keeps the water of the last rain.
 float damp=smoothstep(1.05,1.3,u)*smoothstep(1.72,1.5,u)*shut;
 light-=.16*damp;light+=(m.a-.5)*.16;
 vec3 c=earth*mix(vec3(1.02,.96,.88),vec3(.74,.7,.68),damp)*max(light,.12);
 float thrown=smoothstep(2.62,2.15,u)*smoothstep(1.7,2.1,u)*.62;
 float a=max(max(down,heap*.95*mix(.55,1.,shut)),thrown*shut);
 a=smoothstep(.12,.62,a+(m.a-.5)*.3);
 return vec4(tone(c)*a,a);}
/** A row of stakes stops the sun: v is the shade of one, b how long the row. */
vec4 row(vec2 q,vec2 e,vec3 v,float dark){
 vec2 td=split(q,e,v.xy);float s=td.x*v.b,k=clamp(abs(e.x*v.y-e.y*v.x)*2.5,.0,1.);
 float tips=.9+.1*abs(fract(s/.27)-.5)*2.;
 float a=smoothstep(-.06,.06,s)*smoothstep(-.06,.06,v.b-s)*smoothstep(-.03,.03,td.y)*smoothstep(tips,tips-.07,td.y)*k;
 return vec4(0.,0.,0.,a*dark);}`;
