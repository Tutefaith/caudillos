# Buildings that appear as a settlement grows, and the work sites out in the country.
from vida import *
H=.3; W90=pi/2; NIV=0; hypot=math.hypot
def rosa(): return tex('rosa','white_rough_plaster',.55,(.72,.42,.33),.5,.9)
def ocre(): return tex('ocre','worn_plaster_wall',.5,(.82,.62,.36),.5,.9)
def cruz(P,M,x,y,z,s=1): rod(M['iron'],P,(x,y,z),(x,y,z+.42*s),.02*s); rod(M['iron'],P,(x-.12*s,y,z+.29*s),(x+.12*s,y,z+.29*s),.018*s)
def moldura(P,M,x,y,z,w,d,h=.09): box(M['cal2'],P,(x,y,z),(w,d,h),bevel=.02)
def cupula(P,M,x,y,z,r,m='cal2'): lathe(M[m],P,(x,y,z),[(r,0),(r*.98,.28*r),(r*.8,.68*r),(r*.44,.96*r),(r*.13,1.06*r),(r*.1,1.35*r),(.002,1.45*r)],seg=26,sub=1)
def torre(P,M,x,y,h,w=1.0):
    box(M['cal'],P,(x,y,h/2),(w,w,h)); moldura(P,M,x,y,h*.62,w*1.1,w*1.1); moldura(P,M,x,y,h,w*1.14,w*1.14); b=box(M['cal'],P,(x,y,h+.44),(w*.88,w*.88,.84)); cut(b,[archtool(P,x,y,h+.12,w*.2,.32,w*.7),archtool(P,x,y,h+.12,w*.2,.32,w*.7,'x')])
    moldura(P,M,x,y,h+.88,w*1.02,w*1.02,.08); cupula(P,M,x,y,h+.92,w*.42); lathe(M['brass'],P,(x,y,h+.28),[(.13*w,0),(.11*w,.06),(.08*w,.18),(.02,.22)],seg=14); cruz(P,M,x,y,h+.92+w*.58)
def arcoentrada(P,M,x,y,z,r,h):
    o=archtool(P,x,y,z,r*1.22,h,.03); o.data.materials.append(M['cal2']); o=archtool(P,x,y-.03,z,r,h,.03); o.data.materials.append(M['paint'])
def capilla(P,M):
    Q=sub(P,(0,.55,0),W90); w=.95; box(M['cal'],Q,(0,0,.72),(2.9,1.7,1.44)); prism(M['cal'],Q,-1.44,1.44,[(-.84,1.42),(.84,1.42),(0,2.1)]); gable(Q,M,.05,0,1.52,1.04,1.04,1.33,2.16,'tile')
    box(M['cal'],P,(0,-.95,1.0),(1.95,.24,2.0)); moldura(P,M,0,-.95,1.98,2.08,.34); b=box(M['cal'],P,(0,-.95,2.48),(1.0,.24,.95)); cut(b,[archtool(P,-.23,-.95,2.2,.14,.3,.3),archtool(P,.23,-.95,2.2,.14,.3,.3)]); moldura(P,M,0,-.95,2.97,1.12,.32,.08)
    for s in(-1,1): lathe(M['brass'],P,(s*.23,-.95,2.3),[(.1,0),(.08,.06),(.05,.15),(.01,.18)],seg=12); lathe(M['cal2'],P,(s*.86,-.95,2.02),[(.09,0),(.1,.08),(.04,.18),(.002,.3)],seg=10,sub=0)
    prism(M['cal2'],sub(P,(0,-.95,0),W90),-.13,.13,[(-.5,3.0),(.5,3.0),(0,3.3)]); cruz(P,M,0,-.95,3.26,1.1); arcoentrada(P,M,0,-1.08,0,.3,.72); window(P,M,0,-1.08,1.5,.3,.28)
    for y in(-.1,.9,1.6): window(P,M,.86,y,1.0,.26,.36,'x',1); window(P,M,-.86,y,1.0,.26,.36,'x',-1)
    box(M['piso'],P,(0,-1.4,.04),(1.5,.7,.08)); 
def iglesia(P,M):
    Q=sub(P,(0,.9,0),W90); box(M['cal'],Q,(0,0,1.15),(5,2.5,2.3)); prism(M['cal'],Q,-2.48,2.48,[(-1.24,2.28),(1.24,2.28),(0,3.05)]); gable(Q,M,0,0,2.56,1.42,1.42,2.2,3.1,'tile')
    for s in(-1,1): box(M['cal'],P,(s*1.6,1.2,.65),(.9,3.6,1.3)); slope(P,M,*(((s*2.12,-.65,1.25),(s*2.12,3.05,1.25),(s*1.2,3.05,1.75),(s*1.2,-.65,1.75))),'tile')
    for y in(-.2,.8,1.8): window(P,M,2.06,y,.8,.3,.42,'x',1); window(P,M,-2.06,y,.8,.3,.42,'x',-1)
    lathe(M['cal'],P,(0,2.3,2.2),[(1.0,0),(1.0,.95),(1.06,.98),(1.06,1.06),(.95,1.08)],seg=28,sub=0)
    for a in range(8): o=archtool(P,1.005*cos(a*pi/4+.4),2.3+1.005*sin(a*pi/4+.4),2.62,.12,.25,.05,'y'); o.data.materials.append(M['void'])
    cupula(P,M,0,2.3,3.26,.95); cruz(P,M,0,2.3,4.6,1.2)
    box(M['cal'],P,(0,-1.75,1.4),(2.2,.4,2.8)); moldura(P,M,0,-1.78,1.62,2.3,.5); moldura(P,M,0,-1.78,2.78,2.35,.52); prism(M['cal'],sub(P,(0,-1.75,0),W90),-.2,.2,[(-1.12,2.8),(1.12,2.8),(0,3.5)]); cruz(P,M,0,-1.75,3.5,1.1)
    for x in(-.95,-.5,.5,.95): rod(M['cal2'],P,(x,-1.99,0),(x,-1.99,1.55),.075,.07,14); rod(M['cal2'],P,(x,-1.99,1.7),(x,-1.99,2.7),.06,.055,14)
    arcoentrada(P,M,0,-1.97,0,.34,.9); o=archtool(P,0,-1.97,1.9,.2,.35,.03); o.data.materials.append(M['void'])
    for s in(-1,1): torre(P,M,s*1.62,-1.7,2.9,1.05); arcoentrada(P,M,s*1.62,-2.24,0,.2,.62); window(P,M,s*1.62,-2.24,2.25,.24,.36)
    for i in range(3): box(M['piso'],P,(0,-2.3-i*.16,.15-i*.05),(3.6+i*.2,.5,.1))
def cabildo(P,M):
    n=7; g=.8; X=n*g/2; box(M['cal'],P,(0,.75,1.35),(2*X,1.5,2.7))
    for z0 in(0,1.36):
        a=box(M['cal'],P,(0,-.85,z0+.68),(2*X,.22,1.36)); cut(a,[archtool(P,-X+g/2+i*g,-.85,z0-.1 if z0==0 else z0+.1,.28,.78 if z0==0 else .55,.3) for i in range(n)])
        for i in range(n+1): moldura(P,M,-X+i*g,-.85,z0+.84,.3,.28,.06)
    box(M['cal2'],P,(0,-.4,1.36),(2*X+.1,1.1,.1)); moldura(P,M,0,-.87,1.4,2*X+.16,.4); moldura(P,M,0,-.87,2.74,2*X+.2,.42)
    for i in range(n):
        x=-X+g/2+i*g; door(P,M,x,-.02,0,.34,.85) if i%2 else window(P,M,x,-.02,.72,.3,.45); (window if i%2==0 else door)(P,M,x,-.02,*((2.05,.3,.45) if i%2==0 else (1.42,.34,.85)))
        for k in(-.18,-.06,.06,.18): rod(M['paint'],P,(x+k,-.9,1.42),(x+k,-.9,1.72),.014)
        rod(M['paint'],P,(x-.28,-.9,1.73),(x+.28,-.9,1.73),.018)
    slope(P,M,(-X-.1,-1.1,2.7),(X+.1,-1.1,2.7),(X+.1,.3,3.25),(-X-.1,.3,3.25),'tile'); slope(P,M,(X+.1,1.65,2.72),(-X-.1,1.65,2.72),(-X-.1,.3,3.25),(X+.1,.3,3.25),'tile')
    for s in(-1,1): prism(M['cal'],P,s*X-.06,s*X+.06,[(-.95,2.68),(1.5,2.68),(.3,3.2)])
    x,y=0,-.62; box(M['cal'],P,(x,y,2.1),(1.12,.9,4.2)); arcoentrada(P,M,0,-1.08,0,.3,.82); o=archtool(P,0,-1.08,1.6,.22,.5,.03); o.data.materials.append(M['void']); 
    for z in(1.4,2.76,3.5): moldura(P,M,x,y,z,1.26,1.04)
    lathe(M['belt'],P,(x,-1.08,3.12),[(.002,0),(.24,0),(.25,.03)],seg=24,tilt=(W90,0,0),sub=0); rod(M['iron'],P,(x,-1.12,3.12),(x,-1.12,3.28),.016); rod(M['iron'],P,(x,-1.12,3.12),(x+.1,-1.12,3.08),.016)
    b=box(M['cal'],P,(x,y,4.0),(1.0,.82,.95)); cut(b,[archtool(P,x,y,3.66,.2,.36,.7),archtool(P,x,y,3.66,.17,.36,.8,'x')]); moldura(P,M,x,y,4.5,1.16,.98); cupula(P,M,x,y,4.54,.44); lathe(M['brass'],P,(x,y,3.84),[(.14,0),(.11,.07),(.07,.2),(.02,.24)],seg=14); rod(M['iron'],P,(x,y,5.1),(x,y,5.5),.014); flag(P,M,X-.3,-1.5,0,3.0,1.1)
