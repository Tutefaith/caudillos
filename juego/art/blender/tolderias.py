# Homes of the indigenous nations, one builder per way of building. What they are drawn from is in docs/pueblos.md.
# Icons:         blender -b -P work/tolderias.py -- i toldos rukas …
# Illustrations: blender -b -P work/tolderias.py -- e toldos rukas …
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0])
from builds import *
from units import pose, horse, head, torso, arm, poncho, ik, lerp
from mathutils import noise as nz
def tmats():
    M=bmats()
    M['hide']=island('hide',[(.17,.085,.04),(.31,.2,.12),(.42,.32,.21),(.12,.065,.035),(.36,.23,.13),(.24,.14,.075)],.9,.5)
    M['pasto']=island('pastoseco',[(.17,.13,.06),(.33,.26,.13),(.42,.34,.18),(.24,.19,.095),(.29,.25,.11)],.9)
    M['junco']=island('junco',[(.13,.11,.055),(.25,.2,.1),(.33,.26,.14),(.19,.15,.08)],.9)
    M['palma']=island('palma',[(.10,.12,.045),(.19,.19,.075),(.30,.25,.11),(.15,.15,.06)],.85)
    M['ash']=mat('ash',(.12,.115,.11),1,noise=.6); M['char']=mat('char2',(.02,.016,.014),.95,noise=.4); M['ember']=mat('ember',(.9,.25,.04),.9,emit=6)
    M['blanket']=mat('blanket',(.3,.07,.05),.95,noise=.3); return M
def at(P,x,y,r=0,s=1):
    e=bpy.data.objects.new('at',None); bpy.context.scene.collection.objects.link(e); e.parent=P; e.location=(x,y,0); e.rotation_euler=(0,0,r); e.scale=(s,)*3; return e
def fire(P,M,x,y,s=1):
    e=at(P,x,y,0,s); lathe(M['ash'],e,(0,0,0),[(.34,0),(.26,.03),(.002,.05)],seg=18,sub=0)
    for i in range(6): a=i*1.05; rod(M['char'],e,(cos(a)*.3,sin(a)*.3,.03),(cos(a+.3)*.03,sin(a+.3)*.03,.13),.026,.02)
    for i in range(5): a=i*1.3; body(M['ember'],e,[((cos(a)*.06,sin(a)*.06,.06),(.035,.035,.03),(0,0,a))],.012,1)
def thatch(P,M,m,pts,L=(.18,.36),n=5000,w=.007,out=.03):
    """Loose stems over a surface: pts(u,v) gives a point, u around and v from the ground (0) to the top (1)."""
    vs=[];fs=[]; e=.004
    for i in range(n):
        u,v=rnd.random(),rnd.random(); p=pts(u,v); d=(pts(u,max(0,v-.02))-p); d=d.normalized() if d.length>1e-6 else V(0,0,-1); t=(pts(min(1,u+e),v)-pts(max(0,u-e),v)); t=t.normalized() if t.length>1e-6 else V(1,0,0); nn=t.cross(d); nn=nn if nn.dot(V(p.x,p.y,.4))>0 else -nn
        l=rnd.uniform(*L); d=(d+t*rnd.uniform(-.2,.2)+nn*rnd.uniform(0,.16)).normalized(); p=p+nn*rnd.random()*out; q=p+d*l
        if q.z<0: q.z=.004*rnd.random()
        k=len(vs); vs+=[tuple(p-t*w),tuple(p+t*w),tuple(q+t*w*.4),tuple(q-t*w*.4)]; fs.append((k,k+1,k+2,k+3))
    pydata(M[m],P,vs,fs)
def sheet(P,m,pts,nu=40,nv=14):
    rows=[[pts(i/nu,j/nv) for i in range(nu+1)] for j in range(nv+1)]; vs=[tuple(p) for r in rows for p in r]; k=nu+1; return pydata(m,P,vs,[(j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i) for j in range(nv) for i in range(nu)],True)
