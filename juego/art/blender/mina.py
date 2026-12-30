# The mine, which grows from an open cut to a works with its own furnace. Its
# men are figures of the game. The two boulders that they strike are in the
# same place in the cut, in `bocamina` and in the great mine.
from aserradero import *
from mathutils import noise as _ruido
def roca(m,P,c,size,seed,cuts=17):
    """A rock of our own: a ball cut by planes, as stone breaks, and then worn."""
    r=random.Random(seed*7.31+c[0]*3.7+c[1]*1.9); N=[]
    for _ in range(cuts):
        u=r.uniform(-1,1); a=r.uniform(0,2*pi); q=sqrt_(1-u*u); N.append((V(q*cos(a),q*sin(a),u),r.uniform(.68,.98)))
    big=max(size); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=5 if big>.3 else 3,radius=1); o=V(r.uniform(0,90),r.uniform(0,90),r.uniform(0,90)); turn=Matrix.Rotation(r.uniform(0,2*pi) if big<1.6 else 0,3,'Z')
    for v in bm.verts:
        d=v.co.normalized(); w=[h/d.dot(n) for n,h in N if d.dot(n)>.05]; lo=min(w+[1.05]); soft=sorted(w+[1.05,1.05])[1]; k=lo*.86+min(soft,1.05)*.14 if soft-lo<.05 else lo
        g=_ruido.fractal(d*2.1+o,.9,2.1,5)*.055+_ruido.ridged_multi_fractal(d*3.4+o,.9,2.2,4,1,2)*.018; e=turn@(d*(k+g)); v.co=V(c[0]+e.x*size[0],c[1]+e.y*size[1],c[2]+e.z*size[2])
    me=bpy.data.meshes.new('roca'); bm.to_mesh(me); bm.free(); smooth(me); return link(me,m,P)
sqrt_=lambda x: max(x,0)**.5
def boulders(P,m,specs):
    """Same list as in builds.py, but nothing has to be fetched for it."""
    for i,(n,x,y,z,s,r) in enumerate(specs):
        if 'cliff' in n: [roca(m,P,(x+dx*s*5,y+dy*s*5,z+s*h*.75),(s*w,s*2.1,s*h),i*5+j+r) for j,(dx,dy,w,h) in enumerate(((-.62,.05,2.5,3.1),(.02,.2,2.7,4.3),(.62,0,2.4,3.4)))]
        else: roca(m,P,(x,y,z+s*.42),(s*.92,s*.8,s*.72),i+r*11)
def cajon(P,x,y,s=.45,r=0,z=0):
    G=sub(P,(x,y,z),r); W=nueva(MATS_); B=MATS_['old']; box(B,G,(0,0,s*.5),(s*.94,s*.94,s*.94))
    for h in(.12,.5,.88): [box(W,G,(0,q*s*.48,s*h),(s,.035,s*.27)) for q in(-1,1)]; [box(W,G,(q*s*.48,0,s*h),(.035,s,s*.27)) for q in(-1,1)]
    [box(B,G,(q*s*.45,-s*.51,s*.5),(s*.13,.03,s)) for q in(-1,1)]; [box(W,G,(0,s*(-.33+.33*i),s*.98),(s,s*.29,.03)) for i in range(3)]
MATS_={}
def montoncito(P,x,y,n,sp,r,k0=0): boulders(P,veined(),[('namaqualand_boulder_05',x+rnd.gauss(0,sp),y+rnd.gauss(0,sp*.7),-.02,r*rnd.uniform(.7,1.25),k0+k) for k in range(n)])
def cubo(P,M,x,y,z,s=1,full=True):
    """A bucket of hide with an iron hoop."""
    lathe(M['old'],P,(x,y,z),[(.12*s,0),(.17*s,.3*s),(.15*s,.3*s),(.11*s,.04*s)],seg=16,sub=0,thick=0); rod(M['iron'],P,(x-.16*s,y,z+.28*s),(x,y,z+.5*s),.01); rod(M['iron'],P,(x+.16*s,y,z+.28*s),(x,y,z+.5*s),.01)
    if full: boulders(P,veined(),[('namaqualand_boulder_05',x,y,z+.18*s,.14*s,3)])
