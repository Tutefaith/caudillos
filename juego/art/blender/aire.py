# Reeds, flowers, birds and smoke: blender -b -P aire.py -- plantas aves humo
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np
PPU=60; K=41/math.hypot(38,41); rnd=random.Random(3)
def plain(name,c,rough=.8):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.2; return m
def shades(name,cols): return [plain(name+str(i),c) for i,c in enumerate(cols)]
def mesh(mat,vs,fs): me=bpy.data.meshes.new('m'); me.from_pydata(vs,[],fs); me.materials.append(mat); o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); return o
def blades(mats,n,where,tall,width,lean,curl=1.8):
    """Leaves rising from the ground, each a strip that narrows."""
    B={}
    for _ in range(n):
        x,y=where(); L=tall*rnd.uniform(.55,1); a=rnd.uniform(0,6.283); d=Vector((math.cos(a),math.sin(a),0))*L*lean*rnd.uniform(.2,1)+Vector((.08*L,.02*L,0)); t=Vector((-math.sin(a),math.cos(a),0)).lerp(Vector((1,0,0)),.5).normalized()*width; vs,fs=B.setdefault(rnd.randrange(len(mats)),([],[])); k=len(vs)
        for u in (0,.3,.6,.85,1): p=Vector((x,y,0))+d*u**curl+Vector((0,0,L*u*(1.1-.18*u))); s=1-u*.88; vs+=[tuple(p-t*s),tuple(p+t*s)]
        fs+=[(k+j*2,k+j*2+1,k+j*2+3,k+j*2+2) for j in range(4)]
    for i,(vs,fs) in B.items(): mesh(mats[i],vs,fs)
def blob(rx,ry,cx=0,cy=0):
    def f():
        a,r=rnd.uniform(0,6.283),rnd.random()**.5; return cx+math.cos(a)*r*rx,cy+math.sin(a)*r*ry
    return f