def pretil(P,M,x0,x1,y0,y1,z,m='cal'):
    global NIV; NIV+=1; e=.0023*(NIV%3)
    for k,(a,b,c,d) in enumerate([(x0,x1,y0,y0),(x0,x1,y1,y1),(x0,x0,y0,y1),(x1,x1,y0,y1)]):
        q=.004*k+e; box(M[m] if isinstance(m,str) else m,P,((a+b)/2,(c+d)/2,z+.13),(abs(b-a)+.12-q,abs(d-c)+.12-q,.26+q))
        if k!=1: box(M['cal2'],P,((a+b)/2,(c+d)/2,z),(abs(b-a)+.22-q,abs(d-c)+.22-q,.06+q))
        box(M['cal2'],P,((a+b)/2,(c+d)/2,z+.285),(abs(b-a)+.18-q,abs(d-c)+.18-q,.05+q))
def azotea1(P,M):
    X,Y,h=1.45,1.0,1.3; box(M['cal'],P,(0,.1,h/2),(2*X,2*Y,h)); box(M['piso'],P,(0,.1,h),(2*X-.1,2*Y-.1,.04)); pretil(P,M,-X+.06,X-.06,.1-Y+.06,.1+Y-.06,h+.02); y=.1-Y-.012
    door(P,M,0,y,0,.42,.92); 
    for x in(-.9,.9): window(P,M,x,y,.68,.34,.56)
    for v in(-.35,.55): window(P,M,X+.01,v,.68,.3,.5,'x',1); window(P,M,-X-.01,v,.68,.3,.5,'x',-1)
    box(M['cal2'],P,(.8,.6,h+.4),(.26,.26,.7)); box(M['piso'],P,(0,-1.2,.03),(3.1,.5,.06)); lathe(M['clay'],P,(-.55,-1.12,.06),[(.05,0),(.11,.07),(.1,.2),(.13,.22)],seg=14); props(P,'searsia_lucida',(-.55,-1.12,.22),.28,0,leafy('searsia_lucida'))
def azotea2(P,M):
    h=1.32; box(ocre(),P,(-.95,.2,h/2),(1.4,2.7,h)); box(ocre(),P,(.7,.95,h/2),(2.0,1.2,h)); box(M['piso'],P,(-.95,.2,h),(1.3,2.6,.04)); box(M['piso'],P,(.7,.95,h),(1.95,1.1,.04)); pretil(P,M,-1.6,-.3,-1.1,1.5,h+.02,ocre()); pretil(P,M,-.25,1.65,.4,1.5,h+.02,ocre())
    window(P,M,-1.25,-1.16,.68,.3,.56); door(P,M,-.65,-1.16,0,.38,.9); door(P,M,.5,.34,0,.38,.9); window(P,M,1.2,.34,.7,.3,.5)
    for v in(-.4,.5): window(P,M,-1.66,v,.68,.3,.5,'x',-1)
    box(M['cal2'],P,(.75,-1.1,.32),(1.9,.13,.64)); box(M['cal2'],P,(1.68,-.35,.32),(.13,1.5,.64)); box(M['piso'],P,(.7,-.35,.02),(1.8,1.4,.04)); lathe(M['cal2'],P,(1.0,-.45,0),[(.24,0),(.23,.3),(.27,.32),(.27,.37),(.19,.37),(.18,.1),(.0,.1)],seg=20,sub=0); props(P,'tree_small_02',(.35,-.6,0),.34,1,leafy('tree_small_02'))
def altos(P,M):
    X,Y,h=1.3,.95,2.45; R=rosa(); box(R,P,(0,.1,h/2),(2*X,2*Y,h)); box(M['piso'],P,(0,.1,h),(2*X-.1,2*Y-.1,.04)); pretil(P,M,-X+.06,X-.06,.1-Y+.06,.1+Y-.06,h+.02,R); y=.1-Y-.012; moldura(P,M,0,.1,1.28,2*X+.1,2*Y+.1,.07)
    door(P,M,0,y,0,.46,.95); [window(P,M,x,y,.7,.34,.52) for x in(-.85,.85)]; [door(P,M,x,y,1.36,.34,.76,'paint') for x in(-.85,0,.85)]
    for v in(-.35,.55):
        for z in(.7,1.85): window(P,M,X+.01,v,z,.3,.48,'x',1); window(P,M,-X-.01,v,z,.3,.48,'x',-1)
    box(M['plank'],P,(0,y-.24,1.33),(2.5,.5,.05)); 
    for i in range(15): rod(M['paint'],P,(-1.22+i*.174,y-.47,1.35),(-1.22+i*.174,y-.47,1.72),.014)
    rod(M['paint'],P,(-1.24,y-.47,1.73),(1.24,y-.47,1.73),.024); [rod(M['paint'],P,(s*1.24,y-.47,1.73),(s*1.24,y,1.73),.022) for s in(-1,1)]; [rod(M['beam'],P,(x,y,1.0),(x,y-.42,1.3),.03) for x in(-1.1,0,1.1)]
    slope(P,M,(-1.32,y-.58,2.12),(1.32,y-.58,2.12),(1.32,y,2.36),(-1.32,y,2.36),'tile'); [rod(M['paint'],P,(x,y-.47,1.35),(x,y-.47,2.14),.025) for x in(-1.24,1.24)]; box(M['piso'],P,(0,-1.15,.03),(2.8,.5,.06))
def teja(P,M):
    w,d,h=1.2,.75,1.08; box(M['cal2'],P,(0,.1,h/2),(2*w,2*d,h)); prism(M['cal2'],P,-w+.01,w-.01,[(.1-d,h-.02),(.1+d,h-.02),(.1,h+.52)]); gable(P,M,0,.1,w+.14,d+.36,d+.18,h-.12,h+.56,'tile',zb=h-.02); y=.1-d-.012
    door(P,M,.05,y,0,.4,.84); window(P,M,-.72,y,.62,.3,.42); window(P,M,.78,y,.62,.3,.42); [rod(M['beam'],P,(x,-.96,0),(x,-.96,.9),.034,.03) for x in(-1.15,-.4,.4,1.15)]; box(M['piso'],P,(0,-.82,.03),(2.5,.45,.05)); box(M['plank'],P,(-.75,-.74,.24),(.6,.2,.04)); [box(M['plank'],P,(x,-.74,.12),(.04,.18,.24)) for x in(-1.0,-.5)]; window(P,M,w+.01,.1,.62,.26,.36,'x',1); lathe(M['clay'],P,(1.0,-1.1,0),[(.05,0),(.11,.08),(.12,.17),(.06,.25),(.07,.28)],seg=14)
def toldo(P,M):
    L=mat('toldo2',(.5,.41,.28),.95,noise=.45,scale=4,bump=.5); X=1.15
    for s in(-1,1): rod(M['beam'],P,(s*X,-.72,0),(s*X,.08,1.3),.03); rod(M['beam'],P,(s*X,.72,0),(s*X,-.08,1.3),.03)
    rod(M['beam'],P,(-X-.2,0,1.2),(X+.2,0,1.22),.032)
    for s in(-1,1): surf(L,P,[[V(-X-.08+(2*X+.16)*u,s*(.9*(1-v)),1.22*v-.07*sin(v*pi)*(1+.5*sin(u*2*pi*2))) for u in [i/14 for i in range(15)]] for v in(0,.25,.5,.75,1)],close=False,thick=.02)
    surf(M['fleece'],P,[[V(x,y,.03+.02*sin(x*9)) for x in[-1.6+.12*i for i in range(8)]] for y in(-.5,-.2,.1,.4)],close=False,thick=.04); props(P,'wooden_crate_02',(-1.5,-.8,0),.5,.4); logs(P,M,1.6,-.95,2,.7); lathe(M['clay'],P,(-1.05,-1.05,0),[(.05,0),(.12,.08),(.13,.17),(.07,.25),(.08,.29)],seg=14)
def fogon(P,M):
    C=mat('char',(.018,.015,.013),.9,noise=.5); 
    for i in range(9): a=i*2*pi/9; props(P,'namaqualand_boulder_05',(.36*cos(a),.36*sin(a),0),.09,i)
    for i in range(5): a=i*1.26; rod(C,P,(.3*cos(a),.3*sin(a),.04),(-.05*cos(a),-.05*sin(a),.2),.04,.03)
    for i in range(3): a=i*2.09+.5; rod(M['beam'],P,(.5*cos(a),.5*sin(a),0),(.03*cos(a),.03*sin(a),1.1),.022)
    rod(M['iron'],P,(0,0,1.05),(0,0,.56),.01); lathe(M['iron'],P,(0,0,.3),[(.0,.0),(.12,.02),(.17,.12),(.15,.24),(.17,.26),(.13,.25),(.0,.2)],seg=18); rod(M['iron'],P,(.95,.1,0),(.85,.0,1.0),.018); rod(M['iron'],P,(.72,.05,.72),(1.05,-.02,.74),.014); surf(mat('carne',(.3,.1,.05),.6,noise=.5,scale=9),P,[[V(.74+.3*u,.0+.03*sin(u*7),.32+.42*v) for u in(0,.25,.5,.75,1)] for v in(0,.33,.66,1)],close=False,thick=.05)
    for x,y in[(-1.0,-.3),(-.5,-.95),(.75,-.85)]: rod(tex('bark','bark_willow',1.2,(.7,.6,.5),1),P,(x-.25,y+.1,.12),(x+.25,y-.1,.12),.12,.11,14)
def pozo(P,M):
    lathe(M['cal2'],P,(0,0,0),[(.46,0),(.44,.5),(.5,.52),(.5,.6),(.36,.6),(.35,.2),(.0,.2)],seg=24,sub=0); [rod(M['beam'],P,(s*.52,0,0),(s*.5,0,1.5),.045) for s in(-1,1)]; rod(M['beam'],P,(-.66,0,1.44),(.66,0,1.46),.045); rod(M['old'],P,(-.3,0,1.2),(.3,0,1.2),.07); rod(M['rope'],P,(0,-.07,1.2),(0,-.07,.72),.012); props(P,'wooden_bucket_01',(0,-.07,.5),.6); slope(P,M,(-.72,-.5,1.45),(.72,-.5,1.45),(.72,0,1.78),(-.72,0,1.78),'tile'); slope(P,M,(.72,.5,1.45),(-.72,.5,1.45),(-.72,0,1.78),(.72,0,1.78),'tile'); box(M['piso'],P,(0,0,.02),(1.9,1.7,.05)); lathe(M['clay'],P,(.75,-.45,.03),[(.05,0),(.12,.08),(.13,.17),(.07,.25),(.08,.29)],seg=14)
