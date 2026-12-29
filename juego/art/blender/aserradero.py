# The sawmill, which grows from a camp of woodcutters to a yard with its own
# shed. Its men are figures of the game, so there is nobody in these pictures,
# and the blades are apart because the game moves them.
from negocios import *
def tronco(P,M,a,b,r=.2,r2=None):
    """One log with its two pale ends."""
    a,b=V(*a),V(*b); d=(b-a).normalized(); r2=r2 or r*.93; rod(tex('bark','bark_willow',1.2,(.7,.6,.5),1),P,a,b,r,r2,18)
    for p,q,k in((a,-d,r),(b,d,r2)): rod(M['cane'],P,p-q*.004,p+q*.012,k*.88,k*.86,18); rod(mat('corazon',(.3,.17,.08),.8,noise=.3),P,p,p+q*.016,k*.34,k*.3,12)
def aserrin(P,x,y,rx,ry,h=.12): body(mat('aserrin',(.42,.28,.13),1,noise=.3,scale=30),P,[((x,y,0),(rx,ry,h),(0,0,0)),((x+rx*.5,y-ry*.3,0),(rx*.6,ry*.6,h*.6),(0,0,0))],.04,3)
def nueva(M): return tex('nueva','weathered_planks',.9,(1.5,1.12,.7),.5,sat=.8,val=1.75)
def pila(P,M,x,y,n,L=2.1,rows=4,w=.25,z=0,rot=0,m=None):
    """Sawn boards, with laths between the layers so that they dry."""
    G=sub(P,(x,y,z),rot); m=m or nueva(M)
    for k in range(n):
        for i in range(rows): box(m,G,(rnd.uniform(-.05,.05),(i-(rows-1)/2)*(w+.03),.09+k*.1),(L*rnd.uniform(.96,1.02),w,.045),(0,0,rnd.uniform(-.015,.015)))
        for q in(-.38,0,.38): box(M['beam'],G,(q*L,0,.04+k*.1),(.06,rows*(w+.03),.045))
def burro(P,M):
    # A log across two low crosses, away from the eye, cut at its near end.
    for y in(-.12,1.15):
        for s in(-1,1): rod(M['beam'],P,(s*.36,y,0),(-s*.3,y,.86),.05,.045)
    tronco(P,M,(0,-.42,.68),(0,1.75,.7),.23); aserrin(P,.05,-.34,.36,.2,.05)
    for x,y,a in((-.5,-1.02,.3),(.42,-1.12,1.2),(.74,-1.2,2.1)): tronco(P,M,(x-.1*cos(a),y-.1*sin(a),.17),(x+.1*cos(a),y+.1*sin(a),.17),.17)
def trozadora(P,M):
    # The blade of the woodcutters: long, with a belly, and a peg at each end.
    T=[(-.78,.05),(-.4,-.04),(0,-.07),(.4,-.04),(.78,.05)]; vs=[]; n=40
    for i in range(n+1):
        x=-.78+1.56*i/n; lo=-.07+.12*(x/.78)**2; vs+=[(x,0,lo-(.03 if i%2 else 0)),(x,0,.12)]
    pydata(M['steel'],P,vs,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(n)]); [rod(M['wood'],P,(s*.78,0,-.02),(s*.78,0,.3),.028) for s in(-1,1)]
def caballete(P,M):
    # High enough for a man to stand under the log.
    for x in(-1.05,1.05):
        for s in(-1,1): rod(M['beam'],P,(x,s*.72,0),(x,s*.16,1.62),.06)
        rod(M['beam'],P,(x,-.4,1.44),(x,.4,1.44),.06); rod(M['beam'],P,(x,-.56,.5),(x,.56,.5),.035)
    tronco(P,M,(-1.55,0,1.7),(1.6,0,1.7),.23); box(M['void'],P,(.68,0,1.86),(1.72,.022,.15)); aserrin(P,-.02,-.12,.46,.26,.07)
    [box(nueva(M),P,(.9,-1.05+.03*k,.05+.05*k),(1.9,.24,.04),(0,0,.04*k)) for k in range(3)]; rod(M['beam'],P,(1.75,-.3,0),(1.52,-.05,1.6),.035)
def hoja(P,M):
    # The blade of the high saw, wider above, with a bar for each man.
    pydata(M['steel'],P,[(-.05,0,-.76),(.05,0,-.76),(.09,0,.74),(-.09,0,.74)],[(0,1,2,3)]); [rod(M['wood'],P,(0,-.27,z),(0,.27,z),.026) for z in(-.76,.76)]
def tocones(P,M):
    for x,y,r,h in((-.55,.1,.2,.26),(.5,.42,.16,.2),(.35,-.38,.22,.3)): tronco(P,M,(x,y,-.02),(x+.01,y,h),r,r*.9)
    rod(M['wood'],P,(.33,-.4,.33),(.78,-.62,.62),.02); box(M['iron'],P,(.35,-.41,.34),(.05,.14,.1),(.3,.5,.4)); r=random.Random(3)
    for i in range(34): a=r.uniform(0,6.3); d=r.uniform(.15,.9); box(M['cane'],P,(d*cos(a),d*sin(a)*.8,.015),(r.uniform(.04,.1),.03,.02),(r.random(),r.random(),r.random()*3))