# ---- the plains and Patagonia: hides sewn together over rows of forked posts, open to the front
def toldo(P,M,w=1.35,d=1.25):
    prof=[(-d,.98),(-d*.35,1.2),(d*.35,.86),(d,.1)]  # y, height of each row of posts
    def H(y): 
        for (a,h),(b,g) in zip(prof,prof[1:]):
            if y<=b: return h+(g-h)*(y-a)/(b-a)
        return prof[-1][1]
    cols=5; X=[-w+2*w*i/(cols-1) for i in range(cols)]
    for j,(y,h) in enumerate(prof[:3]):
        for x in X:
            lean=rnd.uniform(-.04,.04); rod(M['beam'],P,(x+lean,y,0),(x,y,h-.02),.034,.026); rod(M['beam'],P,(x,y,h-.05),(x-.05,y,h+.06),.018,.014); rod(M['beam'],P,(x,y,h-.05),(x+.05,y,h+.06),.018,.014)
        rod(M['beam'],P,(-w-.1,y,h),(w+.1,y,h+rnd.uniform(-.03,.03)),.026,.022)
    sag=lambda x,y: .055*abs(sin((x+w)/(2*w)*pi*(cols-1)))*(.4+.6*abs(sin((y+d)*2.2)))+.03*nz.noise((x*2,y*2,.3))
    # every hide is its own piece, sewn to the next one with an overlap
    nx,ny=5,3
    for i in range(nx):
        for j in range(ny):
            x0,x1=-w-.12+(2*w+.24)*i/nx,-w-.12+(2*w+.24)*(i+1)/nx; y0,y1=-d-.1+(2*d+.12)*j/ny,-d-.1+(2*d+.12)*(j+1)/ny; ox=.05; a,b=rnd.uniform(-.04,.04),rnd.uniform(-.04,.04); lift=.012*((i+j)%2)+.006*j
            rows=[[V(x:=x0-ox+(x1-x0+2*ox)*u+a*v,y:=y0-ox+(y1-y0+2*ox)*v+b*u,H(y)+.045-sag(x,y)+lift-(.1*(1-v) if j==0 and v<.12 else 0)) for u in [k/7 for k in range(8)]] for v in [k/7 for k in range(8)]]; surf(M['hide'],P,rows,close=False,thick=.012)
    for s in (-1,1):  # the sides hang to the ground
        n=3
        for j in range(n):
            y0,y1=-d*.75+(1.75*d)*j/n,-d*.75+1.75*d*(j+1)/n; rows=[[V(s*(w+.1+.16*(1-q)+.03*sin(y*9)),y,max(.0,(H(y)+.02)*q)) for y in [y0-.04+(y1-y0+.08)*k/6 for k in range(7)]] for q in (1,.7,.35,0)]; surf(M['hide'],P,rows,close=False,thick=.012)
    for x in (-w*.45,w*.5): rows=[[V(x+.3*(u-.5),d*.1+.04*sin(u*8),H(d*.1)*(1-v)*.95+.02) for u in (0,.25,.5,.75,1)] for v in (0,.5,1)]; surf(M['blanket'] if x>0 else M['hide'],P,rows,close=False,thick=.01)
    for i in range(3): body(M['fleece'],P,[((-w*.5+i*w*.5,-d*.2,.05),(.3,.42,.05),(0,0,rnd.uniform(-.3,.3)))],.04,2)
def lances(P,M,x,y,n=3,h=2.1):
    for i in range(n):
        a=V(x+i*.13,y+rnd.uniform(-.05,.05),0); b=a+V(rnd.uniform(-.1,.1),rnd.uniform(-.06,.06),h*rnd.uniform(.94,1.06)); rod(M['cane'],P,a,b,.017,.012); t=(b-a).normalized(); rod(M['steel'],P,b,b+t*.16,.02,.003,6)
def toldos(P,M):
    toldo(at(P,-.75,.35,.12),M); toldo(at(P,1.75,1.35,-.32,.86),M); fire(P,M,-.55,-1.45); lances(P,M,1.05,-.75)
    rail(P,M,(-2.5,-.2,0),(-2.7,1.8,0),3,.5)
