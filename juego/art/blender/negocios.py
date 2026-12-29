# The shops of a town. Each one is told apart by what it has at its door: horses
# and a flag, a table under the vine, bread, meat in the sun, pits, silver, crates.
from barrio import *
def costal(P,M,x,y,s=1,r=0,z=0):
    """A full sack, sewn at the mouth, with its two ears."""
    L=mat('arpillera',(.4,.3,.17),.95,noise=.25,scale=34,bump=.5); G=sub(P,(x,y,z),r)
    body(L,G,[((0,0,.14*s),(.2*s,.16*s,.16*s),(0,0,0)),((.01,0,.27*s),(.17*s,.12*s,.14*s),(0,0,0))]+[((q*.13*s,0,.39*s),(.045*s,.035*s,.05*s),(0,q*.5,0)) for q in(-1,1)],.022,2)
def barril(P,x,y,s=.42,z=0): props(P,'wine_barrel_01',(x,y,z),s,rnd.uniform(0,3))
def cajon(P,x,y,s=.45,r=0,z=0): props(P,'wooden_crate_02',(x,y,z),s,r)
def cartel(P,M,x,y,z,w=.62,h=.3,out=.5):
    """A board that hangs from an iron over the street."""
    rod(M['iron'],P,(x,y,z+h+.12),(x,y-out-.06,z+h+.12),.018); rod(M['iron'],P,(x,y,z+h-.14),(x,y-out*.55,z+h+.12),.012)
    G=sub(P,(x,y-out*.62,z),.62); box(M['old'],G,(0,0,h/2),(w,.045,h),bevel=.012); box(M['cal2'],G,(0,-.026,h/2),(w*.84,.01,h*.66)); [rod(M['iron'],G,(s*w*.34,0,h),(s*w*.34,0,h+.12),.009) for s in(-1,1)]; return G
def mesa(P,M,x,y,w=.8,r=0):
    G=sub(P,(x,y,0),r); box(M['plank'],G,(0,0,.42),(w,.36,.045)); [rod(M['beam'],G,(a*w*.4,b*.12,0),(a*w*.4,b*.12,.42),.024) for a in(-1,1) for b in(-1,1)]; [banco(G,M,0,s*.34,w*.85) for s in(-1,1)]; lathe(M['clay'],G,(-.12,.02,.44),[(.03,0),(.06,.04),(.065,.1),(.03,.15),(.045,.18)],seg=12); [lathe(M['cal2'],G,(q,-.06,.44),[(.0,0),(.03,.0),(.035,.05)],seg=10,sub=0) for q in(.08,.24)]; return G

def pulperia2(P,M):
    # On a corner, long and low, with its counter behind a grille, its flag and barrels.
    w,d,h=1.4,.82,1.14; box(M['cal'],P,(0,.35,h/2),(2*w,2*d,h),bevel=.02); prism(M['cal'],P,-w+.01,w-.01,[(.35-d,h-.02),(.35+d,h-.02),(.35,h+.5)]); y=.35-d-.012
    gable(P,M,0,.35,w+.18,d+.2,d+.2,h-.1,h+.56,'tile'); slope(P,M,(-w-.1,y-.72,.92),(w+.1,y-.72,.92),(w+.1,y+.02,1.14),(-w-.1,y+.02,1.14),'thatch')
    [rod(M['beam'],P,(x,y-.62,0),(x+rnd.uniform(-.02,.02),y-.62,.94),.045,.036) for x in(-w,-.48,.48,w)]; box(M['piso'],P,(0,y-.32,.03),(2*w+.1,.72,.06))
    door(P,M,-.85,y,0,.46,.88,'paint')
    # the grille over the counter, with bottles behind it
    box(M['void'],P,(.42,y,.66),(1.15,.03,.5)); box(M['plank'],P,(.42,y-.1,.41),(1.3,.26,.05)); box(M['beam'],P,(.42,y-.02,.95),(1.35,.08,.07)); [rod(M['iron'],P,(-.12+i*.108,y-.05,.43),(-.12+i*.108,y-.05,.93),.013) for i in range(11)]
    V1=mat('botella',(.03,.12,.05),.15,noise=.1,bump=0); [lathe(V1,P,(.0+.2*i,y-.14,.435),[(.032,0),(.034,.1),(.012,.15),(.013,.2)],seg=10,sub=0) for i in range(3)]
    barril(P,1.62,y-.35,.44); barril(P,1.98,y+.02,.44); barril(P,1.72,y-.1,.4,.52); banco(P,M,-.3,y-.45,.62); costal(P,M,-1.72,y-.1,1.05,.4)
    rod(M['cane'],P,(-1.5,y-.75,0),(-1.5,y-.75,2.5),.036,.022); surf(M['team'],P,[[V(-1.5+u*.86,y-.75+.07*sin(u*7+v)*u,2.44-v*.5-.06*u*u+.04*sin(u*7)*u) for u in[i/10 for i in range(11)]] for v in(0,.33,.66,1)],close=False,thick=.012)
    P2=sub(P,(-.1,-1.75,0),.05,.8); palenque(P2,M)