def lena(P,M):
    # Split firewood between four stakes.
    r=random.Random(5); B=tex('bark','bark_willow',1.2,(.7,.6,.5),1)
    for k in range(6):
        for i in range(11):
            x=-.95+i*.19+r.uniform(-.02,.02); z=.09+k*.145; m=B if r.random()<.5 else nueva(M); rod(m,P,(x,-.3+r.uniform(-.04,.04),z),(x,.3,z),.085,.08,7); rod(M['cane'],P,(x,-.345,z),(x,-.335,z),.07,.07,7)
    [rod(M['beam'],P,(x,y,0),(x,y,1.02),.035) for x in(-1.1,1.1) for y in(-.2,.2)]
def tablones(P,M):
    # Beams and boards ready for the road, as high as a man.
    pila(P,M,0,0,11,2.5,5); pila(P,M,-.35,-1.02,4,1.7,3,m=M['plank']); [box(nueva(M),P,(1.55+i*.055,.35-.13*i,.72),(.045,.24,1.6),(0,.2,.1)) for i in range(5)]
def carretada(P,M):
    # A cart of the woods, long and without a roof, loaded with trunks.
    for y in(-.52,.52):
        for k in range(14):
            a=k*2*pi/14; b=a+2*pi/14; c=lambda t,q:(q*cos(t),y,.62+q*sin(t)); rod(M['beam'],P,c(a,.58),c(b,.58),.045,.045,8); rod(M['beam'],P,(0,y,.62),c(a,.56),.022,.02,6)
        rod(M['old'],P,(0,y*.8,.62),(0,y*1.22,.62),.09,.08,12)
    rod(M['beam'],P,(0,-.62,.62),(0,.62,.62),.045); box(M['plank'],P,(0,0,.76),(2.3,.72,.07)); rod(M['beam'],P,(1.0,0,.72),(2.5,0,.1),.05,.04); rod(M['beam'],P,(2.36,-.42,.18),(2.36,.42,.18),.035)
    for x in(-.95,.95): [rod(M['beam'],P,(x,s*.36,.76),(x,s*.42,1.42),.03) for s in(-1,1)]
    for y,z in((-.22,.95),(.0,.97),(.22,.95),(-.11,1.15),(.12,1.16),(.0,1.35)): tronco(P,M,(-1.35+rnd.uniform(-.1,.1),y,z),(1.3+rnd.uniform(-.1,.1),y+rnd.uniform(-.02,.02),z),.115)
    [rod(M['rope'],P,V(x,.42*cos(a),.95+.55*sin(a)),V(x,.42*cos(a+pi/8),.95+.55*sin(a+pi/8)),.018) for x in(-.5,.55) for a in [pi*k/8 for k in range(8)]]
def aserradero(P,M):
    # The big shed: tiles on squared posts, open in front, boarded at the back.
    W,D=2.05,1.0
    for x in(-W,-W/3,W/3,W): [box(M['beam'],P,(x,y,.95),(.13,.13,1.9)) for y in(-D,D)]; rod(M['beam'],P,(x,-D,1.86),(x,D,1.86),.05); rod(M['beam'],P,(x,0,1.86),(x,0,2.55),.045)
    for y in(-D,D): box(M['beam'],P,(0,y,1.9),(2*W+.3,.12,.12))
    for x in(-W/3,W/3): [rod(M['beam'],P,(x,-D,1.46),(x+s*.36,-D,1.86),.03) for s in(-1,1)]
    for i in range(20): box(M['old'],P,(-W+.1+i*(2*W-.2)/19,D-.02,.72),(.19,.05,1.44+rnd.uniform(-.04,.04)))
    gable(P,M,0,0,W+.22,D+.2,D+.26,1.84,2.66,'tile')
    pila(P,M,-1.36,-.3,8,1.2,4); pila(P,M,.02,.2,5,1.1,4); logs(P,M,1.36,-.4,4,1.25); [box(nueva(M),P,(.72+.06*i,-1.12,.72),(.05,.22,1.3),(0,-.14,0)) for i in range(4)]
    aserrin(P,0,-.95,.6,.32,.08); G=sub(P,(0,-D-.08,1.62),0); box(M['old'],G,(0,0,0),(.95,.04,.26),bevel=.01); pydata(M['steel'],G,[(-.36,-.03,-.03),(.36,-.03,-.03),(.36,-.03,.06),(-.36,-.03,.06)],[(0,1,2,3)])
SPR.update({'burro':(burro,.12,3.4,3.4,.5),'caballete':(caballete,-.25,5.6,4.4,.9),'tocones':(tocones,0,3,2.4,.1),'lena':(lena,H,4,3,.4),'tablones':(tablones,H-.6,6.4,4.4,.5),'carretada':(carretada,H+.1,6.8,4.6,.6),'aserradero':(aserradero,H,9,6,1),
'trozadora':(trozadora,0,2,1,.1),'hoja':(hoja,0,1,2,0)})
