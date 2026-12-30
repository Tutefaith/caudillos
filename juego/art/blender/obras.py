# The quarry, the farm and the ranch, which grow in ten levels like the mine.
from mina import *
def fuego(P,x,y,z=.05,s=1):
    F=mat('brasa',(.75,.12,.01),.9,noise=.6,scale=20); e=F.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value=(1,.13,.005,1); e.inputs['Emission Strength'].default_value=.45
    body(F,P,[((x+.1*s*cos(a),y+.08*s*sin(a),z),(.07*s,.06*s,.06*s),(0,0,0)) for a in(0,1.3,2.6,3.9,5.2)],.012,2)
def agua(): return mat('agua',(.07,.075,.05),.1,noise=.2,scale=6,bump=.25)
def tonel(P,M,x,y,s=1,z=0):
    lathe(M['old'],P,(x,y,z),[(.002,0),(.15*s,0),(.2*s,.22*s),(.15*s,.44*s),(.002,.44*s)],seg=18,sub=0,thick=0); [lathe(M['iron'],P,(x,y,z+h*s),[(r*s,0),(r*s,.03*s)],seg=18,sub=0) for h,r in((.07,.18),(.33,.185))]
def bloque(P,M,x,y,z,w,d,h,r=0): box(M['stone'],P,(x,y,z+h/2),(w,d,h),(0,0,r),.02)
def ruedota(P,M,x,y,z,R,n=16,ancho=.05):
    c=lambda a,q:(x+q*cos(a),y,z+q*sin(a))
    for k in range(n): a,b=2*pi*k/n,2*pi*(k+1)/n; rod(M['beam'],P,c(a,R),c(b,R),ancho,ancho,8)
    for k in range(6): rod(M['beam'],P,(x,y,z),c(k*pi/3,R),.03,.025,6)
def plataforma(P,M,x,y,r=0,L=2.2):
    G=sub(P,(x,y,0),r)
    for q in(-.56,.56): ruedota(G,M,0,q,.56,.52,14); rod(M['old'],G,(0,q*.85,.56),(0,q*1.15,.56),.09,.08,12)
    rod(M['beam'],G,(0,-.6,.56),(0,.6,.56),.045); box(M['plank'],G,(0,0,.72),(L,.78,.07)); rod(M['beam'],G,(L/2-.1,0,.7),(L/2+1.3,0,.12),.05,.04); rod(M['beam'],G,(L/2+1.2,-.4,.18),(L/2+1.2,.4,.18),.035); [rod(M['beam'],G,(sx*L*.45,s*.37,.74),(sx*L*.47,s*.42,1.3),.028) for sx in(-1,0,1) for s in(-1,1)]; return G
# ---- quarry
def esquirlas(P,M,n,x,y,k=3):
    r=random.Random(k)
    for i in range(n): box(M['stone'],P,(r.uniform(-x,x),r.uniform(*y),.03),(r.uniform(.06,.17),r.uniform(.05,.13),.08),(r.random(),r.random(),r.random()*3))
def aflora(P,M):
    st=M['stone']; boulders(P,st,[('b_02',-1.45,.35,-.15,1.0,.4),('b_03',1.55,.35,-.12,.95,2.2),('b_05',.05,1.1,-.15,1.1,3),('b_03',-.75,1.2,-.1,.8,1),('b_05',.95,1.25,-.1,.75,5)])
    bloque(P,M,-.1,.1,-.05,1.15,.8,.42,.08); bloque(P,M,.15,.38,.32,.8,.5,.36,-.05); [rod(M['iron'],P,(-.45+.2*i,-.02,.34),(-.45+.2*i,-.02,.5),.022) for i in range(5)]; esquirlas(P,M,18,1.4,(-.9,-.3)); rod(M['wood'],P,(.85,-.55,.0),(.7,-.1,.85),.02); box(M['iron'],P,(.7,-.1,.86),(.28,.07,.07))