def fonda(P,M):
    # Where carts stop: a gate as tall as a coach, rooms above it and tables under the vine.
    O=ocre(); h=1.28; H2=2.3; box(O,P,(.72,.45,h/2),(1.9,1.5,h)); a=box(O,P,(-.92,.45,H2/2),(1.4,1.5,H2)); cut(a,[archtool(P,-.92,-.3,-.1,.42,.92,.9)]); y=-.31
    o=archtool(P,-.92,.08,-.02,.41,.9,.04); o.data.materials.append(M['void']); moldura(P,M,-.92,.45,1.42,1.5,1.6,.07)
    [window(P,M,x,y,1.8,.28,.44) for x in(-1.24,-.6)]; box(M['piso'],P,(.72,.45,h),(1.8,1.4,.04)); pretil(P,M,-.16,1.6,-.24,1.14,h+.02,O); gable(P,M,-.92,.45,.84,.9,.9,H2-.06,H2+.42,'tile')
    prism(O,P,-1.61,-.23,[(-.29,H2-.03),(1.19,H2-.03),(.45,H2+.36)]); window(P,M,-1.63,.45,1.8,.3,.44,'x',-1)
    door(P,M,.35,y,0,.4,.86,'paint'); window(P,M,1.1,y,.64,.36,.5); window(P,M,1.68,.4,.64,.34,.5,'x',1); box(M['cal2'],P,(1.3,.9,h+.5),(.3,.28,.9)); box(M['void'],P,(1.3,.9,h+.96),(.18,.16,.02))
    Q=sub(P,(.9,-1.0,0),0,.72); parral(Q,M); mesa(P,M,.55,-1.02,.62,.05); mesa(P,M,1.28,-.98,.56,-.08); G=cartel(P,M,-.12,y,.98,.5,.26,.5)
    # a wheel left by the gate, and the trunks of somebody who has just come
    W=sub(P,(-1.78,-.34,.33),.35); lathe(M['old'],W,(0,0,0),[(.33,-.03),(.33,.03),(.28,.03),(.28,-.03),(.33,-.03)],seg=26,tilt=(W90-.18,0,0),sub=0); [rod(M['beam'],W,(0,0,0),(.3*cos(k*pi/4),0,.3*sin(k*pi/4)),.016) for k in range(8)]; body(M['beam'],W,[((0,0,0),(.06,.07,.06),(0,0,0))],.014,2)
    cajon(P,-1.62,-.95,.4,.3); box(M['leather'],P,(-1.3,-1.02,.13),(.42,.26,.24),(0,0,-.2),bevel=.03); [box(M['iron'],P,(-1.3+s*.12,-1.02-s*.025,.135),(.03,.28,.25),(0,0,-.2)) for s in(-1,1)]