def puesto(k):
    def f(P,M):
        X,Y=.95,.62; [rod(M['cane'],P,(sx*X,sy*Y,0),(sx*X,sy*Y,1.5 if sy>0 else 1.22),.028) for sx in(-1,1) for sy in(-1,1)]
        n=8
        for i in range(n): u0,u1=i/n,(i+1)/n; surf(M['panio'] if i%2 else M['lienzo'],P,[[V(-X-.1+(2*X+.2)*u,-Y-.18+(2*Y+.3)*v,1.18+.36*v-.05*sin(v*pi)+.015*sin(u*40)) for u in(u0,(u0+u1)/2,u1)] for v in(0,.25,.5,.75,1)],close=False,thick=.012,sub=0); surf(M['panio'] if i%2 else M['lienzo'],P,[[V(-X-.1+(2*X+.2)*u,-Y-.18-.01*v,1.18-.16*v) for u in(u0,(u0+u1)/2,u1)] for v in(0,1)],close=False,thick=.01,sub=0)
        box(M['plank'],P,(0,-.36,.5),(1.8,.55,.05)); box(M['plank'],P,(0,-.6,.25),(1.75,.03,.48))
        if k==1:
            [zapallo(P,(x,-.36+.1*(i%2),.62),.12,M) for i,x in enumerate((-.7,-.46,-.24))]; F=mat('naranja',(.78,.24,.02),.5,noise=.15,bump=.05); body(F,P,[(tuple(V(.1+.09*(i%5),-.48+.1*(i//5),.57+.03*(i%2))),(.05,.05,.05),(0,0,0)) for i in range(15)],.014,0); G=mat('verde',(.12,.2,.05),.8,noise=.5,scale=30,bump=1); body(G,P,[(tuple(V(.68+.12*(i%2),-.48+.11*(i//2),.58)),(.08,.07,.06),(i,0,0)) for i in range(6)],.02,1); lathe(M['mimbre'],P,(-1.15,-.6,0),[(.13,0),(.2,.2),(.19,.21),(.12,.02)],seg=16); [zapallo(P,(-1.15+.07*i,-.62+.06*i,.2),.1,M) for i in(-1,1)]
        else:
            [lathe(M['clay'],P,(-.72+.2*i,-.38+.08*(i%2),.525),[(.04,0),(.09,.06),(.095,.13),(.05,.2),(.06,.23)],seg=14) for i in range(4)]; [box(M['panio'] if i%2 else M['ropa'],P,(.25+.0*i,-.36,.55+.05*i),(.4,.36,.045),(0,0,.06*i-.1),.012) for i in range(5)]; [surf(M['ropa'] if i else M['panio'],P,[[V(.55+.42*i-.6+.3*u,.55,1.35-.55*v+.02*sin(u*8)) for u in(0,.3,.6,1)] for v in(0,.5,1)],close=False,thick=.015) for i in(0,1)]; props(P,'wine_barrel_01',(1.2,-.35,0),.34)
    return f
def palenque(P,M):
    [rod(M['beam'],P,(x,0,0),(x,0,.98),.05,.045) for x in(-1.1,0,1.1)]; rod(M['beam'],P,(-1.3,0,.9),(1.3,0,.92),.04); box(M['old'],P,(0,-.62,.22),(1.5,.36,.3)); box(M['agua'],P,(0,-.62,.355),(1.38,.26,.05))
def corral(front):
    def f(P,M):
        n=84
        for i in range(n):
            a=2*pi*i/n; y=sin(a)
            if (y<0)!=front or abs(a-pi*1.62)<.16: continue
            r=2.55+rnd.uniform(-.04,.04); rod(M['beam'],P,(r*cos(a)*1.2,r*y,0),(r*cos(a)*1.2+rnd.uniform(-.04,.04),r*y,rnd.uniform(.82,1.02)),.05,.04,7)
        for z in(.45,.78):
            pts=[V(2.58*1.2*cos(a),2.58*sin(a),z) for a in[(pi if front else 0)+pi*k/16 for k in range(17)]]
            for p,q in zip(pts,pts[1:]):
                if front and abs(math.atan2(p.y,p.x/1.2)%(2*pi)-pi*1.62)<.26: continue
                rod(M['rope'],P,p,q,.018)
    return f
def parva(P,M):
    m=mat('parvam',(.42,.31,.13),1,noise=.45,scale=18,bump=1.2); lathe(m,P,(0,0,0),[(.95,0),(1.1,.3),(1.08,.75),(.8,1.3),(.35,1.72),(.05,1.86)],seg=30,thick=0); rod(M['beam'],P,(0,0,1.7),(.02,0,2.15),.035); G=M['straw2']; vs=[];fs=[]
    for i in range(3600):
        a=rnd.uniform(0,2*pi); u=rnd.random(); z=1.86*u; r=float(1.12*(1-u**2.1)**.75)+.01; o=V(r*cos(a),r*sin(a),z); L=rnd.uniform(.12,.28); d=(V(cos(a)*.35,sin(a)*.35,-.85)+V(rnd.gauss(0,.2),rnd.gauss(0,.2),0)).normalized()*L; t=V(-sin(a),cos(a),0)*.008; k=len(vs); vs+=[tuple(o-t),tuple(o+t),tuple(o+d+t*.4),tuple(o+d-t*.4)]; fs.append((k,k+1,k+2,k+3))
    pydata(G,P,vs,fs); rod(M['cane'],P,(1.05,-.55,0),(.75,-.35,1.25),.018)
def farol(P,M):
    rod(M['iron'],P,(0,0,0),(0,0,1.75),.045,.03); lathe(M['iron'],P,(0,0,0),[(.1,0),(.09,.12),(.05,.2)],seg=12); g=mat('vidrio',(.9,.75,.42),.2,noise=.05,bump=0); lathe(g,P,(0,0,1.78),[(.07,0),(.12,.22)],seg=6,sub=0); lathe(M['iron'],P,(0,0,2.0),[(.15,0),(.05,.1),(.02,.17),(.002,.2)],seg=6,sub=0); [rod(M['iron'],P,(.07*cos(a),.07*sin(a),1.78),(.12*cos(a),.12*sin(a),2.0),.008) for a in[i*pi/3 for i in range(6)]]
def piramide(P,M):
    for w,z,h in[(1.7,.08,.16),(1.35,.24,.16)]: box(M['cal2'],P,(0,0,z),(w,w,h),bevel=.01)
    box(M['cal'],P,(0,0,.72),(.82,.82,.8)); moldura(P,M,0,0,1.14,1.0,1.0,.1); a,b,z0,z1=.33,.17,1.19,3.0; pydata(M['cal'],P,[(-a,-a,z0),(a,-a,z0),(a,a,z0),(-a,a,z0),(-b,-b,z1),(b,-b,z1),(b,b,z1),(-b,b,z1),(0,0,z1+.24)],[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,8),(5,6,8),(6,7,8),(7,4,8)]); body(M['brass'],P,[((0,0,z1+.3),(.09,.09,.09),(0,0,0))],.014,1)
    for sx in(-1,1):
        for sy in(-1,1): rod(M['cal2'],P,(sx*1.05,sy*1.05,0),(sx*1.05,sy*1.05,.6),.07); 
    for i in range(9):
        k=-1.05+i*.2625
        for s in(-1,1): rod(M['iron'],P,(k,s*1.05,0),(k,s*1.05,.55),.014); rod(M['iron'],P,(s*1.05,k,0),(s*1.05,k,.55),.014)
    for s in(-1,1): rod(M['iron'],P,(-1.05,s*1.05,.46),(1.05,s*1.05,.46),.015); rod(M['iron'],P,(s*1.05,-1.05,.46),(s*1.05,1.05,.46),.015)
def tierra(P,M,W,D,paso=.34,alto=.05):
    n=90; vs=[];fs=[]
    for j in range(n+1):
        for i in range(n+1):
            u,v=i/n*2-1,j/n*2-1; e=max(abs(u),abs(v)); vs.append((u*W*(1+.02*sin(v*9)),v*D*(1+.02*sin(u*7)),(.03+alto*(1+sin(v*D*2*pi/paso)))*(1 if e<.96 else 0)-.008))
    for j in range(n):
        for i in range(n): k=j*(n+1)+i; fs.append((k,k+1,k+n+2,k+n+1))
    pydata(M['soil'],P,vs,fs,True)
def surcos(P,M): tierra(P,M,2.7,1.75,.44,.075)
def hojas(P,cols,name,pts,h,w,n,sp):
    G=island(name,cols,.7); vs=[];fs=[]
    for x,y in pts:
        H=h*rnd.uniform(.8,1.15)
        for i in range(n):
            a=rnd.uniform(0,2*pi); z=H*rnd.uniform(.0,.75); d=V(cos(a),sin(a),0)*sp*rnd.uniform(.7,1.2); t=V(-sin(a),cos(a),0)*w; o=V(x,y,.05+z); k=len(vs); vs+=[tuple(o-t*.4),tuple(o+t*.4),tuple(o+d*.55+V(0,0,sp*.6)-t),tuple(o+d*.55+V(0,0,sp*.6)+t),tuple(o+d+V(0,0,sp*.35))]; fs+=[(k,k+1,k+3,k+2),(k+2,k+3,k+4)]
    pydata(G,P,vs,fs)
def huerta(P,M):
    tierra(P,M,1.75,1.25,.42,.04); hojas(P,[(.07,.13,.03),(.13,.21,.05),(.2,.27,.08)],'lechuga',[(-1.5+.25*i,-1.05+.42*j) for i in range(13) for j in(0,1,2)],.06,.05,12,.13); hojas(P,[(.1,.16,.05),(.17,.24,.07),(.25,.28,.1)],'habas',[(-1.5+.2*i,.21+.42*j) for i in range(16) for j in(0,1,2)],.42,.035,16,.12)
    [zapallo(P,(-1.3+.55*i,.62+.05*(i%2),.1),.1,M) for i in range(6)]
    for a,b,n in[((-1.95,-1.42,0),(1.95,-1.42,0),13),((1.95,-1.42,0),(1.95,1.42,0),9),((-1.95,1.42,0),(1.95,1.42,0),13),((-1.95,1.42,0),(-1.95,-1.42,0),9)]:
        a,b=V(*a),V(*b); [rod(M['cane'],P,a.lerp(b,i/n),a.lerp(b,i/n)+V(rnd.uniform(-.03,.03),0,rnd.uniform(.4,.55)),.02) for i in range(n)]; rod(M['cane'],P,a+V(0,0,.32),b+V(0,0,.34),.014)
def maiz(P,M):
    tierra(P,M,1.9,1.4,.4,.04); pts=[(-1.75+.21*i+rnd.gauss(0,.03),-1.2+.4*j) for i in range(17) for j in range(7)]; [rod(mat('cana_m',(.2,.24,.07),.8),P,(x,y,.03),(x+rnd.gauss(0,.04),y,.95),.014,.008,5) for x,y in pts]; hojas(P,[(.09,.14,.03),(.16,.22,.05),(.26,.28,.09),(.2,.24,.06)],'chalas',pts,.95,.028,9,.3)
def bocamina(P,M):
    boulders(P,M['stone'] if False else veined(),[('namaqualand_cliff_02',0,1.0,-.3,.2,.1),('namaqualand_boulder_03',-1.55,.35,-.1,.85,2),('namaqualand_boulder_05',1.6,.4,-.1,.95,1.2),('namaqualand_boulder_02',.0,1.3,-.15,.8,.5),('namaqualand_boulder_05',.65,.55,.95,.5,2.2),('namaqualand_boulder_05',-.7,.6,.9,.5,.6)])
    y=-.25; box(M['void'],P,(0,y+.3,.6),(1.0,.5,1.25)); [rod(M['beam'],P,(s*.58,y,0),(s*.5,y+.02,1.2),.085,.075) for s in(-1,1)]; rod(M['beam'],P,(-.75,y,1.22),(.75,y,1.25),.085); [box(M['plank'],P,(-.6+.2*i,y+.2,1.36),(.19,.7,.05),(.06,0,0)) for i in range(7)]
    [box(M['plank'],P,(0,-.55-.28*i,.02),(.8,.13,.04)) for i in range(5)]; [rod(M['beam'],P,(s*.28,-.4,.06),(s*.28,-1.8,.06),.03) for s in(-1,1)]
    box(M['old'],P,(0,-1.25,.38),(.62,.78,.36)); [rod(M['iron'],P,(s*.34-.03*s,-1.25+d,.14),(s*.34+.03*s,-1.25+d,.14),.12,None,16) for s in(-1,1) for d in(-.22,.22)]; boulders(P,veined(),[('namaqualand_boulder_05',-.1,-1.4,.42,.18,1),('namaqualand_boulder_05',.12,-1.15,.42,.2,3),('namaqualand_boulder_05',-.05,-1.0,.42,.17,5)]); nuggets(P,(0,-1.25,.6),14,.13,.035); rod(M['iron'],P,(.85,-.4,0),(.85,-.4,.9),.015); lathe(mat('farolito',(.95,.6,.2),.4),P,(.85,-.4,.86),[(.05,0),(.05,.12),(.01,.16)],seg=8,sub=0)
def mineral(P,M):
    boulders(P,veined(),[('namaqualand_boulder_05',rnd.gauss(0,.4),rnd.gauss(0,.3),-.02+.0*i,rnd.uniform(.18,.34),i) for i in range(16)]+[('namaqualand_boulder_05',rnd.gauss(0,.16),rnd.gauss(0,.12),.24,.26,i) for i in range(5)]); nuggets(P,(0,-.1,.02),24,.36,.035); nuggets(P,(0,-.5,.05),10,.3,.03); rod(M['wood'],P,(.75,-.35,0),(.5,-.1,.75),.018)
def tahona(P,M):
    # Ore mill. The stone, its beam and the mule move on their own in the game.
    lathe(M['stone'],P,(0,0,0),[(1.02,0),(1.02,.3),(.82,.3),(.8,.14),(.3,.14),(.28,.34),(.0,.34)],seg=36,sub=0,thick=0); rod(M['beam'],P,(0,0,.2),(0,0,1.3),.09,.08,12); nuggets(P,(.5,-.2,.14),12,.12,.03); boulders(P,veined(),[('namaqualand_boulder_05',.56*cos(k),.56*sin(k),.1,.11,k) for k in(.2,1.1,2.1,2.9,3.8,4.6,5.5)])
    boulders(P,veined(),[('namaqualand_boulder_05',-1.5+rnd.gauss(0,.12),-.9+rnd.gauss(0,.1),-.02,.17,k) for k in range(5)])
def muela(i):
    def f(P,M):
        T=sub(P,(0,0,.45),2*pi*i/16); lathe(M['stone'],T,(-.12,0,0),[(.0,0),(.46,0),(.47,.03),(.47,.2),(.46,.24),(.0,.24)],seg=30,tilt=(0,W90,0),sub=0,thick=0); rod(M['beam'],T,(-.5,0,0),(.4,0,0),.05)
    return f
def frente(P,M):
    st=M['stone']; r2=random.Random(5)
    for k,(z,y0,n) in enumerate([(0,.35,5),(.62,.75,5),(1.24,1.2,4)]):
        x=-1.9+.3*k
        for i in range(n):
            w=r2.uniform(.5,1.05); g=r2.random()<.22 and k>0; h=.62+r2.uniform(-.2,.12); g or box(st,P,(x+w/2,y0+.55+r2.uniform(-.3,.28),z+h/2),(w*1.02,1.3,h),(r2.uniform(-.03,.03),r2.uniform(-.03,.03),r2.uniform(-.14,.14)),.05); x+=w
    boulders(P,st,[('namaqualand_boulder_02',-1.9,1.3,-.1,1.0,.4),('namaqualand_boulder_03',2.0,1.0,-.1,1.05,2.2),('namaqualand_boulder_05',1.6,.3,-.05,.6,1),('namaqualand_boulder_05',0,2.0,1.0,1.1,3),('namaqualand_boulder_03',-.9,1.7,.9,.8,1),('namaqualand_boulder_02',.9,1.8,.7,.7,2),('namaqualand_boulder_05',-1.7,-.1,-.05,.5,4)])
    for i in range(26): box(st,P,(r2.uniform(-1.7,1.7),r2.uniform(-.9,.1),.04),(r2.uniform(.06,.16),r2.uniform(.05,.13),.08),(r2.random(),r2.random(),r2.random()*3))
    [rod(M['beam'],P,(1.0+s*.16,-.45,0),(1.0+s*.16,.25,1.35),.028) for s in(-1,1)]; [rod(M['beam'],P,(.8,-.45+.7*u,1.35*u),(1.2,-.45+.7*u,1.35*u),.017) for u in(.15,.35,.55,.75,.92)]
def bloques(P,M):
    for x,y,z,r in[(-.62,0,.17,.05),(0,.05,.17,-.04),(.62,-.02,.17,.08),(-.3,.02,.51,.0),(.33,.04,.51,.1),(-.55,-.55,.17,.5),(.75,-.6,.17,-.4)]: box(M['stone'],P,(x,y,z),(.56,.42,.33),(0,0,r),.02)
def cabria(P,M):
    top=V(0,0,2.5); [rod(M['beam'],P,p,top+V(p[0]*.04,p[1]*.04,.15),.06,.045) for p in((-.95,-.4,0),(.95,-.4,0),(0,1.2,0))]; rod(M['iron'],P,top,top-V(0,0,.25),.05); rod(M['rope'],P,top-V(0,0,.2),(0,0,1.15),.018); box(M['stone'],P,(0,0,.92),(.6,.44,.36),(0,0,.4),.02); [rod(M['rope'],P,(0,0,1.18),(s*.3*cos(.4),s*.3*sin(.4),.74),.014) for s in(-1,1)]; rod(M['old'],P,(-.7,-.38,.75),(.7,-.38,.75),.09); rod(M['rope'],P,(0,-.36,.8),top-V(0,.03,.2),.014); [rod(M['beam'],P,(s*.5-.0,-.38-.3,.75),(s*.5,-.38+.3,.75),.022) for s in(-1,1)]
def troncos(P,M): logs(P,M,0,.1,5,2.0)
def tablas(P,M):
    for k in range(6):
        for i in range(4): box(M['plank'],P,(rnd.uniform(-.04,.04),-.42+i*.28,.09+k*.1),(2.1,.25,.045),(0,0,rnd.uniform(-.015,.015)))
        for x in(-.8,0,.8): box(M['beam'],P,(x,0,.04+k*.1),(.06,1.1,.045))
    for i in range(5): box(M['plank'],P,(1.45+i*.05,.2-.1*i,.62),(.04,.24,1.35),(0,.22,.1))
def cobertizo(P,M):
    [rod(M['beam'],P,(x,y,0),(x,y,1.35 if y<0 else 1.35),.055,.045) for x in(-1.4,0,1.4) for y in(-.85,.85)]; [rod(M['beam'],P,(-1.55,y,1.35),(1.55,y,1.37),.045) for y in(-.85,.85)]; gable(P,M,0,0,1.65,1.12,1.12,1.2,2.0,'thatch'); logs(P,M,-.6,.25,2,1.2); box(M['plank'],P,(.75,-.1,.55),(1.1,.5,.07)); [rod(M['beam'],P,(.75+a,-.1+b,0),(.75+a,-.1+b,.55),.03) for a in(-.45,.45) for b in(-.18,.18)]; props(P,'wooden_crate_02',(1.15,-.7,0),.5,.3)
def aserrador(P,M,loc,rot,hy,hz,low):
    G=sub(P,loc,rot,1.14); f=[(-.13,0),(.12,0)]; b=max(0,.35-hz)*.7; pel=V(0,b*.4,.735-b*.35); chest=pel+V(0,-.05-b*.75,.28-b*.2); neck=chest+V(0,-.03-b*.3,.13); legs(M,G,pel,f,'trouser','leather',.05); torso(M['shirt'],G,pel,chest,neck,.128)
    surf(M['team'],G,[[pel+V(rr*1.08*cos(a),rr*sin(a),dz) for a in [2*pi*j/24 for j in range(24)]] for rr,dz in [(.112,.05),(.135,-.03),(.15,-.13),(.15,-.3)]],thick=.01); hf,e=head(M,G,neck+V(0,-.012,.135),0,-.35 if low else .45); hat(M,G,hf,e,'straw'); hb=V(0,-hy,(1.45 if low else .85)+hz); arm(M,G,chest+V(-.15,-.02,.05),hb+V(-.13,0,0),'shirt',(-1,0,-.4)); arm(M,G,chest+V(.15,-.02,.05),hb+V(.13,0,0),'shirt',(1,0,-.4))
def sierra(i):
    def f(P,M):
        z=.24*sin(2*pi*i/6); [rod(M['beam'],P,(x+s*.0,s*.75,0),(x,s*.2,1.62),.06) for x in(-1.0,1.0) for s in(-1,1)]; [rod(M['beam'],P,(x,-.42,1.42),(x,.42,1.42),.06) for x in(-1.0,1.0)]; rod(tex('bark','bark_willow',1.2,(.7,.6,.5),1),P,(-1.5,0,1.74),(1.5,0,1.76),.24,.22,18); [rod(M['cane'],P,(s*1.5,0,1.75),(s*1.512,0,1.75),.21,.2,18) for s in(-1,1)]; box(M['void'],P,(.62,0,1.9),(1.75,.02,.14)); xs=-.28
        box(M['steel'],P,(xs,0,1.75+z),(.14,.012,1.7)); [rod(M['wood'],P,(xs,-.0-.24,1.75+z+s*.88),(xs,.24,1.75+z+s*.88),.022) for s in(-1,1)]
        aserrador(P,M,(xs-.42,0,1.93),W90,.42/1.14,(z-.2)/1.14,False); aserrador(P,M,(xs-.5,0,0),W90,.5/1.14,(1.75+z-.88)/1.14-1.45,True); body(mat('aserrin',(.55,.38,.18),1,noise=.3,scale=30),P,[((xs,0,0),(.55,.4,.14),(0,0,0))],.04,3)
        [box(M['plank'],P,(.9,-1.15+.03*k,.05+.05*k),(1.9,.24,.04),(0,0,.04*k)) for k in range(3)]
    return f
def ropa(P,M):
    [rod(M['cane'],P,(s*1.3,0,0),(s*1.35,0,1.35),.028) for s in(-1,1)]; rod(M['rope'],P,(-1.35,0,1.3),(1.35,0,1.3),.008)
    for i,(m,w,h) in enumerate([('lienzo',.5,.62),('panio',.32,.5),('shirt',.4,.45),('ropa',.46,.7),('lienzo',.4,.5)]): x=-1.15+i*.48; surf(M[m],P,[[V(x+w*u*.9,.05*sin(v*2+i)*v+.03*sin(u*7),1.31-h*v) for u in(0,.25,.5,.75,1)] for v in(0,.33,.66,1)],close=False,thick=.008)
    lathe(M['mimbre'],P,(.5,-.4,0),[(.13,0),(.2,.16),(.19,.17),(.12,.02)],seg=16)
SPR.update({'capilla':(capilla,H,7.6,6.4,1.4),'iglesia':(iglesia,H,13.6,10.4,2),'cabildo':(cabildo,H,13,9.6,2.2),'azotea1':(azotea1,H,7.6,4.8,.6),'azotea2':(azotea2,H-W90*0,7.4,5,.6),'altos':(altos,H,9.2,5.8,1.1),'teja':(teja,H,6.6,4.6,.6),'toldo':(toldo,.5,5,4,.4),'fogon':(fogon,0,3.4,2.8,.3),'pozo':(pozo,H,6,3.8,.7),
'puesto1':(puesto(1),H,6,3.6,.6),'puesto2':(puesto(2),H+.1,6,3.6,.6),'palenque':(palenque,H,4.2,2.8,.3),'corral_a':(corral(False),0,8,5.6,.3),'corral_b':(corral(True),0,8,5.6,.3),'parva':(parva,0,4.6,4,.7),'farol':(farol,0,4.8,3.2,.9),'piramide':(piramide,H,5.4,5.6,1.4),'surcos':(surcos,H,6.8,5.4,0),'huerta':(huerta,H,6.2,4.2,.1),'maiz':(maiz,H,5.8,4.6,.3),
'bocamina':(bocamina,.1,8.6,7,.8),'mineral':(mineral,0,3,2.4,.1),'frente':(frente,H*.6,8.6,7,.8),'bloques':(bloques,H,3.2,2.6,.2),'cabria':(cabria,.4,5,5,1.1),'troncos':(troncos,H,4.4,3.4,.3),'tablas':(tablas,H-.7,6.4,3.4,.3),'cobertizo':(cobertizo,H,8,5,.8),'ropa':(ropa,H,5.4,3.2,.5)})
SPR['tahona']=(tahona,0,4.2,3.4,.4); SPR.update({f'muela{i}':(muela(i),0,2,2,.45) for i in range(16)}); SPR.update({f'sierra{i}':(sierra(i),-.25,7.4,5.6,1.3) for i in range(6)})
# ---------------------------------------------------------------- hides, and the land before anybody works it
def pelo(name,a,b=None,seam=.52,scale=1.7):
    """Hair of a cow, of one colour or pied."""
    if name in MATS: return MATS[name]
    m=mat(name,a,.85,noise=.3,scale=22,bump=.5)
    if not b: return m
    n=m.node_tree.nodes; l=m.node_tree.links; p=n['Principled BSDF']; src=p.inputs['Base Color'].links[0].from_socket; c=n.new('ShaderNodeTexCoord'); t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3; l.new(c.outputs['Object'],t.inputs['Vector'])
    r=n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value=seam-.012; r.inputs['From Max'].default_value=seam+.012; l.new(t.outputs['Fac'],r.inputs['Value']); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; l.new(r.outputs[0],x.inputs['Factor']); l.new(src,x.inputs['A']); x.inputs['B'].default_value=(*b,1); l.new(x.outputs['Result'],p.inputs['Base Color']); return m
HIDE=[(.0,-1.02),(.13,-1.0),(.2,-.84),(.36,-.76),(.6,-.9),(.74,-.78),(.62,-.56),(.5,-.38),(.46,-.1),(.48,.18),(.54,.4),(.76,.62),(.7,.8),(.48,.76),(.26,.82),(.08,.9),(.03,1.12),(.0,1.13)]
def cuero(m,P,at,size=.6,thick=.022):
    """A whole hide. `at(x, y)` says where each point of it falls."""
    edge=HIDE+[(-x,y) for x,y in HIDE[-2:0:-1]]
    return surf(m,P,[[at(x*q*size,y*q*size) for x,y in edge] for q in(.02,.3,.6,.85,1)],thick=thick)
def pampa(i): return pelo(*[('colorado',(.165,.062,.03)),('overo',(.16,.06,.03),(.62,.54,.42),.5),('barcino',(.36,.2,.095)),('yaguane',(.035,.027,.024),(.6,.53,.43),.53)][i%4])
def estaca(P,M,x,y,h=.16): rod(M['cane'],P,(x,y,0),(x*1.03,y*1.03,h),.022,.018,6)
def cueros(P,M):
    # Staked out on the ground, hair down, and one laced to a frame.
    raw=mat('carnaza',(.55,.38,.22),.7,noise=.22,scale=5,bump=.3)
    for i,(x,y,r,m) in enumerate([(-1.15,-.35,.15,pampa(1)),(.12,-.55,-.2,raw),(1.3,-.3,.3,pampa(0))]):
        G=sub(P,(x,y,0),r); cuero(m,G,lambda a,b:V(a,b,.06+.05*hypot(a,b)+.01*sin(a*9+b*7)),.72,.025); [estaca(G,M,a*.74,b*.74) for a,b in HIDE[1:-2:3]+[(-a,b) for a,b in HIDE[1:-2:3]]]
    G=sub(P,(-.35,.72,0),.1); [rod(M['beam'],G,(s*.72,0,0),(s*.68,.2,1.62),.045,.035) for s in(-1,1)]; [rod(M['beam'],G,(-.86,.02+.18*z/1.6,z),(.86,.02+.18*z/1.6,z+.02),.034) for z in(.16,1.5)]
    cuero(pampa(3),G,lambda a,b:V(a,-.03+.1*(.83-b)/.8,.83-b),.6,.02)
    for a,b in HIDE[1:-1:2]:
        for s in(-1,1): e=V(s*a*.6,.0+.1*(.83-b*.6),.83-b*.6); q=V(s*.7,.1,e.z*1.0) if abs(b)<.7 else V(s*a*.72,.02+.18*(.16 if b>0 else 1.5)/1.6,.18 if b>0 else 1.5); rod(M['rope'],G,e,q,.009,None,5)
def varal(P,M):
    # Hides over a pole, hair out.
    for s in(-1,1): rod(M['beam'],P,(s*1.5,-.24,0),(s*1.44,.05,1.3),.04,.03); rod(M['beam'],P,(s*1.5,.24,0),(s*1.44,-.05,1.3),.04,.03)
    rod(M['beam'],P,(-1.75,0,1.2),(1.75,0,1.22),.04)
    for i,x in enumerate((-.98,-.02,.95)): cuero(pampa(i+(i>1)),P,lambda a,b,x=x,i=i:V(x+a,(.055+.05*min(1,abs(b)/.3))*(1 if b>.1 else -1 if b<-.1 else b*10),1.27-abs(b-.06*(i-1))-.0+.015*sin(a*12)),.74,.02)
def filon(P,M):
    boulders(P,veined(),[('namaqualand_cliff_02',.1,.75,-.35,.17,.1),('namaqualand_boulder_03',-1.5,.1,-.12,.75,2),('namaqualand_boulder_05',1.45,.05,-.12,.8,1.2),('namaqualand_boulder_05',.05,-.35,-.1,.62,2.4),('namaqualand_boulder_05',-.75,-.8,-.05,.3,4),('namaqualand_boulder_03',.95,-.9,-.05,.26,1)]); nuggets(P,(.1,-.95,.02),9,.4,.03)
def pedregal(P,M):
    boulders(P,M['stone'],[('namaqualand_boulder_02',.25,.8,-.15,1.15,.5),('namaqualand_boulder_03',-1.45,.35,-.1,.95,1),('namaqualand_boulder_05',1.7,.1,-.1,.8,3),('namaqualand_boulder_02',-.35,-.5,-.08,.6,2.2),('namaqualand_boulder_05',.85,-.75,-.05,.42,1),('namaqualand_boulder_05',-1.6,-.85,-.05,.34,4),('namaqualand_boulder_03',.15,-1.25,-.04,.22,2)])
def vega(P,M):
    # Black soil under tall grass in flower: good land for a farm.
    G=island('vega',[(.12,.19,.045),(.2,.28,.075),(.3,.34,.12),(.15,.23,.055)],.8); vs=[];fs=[]; put=0
    while put<5200:
        x,y=rnd.uniform(-2.5,2.5),rnd.uniform(-1.55,1.55); e=hypot(x/2.5,y/1.55)+.14*sin(x*3.1)+.12*sin(y*5+x)
        if e>1: continue
        put+=1; h=rnd.uniform(.3,.62)*(1.1-.8*max(0,e)**2); a=rnd.uniform(0,2*pi); d=V(cos(a),sin(a),0)*h*rnd.uniform(.1,.55); t=V(-sin(a),cos(a),0)*.016; o=V(x,y,0); k=len(vs); vs+=[tuple(o-t),tuple(o+t),tuple(o+d*.35+t*.8+V(0,0,h*.65)),tuple(o+d*.35-t*.8+V(0,0,h*.65)),tuple(o+d+V(0,0,h))]; fs+=[(k,k+1,k+2,k+3),(k+3,k+2,k+4)]
    pydata(G,P,vs,fs)
    for name,c,n in(('flora',(.62,.5,.2),44),('florb',(.4,.24,.46),34)):
        pts=[(rnd.gauss(0,1.0),rnd.gauss(0,.6)) for _ in range(n)]; body(mat(name,c,.6,noise=.2,bump=0),P,[((x,y,rnd.uniform(.42,.58)),(.038,.038,.026),(0,0,0)) for x,y in pts if hypot(x/2.2,y/1.3)<1],.02,0)
def i_cueros(P,M):
    # Folded in three with the hair out, and a shank hanging in front.
    for i,(m,w,z) in enumerate([(pampa(2),.5,.0),(pampa(0),.47,.15),(pampa(1),.45,.3)]):
        rows=[]
        for k in range(15):
            u=k/14*pi; rows.append([V(-w+2*w*j/10,-.3+.6*(k/14),z+.075+.06*sin(u)) for j in range(11)])
        surf(m,P,rows,close=False,thick=.12)
    cuero(pelo('doblez',(.16,.06,.03),(.62,.54,.42),.57),P,lambda a,b:V(a,-.33-.03*(b>-.1),.44-max(0,b+.45)*.75) if b>-.45 else V(a,-.33+(-.45-b)*1.0,.46),.62,.03)
def i_vaqueria(P,M):
    N=cloth(); N['pelaje']=pelo('icono',(.17,.062,.03),(.62,.54,.42),.56,1.5); G=sub(P,(-.05,-.3,0),pi/2-.25,1.5); vaca(N,G,'idle',0)
    for x in(-1.5,-.5,.5,1.5): rod(M['beam'],P,(x,.75,0),(x+rnd.uniform(-.03,.03),.75,1.5),.09,.075,8)
    for z in(.55,1.15): rod(M['beam'],P,(-1.75,.72,z),(1.75,.72,z+.03),.06)
SPR.update({'cueros':(cueros,H,6.6,4.6,.5),'varal':(varal,H,5.6,3.6,.5),'filon':(filon,0,7,5,.5),'pedregal':(pedregal,H*.6,7.4,5.4,.6),'vega':(vega,H,6.4,4.4,.2)})
def campana(P,M,x,y,h=1.25):
    [rod(M['beam'],P,(x+s*.3,y,0),(x+s*.27,y,h),.05,.04) for s in(-1,1)]; rod(M['beam'],P,(x-.42,y,h),(x+.42,y,h+.01),.045); rod(M['iron'],P,(x,y,h),(x,y,h-.1),.02)
    lathe(M['brass'],P,(x,y,h-.42),[(.17,0),(.15,.05),(.115,.15),(.1,.25),(.06,.31),(.004,.33)],seg=18); rod(M['iron'],P,(x,y,h-.2),(x,y,h-.47),.02,.03); rod(M['rope'],P,(x,y,h-.45),(x+.04,y-.04,h-.85),.01)
def silla(P,M,x,y,z,r=0):
    G=sub(P,(x,y,z),r); surf(M['fleece'],G,[[V(.2*sin(a)*1.2,u,.2*cos(a)-.06) for a in[lerp(-1.7,1.7,i/10) for i in range(11)]] for u in(-.24,0,.24)],close=False,thick=.03); surf(M['leather'],G,[[V(.23*sin(a)*1.1,u,.23*cos(a)-.05+.35*u*u) for a in[lerp(-1.1,1.1,i/8) for i in range(9)]] for u in(-.17,0,.17)],close=False,thick=.03)
def posta(big):
    # Stage house: a long rancho with a deep gallery, its bell and its flag.
    def f(P,M):
        W=2.05 if big else 1.5; wall=M['cal'] if big else M['adobe']; E=mat('apisonado',(.33,.235,.14),1,noise=.35,scale=6,bump=.5); box(wall,P,(0,.5,.75),(2*W,1.35,1.5),bevel=.03); prism(wall,P,-W+.01,W-.01,[(-.17,1.48),(1.17,1.48),(.5,2.1)])
        gable(P,M,0,.5,W+.2,1.5,.88,1.3,2.18,'thatch',zb=1.38); n=5 if big else 4
        for i in range(n): x=-W+.05+i*(2*W-.1)/(n-1); rod(M['beam'],P,(x,-.92,0),(x,-.92,1.3),.055,.045); rod(M['beam'],P,(x,-.92,1.08),(x+(.2 if i<n-1 else -.2),-.92,1.3),.028)
        rod(M['beam'],P,(-W-.15,-.92,1.3),(W+.15,-.92,1.32),.05); box(E,P,(0,-.6,.03),(2*W+.15,.9,.07),bevel=.02)
        for x,k in([(-1.6,1),(-.75,0),(.2,1),(1.1,0),(1.7,1)] if big else[(-.95,1),(-.1,0),(.9,1)]): door(P,M,x,-.19,.06,.5,1.05,'paint' if big else 'old') if k==0 else window(P,M,x,-.19,.82,.32,.4)
        box(M['plank'],P,(W*.55,-.45,.32),(.9,.24,.05)); [box(M['plank'],P,(W*.55+s*.36,-.45,.17),(.05,.22,.28)) for s in(-1,1)]
        rod(M['beam'],P,(-W+.25,-1.2,.62),(-W+1.25,-1.2,.62),.045); [rod(M['beam'],P,(-W+.25+x,-1.2+s*.16,0),(-W+.25+x,-1.2,.62),.03) for x in(.05,.95) for s in(-1,1)]; [silla(P,M,-W+x,-1.2,.62,W90) for x in((.52,1.0) if big else(.75,))]
        campana(P,M,W+.62,-.75); G=sub(P,(-W-.35,.95,0),0,1.3); flag(G,M,0,0,0,2.5)
        S=mat('arpillera',(.42,.33,.2),.95,noise=.5,scale=40,bump=.9); [body(S,P,[((W-.1+x,-1.15+y,.14),(.2,.15,.14),(0,0,a))],.03,3) for x,y,a in[(0,0,.2),(.02,.3,-.4)]]
        if big:
            box(M['cal'],P,(-1.35,.95,2.0),(.36,.34,1.0),bevel=.02); box(M['tile'],P,(-1.35,.95,2.52),(.46,.44,.06)); body(mat('horno',(.5,.4,.28),.95,noise=.25,scale=5,bump=.3),P,[((W+.75,.55,.28),(.46,.46,.5),(0,0,0))],.04,3); box(M['void'],P,(W+.72,.13,.3),(.24,.09,.26))
    return f
def franja(P,M,a,b,n,r):
    a,b=V(*a),V(*b); [rod(M['team'] if i%2==0 else M['cal'],P,a.lerp(b,i/n),a.lerp(b,(i+1)/n),r,None,10) for i in range(n)]
def puesto(P,M):
    # Outpost: stout stakes, a platform, a tent and a barrier over the road. Drawn thick, since it is seen very small.
    T=mat('huella',(.3,.2,.115),1,noise=.4,scale=6,bump=.6); surf(T,P,[[V(x*(1+.12*sin(y*5)),y,.03) for x in(-.55,-.2,.2,.55)] for y in(-2.5,-1.9,-1.2,-.5,.2)],close=False,thick=.03)
    n=46
    for i in range(n):
        a=2*pi*i/n; d=abs((a-1.5*pi+pi)%(2*pi)-pi)
        if d<.42: continue
        x,y=1.95*cos(a),1.35*sin(a); h=rnd.uniform(.92,1.08); rod(M['beam'] if i%3 else M['wood'],P,(x,y,0),(x,y,h),.115,.1); rod(M['cane'],P,(x,y,h),(x,y,h+.2),.1,.01)
    for z in(.35,.78):
        pts=[V(2.02*cos(a),1.42*sin(a),z) for a in[1.5*pi+.42+(2*pi-.84)*k/36 for k in range(37)]]; [rod(M['rope'],P,p,q,.03) for p,q in zip(pts,pts[1:])]
    for s in(-1,1): rod(M['beam'],P,(s*.88,-1.32,0),(s*.88,-1.32,1.3),.13,.12)
    franja(P,M,(-1.15,-1.5,.72),(1.15,-1.5,.78),7,.075)
    X,Y,H=-.85,.2,1.75
    for sx in(-1,1):
        for sy in(-1,1): rod(M['beam'],P,(X+sx*.52,Y+sy*.45,0),(X+sx*.42,Y+sy*.36,H+1.0),.075,.06)
        rod(M['beam'],P,(X+sx*.5,Y-.44,.4),(X-sx*.44,Y-.39,H-.1),.045)
    box(M['plank'],P,(X,Y,H),(1.2,1.05,.09)); [rod(M['beam'],P,(X-.56,Y+s*.46,H+.42),(X+.56,Y+s*.46,H+.42),.045) for s in(-1,1)]; [rod(M['beam'],P,(X+s*.54,Y-.46,H+.42),(X+s*.54,Y+.46,H+.42),.045) for s in(-1,1)]
    gable(P,M,X,Y,.78,.72,.72,H+.86,H+1.35,'thatch')
    surf(mat('lona',(.7,.62,.47),.95,noise=.2,scale=5,bump=.3),P,[[V(.95+.02*sin(y*6)+s*(.68*(1-v)),y,1.15*v-.05*sin(v*pi)) for s,v in[(-1,0),(-1,.35),(-1,.7),(0,1),(1,.7),(1,.35),(1,0)]] for y in(-.62,-.2,.25,.7)],close=False,thick=.03); pydata(M['void'],P,[(.45,-.58,0),(1.45,-.58,0),(.95,-.58,.92)],[(0,1,2)])
    rod(M['cane'],P,(.2,.85,0),(.2,.85,3.35),.05,.035); body(M['brass'],P,[((.2,.85,3.4),(.07,.07,.08),(0,0,0))],.014,1)
    surf(M['team'],P,[[V(.2+u*1.45,.85+.1*sin(u*7+v)*u-.05*u,3.28-v*.82-.12*u*u+.05*sin(u*7)*u) for u in[i/10 for i in range(11)]] for v in(0,.33,.66,1)],close=False,thick=.012)
def atalaya(P,M):
    # The mangrullo as the map shows it: fewer and thicker poles, and a flag that can be told apart.
    H=2.5
    for sx in(-1,1):
        for sy in(-1,1): rod(M['beam'],P,(sx*.78,sy*.7,0),(sx*.5,sy*.45,H+1.05),.1,.08)
        rod(M['beam'],P,(sx*.74,-.68,.35),(-sx*.56,-.52,H-.25),.06); rod(M['beam'],P,(.72*1,sx*.62,.35),(.54,-sx*.5,H-.25),.05)
    box(M['plank'],P,(0,0,H),(1.5,1.35,.12)); [rod(M['beam'],P,(-.7,s*.6,H+.5),(.7,s*.6,H+.5),.055) for s in(-1,1)]; [rod(M['beam'],P,(s*.68,-.6,H+.5),(s*.68,.6,H+.5),.055) for s in(-1,1)]
    gable(P,M,0,0,.98,.92,.92,H+.95,H+1.6,'thatch'); [rod(M['cane'],P,(.95+.16*s,-.95,0),(.62+.16*s,-.72,H),.04) for s in(-1,1)]; [rod(M['cane'],P,(.79-.33*k/7,-.95+.23*k/7,H*k/7+.1),(1.11-.33*k/7,-.95+.23*k/7,H*k/7+.1),.032) for k in range(7)]
    rod(M['cane'],P,(-.55,.3,H),(-.55,.3,H+2.75),.05,.035); surf(M['team'],P,[[V(-.55+u*1.35,.3+.1*sin(u*7+v)*u,H+2.68-v*.8-.1*u*u+.05*sin(u*7)*u) for u in[i/10 for i in range(11)]] for v in(0,.33,.66,1)],close=False,thick=.012)
SPR.update({'posta':(posta(False),H,7,5.4,.8),'posta2':(posta(True),H,8.6,5.8,.8),'puesto':(puesto,-.3,6.4,5.6,1.3),'atalaya':(atalaya,.4,6,7,2.2)})
def yunque(P,M,x,y,r=0,s=1):
    G=sub(P,(x,y,0),r); lathe(M['wood'],G,(0,0,0),[(.21*s,0),(.19*s,.12*s),(.185*s,.34*s),(0,.35*s)],seg=14,sub=0)
    box(M['iron'],G,(0,0,.39*s),(.3*s,.2*s,.09*s),bevel=.015); box(M['iron'],G,(0,0,.48*s),(.17*s,.12*s,.12*s),bevel=.02); box(M['steel'],G,(.02*s,0,.58*s),(.4*s,.17*s,.11*s),bevel=.012); rod(M['iron'],G,(-.17*s,0,.59*s),(-.45*s,0,.61*s),.055*s,.008*s)
def lanzas(P,M,x,y,n=6,w=1.5,h=1.5):
    # Finished lances leaning on their rack, each with its pennant.
    for s in(-1,1): rod(M['beam'],P,(x+s*w/2,y,0),(x+s*w/2,y,h*.62),.05,.045)
    for z in(.26,.58): rod(M['beam'],P,(x-w/2-.1,y,h*z),(x+w/2+.1,y,h*z),.035)
    for i in range(n):
        u=x-w/2+.12+(w-.24)*i/(n-1); a,b=V(u,y-.26,0),V(u+rnd.uniform(-.03,.03),y+.16,h*rnd.uniform(1.22,1.32)); rod(M['cane'],P,a,b,.026,.02); d=(b-a).normalized(); rod(M['steel'],P,b,b+d*.27,.048,.002,6)
        if i%2==0: surf(M['team'],P,[[b-d*(.04+.2*v)+V(.36*k*(1-.3*abs(v-.5)*k),-.02*sin(k*6+i),-.05*k) for k in(0,.33,.66,1)] for v in(0,.33,.66,1)],close=False,thick=.01)
def herreria(P,M):
    # Smithy: an open shed with its forge under a brick chimney, the anvil in front and the lances ready.
    E=mat('ceniza',(.12,.1,.085),1,noise=.5,scale=7,bump=.5); W=1.55; box(E,P,(0,-.55,.025),(2*W+.3,1.7,.05),bevel=.02)
    box(M['cal'],P,(-.72,.62,.72),(1.7,1.15,1.44),bevel=.025); prism(M['cal'],P,-1.56,.12,[(.05,1.42),(1.19,1.42),(.62,1.92)])
    box(M['cal'],P,(.85,1.1,.72),(1.44,.18,1.44),bevel=.02); gable(P,M,0,.5,W+.16,1.45,.85,1.22,2.06,'tile',zb=1.32)
    for x in(-W+.03,-.1,W-.05): rod(M['beam'],P,(x,-.88,0),(x,-.88,1.22),.06,.05)
    for s in(-1,1): rod(M['beam'],P,(-.1,-.88,.98),(-.1+s*.24,-.88,1.22),.03)
    rod(M['beam'],P,(-W-.1,-.88,1.22),(W+.1,-.88,1.24),.055); door(P,M,-1.05,.035,.03,.5,1.02,'old'); window(P,M,-.38,.035,.85,.3,.32)
    # the chimney over the roof, and in front the hearth with its coals lit
    box(M['brick'],P,(.88,.86,1.2),(.74,.4,1.6),bevel=.02); box(M['piso'],P,(.88,.9,2.35),(.52,.46,1.0),bevel=.02); box(M['cal2'],P,(.88,.9,2.86),(.64,.58,.1),bevel=.02); box(M['void'],P,(.88,.9,2.92),(.34,.28,.03))
    box(M['piso'],P,(1.42,-1.2,.27),(.86,.66,.54),bevel=.02); box(M['cal2'],P,(1.42,-1.2,.56),(.94,.74,.06),bevel=.015); box(M['void'],P,(1.42,-1.2,.6),(.68,.5,.03))
    F=mat('brasa',(1,.22,.03),.9,noise=.5,scale=26); e=F.node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value=(1,.2,.02,1); e.inputs['Emission Strength'].default_value=5
    body(M['void'],P,[((1.42+x,-1.2+y,.62),(.13,.12,.07),(0,0,x)) for x,y in((-.2,.08),(.2,-.09),(.1,.14),(-.12,-.13))],.03,2); body(F,P,[((1.44,-1.2,.64),(.2,.14,.07),(0,0,.2)),((1.28,-1.14,.63),(.08,.08,.06),(0,0,0))],.025,2)
    rod(M['iron'],P,(1.5,-1.25,.68),(2.0,-1.5,.72),.02)
    # bellows, anvil and coal
    body(M['leather'],P,[((1.45,-.62,.5),(.2,.26,.17),(.25,0,0)),((1.43,-.84,.55),(.06,.1,.06),(0,0,0))],.025,3); yunque(P,M,.42,-1.4,.35,1.35)
    body(M['void'],P,[((1.95,-.35,.08),(.3,.26,.17),(0,0,0)),((2.1,-.6,.05),(.2,.18,.1),(0,0,0))],.035,2)
    lanzas(P,M,-1.0,-1.35,6,1.35,1.42)
    [rod(M['iron'],P,(1.3+.11*i,-.93,1.15),(1.3+.11*i,-.95,1.15-l),.015) for i,l in enumerate((.42,.5,.36))]
SPR.update({'herreria':(herreria,H,6.6,5.4,1.0)})
def catre(P,M,x,y,r=0,who=False):
    # A cot: canvas on crossed legs, a pillow and a blanket, and somebody in it.
    G=sub(P,(x,y,0),r); [rod(M['beam'],G,(sx*.52,-.2,.02),(sx*.52,.2,.3),.022) for sx in(-1,1)]; [rod(M['beam'],G,(sx*.52,.2,.02),(sx*.52,-.2,.3),.022) for sx in(-1,1)]; [rod(M['beam'],G,(-.62,s*.22,.3),(.62,s*.22,.3),.022) for s in(-1,1)]
    box(M['cal2'],G,(0,0,.31),(1.18,.42,.05),bevel=.02); body(M['cal2'],G,[((-.46,0,.38),(.12,.17,.05),(0,0,0))],.02,2)
    surf(mat('manta',(.3,.1,.07),.95,noise=.3,scale=8,bump=.4),G,[[V(-.22+.8*u,-.25+.5*v,.36+(.12 if who else .02)*sin(v*pi)-.02*u) for u in(0,.25,.5,.75,1)] for v in(0,.2,.4,.6,.8,1)],close=False,thick=.03)
    if who: body(M['leather'],G,[((-.4,0,.46),(.09,.085,.09),(0,0,0))],.018,2)
def hospital(P,M):
    # Hospital: a long whitewashed ward with its gallery, the bell gable of the friars, a tent for whoever does not fit and the sheets in the sun.
    W=1.75; N=mat('sabana',(.86,.83,.76),.95,noise=.12,scale=4,bump=.15); C=mat('blanqueo',(.84,.8,.71),.9,noise=.2,scale=3,bump=.25); box(M['cal'],P,(0,.6,.8),(2*W,1.4,1.6),bevel=.025); prism(M['cal'],P,-W+.01,W-.01,[(-.09,1.58),(1.29,1.58),(.6,2.16)]); gable(P,M,0,.6,W+.14,1.56,.86,1.3,2.24,'tile',zb=1.5); y=-.115
    box(M['piso'],P,(0,-.5,.04),(2*W+.2,.95,.08),bevel=.01); n=6
    for i in range(n): x=-W+.08+i*(2*W-.16)/(n-1); box(M['cal2'],P,(x,-.86,.12),(.2,.2,.16)); rod(M['cal2'],P,(x,-.86,.1),(x,-.86,1.28),.075,.065,14); box(M['cal2'],P,(x,-.86,1.25),(.2,.2,.08))
    rod(M['beam'],P,(-W-.12,-.86,1.32),(W+.12,-.86,1.32),.05); door(P,M,.02,y,.08,.52,1.05,'paint')
    for x in(-1.35,-.7,.74,1.38): window(P,M,x,y,.86,.34,.46)
    for v in(.3,.95): window(P,M,W+.01,v,.9,.3,.42,'x',1); window(P,M,-W-.01,v,.9,.3,.42,'x',-1)
    # the bell gable over the door
    b=box(C,P,(.02,.02,2.32),(.8,.24,.95)); cut(b,[archtool(P,.02,.02,2.1,.17,.34,.4)]); box(C,P,(.02,.02,2.8),(.94,.34,.08),bevel=.02); prism(C,sub(P,(.02,.02,0),W90),-.12,.12,[(-.4,2.83),(.4,2.83),(0,3.08)]); cruz(P,M,.02,.02,3.04,.9)
    lathe(M['brass'],P,(.02,.02,2.16),[(.12,0),(.1,.06),(.07,.17),(.01,.21)],seg=14)
    # beds in the gallery and in the tent
    catre(P,M,-1.12,-.52,0,True); box(M['plank'],P,(1.1,-.42,.36),(.85,.24,.05)); [box(M['plank'],P,(1.1+s*.34,-.42,.2),(.05,.2,.28)) for s in(-1,1)]; lathe(M['clay'],P,(1.62,-.62,.08),[(.05,0),(.12,.08),(.13,.18),(.07,.26),(.08,.3)],seg=14); props(P,'wooden_bucket_01',(.55,-.64,.08),.5)
    Q=sub(P,(-2.45,-1.15,0),.28); L=mat('carpa',(.74,.69,.56),.95,noise=.3,scale=5,bump=.4); X=.78
    [rod(M['beam'],Q,(s*X,0,0),(s*X,0,1.36),.032) for s in(-1,1)]; rod(M['beam'],Q,(-X-.1,0,1.34),(X+.1,0,1.34),.03)
    for s in(-1,1): surf(L,Q,[[V(-X-.06+(2*X+.12)*u,s*(.95*(1-v)),(.42 if s<0 else .06)+(.96 if s<0 else 1.32)*v-.06*sin(v*pi)*(1+.4*sin(u*12.6))) for u in[i/14 for i in range(15)]] for v in(0,.25,.5,.75,1)],close=False,thick=.02)
    [rod(M['cane'],Q,(s*X,-.95,0),(s*X,-.95,.46),.02) for s in(-1,1)]; [rod(M['rope'],Q,(s*X,-.95,.44),(s*(X+.18),-1.35,0),.009) for s in(-1,1)]; catre(Q,M,0,-.42,0,True); catre(P,M,-.25,-1.65,.12)
    # sheets drying
    G=sub(P,(1.75,-1.75,0),-.12); [rod(M['cane'],G,(s*1.0,0,0),(s*1.04,0,1.12),.026) for s in(-1,1)]; rod(M['rope'],G,(-1.03,0,1.08),(1.03,0,1.08),.008)
    for i,(w,h) in enumerate([(.52,.66),(.34,.42),(.56,.7),(.3,.36)]): x=-.95+(0,.6,.98,1.6)[i]; surf(N,G,[[V(x+w*u,.05*sin(v*2+i)*v+.03*sin(u*7),1.09-h*v) for u in(0,.25,.5,.75,1)] for v in(0,.33,.66,1)],close=False,thick=.008)
SPR.update({'hospital':(hospital,H,8.4,6.4,1.1)})
def rueda(P,M,x,y,r=.42,rot=0,lean=0,n=10):
    # A gun wheel: thick rim with its iron tyre, spokes and hub.
    Q=sub(P,(x,y,0),rot); c=lambda t,rr,o=0:(o+rr*sin(t)*lean+0*t,rr*cos(t),r+rr*sin(t))
    for k in range(n*2): a,b=k*pi/n,(k+1.03)*pi/n; rod(M['beam'],Q,c(a,r-.05),c(b,r-.05),.042,.042,8); rod(M['iron'],Q,c(a,r-.012),c(b,r-.012),.026,.026,6)
    for k in range(n): rod(M['beam'],Q,(0,0,r),c(k*2*pi/n,r-.06),.02,.018,6)
    rod(M['old'],Q,(-.08,0,r),(.08,0,r),.065,.055,12); rod(M['iron'],Q,(-.1,0,r),(.1,0,r),.028,.028,8); return Q
def pieza(P,M,x,y,rot=0,s=1):
    # Field gun of six pounds: bronze tube on a carriage with a single trail. It points to -y.
    Q=sub(P,(x,y,0),rot,s); r=.44; [rueda(Q,M,sx*.42,0,r) for sx in(-1,1)]; rod(M['beam'],Q,(-.46,0,r),(.46,0,r),.045)
    B=M['bronce'] if 'bronce' in M else M.setdefault('bronce',mat('bronce',(.44,.25,.075),.34,.85,noise=.2,scale=9,bump=.08)); t=.09
    lathe(B,Q,(0,.34,r+.2),[(.002,-.1),(.035,-.085),(.02,-.05),(.105,-.02),(.112,0),(.1,.03),(.096,.3),(.103,.31),(.103,.35),(.088,.36),(.08,.62),(.086,.63),(.086,.66),(.07,.67),(.062,1.06),(.09,1.12),(.082,1.16),(.045,1.162),(.043,1.0)],seg=22,tilt=(W90-t,0,0),sub=0,thick=.004)
    rod(B,Q,(-.17,-.06,r+.24),(.17,-.06,r+.24),.032,.032,12)
    for sx in(-1,1): box(M['beam'],Q,(sx*.14,.1,r+.1),(.06,.62,.2),(-.1,0,0),bevel=.015); rod(M['iron'],Q,(sx*.175,-.17,r+.02),(sx*.175,-.17,r+.2),.012)
    box(M['beam'],Q,(0,.78,.3),(.17,1.1,.13),(-.38,0,0),bevel=.02); box(M['iron'],Q,(0,1.24,.1),(.19,.12,.1),(-.38,0,0),bevel=.01); rod(M['iron'],Q,(-.1,1.12,.2),(-.1,1.36,.26),.014); rod(M['beam'],Q,(0,1.1,.22),(0,1.5,.42),.022); return Q
def balas(P,M,x,y,r=.07,n=4):
    k=0
    for z in range(n):
        for i in range(n-z):
            for j in range(n-z): lathe(M['iron'],P,(x+(i-(n-z-1)/2)*2*r,y+(j-(n-z-1)/2)*2*r,r+z*r*1.42),[(.001,-r),(r*.7,-r*.7),(r,0),(r*.7,r*.7),(.001,r)],seg=10,sub=1); k+=1
def parque(P,M):
    # Park of artillery: a long store with wide doors, the gun in front, its shot piled up and a spare wheel.
    W=1.75; box(M['cal'],P,(0,.55,.72),(2*W,1.5,1.44),bevel=.025); prism(M['cal'],P,-W+.01,W-.01,[(-.2,1.42),(1.3,1.42),(.55,2.02)]); gable(P,M,0,.55,W+.17,.98,.98,1.26,2.12,'tile',zb=1.3)
    for x in(-.95,.35): box(M['void'],P,(x,-.205,.52),(.86,.02,1.04)); box(M['beam'],P,(x,-.22,1.08),(1.02,.08,.1),bevel=.015); [box(M['beam'],P,(x+k*.47,-.22,.54),(.08,.07,1.08),bevel=.01) for k in(-1,1)]
    for x,k,m in((-.95,-1,'team'),(-.95,1,'team'),(.35,1,'team')): o=box(M['old'],P,(x+k*.62,-.42,.52),(.04,.42,1.0),(0,0,-k*.55),bevel=.01)
    window(P,M,1.32,-.215,.8,.36,.4); box(M['piso'],P,(0,-.36,.02),(2*W+.2,.42,.05)); moldura(P,M,0,-.2,1.3,2*W+.04,.06,.07)
    # what is kept inside: barrels of powder, and a tube waiting for its carriage
    pieza(P,M,-.42,-1.42,-.62,.92); balas(P,M,.82,-.98,.068,4); rueda(P,M,1.62,-.42,.36,.25)
    for x,y in((-.98,.05),(-.78,-.08)): props(P,'wooden_barrels_01',(x,y,.03),.26)
    rod(M['beam'],P,(1.05,-1.62,.09),(2.2,-1.38,.09),.07,.06); rod(M['beam'],P,(1.1,-1.82,.09),(2.25,-1.6,.09),.065,.06); rod(M['bronce'],P,(1.35,-1.86,.26),(2.0,-1.28,.24),.1,.075,16)
    flag(P,M,-2.02,-.5,0,2.4,1.0)
SPR.update({'parque':(parque,H,7,5.6,1.05)})
def canon(P,M): pieza(P,M,0,-.2,.9,1.3) # for whoever cannot draw the figures
SPR.update({'canon':(canon,H,3.4,3.2,.5)})
def i_canon(P,M): pieza(P,M,0,-.15,.75); balas(P,M,.72,-.62,.075,3)
