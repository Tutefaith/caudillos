# Houses and yards of the neighbours: what fills a town as its people grow.
from pueblo import *
def alero(P,M,x0,x1,y0,y1,z0,z1,posts=3):
    """Straw awning in front of a rancho, on crooked posts."""
    slope(P,M,(x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1),'thatch')
    for i in range(posts): x=x0+.12+(x1-x0-.24)*i/(posts-1); rod(M['beam'],P,(x,y0+.1,0),(x+rnd.uniform(-.03,.03),y0+.1,z0),.036,.03)
def banco(P,M,x,y,w=.6): box(M['plank'],P,(x,y,.24),(w,.2,.04)); [box(M['plank'],P,(x+s*w*.4,y,.12),(.04,.18,.24)) for s in(-1,1)]
def tinaja(P,M,x,y,s=1): lathe(M['clay'],P,(x,y,0),[(.05*s,0),(.13*s,.1*s),(.14*s,.2*s),(.07*s,.3*s),(.09*s,.34*s)],seg=14)
def muro(P,M,a,b,h=.62,m='adobe',teja=True):
    """A garden wall between two points, with tiles or straw on its back."""
    a,b=V(*a),V(*b); d=b-a; Q=sub(P,(a+b)/2,math.atan2(d.y,d.x)); L=d.length; box(M[m],Q,(0,0,h/2),(L,.15,h),bevel=.02)
    if teja: [box(M['tile'],Q,(-L/2+.07+i*.135,s*.055,h+.03),(.125,.15,.035),(s*-.45,0,rnd.uniform(-.05,.05))) for i in range(int(L/.135)) for s in(-1,1)]
def rancho1(P,M):
    # Adobe, with its gable to the street and an awning over the door.
    w,d,h=.82,1.05,1.0; Q=sub(P,(0,.2,0),W90); box(M['adobe'],Q,(0,0,h/2),(2*d,2*w,h),bevel=.03); prism(M['adobe'],Q,-d+.01,d-.01,[(-w,h-.02),(w,h-.02),(0,h+.66)]); gable(Q,M,0,0,d+.17,w+.24,w+.24,h-.14,h+.72,'thatch')
    y=.2-d-.012; door(P,M,-.12,y,0,.4,.8); window(P,M,.45,y,.6,.22,.26); alero(P,M,-.95,.95,y-.68,y+.02,.8,1.02); tinaja(P,M,.72,y-.42); banco(P,M,.42,y-.2,.46); rod(M['beam'],P,(0,y-.02,h+.45),(0,y-.34,h+.45),.03)
def rancho2(P,M):
    # Long and low, washed with lime, with a chimney of mud and firewood outside.
    w,d,h=1.28,.64,.92; box(M['cal2'],P,(0,.2,h/2),(2*w,2*d,h),bevel=.03); prism(M['adobe'],P,-w+.01,w-.01,[(.2-d,h-.02),(.2+d,h-.02),(.2,h+.5)]); gable(P,M,0,.2,w+.16,d+.24,d+.24,h-.12,h+.58,'thatch'); y=.2-d-.012
    door(P,M,-.45,y,0,.38,.78); door(P,M,.62,y,0,.38,.78); window(P,M,.1,y,.56,.24,.28); banco(P,M,.1,y-.22,.5); logs(P,M,-1.05,-.85,2,.55); tinaja(P,M,1.05,y-.22,.9); box(M['adobe'],P,(1.38,.2,.75),(.24,.42,1.5),bevel=.03); box(M['adobe'],P,(1.38,.2,1.56),(.18,.3,.16),bevel=.02)