# ---- the Chaco: bent boughs covered with grass, low, each with its own door
def choza(P,M,r=.82,h=1.05,long=1.0):
    def pts(u,v,k=1):
        a=2*pi*u; q=v*pi/2; w=cos(q)**.72; return V(cos(a)*r*long*w*k,sin(a)*r*w*k,h*sin(q)*k)
    sheet(P,M['thatchbed'],lambda u,v:pts(u,v,.97)); thatch(P,M,'pasto',pts,(.22,.46),6500,.008,.05)
    for i in range(3): z=(.3,.58,.82)[i]; q=math.asin(z/h); ring_=[pts(j/26,q/(pi/2),1.035) for j in range(27)]; [rod(M['cane'],P,a,b,.012) for a,b in zip(ring_,ring_[1:])]
    o=archtool(P,0,-r*.97,0,.19,.36,.22); o.data.materials.append(M['void'])
    pt=[V(.21*cos(a),-r*1.03-.02,.36+.21*sin(a)) for a in [pi*i/8 for i in range(9)]]; pt=[V(.21,-r*1.05,0)]+pt+[V(-.21,-r*1.05,0)]; [rod(M['beam'],P,a,b,.022) for a,b in zip(pt,pt[1:])]
def chozas(P,M):
    choza(at(P,-1.15,.2,.2),M,.86,1.08,1.25); choza(at(P,1.15,.55,-.25,.95),M); choza(at(P,.05,2.0,0,.92),M,.8,1.0,1.2); fire(P,M,.05,-1.0)
    for x,y in ((1.75,-.75),(2.02,-.6)): lathe(M['clay'],P,(x,y,0),[(.05,0),(.13,.09),(.14,.17),(.07,.26),(.09,.3)],seg=16)
    a,b=V(-2.35,-.7,0),V(-1.55,-1.0,0)  # a net of plant fibre drying
    for p in (a,b): rod(M['beam'],P,p,p+V(0,0,.85),.028,.022)
    for i in range(9): u=i/8; rod(M['rope'],P,a.lerp(b,u)+V(0,0,.82-.06*sin(pi*u)),a.lerp(b,min(1,max(0,u+.06*(-1)**i)))+V(0,0,.22),.006)
    for j in range(5): z=.78-.13*j; rod(M['rope'],P,a+V(0,0,z),b+V(0,0,z-.02),.005)
# ---- the Guaraní of the foot of the Andes: long thatched houses with walls of cane and clay, among maize
def oga_(P,M,w=1.25,d=.66):
    box(M['adobe'],P,(0,0,.38),(2*w,2*d,.76),bevel=.05); prism(M['adobe'],P,-w+.03,w-.03,[(-d,.74),(d,.74),(0,1.36)]); gable(P,M,0,0,w+.24,d+.34,d+.34,.56,1.44,'thatch')
    door(P,M,.1,-d-.012,0,.36,.6,'old')
    for x in (-w-.1,-.45,.65,w+.1): rod(M['beam'],P,(x,-d-.28,0),(x,-d-.28,.62),.032,.026)
def maiz(P,M,x,y,nx=6,ny=3):
    G=island('maiz',[(.09,.13,.03),(.17,.21,.06),(.28,.26,.09)],.8); vs=[];fs=[]
    for i in range(nx):
        for j in range(ny):
            c=V(x+i*.24+rnd.uniform(-.04,.04),y+j*.3+rnd.uniform(-.04,.04),0); h=rnd.uniform(.72,.98); rod(G,P,c,c+V(rnd.uniform(-.04,.04),0,h),.014,.007,6)
            for q in range(7):
                a=q*2.6+rnd.random(); z=h*(.2+.1*q); l=rnd.uniform(.22,.34); d=V(cos(a),sin(a),0); t=V(-sin(a),cos(a),0)*.022; k=len(vs)
                for u in (0,.4,.75,1): p=c+V(0,0,z)+d*l*u+V(0,0,l*(.9*u-1.1*u*u)); vs+=[tuple(p-t*(1-u*.9)),tuple(p+t*(1-u*.9))]
                fs+=[(k+s*2,k+s*2+1,k+s*2+3,k+s*2+2) for s in range(3)]
    pydata(G,P,vs,fs)
def ogas(P,M):
    oga_(at(P,-.35,.25,.1),M); oga_(at(P,1.5,2.0,-.5,.9),M); maiz(P,M,-2.65,-1.2,6,3); maiz(P,M,-2.75,1.3,4,3)
    for x,y,s in ((1.35,-.85,1.5),(1.85,-.65,1.05),(.95,-1.1,.8)): e=at(P,x,y,0,s); lathe(M['clay'],e,(0,0,0),[(.07,0),(.19,.12),(.2,.24),(.1,.35),(.13,.42)],seg=20)