def tajo(P,M):
    # Four benches cut in the hill, with ladders from one to the next.
    r=random.Random(9); h=.68
    for k in range(4):
        y0=.3+.5*k; W=2.65-.33*k; x=-W
        while x<W-.2:
            w=min(r.uniform(.55,1.05),W-x)
            if w<.3: break
            falta=k and r.random()<.16; falta or bloque(P,M,x+w/2,y0+.6+r.uniform(-.1,.1),k*h,w*1.0,1.3,h+r.uniform(-.05,.05),r.uniform(-.03,.03)); x+=w
    boulders(P,M['stone'],[('b_02',-2.75,1.0,-.1,1.25,.4),('b_03',2.8,1.0,-.1,1.25,2.2),('b_05',-2.2,1.9,.7,1.15,1),('b_05',2.15,1.95,.7,1.2,3),('b_03',-1.1,2.5,1.9,1.1,1),('b_02',.35,2.6,2.2,1.25,2),('b_05',1.5,2.45,1.5,1.0,4)])
    escalera(P,M,(1.5,-.35,0),(1.5,.28,.95),.18,6); escalera(P,M,(-.35,.42,h),(-.35,.85,1.65),.17,6); escalera(P,M,(.75,.95,2*h),(.75,1.3,2.35),.16,6)
    for x in(-1.9,-1.0): [rod(M['beam'],P,(x,-.35,0),(x,-.3,1.5),.045)]
    box(M['plank'],P,(-1.45,-.1,.98),(1.35,.42,.05)); rod(M['beam'],P,(-2.0,-.3,.95),(-.9,-.3,.95),.035)
    bloque(P,M,.35,-.42,0,.62,.46,.4,.25); bloque(P,M,.4,.62,h,.5,.36,.34,-.3); [rod(M['iron'],P,(-.2+.17*i,.5+.0,2*h-.02),(-.2+.17*i,.5,2*h+.1),.02) for i in range(4)]; esquirlas(P,M,30,2.0,(-.75,.1),8)
def rastra(P,M):
    # A block goes down on a sledge over rollers.
    [rod(M['beam'],P,(-1.3+.42*i,-.5,.08),(-1.3+.42*i,.5,.08),.08,.08,12) for i in range(7)]; [rod(M['beam'],P,(-1.05,s*.32,.24),(1.05,s*.32,.24),.075) for s in(-1,1)]; [box(M['plank'],P,(-.8+.4*i,0,.34),(.2,.86,.06)) for i in range(5)]
    bloque(P,M,-.05,0,.37,1.35,.68,.6,.03); [rod(M['rope'],P,(x,-.37,.36),(x,-.37,.98),.018) or rod(M['rope'],P,(x,-.37,.98),(x,.37,.98),.018) for x in(-.4,.35)]; rod(M['rope'],P,(1.05,.3,.26),(2.0,.05,.04),.02); rod(M['rope'],P,(1.05,-.3,.26),(2.0,-.05,.04),.02); rod(M['wood'],P,(-1.75,-.35,.02),(-.95,-.1,.55),.03)
def calera(P,M):
    # The lime kiln: a round tower of stone, with a heap of white lime.
    r=random.Random(2); S=M['stone']; CAL=mat('calviva',(.86,.85,.81),.95,noise=.08,scale=20,bump=.6); lathe(M['void'],P,(0,0,1.9),[(.6,0),(.002,0)],seg=24,sub=0,thick=0)
    for k in range(9):
        q=1.0-.035*k; n=15
        for i in range(n):
            a=2*pi*(i+.5*(k%2))/n
            if k<3 and abs((a-1.5*pi+pi)%(2*pi)-pi)<.34: continue
            box(S,P,(q*cos(a),q*sin(a),.12+k*.235),(.3,2*pi*q/n*1.0,.23),(0,0,a),.03)
    box(M['void'],P,(0,-.72,.36),(.7,.25,.72)); box(S,P,(0,-.98,.76),(.95,.32,.2),(0,0,0),.03); fuego(P,0,-.88,.12,1.25); box(S,P,(0,-1.12,.03),(.8,.4,.06))
    body(CAL,P,[((-1.35,-.75,0),(.5,.38,.34),(0,0,0)),((-1.05,-1.0,0),(.3,.24,.18),(0,0,0))],.035,4); rod(M['wood'],P,(-1.2,-.95,.15),(-.95,-1.35,.85),.02); logs(P,M,1.5,-.5,4,.85); tonel(P,M,-1.75,-.1,1.05)