def tahona2(P,M):
    # Baker and miller: the oven comes out of the wall, warm, with its chimney over the roof.
    w,d,h=.98,.78,1.08; X=-.55; box(M['cal2'],P,(X,.4,h/2),(2*w,2*d,h),bevel=.02); prism(M['cal2'],P,X-w+.01,X+w-.01,[(.4-d,h-.02),(.4+d,h-.02),(.4,h+.52)]); gable(P,M,X,.4,w+.15,d+.2,d+.2,h-.1,h+.58,'tile'); y=.4-d-.012
    door(P,M,X-.5,y,0,.42,.86,'old'); box(M['void'],P,(X+.36,y,.64),(.74,.03,.44)); box(M['plank'],P,(X+.36,y-.16,.42),(.9,.36,.05)); [rod(M['beam'],P,(X+.36+s*.38,y-.28,0),(X+.36+s*.38,y-.28,.42),.026) for s in(-1,1)]
    N=mat('pan',(.5,.26,.09),.8,noise=.3,scale=16,bump=.3); body(N,P,[((X+.04+.16*i,y-.1-.13*j,.49+.012*(i%2)),(.075,.058,.05),(0,0,.4*i)) for i in range(5) for j in range(2)],.014,2)
    slope(P,M,(X-.02,y-.5,.98),(X+.8,y-.5,.98),(X+.8,y,1.1),(X-.02,y,1.1),'thatch'); [rod(M['beam'],P,(X+q,y-.44,0),(X+q,y-.44,.98),.028) for q in(.03,.75)]
    # oven
    B=mat('barro',(.3,.19,.11),.98,noise=.35,scale=7,bump=.8); box(M['brick'],P,(1.12,.2,.2),(1.4,1.36,.4),bevel=.02); lathe(B,P,(1.12,.2,.39),[(.66,0),(.66,.18),(.58,.44),(.4,.64),(.16,.74),(.002,.76)],seg=30); o=archtool(P,1.12,-.44,.42,.2,.16,.06); o.data.materials.append(M['void'])
    F=mat('brasa',(1,.22,.03),.9,noise=.5,scale=26); e=F.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value=(1,.25,.03,1); e.inputs['Emission Strength'].default_value=4; body(F,P,[((1.12+q,-.44,.47),(.05,.05,.035),(0,0,0)) for q in(-.09,0,.08)],.012,2)
    box(M['piso'],P,(1.0,.98,.95),(.34,.32,1.9),bevel=.015); box(M['cal2'],P,(1.0,.98,1.92),(.44,.42,.08),bevel=.02); box(M['void'],P,(1.0,.98,1.97),(.2,.18,.02))
    rod(M['wood'],P,(1.75,-.62,.02),(1.6,-.42,1.35),.02); box(M['plank'],P,(1.59,-.41,1.42),(.24,.03,.3)); logs(P,M,1.55,-1.0,3,.6)
    # flour: sacks, and a millstone that leans
    [costal(P,M,-1.72+.32*i,-.78-.05*(i%2),1.05,.5*i) for i in range(3)]; costal(P,M,-1.56,-.76,.95,.9,.3); lathe(M['stone'],P,(.12,-.9,.3),[(.07,-.06),(.34,-.06),(.35,0),(.34,.06),(.07,.06),(.07,-.06)],seg=28,tilt=(1.25,0,.3),sub=0,thick=0)