# ---- the Mapuche: the ruka, oval, thatched down to the ground, smoke leaving at both ends of the ridge
def ruka(P,M,L=1.45,W=1.05,h=1.42):
    def pts(u,v,k=1):
        a=2*pi*u; q=1-v; rr=q**.8; rx=.52+(L-.52)*rr; ry=.05+(W-.05)*rr; z=h*v**.92*(1-.0*abs(cos(a))); return V(rx*cos(a)*k,ry*sin(a)*k,z)
    sheet(P,M['thatchbed'],lambda u,v:pts(u,v,.97)); thatch(P,M,'junco',pts,(.26,.5),9000,.007,.05)
    body(mat('lomo',(.2,.15,.08),.95,noise=.5,scale=22,bump=1),P,[[(V(-.56,0,h+.02),.075),(V(0,0,h+.05),.085),(V(.56,0,h+.02),.075)]],.03,2)
    for z in (.42,.82): v=(z/h)**(1/.92); r=[pts(j/34,v,1.03) for j in range(35)]; [rod(M['cane'],P,a,b,.012) for a,b in zip(r,r[1:])]
    o=archtool(P,-.15,-W*.93,0,.24,.5,.26); o.data.materials.append(M['void'])
    for x in (-.42,.12): rod(M['beam'],P,(x,-W-.06,0),(x,-W+.1,.82),.04,.034)
    rod(M['beam'],P,(-.5,-W+.08,.8),(.2,-W+.08,.8),.034)
def telar(P,M,x,y,r=0):
    """An upright loom with a poncho half woven."""
    e=at(P,x,y,r); [rod(M['beam'],e,(s*.36,0,0),(s*.36,.12,1.05),.026,.022) for s in (-1,1)]; [rod(M['beam'],e,(-.44,.12*z/1.05,z),(.44,.12*z/1.05,z),.02) for z in (.16,.95)]
    for i in range(24): u=-.3+i*.026; rod(M['cal2'],e,(u,.018,.16),(u,.108,.95),.003,None,4)
    for i in range(9): z0=.17+i*.045; surf([M['blanket'],M['cal2'],M['trouser']][i%3] if i%4 else M['char'],e,[[V(u,.114*z/1.0-.006,z) for u in (-.3,0,.3)] for z in (z0,z0+.046)],close=False,thick=.012)
def rukas(P,M):
    ruka(at(P,-.55,.45,.15),M); ruka(at(P,1.75,2.0,-.4,.82),M); telar(P,M,1.35,-.75,-.25); fire(P,M,.35,-1.5,.8); rail(P,M,(-2.6,-.9,0),(-2.75,1.3,0),3,.45)
# ---- the southern plateau: gabled huts of boughs and palm, roof to the ground, among araucarias
def techo(P,M,w=1.15,d=.82,h=1.25):
    for s in (-1,1):
        def pts(u,v,k=1,s=s): return V((-w+2*w*u),s*d*(1-v)**.88*k,h*v*k)
        sheet(P,M['thatchbed'],lambda u,v:pts(u,v,.96),12,8); thatch(P,M,'palma',pts,(.3,.55),3600,.012,.05)
    for x in (-w,w): pydata(M['void'],P,[(x*.93,-d*.9,0),(x*.93,d*.9,0),(x*.93,0,h*.93)],[(0,1,2)]); [rod(M['beam'],P,(x*1.02,s*(d+.05),0),(x*1.02,-s*.1,h+.14),.034,.026) for s in (-1,1)]
    rod(M['beam'],P,(-w-.14,0,h+.03),(w+.14,0,h+.03),.036,.03)
    for i in range(5): x=-w+.2+i*(2*w-.4)/4; [rod(M['cane'],P,(x,s*.42,h*.72),(x+.02,-s*.1,h+.12),.014) for s in (-1,1)]