def talladas(P,M):
    # Finished work: columns, a capital, millstones and steps.
    S=M['stone']
    for i,(x,y) in enumerate(((-.9,.35),(-.45,.4))): lathe(S,P,(x,y,0),[(.25,0),(.25,.1),(.18,.14),(.165,1.3),(.2,1.36),(.27,1.46),(.27,1.56),(.002,1.56)],seg=22,sub=0,thick=0)
    rod(S,P,(-1.3,-.45,.19),(.15,-.5,.19),.18,.165,22); [rod(S,P,(.55+.05*i,.45-.02*i,.42+.0*i),(.68+.05*i,.45-.02*i,.42),.4,.4,28) for i in(0,)]
    lathe(S,P,(1.25,-.4,0),[(.45,0),(.45,.17),(.1,.17),(.1,.0)],seg=28,sub=0,thick=0); lathe(S,P,(1.22,-.36,.18),[(.43,0),(.43,.16),(.1,.16),(.1,.0)],seg=28,sub=0,thick=0)
    for i in range(3): bloque(P,M,1.35,.6,.17*i,1.0-.24*i,.6-.1*i,.17)
def grua(P,M):
    # The great crane, moved by a man who walks inside its wheel.
    H=3.3; box(M['beam'],P,(0,0,.08),(2.6,.16,.16)); box(M['beam'],P,(0,0,.08),(.16,2.0,.16)); box(M['beam'],P,(0,0,H/2),(.19,.19,H)); [rod(M['beam'],P,(sx,sy,.12),(0,0,1.9),.055) for sx,sy in((1.15,0),(-1.15,0),(0,.9),(0,-.9))]
    e=V(-1.75,-.15,H+.55); rod(M['beam'],P,(.75,.05,H-.35),e,.085,.065); rod(M['beam'],P,(0,0,H-1.1),(-.95,-.08,H+.16),.05); rod(M['iron'],P,e+V(0,-.1,0),e+V(0,.1,0),.13,None,16); rod(M['rope'],P,e+V(-.12,0,0),(e.x-.12,e.y,1.35),.02); bloque(P,M,e.x-.12,e.y,.62,.7,.5,.46,.2); [rod(M['rope'],P,(e.x-.12,e.y,1.4),(e.x-.12+s*.33,e.y+s*.07,1.08),.016) for s in(-1,1)]
    R=.92; c=V(1.25,-.0,1.02)
    for y in(-.3,.3): ruedota(P,M,c.x,y,c.z,R,22,.045)
    [box(M['plank'],P,(c.x+R*cos(a),0,c.z+R*sin(a)),(.05,.62,.17),(0,-a,0)) for a in[2*pi*i/24 for i in range(24)]]; rod(M['beam'],P,(c.x,-.6,c.z),(c.x,.55,c.z),.07,.07,12); [rod(M['beam'],P,(c.x+q*.4,y,0),(c.x,y,c.z),.05) for y in(-.52,.48) for q in(-1,1)]
    rod(M['rope'],P,(c.x,-.4,c.z+.08),(.75,0,H-.3),.02); rod(M['rope'],P,(.75,0,H-.3),e+V(0,0,.13),.02); bloque(P,M,-.95,-.95,0,.6,.42,.36,.3); bloque(P,M,-1.6,-.9,0,.55,.42,.36,-.1)