def ball(mat,p,r,stretch=(1,1,1),sub=1): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=p); o=bpy.context.object; o.scale=stretch; o.data.materials.append(mat); return o
REED=[(.1,.17,.045),(.16,.23,.06),(.22,.27,.08),(.34,.31,.12)]; STRAW=[(.42,.33,.15),(.52,.42,.21),(.33,.27,.11),(.24,.24,.08)]; GREEN=[(.08,.15,.03),(.12,.2,.04),(.17,.23,.05)]
def junco(n,rx,ry,tall,heads):
    w=blob(rx,ry); blades(shades('r',REED),n,w,tall,.011,.22); blades(shades('s',STRAW[:2]),n//6,w,tall*.8,.01,.4); H=plain('h',(.13,.065,.03))
    for _ in range(heads): x,y=w(); z=tall*rnd.uniform(.72,1); ball(H,(x+.05,y,z),.024,(1,1,3.4)); mesh(H,[(x-.005,y,0),(x+.005,y,0),(x+.055,y,z),(x+.045,y,z)],[(0,1,2,3)])
def flores(col,n,rx,ry):
    w=blob(rx,ry); blades(shades('g',GREEN),n*7,w,.15,.009,.8); F=plain('f',col,.6); 
    for _ in range(n): x,y=w(); ball(F,(x,y,rnd.uniform(.09,.19)),rnd.uniform(.016,.027),(1,1,.6))
def paja(n,tall): w=blob(.24,.2); blades(shades('p',STRAW),n,w,tall,.009,.75,1.6); blades(shades('g',REED[:3]),n//3,w,tall*.6,.009,.7)
PLANTS={'junco1':(lambda:junco(150,.5,.26,1.25,7),3.4,2.6,.4),'junco2':(lambda:junco(95,.34,.2,1.0,4),2.8,2.2,.3),'junco3':(lambda:junco(210,.8,.3,.95,9),3.8,2.4,.3),
'flor1':(lambda:flores((.82,.6,.05),34,.55,.4),2,1.5,.05),'flor2':(lambda:flores((.5,.2,.55),30,.5,.36),2,1.5,.05),'flor3':(lambda:flores((.85,.82,.74),36,.6,.4),2,1.5,.05),
'paja1':(lambda:paja(300,.8),2.6,2,.2),'paja2':(lambda:paja(230,.62),2.4,1.8,.2)}
def save(name,ax,ay): json.dump([ax,ay],open(f'{OUT}/aire/{name}.json','w'))
def plantas():
    for name,(f,w,h,z) in PLANTS.items():
        reset(64); bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=2; bpy.context.scene.view_settings.exposure=.45; catcher(40); f(); px,py=round(w*PPU),round(h*PPU); camera(0,0,z,px/PPU,px,py); render(f'{OUT}/aire/{name}.png'); save(name,px/2,py/2+z*PPU*K)
def aves():
    """Southern lapwings: six beats of the wings, four headings."""
    for d,turn in enumerate((0,.5,-.5,math.pi)):
        for i in range(6):
            reset(48); s=bpy.context.scene; s.render.threads_mode='FIXED'; s.render.threads=2; s.view_settings.exposure=.3; back,white,dark=plain('b',(.33,.28,.22)),plain('w',(.8,.78,.74)),plain('d',(.035,.032,.035)); P=bpy.data.objects.new('p',None); s.collection.objects.link(P); parts=[]
            parts.append(ball(back,(0,0,0),.075,(2.1,.8,.75),2)); parts.append(ball(dark,(.17,0,.015),.045,(1.2,.9,.9),2)); parts.append(mesh(white,[(-.12,.035,0),(-.12,-.035,0),(-.2,-.05,0),(-.2,.05,0)],[(0,1,2,3)])); parts.append(mesh(dark,[(-.2,.05,0),(-.2,-.05,0),(-.27,-.045,0),(-.27,.045,0)],[(0,1,2,3)]))
            a=.75*math.cos(i/6*6.283); b=a*.4-.45*math.sin(i/6*6.283)
            for q in (-1,1):
                inner=lambda x,r:(x,q*(.04+r*math.cos(a)),.02+r*math.sin(a)); e=.2; outer=lambda x,r:(x-r*.35,q*(.04+e*math.cos(a)+r*math.cos(b)),.02+e*math.sin(a)+r*math.sin(b))
                parts.append(mesh(back,[inner(.09,0),inner(.11,e),inner(.02,e),inner(-.02,0)],[(0,1,2,3)])); parts.append(mesh(white,[inner(-.02,0),inner(.02,e),inner(-.05,e),inner(-.09,0)],[(0,1,2,3)])); parts.append(mesh(dark,[outer(.11,0),outer(.1,.16),outer(.02,.25),outer(-.06,.12),outer(-.06,0)],[(0,1,2,3,4)]))
            for o in parts: o.parent=P
            P.rotation_euler=(0,0,turn); camera(0,0,0,1.1,66,54); render(f'{OUT}/aire/ave{d}_{i}.png'); save(f'ave{d}_{i}',33,27)
def humo():
    """Smoke lit from the left: a small cloud of noise, marched twice."""
    N=128; D=48; g=np.random.default_rng(8)
    def value(n):
        L=g.random((n,n,n)); x=np.linspace(0,n-1.001,N); z=np.linspace(0,n-1.001,D)
        def ax(t): i=t.astype(int); f=t-i; return i,f*f*(3-2*f)
        (i,u),(j,v),(k,w)=ax(x),ax(x),ax(z); A=lambda a,b,c:L[np.ix_(j+a,i+b,k+c)]; U,V,W=u[None,:,None],v[:,None,None],w[None,None,:]
        return ((A(0,0,0)*(1-U)+A(0,1,0)*U)*(1-V)+(A(1,0,0)*(1-U)+A(1,1,0)*U)*V)*(1-W)+((A(0,0,1)*(1-U)+A(0,1,1)*U)*(1-V)+(A(1,0,1)*(1-U)+A(1,1,1)*U)*V)*W
    y,x,z=np.meshgrid(np.linspace(-1,1,N),np.linspace(-1,1,N),np.linspace(-1,1,D),indexing='ij')
    for q in range(6):
        n=value(5)*.5+value(9)*.27+value(18)*.15+value(34)*.08; r=np.sqrt(x*x+(y*1.08)**2+z*z); d=np.clip((1.02-r*1.04)*1.5+(n-.52)*3.1,0,1)*np.clip((1-r)*5,0,1); d*=.16
        # Light arrives from the upper left and dims on its way through.
        T=np.zeros_like(d); s=d.copy()
        for _ in range(26): s=np.roll(s,(1,2),(0,1)); s[0]=0; s[:,:2]=0; T+=s
        lit=np.exp(-T*.62); front=np.exp(-np.cumsum(d,2)+d); a=1-np.exp(-d.sum(2)); L=(lit*d*front).sum(2)/np.maximum((d*front).sum(2),1e-4)
        out=np.zeros((N,N,4),'f'); out[...,:3]=np.clip(L,0,1)[...,None]; out[...,3]=a; im=bpy.data.images.new(f'h{q}',N,N,alpha=True); im.colorspace_settings.name='Non-Color'; im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set(out[::-1].ravel()); im.filepath_raw=f'{OUT}/aire/humo{q}.png'; im.file_format='PNG'; im.save(); save(f'humo{q}',N/2,N/2)
os.makedirs(OUT+'/aire',exist_ok=True)
for what in sys.argv[sys.argv.index('--')+1:]: globals()[what](); print('##',what,flush=True)
