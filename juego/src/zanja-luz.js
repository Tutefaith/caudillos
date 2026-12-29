import { FLAT } from "./luz.js";
import { GRAIN } from "./suelo.js";
import { MIDDLE } from "./zanja.js";
// How the ditch of a town looks, for the shader of the sprites. It is no object:
// each piece knows how high the ground is from the line of the stakes on, and
// looks for the point of it that the camera sees. So a deeper ditch shows more
// of its far wall and hides its bottom, and a higher bank covers what is behind.
/** Screen height of one unit of altitude, and the way to the sun from there. */
const TALL = Math.sqrt(1 - FLAT * FLAT),
  SUN = "vec3(-.7576,1.,.515)";
export const digFS = `
/** Of a point of the picture, from where the piece begins: how much of e and how
 * much of v take one there. */
vec2 split(vec2 q,vec2 e,vec2 v){float k=e.x*v.y-e.y*v.x;return vec2(q.x*v.y-q.y*v.x,e.x*q.y-e.y*q.x)/(abs(k)<1e-4?1e-4:k);}
/** The height of the ground, d paces out from the stakes, of a ditch k.x wide
 * and k.y deep with a bank of k.z. */
float dug(float d,vec3 k){
 float in_=k.x*.5-abs(d-${MIDDLE.toFixed(3)});
 return k.z*smoothstep(-.25-.75*k.z,-.02,d)*(1.-smoothstep(.2,${MIDDLE.toFixed(3)}-k.x*.44,d))-k.y*smoothstep(-.02,.42*k.x,in_);}
vec4 ditch(vec2 q,vec2 e,vec4 ends,vec3 way,vec4 at){
 vec3 k=vec3(way.z,at.zw);
 vec2 v=vec2(way.x,-way.y*${FLAT.toFixed(5)}),scale=vec2(ends.b,1.);
 vec2 flat_=split(q,e,v)*scale,lift=split(vec2(0.,-${TALL.toFixed(5)}),e,v)*scale;
 bvec2 cap=greaterThan(ends.rg,vec2(50.));
 float far=log2(max(px,1e-4)*float(textureSize(tile,0).x));
 vec2 g=at.xy+vec2(-way.y,way.x)*flat_.x+way.xy*flat_.y;
 vec4 n=textureLod(tile,vec3(g*.31,${GRAIN}.),max(0.,far-1.7)),m=textureLod(tile,vec3(g*1.1,${GRAIN}.),max(0.,far+.1));
 // The first ones are dug in a hurry.
 float rough=(n.a-.45)*mix(.42,.16,smoothstep(1.,1.7,k.x))+(m.a-.5)*.1;
 // From the top of the bank down, until there is ground.
 float hi=k.z,lo=hi,step_=(k.y+k.z)/9.;vec2 sd;float shut;
 #define HERE(at_) sd=flat_+lift*(at_);shut=min(cap.x?sd.x:9.,cap.y?ends.b-sd.x:9.);
 #define GROUND (dug(sd.y+rough,k)*smoothstep(0.,.6,shut))
 for(int i=0;i<9;i++){lo=hi-step_;HERE(lo) if(GROUND>=lo)break;hi=lo;}
 for(int i=0;i<4;i++){float y=(hi+lo)*.5;HERE(y) if(GROUND>=y)lo=y;else hi=y;}
 HERE(lo)
 float s=sd.x,r=ends.b-s,d=sd.y,u=d+rough;
 if(!cap.x&&s<-ends.r*d-.012||!cap.y&&r<-ends.g*d-.012)return vec4(0);
 float open=smoothstep(0.,.6,shut),y=dug(u,k)*open;
 // How much of the sun each slope gets, and what stops it on the way.
 float slope=(dug(u+.05,k)-dug(u-.05,k))*10.*open;
 vec3 up=normalize(vec3(-slope*way.x,1.,-slope*way.y));
 float sun=max(0.,dot(up,${SUN})),toward=dot(way.xy,${SUN}.xz),dark=0.;
 for(int i=1;i<6;i++){float t=(k.z-y+.02)*float(i)/5.5;dark=max(dark,smoothstep(0.,.16,dug(u+toward*t,k)*open-y-t));}
 float low=smoothstep(.02,.8,-y/k.y)*(.5+.5*min(1.,k.y));
 float light=.4+.62*sun*(1.-dark*.9);light*=1.-.62*low;
 light+=(m.a-.5)*.17;
 // The bottom keeps the water of the last rain.
 float damp=smoothstep(.72,1.,-y/k.y)*open;
 vec3 earth=textureLod(tile,vec3(g*vec2(1.,${FLAT.toFixed(5)})/5.2,2.),max(0.,far-2.4)).rgb;
 vec3 c=earth*mix(vec3(1.,.95,.88),vec3(.7,.68,.68),max(damp,low*.6))*max(light,.1);
 float half_=k.x*.5,off=abs(u-${MIDDLE.toFixed(3)})-half_;
 float cut=smoothstep(.06,-.04,off)*open;
 float heap=smoothstep(-.16-.8*k.z,-.02-.6*k.z,u)*smoothstep(.5+k.z*1.3,.2+k.z*1.3,u)*mix(.55,1.,open);
 float thrown=smoothstep(.42,.05,off)*step(${MIDDLE.toFixed(3)},u)*.6*open;
 float a=smoothstep(.12,.62,max(max(cut,heap),thrown)+(m.a-.5)*.3);
 // The shade of the bank goes on over the grass.
 float over=dark*.5*(1.-a)*smoothstep(.1,.3,k.z);
 return vec4(tone(c)*a,a+over);}
/** A row of stakes stops the sun: v is the shade of one, b how long the row. */
vec4 row(vec2 q,vec2 e,vec3 v,float dark){
 vec2 td=split(q,e,v.xy);float s=td.x*v.b,k=clamp(abs(e.x*v.y-e.y*v.x)*2.5,.0,1.);
 float tips=.9+.1*abs(fract(s/.27)-.5)*2.;
 float a=smoothstep(-.06,.06,s)*smoothstep(-.06,.06,v.b-s)*smoothstep(-.03,.03,td.y)*smoothstep(tips,tips-.07,td.y)*k;
 return vec4(0.,0.,0.,a*dark);}`;