def brocal(P,M,r=.62):
    """The mouth of a shaft, dark, within a frame of logs."""
    lathe(M['void'],P,(0,0,.012),[(r*.86,0),(.002,0)],seg=28,sub=0,thick=0)
    for z in(.07,.2): [rod(M['beam'],P,(-r-.14,s*r*.82,z),(r+.14,s*r*.82,z),.075) for s in(-1,1)]; [rod(M['beam'],P,(s*r*.92,-r,z+.06),(s*r*.92,r,z+.06),.075) for s in(-1,1)]
def escalera(P,M,a,b,w=.17,n=7):
    a,b=V(*a),V(*b); [rod(M['beam'],P,a+V(s*w,0,0),b+V(s*w,0,0),.03) for s in(-1,1)]; [rod(M['beam'],P,a.lerp(b,(i+.6)/n)-V(w,0,0),a.lerp(b,(i+.6)/n)+V(w,0,0),.02) for i in range(n)]
def cata(P,M):
    # The first cut: the vein in the open, a low trench and what comes out of it.
    boulders(P,veined(),[('namaqualand_boulder_03',-1.55,.35,-.1,.85,2),('namaqualand_boulder_05',1.6,.4,-.1,.95,1.2),('namaqualand_boulder_02',.1,1.15,-.25,.62,.5),('namaqualand_boulder_05',-.55,.95,-.1,.55,1.6)])
    body(M['soil'],P,[((0,.12,0),(1.0,.62,.2),(0,0,0)),((-.75,-.5,0),(.5,.3,.16),(0,0,.3)),((.85,-.4,0),(.45,.3,.14),(0,0,-.3))],.05,3); body(M['void'],P,[((0,.05,.17),(.62,.34,.06),(0,0,0))],.03,3)
    escalera(P,M,(.12,-.2,.1),(.2,.42,1.0),.15,5); montoncito(P,.95,-.85,9,.2,.17); nuggets(P,(.95,-.95,.05),10,.2,.035); rod(M['wood'],P,(-.42,-.62,0),(-.62,-.1,.95),.02); lathe(M['mimbre'],P,(.2,-.95,0),[(.13,0),(.22,.18),(.21,.19),(.12,.03)],seg=16); montoncito(P,.2,-.95,3,.04,.1,40)
def torno(P,M):
    # A hand windlass over the shaft, with its rope and a bucket coming up.
    brocal(P,M); y=0
    for s in(-1,1): [rod(M['beam'],P,(s*.92,q*.42,0),(s*.92,-q*.06,1.12),.055) for q in(-1,1)]; rod(M['iron'],P,(s*.95,0,1.02),(s*1.2,0,1.02),.02); rod(M['iron'],P,(s*1.2,0,1.02),(s*1.2,-.2,1.24 if s>0 else .8),.02); rod(M['wood'],P,(s*1.2,-.2,1.24 if s>0 else .8),(s*1.42,-.2,1.24 if s>0 else .8),.026)
    rod(M['beam'],P,(-1.0,0,1.02),(1.0,0,1.02),.12,.12,14); [rod(M['rope'],P,(-.2+.05*i,0,1.02),(-.165+.05*i,0,1.02),.145,None,14) for i in range(9)]; rod(M['rope'],P,(.02,-.13,1.0),(.02,-.13,.72),.016); cubo(P,M,.02,-.13,.26,1)
    montoncito(P,-1.2,-.62,7,.16,.15,60); cubo(P,M,.95,-.78,0,.95); cubo(P,M,1.32,-.62,0,.85,False)