def araucaria(P,M,x,y,s=1):
    e=at(P,x,y,rnd.random()*6,s); rod(M['beam'],e,(0,0,0),(0,0,2.9),.12,.075,10); G=island('arauc',[(.03,.055,.025),(.055,.085,.035),(.085,.11,.05)],.85); vs=[];fs=[]
    for lay in range(5):
        z=2.05+lay*.2; R=1.25-.17*lay; n=9-lay
        for i in range(n):
            a=2*pi*i/n+lay*.5; d=V(cos(a),sin(a),0); p=lambda u:V(0,0,z)+d*R*u+V(0,0,-.12*sin(u*pi)+.3*u*u); [rod(M['beam'],e,p(q/4),p((q+1)/4),.024*(1-q/6)) for q in range(4)]
            for q in range(90):
                u=.45+.6*rnd.random(); c=p(min(u,1.02)); g=V(rnd.gauss(0,1),rnd.gauss(0,1),rnd.gauss(.5,.8)).normalized()*rnd.uniform(.08,.17); t=g.cross(d); t=(t.normalized() if t.length>1e-5 else V(0,0,1))*.012; k=len(vs); vs+=[tuple(c-t),tuple(c+t),tuple(c+g)]; fs.append((k,k+1,k+2))
    pydata(G,e,vs,fs)
def techos(P,M):
    techo(at(P,-.7,.1,.55),M); techo(at(P,1.55,.9,-.5,.9),M); araucaria(P,M,.35,2.3,1.0); araucaria(P,M,-2.1,1.9,.82); fire(P,M,.75,-1.0,.85)
# ---- somebody on horseback with a long lance: poncho, loose hair and a headband
def lancero_(M,P,anim='idle',t=0):
    G,f,muz=horse(M,P,anim,t,False); M['pampa']=mat('pampa',(.075,.105,.19),.95,noise=.35); M['guarda']=mat('guarda',(.62,.55,.42),.95); M['skin2']=M.get('skin')
    pel=f(0,.04,.33); chest=pel+V(0,-.02,.27); neck=chest+V(0,-.02,.13); shR,shL=chest+V(-.155,0,.05),chest+V(.155,0,.05); L=[];B=[]
    for s in (-1,1): foot=f(s*.285,-.1,-.27); k,an=ik(pel+V(s*.08,0,-.02),foot,.33,.33,(s*.6,-1,.4)); L.append([(pel+V(s*.08,0,-.02),.095),(k,.085),(lerp(k,an,.4),.066)]); B+=[[(lerp(k,an,.3),.05),(an,.042)],[(an,.04),(an+V(s*.015,-.12,-.02),.03)]]
    body(M['blanket'],G,[(tuple(f(0,.03,.205)),(.2,.28,.05),(0,0,0))],.02,2); body(M['trouser'],G,L,.016,3); body(M['leather'],G,B,.014,3); torso(M['shirt'],G,pel,chest,neck)
    team=M['team']; M['team']=M['pampa']; poncho(M,G,neck,.46,.28,.22,.25); M['team']=team
    c=neck+V(0,-.012,.135); body(M['skin'],G,[(tuple(c),(.083,.1,.118),(0,0,0)),(tuple(c+V(0,-.1,-.012)),(.02,.03,.03),(0,0,0))],.01,4)
    body(M['mane'],G,[(tuple(c+V(0,.022,.03)),(.096,.1,.108),(0,0,0)),[(c+V(-.07,.05,0),.045),(c+V(-.08,.075,-.17),.035)],[(c+V(.07,.05,0),.045),(c+V(.08,.075,-.17),.035)],[(c+V(0,.08,0),.06),(c+V(0,.1,-.2),.05)]],.012,3)
    lathe(M['blanket'],G,c+V(0,.006,.045),[(.104,-.014),(.108,0),(.104,.014)],seg=24,squash=1.06,thick=.008,sub=0)
    arm(M,G,shL,f(.05,-.3,.36),'shirt',(1,.4,-.5)); h=arm(M,G,shR,shR+V(-.16,-.2,-.2),'shirt',(-1,.4,-.4)); d=V(-.09,-.12,1).normalized(); rod(M['cane'],G,h-d*.8,h+d*1.05,.019,.014); rod(M['steel'],G,h+d*1.05,h+d*1.25,.03,.003,6); rod(M['leather'],G,f(.05,-.3,.36),muz+V(.05,.03,0),.008)