def saladero(P,M):
    # Strips of meat in the sun, the salt under its roof and the barrels that go to the port.
    R=mat('tasajo',(.2,.045,.028),.6,noise=.5,scale=11,bump=.35); G2=mat('sebo',(.42,.25,.16),.7,noise=.35,scale=9,bump=.3); SAL=mat('sal',(.86,.85,.82),.9,noise=.06,scale=30,bump=.4)
    [rod(M['beam'],P,(x,y,0),(x,y,1.3),.055,.045) for x in(-1.7,-.55) for y in(.0,1.2)]; gable(P,M,-1.12,.6,.78,.86,.86,1.16,1.8,'thatch'); [rod(M['beam'],P,(-1.85,y,1.27),(-.4,y,1.28),.04) for y in(0,1.2)]
    box(M['adobe'],P,(-1.12,1.18,.42),(1.2,.12,.84),bevel=.02); body(SAL,P,[((-1.3,.62,.1),(.46,.4,.36),(0,0,0)),((-.92,.44,.06),(.26,.26,.2),(0,0,0))],.035,4); rod(M['wood'],P,(-1.02,.3,.1),(-.72,.1,.95),.02); box(M['plank'],P,(-1.07,.34,.12),(.2,.05,.26),(.3,.3,0))
    for k,(y,x0,x1) in enumerate([(1.05,-.1,1.95),(.35,-.05,2.0),(-.38,-.1,1.95)]):
        for x in(x0,(x0+x1)/2,x1): rod(M['beam'],P,(x,y,0),(x+rnd.uniform(-.03,.03),y,1.22),.042,.032)
        rod(M['beam'],P,(x0-.12,y,1.18),(x1+.12,y,1.2),.032)
        n=15
        for i in range(n):
            x=x0+.12+(x1-x0-.24)*i/(n-1)
            if min(abs(x-(x0+x1)/2),1)<.05: continue
            L=rnd.uniform(.5,.78); b=rnd.uniform(.04,.062); surf(G2 if rnd.random()<.2 else R,P,[[V(x+u*b*(1+.25*sin(v*9+i)),y+(.045 if v<0 else -.045)+.012*sin(v*7+i),1.215-abs(v)*L) for u in(-1,-.3,.4,1)] for v in(-1,-.7,-.4,-.12,0,.12,.4,.7,1)],close=False,thick=.022)
    barril(P,-1.72,-.62,.46); barril(P,-1.28,-.78,.46); barril(P,-.84,-.62,.46); barril(P,-1.5,-.68,.44,.56); box(M['old'],P,(.35,-1.12,.42),(1.1,.46,.06)); [rod(M['beam'],P,(.35+a*.46,-1.12+b*.17,0),(.35+a*.46,-1.12+b*.17,.42),.03) for a in(-1,1) for b in(-1,1)]; body(R,P,[((.1+.24*i,-1.12+.05*(i%2),.49),(.13,.11,.05),(0,0,.5*i)) for i in range(3)],.02,3); body(SAL,P,[((.8,-1.1,.47),(.09,.08,.05),(0,0,0))],.014,2)

def curtiembre(P,M):
    # Pits of bark and water, hides laced to their frames and the bark that was ground.
    T=mat('tanino',(.075,.03,.014),.12,noise=.35,scale=3,bump=.05); BK=mat('corteza',(.2,.09,.045),1,noise=.5,scale=14,bump=1); raw=mat('carnaza',(.55,.38,.22),.7,noise=.22,scale=5,bump=.3); suela=mat('suela',(.33,.15,.06),.6,noise=.2,scale=6,bump=.2)
    w,d,h=.86,.62,1.0; X=-1.0; box(M['adobe'],P,(X,.8,h/2),(2*w,2*d,h),bevel=.03); prism(M['adobe'],P,X-w+.01,X+w-.01,[(.8-d,h-.02),(.8+d,h-.02),(.8,h+.46)]); gable(P,M,X,.8,w+.16,d+.24,d+.24,h-.12,h+.54,'thatch'); y=.8-d-.012; door(P,M,X-.3,y,0,.42,.82,'old'); window(P,M,X+.38,y,.6,.26,.3)
    # six pits lined with wood, each one darker than the last
    box(M['soil'],P,(.0,-.62,.012),(3.3,1.5,.03),bevel=.01)
    for i in range(3):
        for j in range(2):
            x,q=-1.02+i*.98,-.95+j*.72; [box(M['old'],P,(x+s*.42,q,.09),(.06,.64,.18)) for s in(-1,1)]; [box(M['old'],P,(x,q+s*.29,.09),(.9,.06,.18)) for s in(-1,1)]; box(T,P,(x,q,.1),(.8,.54,.03))
            if (i+j)%2==0: cuero(suela if i else raw,sub(P,(x+.05,q+.02,0),.6*i+.3),lambda a,b:V(a,b*.7,.125+.03*sin(a*11)*cos(b*8)),.3,.012)
    rod(M['wood'],P,(.35,-.35,.1),(.95,.05,1.05),.02); rod(M['wood'],P,(-.5,-1.2,.12),(-.72,-.72,.13),.018)
    for x,r,m in[(.42,.12,pampa(3)),(1.52,-.16,suela)]:
        G=sub(P,(x,1.0,0),r); [rod(M['beam'],G,(s*.5,0,0),(s*.47,.2,1.55),.036,.028) for s in(-1,1)]; [rod(M['beam'],G,(-.6,.02+.18*z/1.6,z),(.6,.02+.18*z/1.6,z+.02),.028) for z in(.2,1.45)]; cuero(m,G,lambda a,b:V(a,-.03+.1*(.83-b)/.8,.83-b),.5,.02)
        for a,b in HIDE[1:-1:3]:
            for s in(-1,1): e=V(s*a*.5,.1*(.83-b*.5),.83-b*.5); rod(M['rope'],G,e,V(s*.485,.1,e.z),.008,None,5)
    body(BK,P,[((1.95,-.05,.02),(.46,.44,.24),(0,0,0)),((1.78,-.38,.0),(.3,.26,.17),(0,0,0)),((2.12,.2,.0),(.24,.24,.18),(0,0,0))],.035,3); [box(BK,P,(1.95+rnd.gauss(0,.27),-.1+rnd.gauss(0,.27),rnd.uniform(.02,.2)),(.14,.05,.02),(rnd.uniform(-.5,.5),rnd.uniform(-.5,.5),rnd.uniform(0,3))) for _ in range(46)]; [rod(BK,P,(1.75+.09*i,-.95+.02*i,.05+.05*(i%2)),(2.0+.09*i,-.5,.08+.05*(i%2)),.04,.035) for i in range(5)]; [box(suela,P,(-1.86+.0*i,-.2,.04+.035*i),(.42,.34,.03),(0,0,.08*i),bevel=.008) for i in range(6)]