def rancho3(P,M):
    # One room of wattle and mud, and a bower of branches to live under.
    w,d,h=.72,.62,.9; X=-.5; box(M['adobe'],P,(X,.25,h/2),(2*w,2*d,h),bevel=.03); prism(M['adobe'],P,X-w+.01,X+w-.01,[(.25-d,h-.02),(.25+d,h-.02),(.25,h+.46)]); gable(P,M,X,.25,w+.17,d+.26,d+.26,h-.14,h+.55,'thatch'); y=.25-d-.012; door(P,M,X+.02,y,0,.38,.76)
    [rod(M['beam'],P,(x,z,0),(x+rnd.uniform(-.03,.03),z,.98),.035,.03) for x in(.42,1.38) for z in(-.62,.62)]; [rod(M['cane'],P,(.3+rnd.uniform(-.05,.05),-.72+.12*i,1.0),(1.5+rnd.uniform(-.06,.06),-.72+.12*i+rnd.uniform(-.05,.05),1.02),.022) for i in range(13)]
    G=island('ramada',[(.1,.11,.04),(.19,.18,.07),(.28,.23,.11)],.9); vs=[];fs=[]
    for i in range(1500):
        o=V(rnd.uniform(.28,1.52),rnd.uniform(-.76,.76),1.03+rnd.uniform(0,.1)); a=rnd.uniform(0,2*pi); L=rnd.uniform(.08,.2); e=V(cos(a)*L,sin(a)*L,rnd.uniform(-.06,.03)); t=V(-sin(a),cos(a),0)*.02; k=len(vs); vs+=[tuple(o-t),tuple(o+t),tuple(o+e)]; fs.append((k,k+1,k+2))
    pydata(G,P,vs,fs); box(M['plank'],P,(.92,.1,.42),(.75,.42,.05)); [rod(M['beam'],P,(.92+a*.3,.1+b*.15,0),(.92+a*.3,.1+b*.15,.42),.025) for a in(-1,1) for b in(-1,1)]; tinaja(P,M,.6,-.35); props(P,'wooden_bucket_01',(1.25,-.45,0),.6)
def teja2(P,M):
    # Tiled house with its gable to the street, and the gate of the yard.
    w,d,h=.86,1.1,1.12; Q=sub(P,(-.42,.2,0),W90); box(M['cal'],Q,(0,0,h/2),(2*d,2*w,h)); prism(M['cal'],Q,-d+.01,d-.01,[(-w,h-.02),(w,h-.02),(0,h+.56)]); gable(Q,M,0,0,d+.1,w+.17,w+.17,h-.1,h+.62,'tile'); y=.2-d-.012
    door(P,M,-.42,y,0,.42,.86,'paint'); window(P,M,-.96,y,.62,.26,.42); window(P,M,.12,y,.62,.26,.42); box(M['piso'],P,(-.42,y-.2,.03),(1.8,.4,.05)); muro(P,M,(.46,y+.1,0),(1.42,y+.1,0),.78,'cal2'); muro(P,M,(1.42,y+.1,0),(1.42,1.2,0),.78,'cal2'); door(P,M,.95,y+.012,0,.4,.66); props(P,'tree_small_02',(1.0,.45,0),.3,2,leafy('tree_small_02'))
def azotea3(P,M):
    # A low flat roof, one room deep, as in any street of the time.
    X,Y,h=1.02,.8,1.16; box(M['cal2'],P,(-.35,.15,h/2),(2*X,2*Y,h)); box(M['piso'],P,(-.35,.15,h),(2*X-.1,2*Y-.1,.04)); pretil(P,M,-.35-X+.06,-.35+X-.06,.15-Y+.06,.15+Y-.06,h+.02,'cal2'); y=.15-Y-.012
    door(P,M,-.1,y,0,.4,.86); window(P,M,-.95,y,.62,.32,.5); window(P,M,-.35+X+.01,.2,.64,.28,.44,'x',1); muro(P,M,(.68,y+.12,0),(1.42,y+.12,0),.7,'cal2'); muro(P,M,(1.42,y+.12,0),(1.42,.95,0),.7,'cal2'); muro(P,M,(1.42,.95,0),(.68,.95,0),.7,'cal2')
    box(M['piso'],P,(-.35,y-.18,.03),(2.1,.36,.05)); lathe(M['clay'],P,(.4,y-.2,.05),[(.05,0),(.11,.07),(.1,.2),(.13,.22)],seg=14); props(P,'searsia_lucida',(.4,y-.2,.2),.24,0,leafy('searsia_lucida')); tinaja(P,M,1.1,.3)