def lanza(P,M): lancero_(M,P,'walk',.375); P.rotation_euler=(0,0,.75)
# builder, width of the icon, height and side it looks at, heading
STYLE={'toldos':(toldos,5.9,.62,.15,.12),'chozas':(chozas,5.0,.6,-.1,-.1),'ogas':(ogas,5.9,.75,.2,.1),'rukas':(rukas,5.6,.75,.1,.1),'techos':(techos,5.6,1.0,.1,0)}
def cam(w,z,el,px=176,py=None,x=0):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.type='ORTHO'; py=py or px; c.ortho_scale=w; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); d=Vector((0,-math.cos(el),math.sin(el))); o.location=Vector((x,0,z))+d*60; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); s.camera=o; s.render.resolution_x,s.render.resolution_y=px,py; s.render.resolution_percentage=100
def icon(n):
    s=reset(64,sun=3.6,sky=1.0); M=tmats(); catcher(60)
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.rotation_euler=Vector((-20,-26,26)).to_track_quat('Z','Y').to_euler()
    P=bpy.data.objects.new('r',None); s.collection.objects.link(P)
    if n=='lanza': M['coat']=mat('zaino',(.17,.075,.035),.6,noise=.3); lanza(P,M); bpy.data.objects['catcher'].hide_render=True; cam(2.45,1.28,.16,x=.05)
    else: f,w,z,x,r=STYLE[n]; f(P,M); P.rotation_euler=(0,0,r); s.view_settings.exposure=.3; cam(w,z,.52,x=x)
    render(f'{OUT}/i/{n}.png')
# Where they live: ground, grass, what grows around, light.
LAND={'toldos':('withered_grass',(.42,.35,.17),'seco',(1,.74,.46),(.80,.66,.50),[]),'chozas':('dry_ground_01',(.44,.33,.22),'seco',(1,.84,.62),(.80,.74,.62),[('searsia_burchellii',.5),('dead_tree_trunk_02',.5)]),
 'ogas':('leafy_grass',(.34,.33,.17),'pasto',(1,.86,.66),(.70,.76,.74),[('tree_small_02',1.2),('island_tree_01',.9)]),'rukas':('leafy_grass',(.28,.32,.16),'pasto',(1,.88,.72),(.68,.75,.78),[('island_tree_02',1.1),('tree_small_02',1.0)]),
 'techos':('leafy_grass',(.27,.29,.15),'pasto',(1,.9,.76),(.66,.73,.72),[])}