def plateria(P,M):
    # The only front in town with an upper cornice and glass: a narrow house that shows it has money.
    AZ=mat('azul',(.05,.13,.24),.5,noise=.2,bump=.1); PL=mat('plata',(.72,.72,.74),.22,1,noise=.05,bump=.05); GL=mat('vidriera',(.06,.09,.1),.08,noise=.1,bump=0); X,Y,h=1.12,.9,1.46
    box(M['cal'],P,(0,.35,h/2),(2*X,2*Y,h)); box(M['piso'],P,(0,.35,h),(2*X-.1,2*Y-.1,.04)); pretil(P,M,-X+.06,X-.06,.35-Y+.06,.35+Y-.06,h+.02); y=.35-Y-.012; moldura(P,M,0,.35,h-.16,2*X+.14,2*Y+.14,.07)
    [box(M['cal2'],P,(x,y-.02,h/2-.05),(.15,.07,h-.12),bevel=.012) for x in(-X+.08,-.3,.34,X-.08)]; prism(M['cal'],sub(P,(0,y-.0,0),W90),-.06,.06,[(-.5,h+.28),(.5,h+.28),(0,h+.62)]); lathe(M['cal2'],P,(0,y,h+.6),[(.07,0),(.09,.08),(.03,.18),(.002,.24)],seg=12,sub=0); [lathe(M['cal2'],P,(s*(X-.06),y+.05,h+.3),[(.08,0),(.05,.05),(.1,.16),(.08,.26),(.002,.32)],seg=12,sub=0) for s in(-1,1)]
    o=archtool(P,.02,y-.02,0,.2,.78,.05); o.data.materials.append(AZ); box(M['cal2'],P,(.02,y-.18,.05),(.62,.34,.1),bevel=.015)
    for x in(-.68,.7):
        box(GL,P,(x,y-.02,.72),(.54,.05,.62)); [box(AZ,P,(x,y-.05,z),(.62,.06,.06)) for z in(.4,1.04)]; [box(AZ,P,(x+s*.29,y-.05,.72),(.06,.06,.68)) for s in(-1,1)]; box(AZ,P,(x,y-.05,.72),(.03,.05,.62)); box(AZ,P,(x,y-.05,.74),(.54,.05,.03))
        [lathe(PL,P,(x+q,y-.075,.45),[(.0,0),(.04,.005),(.055,.05),(.04,.1),(.046,.115)],seg=12) for q in(-.15,.14)]
    # a mate with its bombilla, as big as a pumpkin, over the door
    G=sub(P,(.52,y-.42,1.16)); rod(M['iron'],P,(.52,y,1.58),(.52,y-.46,1.58),.018); rod(M['iron'],G,(0,0,.3),(0,0,.42),.01); lathe(PL,G,(0,0,0),[(.0,0),(.09,.02),(.15,.11),(.14,.2),(.08,.27),(.1,.31),(.0,.31)],seg=20); rod(PL,G,(.02,0,.26),(.15,-.02,.5),.016)
    box(M['piso'],P,(0,y-.36,.025),(2.5,.7,.05)); lathe(M['clay'],P,(-1.18,y-.3,.05),[(.05,0),(.12,.08),(.11,.22),(.14,.24)],seg=14); props(P,'searsia_lucida',(-1.18,y-.3,.24),.28,0,leafy('searsia_lucida')); farol(sub(P,(1.35,y-.42,0),0,.86),M)