# ---- farm and ranch
def casona(P,M,W,mirador):
    # Whitewashed house with tiles, a deep gallery on posts and a paved floor.
    c=M['cal']; box(M['piso'],P,(0,-.2,.04),(2*W+.4,2.6,.09)); box(c,P,(0,.45,.85),(2*W,1.4,1.7),bevel=.03); prism(c,P,-W+.01,W-.01,[(-.24,1.68),(1.14,1.68),(.45,2.3)]); gable(P,M,0,.45,W+.16,.86,.92,1.72,2.45,'tile'); slope(P,M,(-W-.16,-1.35,1.32),(W+.16,-1.35,1.32),(W+.16,-.3,1.72),(-W-.16,-.3,1.72),'tile')
    n=6
    for i in range(n): x=-W+i*2*W/(n-1); box(M['beam'],P,(x,-1.22,.68),(.1,.1,1.3)); box(c,P,(x,-1.22,.14),(.2,.2,.22))
    box(M['beam'],P,(0,-1.22,1.32),(2*W+.2,.1,.1)); y=-.262
    for i in range(5):
        x=-W+.45+i*(2*W-.9)/4
        door(P,M,x,y,.08,.46,1.08,'paint') if i in(1,3) else window(P,M,x,y,.85,.36,.5)
    if mirador:
        X=W-.75; box(c,P,(X,.55,2.2),(1.15,1.15,2.3),bevel=.03); moldura(P,M,X,.55,3.36,1.32,1.32); [box(c,P,(X+sx*.56,.55+sy*.56,3.52),(.12,.12,.26)) for sx in(-1,0,1) for sy in(-1,0,1) if sx or sy]; archo=archtool(P,X,-.03,2.62,.2,.42,.05); archo.data.materials.append(M['void']); [box(M['cal2'],P,(X+s*.58,.55,2.85),(.03,.3,.5)) for s in(-1,1)]; G=sub(P,(X,.55,3.4),0,1.0); flag(G,M,0,0,0,1.25)
    else: box(c,P,(-W+.6,.8,2.5),(.36,.36,1.0),bevel=.02); box(M['tile'],P,(-W+.6,.8,3.02),(.46,.46,.06))
    tinaja(P,M,-W-.0,-1.55,1.5); tinaja(P,M,-W+.35,-1.6,1.1); banco(P,M,.1,-.75,.9)
def casco(P,M):
    casona(P,M,1.9,False); B=mat('barro',(.3,.19,.11),.98,noise=.35,scale=7,bump=.8); G=sub(P,(2.75,-.2,0),0); box(M['brick'],G,(0,0,.14),(1.0,.95,.28),bevel=.02); lathe(B,G,(0,0,.27),[(.47,0),(.47,.16),(.41,.36),(.28,.5),(.11,.58),(.002,.6)],seg=24); o=archtool(G,0,-.45,.3,.14,.12,.05); o.data.materials.append(M['void'])
def estancia(P,M): casona(P,M,2.0,True); rod(M['beam'],P,(-1.5,-1.85,.7),(-.3,-1.85,.7),.045); [rod(M['beam'],P,(x,-1.85,0),(x,-1.85,.8),.045) for x in(-1.4,-.4)]; silla(P,M,-.9,-1.85,.72,W90)
def gavilla(P,x,y,z,L=.72,dirz=(0,0,1),k=0):
    r=random.Random(k*13+5); G=island('wheat',[(.2,.16,.05),(.46,.32,.1),(.56,.41,.15),(.33,.3,.09),(.62,.49,.22)]); d=V(*dirz).normalized(); u=d.orthogonal().normalized(); w=d.cross(u); vs=[];fs=[]
    for i in range(420):
        a=r.uniform(0,2*pi); q=r.random()**.5; s=u*cos(a)+w*sin(a); t=u*cos(a+1.57)+w*sin(a+1.57); o=V(x,y,z); p0=o+s*.15*q; p1=o+d*L*.45+s*.085*q; p2=o+d*L*r.uniform(.86,1.05)+s*.24*q
        for p,e,b in((p0,p1,.007),(p1,p2,.007),(p2-d*.14,p2+d*.05,.017)): n=len(vs); vs+=[tuple(p-t*b),tuple(p+t*b),tuple(e+t*b*.7),tuple(e-t*b*.7)]; fs.append((n,n+1,n+2,n+3))
    pydata(G,P,vs,fs); c=V(x,y,z)+d*L*.45; rod(MATS['rope'] if 'rope' in MATS else mat('atado',(.35,.27,.16),.95),P,c-d*.03,c+d*.03,.095,None,12)