def scene(n,W=960,H=400,SP=40):
    """A wide view from eye level, for the card of a nation."""
    f,*_=STYLE[n]; ground,tint,grass,light,haze,trees=LAND[n]; s=reset(SP,sun=4.2,sky=1,transparent=False); s.view_settings.exposure=.12; M=tmats(); R=random.Random(5)
    for o in bpy.data.objects:
        if o.type=='LIGHT': o.data.color=light; o.data.angle=.03; o.rotation_euler=Vector((-14,-13,10)).to_track_quat('Z','Y').to_euler()
    nt=s.world.node_tree; tc=nt.nodes.new('ShaderNodeTexCoord'); se=nt.nodes.new('ShaderNodeSeparateXYZ'); ra=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'],se.inputs[0]); nt.links.new(se.outputs['Z'],ra.inputs[0]); e=ra.color_ramp.elements; e[0].color=(*haze,1); e[1].position=.42; e[1].color=(.26,.42,.66,1); nt.links.new(ra.outputs[0],nt.nodes['Background'].inputs[0])
    G=tex('campo',ground,.22,tint,.8,1); hz=lambda x,y:(.16*sin(x*.13+1)*cos(y*.09)+.08*sin(x*.4+y*.27))*min(1,max(0,(abs(y)+abs(x)-6)/14))+(max(0,y-55)*.035 if n in('rukas','techos','ogas') else 0)+(2.2*max(0,sin(x*.05+2))*max(0,min(1,(y-50)/40)) if n in('rukas','ogas','techos') else 0)
    N=80; vs=[];fs=[]
    for j in range(N+1):
        for i in range(N+1): x=(i/N-.5)*300; y=-14+(j/N)**2*260; vs.append((x,y,hz(x,y)))
    for j in range(N):
        for i in range(N): k=j*(N+1)+i; fs.append((k,k+1,k+N+2,k+N+1))
    pydata(G,None,vs,fs,True); src=[]
    for v in range(4):
        P=bpy.data.objects.new('t',None); s.collection.objects.link(P); tuft(P,M,grass,.8); c=bpy.data.collections.new('t'+str(v))
        for o in list(P.children): o.parent=None; s.collection.objects.unlink(o); c.objects.link(o)
        src.append(c)
    for i in range(3200):
        d=2+70*R.random()**1.6; a=R.uniform(-.75,.75); x,y=d*sin(a),-11+d*cos(a)
        if abs(x)<3.1 and -1.9<y<3.2 and R.random()<.93: continue
        o=bpy.data.objects.new('i',None); o.instance_type='COLLECTION'; o.instance_collection=R.choice(src); s.collection.objects.link(o); k=R.uniform(.35,.95); o.location=(x,y,hz(x,y)-.02); o.scale=(k,)*3; o.rotation_euler=(0,0,R.uniform(0,6))
    P=bpy.data.objects.new('r',None); s.collection.objects.link(P); f(P,M); P.location=(-.6,0,0)
    Q=bpy.data.objects.new('r2',None); s.collection.objects.link(Q); f(Q,M); Q.location=(8.5,13,hz(8.5,13)); Q.rotation_euler=(0,0,-.4)
    for i,(t,k) in enumerate(trees*3):
        x,y=[(-7.5,9),(9.5,7),(-13,20),(4,26),(17,24),(-4,30)][i]; props(None,t,(x,y,hz(x,y)-.05),k*R.uniform(.8,1.1),R.uniform(0,6),leafy(t) if t!='dead_tree_trunk_02' else None)
    if n=='techos': [araucaria(None,M,x,y,k) for x,y,k in ((-7,8,1.7),(7.5,9,1.5),(-11,16,1.9),(2.5,20,1.8),(14,22,2))]
    for x,y,r in ([(3.55,-.9,2.2),(4.7,.9,2.6)] if n=='toldos' else [(4.0,-.4,2.4)] if n=='rukas' else []): M['coat']=mat('zaino',(.17,.075,.035),.6,noise=.3) if y<0 else mat('bayo',(.42,.27,.13),.6,noise=.3); h=bpy.data.objects.new('h',None); s.collection.objects.link(h); horse(M,h,'pasta',0,False); h.location=(x,y,0); h.rotation_euler=(0,0,r)
    c=bpy.data.cameras.new('c'); c.lens=44; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); o.location=(-1.2,-10.2,2.5); o.rotation_euler=(Vector((.35,1.5,.95 if n!='techos' else 1.25))-o.location).to_track_quat('-Z','Y').to_euler(); s.camera=o
    s.view_layers[0].use_pass_mist=True; s.world.mist_settings.start=14; s.world.mist_settings.depth=320; s.world.mist_settings.falloff='LINEAR'; s.use_nodes=True; t=s.node_tree; t.nodes.clear(); rl=t.nodes.new('CompositorNodeRLayers'); mx=t.nodes.new('CompositorNodeMixRGB'); cv=t.nodes.new('CompositorNodeMath'); cv.operation='MULTIPLY'; cv.inputs[1].default_value=1.1
    al=t.nodes.new('CompositorNodeMath'); al.operation='LESS_THAN'; al.inputs[1].default_value=.995; am=t.nodes.new('CompositorNodeMath'); am.operation='MULTIPLY'; L=t.links.new
    L(rl.outputs['Mist'],al.inputs[0]); L(rl.outputs['Mist'],cv.inputs[0]); L(cv.outputs[0],am.inputs[0]); L(al.outputs[0],am.inputs[1]); L(am.outputs[0],mx.inputs[0]); L(rl.outputs['Image'],mx.inputs[1]); mx.inputs[2].default_value=(*[v*.75 for v in haze],1); co=t.nodes.new('CompositorNodeComposite'); L(mx.outputs[0],co.inputs[0])
    s.render.resolution_x,s.render.resolution_y=W,H; s.render.image_settings.color_mode='RGB'; render(f'{OUT}/e/{n}.png')
a=sys.argv[sys.argv.index('--')+1:]
for n in a[1:]: LOADED.clear(); MATS.clear(); rnd.seed(7); (icon if a[0]=='i' else scene)(n); print('##',n,flush=True)