def almacen(P,M):
    # Open from side to side under a striped awning, with the street full of what has just come.
    X,Y,h=1.55,.85,1.36; R=rosa(); box(R,P,(0,.5,h/2),(2*X,2*Y,h)); box(M['piso'],P,(0,.5,h),(2*X-.1,2*Y-.1,.04)); pretil(P,M,-X+.06,X-.06,.5-Y+.06,.5+Y-.06,h+.02,R); y=.5-Y-.012
    for x in(-.98,0,.98):
        box(M['void'],P,(x,y,.47),(.62,.03,.94)); [box(M['paint'],P,(x+s*.4,y-.07,.47),(.2,.03,.92),(0,0,s*.5)) for s in(-1,1)]; box(M['beam'],P,(x,y-.01,.98),(.8,.09,.08))
    n=16
    for i in range(n):
        u0,u1=i/n,(i+1)/n; m=M['team'] if i%2 else M['lienzo']; surf(m,P,[[V(-X-.05+(2*X+.1)*u,y-.8+.8*v,.98+.26*v-.04*sin(v*pi)) for u in(u0,u1)] for v in(0,.33,.66,1)],close=False,thick=.012,sub=0); surf(m,P,[[V(-X-.05+(2*X+.1)*u,y-.8,.98-.13*v*(1 if k else .8)) for k,u in enumerate((u0,(u0+u1)/2,u1))] for v in(0,1)],close=False,thick=.01,sub=0)
    [rod(M['beam'],P,(x,y-.76,0),(x,y-.76,.99),.032) for x in(-X,0,X)]; box(M['piso'],P,(0,y-.4,.03),(2*X+.2,.86,.06)); [box(M['plank'],P,(x,y-.13,.6),(.55,.04,.03)) for x in(-.98,.98)]
    # crates, rolls of cloth, sacks, a coil of rope, china
    cajon(P,-1.35,y-1.02,.52,.15); cajon(P,-.86,y-1.08,.5,-.1); cajon(P,-1.12,y-1.02,.44,.35,.42); barril(P,-.38,y-1.05,.42); [costal(P,M,.95+.34*i,y-1.02+.07*(i%2),1.1,.6*i) for i in range(3)]; costal(P,M,1.12,y-.98,1.0,.2,.32)
    [rod(m,P,(.2+.13*i,y-.5,.12+.03*i),(.24+.13*i,y-.42,.78),.055,.055,12) for i,m in enumerate((M['panio'],M['ropa'],M['panio']))]; [lathe(M['rope'],P,(.46,y-1.05,.03+.045*k),[(.11,0),(.2,0),(.2,.045),(.11,.045),(.11,0)],seg=20,sub=0) for k in range(3)]; [lathe(M['clay'],P,(-.42+.19*i,y-.42,.06),[(.04,0),(.09,.06),(.095,.13),(.05,.2),(.06,.23)],seg=14) for i in range(2)]
    box(M['old'],P,(0,y-.01,1.42),(1.5,.06,.3),bevel=.015); box(M['cal2'],P,(0,y-.045,1.42),(1.34,.02,.2)); [box(M['void'],P,(-.5+.125*i,y-.06,1.42),(.075,.012,.1)) for i in range(9) if i!=4]

SPR.update({'pulperia2':(pulperia2,H,6.8,5.6,1.0),'fonda':(fonda,H,6.6,5.6,1.1),'tahona2':(tahona2,H,6.6,5.0,.8),'saladero':(saladero,H,6.6,5.0,.7),'curtiembre':(curtiembre,H,6.6,4.8,.6),'plateria':(plateria,H,5.6,5.2,1.0),'almacen':(almacen,H,6.4,5.0,.8)})