def lavadero(P,M):
    # Ore is washed down a trough on trestles. What weighs stays behind.
    A=mat('agua',(.07,.075,.05),.1,noise=.2,scale=6,bump=.25); W=nueva(M); G=sub(P,(0,0,.62),0)
    a,b=V(-1.55,0,1.02),V(1.35,0,.42); d=(b-a).normalized(); up=V(-d.z,0,d.x); q=lambda t,y,h:tuple(a.lerp(b,t)+V(0,y,0)+up*h)
    for y0,y1,h0,h1,m in((-.3,.3,0,.05,M['plank']),(-.34,-.28,0,.26,W),(.28,.34,0,.26,W)): pydata(m,P,[q(0,y0,h0),q(1,y0,h0),q(1,y1,h0),q(0,y1,h0),q(0,y0,h1),q(1,y0,h1),q(1,y1,h1),q(0,y1,h1)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    pydata(A,P,[q(0,-.28,.13),q(1,-.28,.11),q(1,.28,.11),q(0,.28,.13)],[(0,1,2,3)]); [box(M['beam'],P,q((i+.5)/7,0,.12),(.05,.56,.08),(0,atan_(d),0)) for i in range(7)]
    for x,z in((-1.2,.92),(0,.7),(1.05,.46)): [rod(M['beam'],P,(x,s*.44,0),(x,s*.26,z),.045) for s in(-1,1)]; rod(M['beam'],P,(x,-.36,z*.5),(x,.36,z*.5),.03)
    lathe(M['old'],P,(1.72,0,0),[(.36,0),(.42,.36),(.38,.36),(.34,.08),(.002,.08)],seg=26,sub=0,thick=0); lathe(A,P,(1.72,0,.29),[(.38,0),(.002,0)],seg=26,sub=0,thick=0)
    montoncito(P,-1.6,-.75,8,.17,.15,20); nuggets(P,(.55,-.72,.03),16,.16,.035); lathe(M['clay'],P,(.62,-.72,0),[(.14,0),(.3,.1),(.28,.1),(.12,.02)],seg=20); cubo(P,M,-.4,-.72,0,.95,False)
def atan_(d): return -math.atan2(d.z,d.x)
def carrito(P,M,x,y,k=1):
    box(M['old'],P,(x,y,.4),(.64,.82,.4)); [rod(M['iron'],P,(x+s*.31,y+d,.14),(x+s*.37,y+d,.14),.13,None,16) for s in(-1,1) for d in(-.24,.24)]; [box(M['iron'],P,(x,y+d,.42),(.67,.04,.42)) for d in(-.3,.3)]
    boulders(P,veined(),[('namaqualand_boulder_05',x-.1,y-.16,.44,.19,k),('namaqualand_boulder_05',x+.12,y+.08,.44,.21,k+2),('namaqualand_boulder_05',x-.05,y+.24,.44,.18,k+4)]); nuggets(P,(x,y,.64),12,.13,.035)
def cerro(P,M):
    # The hill of ore of the great mine. Its portal is apart, so that both fit in the sheet.
    boulders(P,veined(),[('namaqualand_cliff_02',.05,1.6,-.4,.46,.1),('namaqualand_cliff_02',-.3,2.1,.5,.4,.25),('namaqualand_boulder_03',-1.55,.35,-.1,.85,2),('namaqualand_boulder_05',1.6,.4,-.1,.95,1.2),('namaqualand_boulder_03',-2.45,.95,-.15,.8,.7),('namaqualand_boulder_05',2.5,1.0,-.1,.95,3.1),('namaqualand_boulder_05',1.05,.85,.8,.75,2.2),('namaqualand_boulder_05',-1.1,.85,.8,.75,.6)])
def mina(P,M):
    # And its way in: an arch of dressed stone and a track with two trucks.
    y=-.32; S=M['stone']; r=random.Random(4); box(M['void'],P,(0,y+.36,.7),(1.1,.5,1.5))
    for s in(-1,1):
        for k in range(4): w=.4+(.08 if k%2 else 0); box(S,P,(s*(.6+w/2-.04),y+.05,.14+k*.27),(w,.56,.262),(0,0,r.uniform(-.03,.03)),.025)
    for i in range(9):
        a=pi*(i+.5)/9; box(S,P,(.78*cos(a),y+.05,1.12+.74*sin(a)),(.3 if i!=4 else .36,.58 if i!=4 else .68,.285 if i!=4 else .32),(0,-a,0),.02)
    disk=[(.62*cos(pi*i/14),y+.12,1.1+.6*sin(pi*i/14)) for i in range(15)]; pydata(M['void'],P,disk,[tuple(range(15))])
    [rod(M['beam'],P,(s*.5,y-.02,0),(s*.46,y-.02,1.16),.07) for s in(-1,1)]; rod(M['beam'],P,(-.62,y-.03,1.18),(.62,y-.03,1.18),.075)
    L=mat('farolito',(.95,.6,.2),.4)
    for s in(-1,1): rod(M['iron'],P,(s*.98,y-.26,1.42),(s*.98,y-.5,1.42),.018); lathe(L,P,(s*.98,y-.48,1.18),[(.06,0),(.07,.14),(.01,.2)],seg=8,sub=0)
    [box(M['plank'],P,(0,-.6-.27*i,.02),(.86,.13,.04)) for i in range(8)]; [rod(M['iron'],P,(s*.3,-.3,.07),(s*.3,-2.7,.07),.026) for s in(-1,1)]
    carrito(P,M,0,-1.0,1); carrito(P,M,0,-2.05,3); montoncito(P,1.25,-.95,8,.15,.15,30)
def fundicion(P,M):
    # The furnace where the ore is melted: a cone of stone and brick with its mouth lit.
    B=mat('barro',(.3,.19,.11),.98,noise=.35,scale=7,bump=.8); lathe(M['stone'],P,(0,0,0),[(.95,0),(.93,.34),(.86,.36)],seg=30,sub=0,thick=0); lathe(B,P,(0,0,.34),[(.86,0),(.84,.35),(.68,.85),(.46,1.3),(.36,1.55),(.36,2.1),(.42,2.12),(.42,2.24),(.28,2.24),(.27,1.9)],seg=32)
    for z,q in((.42,.84),(1.0,.7)): lathe(M['brick'],P,(0,0,z),[(q,0),(q-.02,.09)],seg=32,sub=0,thick=0)
    F=mat('brasa',(1,.22,.03),.9,noise=.5,scale=26); e=F.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value=(1,.25,.03,1); e.inputs['Emission Strength'].default_value=1.3
    o=archtool(P,0,-.82,.36,.25,.2,.1); o.data.materials.append(M['void']); body(F,P,[((.09*i,-.93,.42),(.07,.05,.05),(0,0,0)) for i in(-1.6,-.6,.4,1.4)],.012,2); [box(M['stone'],P,(s*.36,-.86,.52),(.16,.24,.38),(0,0,0),.02) for s in(-1,1)]; box(M['stone'],P,(0,-.88,.86),(.86,.24,.14),(0,0,0),.02)
    G=mat('colada',(1,.55,.12),.4); g=G.node_tree.nodes['Principled BSDF']; g.inputs['Emission Color'].default_value=(1,.3,.03,1); g.inputs['Emission Strength'].default_value=1.4; box(M['stone'],P,(0,-1.3,.07),(.42,.62,.14),bevel=.02); box(G,P,(0,-1.3,.145),(.2,.5,.012))
    logs(P,M,1.45,-.35,3,.8); body(mat('carbon',(.02,.018,.018),.9,noise=.4,scale=20,bump=.6),P,[((-1.25,-.45,0),(.42,.32,.26),(0,0,0))],.05,3); rod(M['iron'],P,(-.72,-1.15,0),(-.5,-.85,1.15),.018)
def barras(P,M):
    MATS_.update(M)
    # What the mine earns: bars on a table, sacks tied and boxes for the road.
    G=mat('oro',(.85,.5,.09),.32,1,noise=.35,scale=30,bump=.6); box(M['plank'],P,(0,0,.62),(1.7,.72,.07)); [rod(M['beam'],P,(x,y,0),(x,y,.6),.04) for x in(-.75,.75) for y in(-.28,.28)]
    def bar(x,y,z): pydata(G,P,[(x-.19,y-.08,z),(x+.19,y-.08,z),(x+.19,y+.08,z),(x-.19,y+.08,z),(x-.16,y-.05,z+.09),(x+.16,y-.05,z+.09),(x+.16,y+.05,z+.09),(x-.16,y+.05,z+.09)],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    [bar(-.42+.42*i,-.18+.19*j,.66) for i in range(3) for j in range(3)]; [bar(-.21+.42*i,-.09+.19*j,.75) for i in range(2) for j in range(2)]; bar(0,0,.84)
    [costal(P,M,-1.45+.36*(i%3),-.62-.32*(i//3),1.05,.6*i) for i in range(5)]; costal(P,M,-1.25,-.72,1.0,.4,.3); [cajon(P,x,y,.5,r,z) for x,y,r,z in((1.35,-.35,.2,0),(1.42,.3,-.1,0),(1.36,0,.4,.42))]; bar(1.0,-.85,0); bar(.72,-.98,0)
def castillete(P,M):
    # A tall frame over the deep shaft, with its wheel, drum, ladder and roof.
    brocal(P,M,.72); T=3.1; c=lambda x,y,z:(x*(1-.5*z/T),y*(1-.5*z/T),z)
    for x in(-1.15,1.15): [rod(M['beam'],P,c(x,y,0),c(x,y,T),.085,.07) for y in(-.95,.95)]
    for z in(1.05,2.1,T-.05):
        [rod(M['beam'],P,c(-1.2,y,z),c(1.2,y,z),.055) for y in(-.95,.95)]; [rod(M['beam'],P,c(x,-1.0,z),c(x,1.0,z),.055) for x in(-1.15,1.15)]
    for z0,z1 in((0.05,1.05),(1.05,2.1)): [rod(M['beam'],P,c(s*1.15,-.95,z0),c(-s*1.15,-.95,z1),.035) for s in(-1,1)]; [rod(M['beam'],P,c(1.15,s*.95,z0),c(1.15,-s*.95,z1),.035) for s in(-1,1)]
    R=.46; zc=T+.42; w=lambda a:(R*cos(a),-.05,zc+R*sin(a))
    for i in range(18): a,b=2*pi*i/18,2*pi*(i+1)/18; rod(M['iron'],P,w(a),w(b),.04,.04,8)
    [rod(M['beam'],P,(0,-.05,zc),w(2*pi*i/6),.026) for i in range(6)]; rod(M['iron'],P,(0,-.45,zc),(0,.4,zc),.05); [rod(M['beam'],P,(s*.3,y,T-.05),(0,y,zc+.04),.05) for s in(-1,1) for y in(-.4,.36)]
    rod(M['rope'],P,(-R,-.05,zc),(-R*.2,-.05,1.0),.02); cubo(P,M,-R*.2,-.05,.42,1.25); rod(M['rope'],P,(R,-.05,zc),(1.75,-.3,.72),.02)
    rod(M['beam'],P,(1.75,-.75,.62),(1.75,.2,.62),.16,None,14); [rod(M['rope'],P,(1.75,-.5+.06*i,.62),(1.75,-.45+.06*i,.62),.185,None,14) for i in range(8)]; [rod(M['beam'],P,(1.75+q*.3,y,0),(1.75,y,.68),.045) for y in(-.68,.13) for q in(-1,1)]; [rod(M['wood'],P,(1.75-.36*cos(a),-.84,.62-.36*sin(a)),(1.75+.36*cos(a),-.84,.62+.36*sin(a)),.022) for a in(.5,2.07)]
    escalera(P,M,(-.62,-1.12,0),(-.4,-.66,2.1),.15,11); montoncito(P,-1.65,-.75,9,.2,.18,80); nuggets(P,(-1.65,-.95,.04),10,.18,.035)
def a_escala(k,f,rot,w,h,z):
    """The sheet of the towns is nearly full: a piece made smaller, that plano.js draws larger."""
    return (lambda P,M: f(sub(P,(0,0,0),0,k),M)),rot,w*k,h*k,z*k
SPR.update({'cata':(cata,.1,6.4,4.6,.4),'mina':(mina,.1,5,5.6,.4),'cerro':a_escala(.78,cerro,.1,10,8,1.2),'torno':a_escala(.9,torno,.12,4,3.4,.5),'lavadero':a_escala(.9,lavadero,.12,5.2,3.6,.4),
    'fundicion':a_escala(.9,fundicion,.12,5.8,5.2,1.1),'barras':a_escala(.9,barras,.12,4.8,3.4,.4),'castillete':a_escala(.9,castillete,.12,6.8,6.6,1.7)})