def noria(P,M):
    # The mule wheel that lifts water in clay jars, and the ditch it fills.
    lathe(M['brick'],P,(0,0,0),[(.78,0),(.78,.42),(.6,.42),(.58,.05)],seg=28,sub=0,thick=0); lathe(M['void'],P,(0,0,.1),[(.6,0),(.002,0)],seg=24,sub=0,thick=0); [box(M['beam'],P,(s*.9,0,.62),(.14,.16,1.25)) for s in(-1,1)]; rod(M['beam'],P,(-1.02,0,1.12),(1.02,0,1.12),.06,.06,12)
    for x in(-.2,.2):
        cc=lambda a,q:(x,q*cos(a),1.12+q*sin(a)); [rod(M['beam'],P,cc(2*pi*i/18,.72),cc(2*pi*(i+1)/18,.72),.04,.04,8) for i in range(18)]; [rod(M['beam'],P,(x,0,1.12),cc(i*pi/3,.72),.026) for i in range(6)]
    for i in range(12): a=2*pi*i/12; rod(M['clay'],P,(-.16,.8*cos(a),1.12+.8*sin(a)),(.16,.8*cos(a),1.12+.8*sin(a)),.085,.06,12)
    A=agua(); box(M['old'],P,(1.35,-.35,.36),(1.5,.34,.05),(0,.14,0)); [box(M['old'],P,(1.35,-.35+s*.17,.43),(1.5,.04,.16),(0,.14,0)) for s in(-1,1)]; box(A,P,(1.35,-.35,.41),(1.46,.3,.02),(0,.14,0)); lathe(M['brick'],P,(2.35,-.35,0),[(.46,0),(.46,.26),(.36,.26),(.34,.05)],seg=24,sub=0,thick=0); lathe(A,P,(2.35,-.35,.2),[(.36,0),(.002,0)],seg=24,sub=0,thick=0)