def azotea4(P,M):
    # Two wings around a yard with its well, in pink.
    h=1.24; R=rosa(); box(R,P,(.88,.2,h/2),(1.1,2.3,h)); box(R,P,(-.5,.85,h/2),(1.7,1.0,h)); box(M['piso'],P,(.88,.2,h),(1.0,2.2,.04)); box(M['piso'],P,(-.5,.85,h),(1.6,.9,.04)); pretil(P,M,.39,1.37,-.89,1.29,h+.02,R); pretil(P,M,-1.29,.3,.41,1.29,h+.02,R)
    door(P,M,.7,-.96,0,.36,.86,'paint'); window(P,M,1.14,-.96,.64,.26,.46); door(P,M,-.75,.34,0,.36,.84); window(P,M,-.2,.34,.64,.26,.4); window(P,M,1.44,.2,.64,.28,.46,'x',1)
    muro(P,M,(-1.3,-.85,0),(.3,-.85,0),.6,'cal2'); muro(P,M,(-1.3,.3,0),(-1.3,-.85,0),.6,'cal2'); box(M['piso'],P,(-.5,-.25,.02),(1.5,1.1,.04)); lathe(M['cal2'],P,(-.6,-.25,0),[(.22,0),(.21,.3),(.25,.32),(.25,.37),(.17,.37),(.16,.1),(.0,.1)],seg=20,sub=0); [rod(M['iron'],P,(-.6+s*.21,-.25,.36),(-.6+s*.1,-.25,.8),.014) for s in(-1,1)]; rod(M['iron'],P,(-.7,-.25,.8),(-.5,-.25,.8),.014)
def horno(P,M):
    # The mud oven where the bread is made, on its bed of bricks.
    B=mat('barro',(.3,.19,.11),.98,noise=.35,scale=7,bump=.8); box(M['brick'],P,(0,0,.14),(1.05,1.0,.28),bevel=.02); lathe(B,P,(0,0,.27),[(.5,0),(.5,.16),(.44,.36),(.3,.52),(.12,.6),(.002,.62)],seg=26); o=archtool(P,0,-.47,.3,.15,.12,.05); o.data.materials.append(M['void']); rod(B,P,(.14,.16,.7),(.14,.16,1.0),.07,.055,10); logs(P,M,.95,.1,2,.6); rod(M['wood'],P,(-.75,-.5,.02),(-.55,.05,1.15),.018); box(M['plank'],P,(-.77,-.55,.03),(.2,.26,.02))
def aljibe(P,M):
    lathe(M['cal2'],P,(0,0,0),[(.42,0),(.4,.48),(.47,.5),(.47,.58),(.34,.58),(.33,.2),(.0,.2)],seg=24,sub=0); box(M['piso'],P,(0,0,.02),(1.5,1.4,.05)); pts=[V(.42*cos(a),0,.56+.75*sin(a)) for a in[pi*k/14 for k in range(15)]]; [rod(M['iron'],P,p,q,.02) for p,q in zip(pts,pts[1:])]; rod(M['iron'],P,(0,0,1.31),(0,0,1.16),.014); rod(M['rope'],P,(0,0,1.16),(0,0,.74),.012); props(P,'wooden_bucket_01',(0,0,.54),.55); tinaja(P,M,.6,-.35,.8)
def parral(P,M):
    # A vine over a frame of poles.
    X,Y,Z=1.25,.75,1.2; [rod(M['beam'],P,(x,y,0),(x+rnd.uniform(-.03,.03),y,Z),.034,.028) for x in(-X,0,X) for y in(-Y,Y)]; [rod(M['cane'],P,(-X-.12,-Y+.3*i,Z),(X+.12,-Y+.3*i,Z+.01),.02) for i in range(6)]; [rod(M['cane'],P,(x,-Y-.1,Z+.03),(x,Y+.1,Z+.03),.02) for x in(-X,-.62,0,.62,X)]
    G=island('parra',[(.07,.11,.025),(.13,.19,.045),(.2,.26,.07),(.26,.25,.08)],.75); vs=[];fs=[]
    for i in range(2100):
        x,y=rnd.uniform(-X-.15,X+.15),rnd.uniform(-Y-.15,Y+.15); hang=rnd.random()**3*.4 if abs(y)>Y-.1 or abs(x)>X-.1 else 0
        if rnd.random()<.12+.1*sin(x*5)*cos(y*7): continue
        o=V(x,y,Z+.07+rnd.uniform(-.04,.1)-hang); a=rnd.uniform(0,2*pi); s=rnd.uniform(.05,.1); u=V(cos(a),sin(a),rnd.uniform(-.4,.2))*s; v=V(-sin(a),cos(a),rnd.uniform(-.4,.2))*s; k=len(vs); vs+=[tuple(o-u*.7),tuple(o-v),tuple(o+u),tuple(o+v)]; fs.append((k,k+1,k+2,k+3))
    pydata(G,P,vs,fs); U=mat('uvas',(.06,.02,.07),.5,noise=.3,bump=0); body(U,P,[((rnd.uniform(-X,X),rnd.uniform(-Y,Y)-.1,Z-.1),(.035,.035,.07),(0,0,0)) for i in range(16)],.014,1); [rod(M['beam'],P,(s*X,-Y+.05,0),(s*X*.9,-Y+.1,Z),.028,.018) for s in(-1,1)]; banco(P,M,-.3,.1,.7)
def tapial(P,M): muro(P,M,(-1.35,0,0),(-.3,0,0),.66); muro(P,M,(.3,0,0),(1.35,0,0),.62); [box(M['adobe'],P,(s*.33,0,.42),(.2,.24,.84),bevel=.02) for s in(-1,1)]
def cerco(P,M):
    # Stakes driven side by side, tied with hide.
    [rod(M['beam'],P,(-1.35+.1*i,rnd.uniform(-.03,.03),0),(-1.35+.1*i+rnd.uniform(-.03,.03),rnd.uniform(-.03,.03),rnd.uniform(.55,.78)),.04,.03,7) for i in range(28)]; rod(M['rope'],P,(-1.38,-.04,.42),(1.38,-.04,.44),.018)
def sauce(P,M):
    # A weeping willow, for the banks.
    B=tex('bark','bark_willow',1.2,(.7,.6,.5),1); G=island('sauce',[(.1,.14,.035),(.17,.22,.055),(.25,.29,.09),(.32,.34,.13)],.8); top=V(.12,.05,1.75); rod(B,P,(0,0,-.02),(.05,.02,.85),.17,.13,12); rod(B,P,(.05,.02,.83),top,.13,.08,12); vs=[];fs=[]; tips=[]
    for i in range(13):
        a=2*pi*i/13+rnd.uniform(-.2,.2); r=rnd.uniform(.55,1.25); b=V(.06,.02,rnd.uniform(.95,1.7)); e=top+V(r*cos(a),r*sin(a)*.95,rnd.uniform(.25,1.0)-r*.25); rod(B,P,b,e,.055,.018,7); tips+=[b.lerp(e,u)+V(0,0,.12*sin(u*pi)) for u in(.55,.75,.9,1)]+[e+V(rnd.gauss(0,.2),rnd.gauss(0,.2),rnd.uniform(0,.2)) for _ in range(3)]
    for p in tips:
        for _ in range(9):
            a=rnd.uniform(0,2*pi); s=rnd.uniform(.05,.34); q=p+V(cos(a)*s,sin(a)*s,rnd.uniform(-.05,.16)); L=rnd.uniform(.5,1.35); L=min(L,q.z-.25); out=V(q.x-top.x,q.y-top.y,0)*.2
            for j in range(int(L/.05)):
                u=j*.05/L; o=q+out*(1-(1-u)**2)+V(.03*sin(u*9+a),.03*cos(u*7+a),-u*L); b=rnd.uniform(0,2*pi); d=V(cos(b)*.05,sin(b)*.05,-.075); t=V(-sin(b),cos(b),0)*.014; k=len(vs); vs+=[tuple(o),tuple(o+d*.5-t),tuple(o+d),tuple(o+d*.5+t)]; fs.append((k,k+1,k+2,k+3))
    pydata(G,P,vs,fs)
SPR.update({'rancho1':(rancho1,H,6.2,4.8,.7),'rancho2':(rancho2,H,6.6,4.6,.6),'rancho3':(rancho3,H,6.4,4.4,.5),'teja2':(teja2,H,6.8,5.2,.7),'azotea3':(azotea3,H,6.8,4.8,.6),'azotea4':(azotea4,H,7,5.2,.6),'horno':(horno,H+.2,4,2.8,.4),'aljibe':(aljibe,H,3.6,3,.5),'parral':(parral,H,5.2,3.8,.5),'tapial':(tapial,H,4.6,2.6,.3),'cerco':(cerco,H,4.4,2.4,.3),'sauce':(sauce,0,6.4,6.2,1.3)})