def granero(P,M):
    # The barn: adobe and tiles, with its doors open on the hay.
    w,d,h=1.75,1.0,1.45; box(M['adobe'],P,(0,.2,h/2),(2*w,2*d,h),bevel=.03); prism(M['adobe'],P,-w+.01,w-.01,[(.2-d,h-.02),(.2+d,h-.02),(.2,h+.85)]); gable(P,M,0,.2,w+.2,d+.26,d+.26,h-.08,h+.95,'tile'); y=.2-d-.02
    box(M['void'],P,(-.35,y,.62),(1.25,.05,1.24)); box(M['beam'],P,(-.35,y-.03,1.29),(1.5,.12,.12)); [box(M['old'],P,(-.35+s*.93,y-.18,.6),(.62,.05,1.18),(0,0,s*-.45)) for s in(-1,1)]; m=mat('parvam',(.42,.31,.13),1,noise=.45,scale=18,bump=1.2); body(m,P,[((-.45,y-.02,.1),(.5,.3,.55),(0,0,0)),((-.1,y-.1,0),(.42,.36,.28),(0,0,0))],.035,3); window(P,M,1.15,y,.85,.3,.34)
    [gavilla(P,-1.55+.26*i,y-.42,0,.72,(.12*(i-1),.25,1),i) for i in range(3)]; [costal(P,M,.85+.34*(i%3),y-.32-.28*(i//3),1.05,.5*i) for i in range(5)]
def molino(P,M):
    # A windmill for the wheat, white and round, with sails of canvas.
    H=2.55; lathe(M['cal2'],P,(0,0,0),[(.98,0),(.9,.8),(.8,1.7),(.72,H),(.002,H)],seg=36,sub=0,thick=0); lathe(M['stone'],P,(0,0,0),[(1.03,0),(1.0,.3),(.96,.32)],seg=36,sub=0,thick=0); slats=18
    lathe(M['old'],P,(0,0,H),[(.86,0),(.62,.4),(.3,.75),(.02,.9)],seg=slats,sub=0,thick=.02); lathe(M['beam'],P,(0,0,H-.06),[(.8,0),(.86,.08)],seg=36,sub=0); door(P,M,0,-.95,.0,.46,.95,'paint'); window(P,M,.0,-.83,1.62,.26,.32)
    L=mat('lona',(.74,.68,.55),.95,noise=.15,scale=12,bump=.4); c=V(0,-1.12,H+.12); rod(M['beam'],P,(0,-.3,H+.16),c+V(0,-.08,0),.085,.08,14)
    for k in range(4):
        a=.5+k*pi/2; u=V(cos(a),0,sin(a)); w=V(-sin(a),0,cos(a)); R=1.95; rod(M['beam'],P,c,c+u*R,.042,.03); rod(M['beam'],P,c+u*.45+w*.46,c+u*R+w*.46,.02); [rod(M['beam'],P,c+u*q-w*.05,c+u*q+w*.48,.016) for q in[.45+.25*i for i in range(7)]]
        surf(L,P,[[c+u*q+w*(.03+.42*t)+V(0,-.035-.04*sin(pi*t),0) for t in(0,.33,.66,1)] for q in(.42,.95,1.4,1.93)],close=False,thick=.012)
    lathe(M['stone'],P,(1.35,-.55,0),[(.4,0),(.4,.15),(.08,.15),(.08,0)],seg=26,sub=0,thick=0); [costal(P,M,-1.25+.33*i,-.95,1.05,.6*i) for i in range(2)]; costal(P,M,-1.1,-.9,1,.4,.3)
def cosecha(P,M):
    # The harvest on its way: a cart of sheaves, with more of them on the ground.
    G=plataforma(P,M,0,.15); k=0
    for z,ys in((.8,(-.22,.08,.36)),(1.03,(-.12,.22)),(1.24,(.05,))):
        for y in ys:
            for s in(-1,1): k+=1; gavilla(G,s*.12,y,z+.08,.95,(s,0,.08),k)
    for i in range(4): gavilla(P,-1.35+.3*cos(i*1.57),-1.1+.24*sin(i*1.57),0,.75,(-.35*cos(i*1.57),-.35*sin(i*1.57),1),20+i)
    [costal(P,M,.7+.34*(i%3),-1.05-.26*(i//3),1.05,.7*i) for i in range(5)]
def bebedero(P,M):
    # A well with its hide bucket, and the trough hollowed out of a trunk.
    G=sub(P,(-.75,.35,0),0); brocal(G,M,.5); [rod(M['beam'],G,(s*.72,0,0),(s*.6,0,1.55),.055,.045) for s in(-1,1)]; rod(M['beam'],G,(-.8,0,1.5),(.8,0,1.52),.05); rod(M['old'],G,(-.1,0,1.36),(.1,0,1.36),.12,None,14); rod(M['rope'],G,(0,-.12,1.36),(0,-.12,.85),.015); lathe(M['leather'],G,(0,-.12,.5),[(.05,0),(.17,.1),(.19,.3),(.16,.34)],seg=16)
    A=agua(); B=M['old']; x0,x1=.15,2.15; y=-.55; box(B,P,((x0+x1)/2,y,.16),(x1-x0,.5,.1)); [box(B,P,((x0+x1)/2,y+s*.25,.3),(x1-x0,.07,.36)) for s in(-1,1)]; [box(B,P,(x,y,.3),(.08,.5,.36)) for x in(x0,x1)]; box(A,P,((x0+x1)/2,y,.38),(x1-x0-.1,.44,.02)); [box(M['beam'],P,(x,y,.06),(.14,.66,.12)) for x in(x0+.3,x1-.3)]; body(M['soil'],P,[((1.1,-.95,0),(1.0,.3,.035),(0,0,0))],.03,3)
def yerra(P,M):
    # Branding: the fire with its irons and the post where the cattle are tied.
    fuego(P,0,0,.1,1.6); [rod(M['beam'],P,(.42*cos(a),.36*sin(a),.05),(.06*cos(a),.06*sin(a),.17),.05,.04) for a in(.3,1.4,2.6,3.7,5.4)]
    for i,a in enumerate((3.7,4.2,4.8,5.3)): rod(M['iron'],P,(.1*cos(a),.1*sin(a),.14),(1.05*cos(a),.95*sin(a),.06),.018); rod(M['wood'],P,(.85*cos(a),.77*sin(a),.07),(1.08*cos(a),.98*sin(a),.06),.03)
    rod(M['beam'],P,(1.15,.55,0),(1.17,.55,1.35),.1,.085,12); [rod(M['rope'],P,(1.05,.44,.6+.05*i),(1.28,.44,.6+.05*i),.02) for i in range(4)]
    for k in range(3): ps=[V(-1.1+(.3-.03*k)*cos(t),-.25+(.24-.03*k)*sin(t),.03+.03*k) for t in[2*pi*i/16 for i in range(17)]]; [rod(M['leather'],P,p,q,.02) for p,q in zip(ps,ps[1:])]
    logs(P,M,-.95,.6,3,.8)
def pila_cueros(P,x,y,n,r=0,s=.6):
    for i in range(n): cuero(pampa(i*3%4),sub(P,(x+rnd.gauss(0,.03),y+rnd.gauss(0,.03),0),r+rnd.gauss(0,.08)),lambda a,b,i=i:V(a,b*.85,.06+i*.055+.012*sin(a*9+i)),s,.03)
def barraca(P,M):
    # The store of hides: long, of straw, open in front, with its piles inside.
    W,D=2.05,.95
    for x in(-W,-W/3,W/3,W): [rod(M['beam'],P,(x,y,0),(x,y,1.5),.07,.06) for y in(-D,D)]
    [rod(M['beam'],P,(-W-.15,y,1.5),(W+.15,y,1.5),.055) for y in(-D,D)]; box(M['adobe'],P,(0,D,.7),(2*W,.14,1.4),bevel=.02); gable(P,M,0,0,W+.22,D+.3,D+.25,1.4,2.45,'thatch')
    pila_cueros(P,-1.35,-.25,11); pila_cueros(P,.0,-.2,8,.1); pila_cueros(P,1.35,-.3,13,-.1); pila_cueros(P,.65,-1.35,3,.4,.5)
    for i,x in enumerate((-.7,.68)): cuero(pampa(i*2+1),P,lambda a,b,x=x:V(x+a,-D-.06-.03*abs(b),1.42-(b+.55)*.8 if b>-.55 else 1.42),.42,.02)
def graseria(P,M):
    # Tallow is boiled in iron pots over a hearth of brick, and goes away in barrels.
    I=M['iron']; SE=mat('sebo2',(.74,.62,.38),.5,noise=.15,scale=8,bump=.1); box(M['brick'],P,(0,.1,.2),(2.3,.95,.4),bevel=.02)
    for x in(-.62,.62): box(M['void'],P,(x,-.385,.19),(.5,.04,.28)); fuego(P,x,-.4,.1,.95); lathe(I,P,(x,.1,.36),[(.2,0),(.45,.14),(.52,.38),(.47,.52),(.54,.56)],seg=30); lathe(SE,P,(x,.1,.82),[(.48,0),(.002,0)],seg=30,sub=0,thick=0)
    box(M['brick'],P,(0,.55,1.05),(.44,.44,1.9),bevel=.02); box(M['tile'],P,(0,.55,2.03),(.54,.54,.07)); rod(M['wood'],P,(.7,.05,.8),(1.25,-.45,1.35),.022)
    [tonel(P,M,1.65+.38*(i%2),.45-.42*(i//2),1.0) for i in range(4)]; tonel(P,M,1.84,.25,1.0,.44); [box(SE,P,(-1.65+.26*(i%2),-.3+.2*(i//2%2),.09+.17*(i//4)),(.24,.18,.16),(0,0,.05*i),.02) for i in range(7)]; logs(P,M,-1.7,.45,4,.8)
def carretacueros(P,M):
    carreta(P,M,0,.2,0,1.12); pila_cueros(P,-1.35,-1.05,9,.2); pila_cueros(P,.0,-1.1,5,-.2); [tonel(P,M,1.05+.38*i,-1.0,1.0) for i in range(2)]
SPR.update({'aflora':(aflora,.1,5.8,4.4,.4),'tajo':(tajo,.1,9.4,8,1.4),'rastra':(rastra,.15,5.4,3.2,.4),'calera':(calera,.12,5.6,5.2,1),'talladas':(talladas,.12,4.6,3.6,.6),'grua':(grua,.12,7.4,7,1.8),
 'casco':(casco,H,9.6,6.4,1.2),'estancia':(estancia,H,9.4,8,1.8),'noria':(noria,.12,7,4.6,.8),'granero':(granero,H,8.6,5.8,1),'molino':(molino,.12,7.6,7.8,1.9),'cosecha':(cosecha,.12,7.4,4.8,.7),
 'bebedero':(bebedero,.12,6.2,4,.7),'yerra':(yerra,.12,5,3.4,.4),'barraca':(barraca,H,8.6,5.8,.9),'graseria':(graseria,.12,5.8,4.8,.8),'carretacueros':(carretacueros,.12,7,5,.7)})
