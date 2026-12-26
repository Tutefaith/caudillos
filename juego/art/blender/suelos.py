# Ground tiles seen from the camera of the game: blender -b -P suelos.py -- pasto seco tierra roca
# One period of an endless field, so every blade that leaves by one side comes back by the other.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import numpy as np
FLAT=38/math.hypot(38,41); PX=6.0; PY=PX/FLAT; EDGE=.7 # world units covered by a tile, and how much is repeated around it
rnd=random.Random(11); R=np.random.default_rng(5)
def paint(name,cols,rough=.85,leaf=0):
    """Each blade takes a colour of the list, darker by its root."""
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    a=n.new('ShaderNodeVertexColor'); a.layer_name='c'; o=n.new('ShaderNodeObjectInfo'); h=n.new('ShaderNodeHueSaturation')
    q=n.new('ShaderNodeMapRange'); q.inputs['To Min'].default_value=.72; q.inputs['To Max'].default_value=1.25; l.new(o.outputs['Random'],q.inputs['Value']); l.new(q.outputs[0],h.inputs['Value'])
    l.new(a.outputs['Color'],h.inputs['Color']); l.new(h.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=.2
    b.inputs['Transmission Weight'].default_value=0; b.inputs['Subsurface Weight'].default_value=0
    return m
def tuft(mat,cols,n,tall,spread,width,lean):
    vs,fs,cs=[],[],[]
    for _ in range(n):
        a=rnd.uniform(0,2*math.pi); r=rnd.random()**.5*spread; L=tall*rnd.uniform(.45,1); d=Vector((math.cos(a),math.sin(a),0))*L*lean*rnd.uniform(.2,1)+Vector((.12*L,.03*L,0))
        o=Vector((r*math.cos(a+rnd.uniform(-1,1)),r*math.sin(a+rnd.uniform(-1,1)),-.01)); t=Vector((-math.sin(a),math.cos(a),0)).lerp(Vector((1,0,0)),.6).normalized()*width*rnd.uniform(.6,1.2); c=rnd.choice(cols); k=len(vs)
        for u in (0,.4,.75,1):
            p=o+d*u**1.8+Vector((0,0,L*u*(1.12-.2*u))); s=1-u*.9
            vs+=[p-t*s,p+t*s]; f=.35+.75*u; cs+=[[x*f for x in c]+[1]]*2
        fs+=[(k+j*2,k+j*2+1,k+j*2+3,k+j*2+2) for j in range(3)]
    me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],fs); me.materials.append(mat); v=me.color_attributes.new('c','FLOAT_COLOR','POINT')
    v.data.foreach_set('color',np.array(cs,'f').ravel()); return me
def sow(meshes,count,size,where=lambda x,y:1):
    """Scatters over one period and repeats whatever is close to a border."""
    C=bpy.context.scene.collection.objects
    for _ in range(count):
        x,y=rnd.uniform(0,PX),rnd.uniform(0,PY)
        if rnd.random()>where(x,y): continue
        m=rnd.choice(meshes); s=rnd.uniform(*size); a=rnd.uniform(-.5,.5)
        for i in (-1,0,1):
            for j in (-1,0,1):
                u,v=x+i*PX,y+j*PY
                if -EDGE<u<PX+EDGE and -EDGE<v<PY+EDGE:
                    o=bpy.data.objects.new('i',m); o.location=(u-PX/2,v-PY/2,0); o.scale=(s,s,s*rnd.uniform(.9,1.1) if not(i or j) else s); o.rotation_euler=(0,0,a); C.link(o)
def waves(n,low,high):
    """Smooth noise that repeats with the tile."""
    k=[(R.integers(-high,high+1),R.integers(-high,high+1)) for _ in range(n*4)]; k=[(a,b) for a,b in k if low<=math.hypot(a,b)<=high][:n]; p=R.uniform(0,6.283,len(k)); w=[1/math.hypot(a,b) for a,b in k]; T=sum(w)*.35
    return lambda x,y: sum(q*np.sin(2*np.pi*(a*x/PX+b*y/PY)+f) for (a,b),f,q in zip(k,p,w))/T
def photo(folder,reps,tint,mean,bump,other=None):
    """Photographs of the ground, repeated a whole number of times."""
    m=bpy.data.materials.new(folder); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=.95; b.inputs['Specular IOR Level'].default_value=.1
    c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(reps[0]/PX,reps[1]/PY,1); l.new(c.outputs['Object'],mp.inputs['Vector'])
    def img(f,k,cs):
        i=n.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f'{PH}/tex/{f}/{k}.jpg'); i.image.colorspace_settings.name=cs; l.new(mp.outputs[0],i.inputs[0]); return i
    def mul(a,k):
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; l.new(a,x.inputs[6]); x.inputs[7].default_value=(*k,1); return x.outputs[2]
    col=mul(img(folder,'Diffuse','sRGB').outputs[0],tint)
    if other:
        x=n.new('ShaderNodeMix'); x.data_type='RGBA'; a=n.new('ShaderNodeVertexColor'); a.layer_name='c'; l.new(a.outputs[0],x.inputs['Factor']); l.new(col,x.inputs[6]); l.new(mul(img(other[0],'Diffuse','sRGB').outputs[0],other[1]),x.inputs[7]); col=x.outputs[2]
    l.new(col,b.inputs['Base Color']); u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump; u.inputs['Distance'].default_value=.05; l.new(img(folder,'Displacement','Non-Color').outputs[0],u.inputs['Height']); l.new(u.outputs[0],b.inputs['Normal']); return m
def floor(mat,height,mask=None,step=.014):
    nx,ny=round((PX+2*EDGE)/step),round((PY+2*EDGE)/step); X,Y=np.meshgrid(np.linspace(-EDGE,PX+EDGE,nx),np.linspace(-EDGE,PY+EDGE,ny)); Z=height(X,Y)
    v=np.stack([X-PX/2,Y-PY/2,Z],-1).reshape(-1,3); i=np.arange(nx*ny).reshape(ny,nx); f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    me=bpy.data.meshes.new('floor'); me.from_pydata(v.tolist(),[],f.tolist()); me.materials.append(mat); me.shade_smooth()
    if mask is not None: q=np.clip(mask(X,Y),0,1).ravel(); a=me.color_attributes.new('c','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.stack([q,q,q,np.ones_like(q)],-1).astype('f').ravel())
    bpy.context.scene.collection.objects.link(bpy.data.objects.new('floor',me))
def pebbles(mats,count,size):
    ms=[]
    for m in mats:
        for k in range(3):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; me=o.data; bpy.data.objects.remove(o)
            for p in me.vertices: p.co=Vector((p.co.x*(1+.3*math.sin(p.co.y*3+k)),p.co.y*(.8+.2*math.sin(p.co.z*4+k*2)),p.co.z*.55))
            me.materials.append(m); ms.append(me)
    sow(ms,count,size,lambda x,y:1)
def plain(name,c):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.95; return m
def prints(count):
    """Hooves, bare feet and boots, pressed into the dust in every direction."""
    P=[]
    for _ in range(count//4):
        x,y,a=R.uniform(0,PX),R.uniform(0,PY),R.normal(0,.9)+(R.random()<.5)*np.pi; hoof=R.random()<.62; step=.42 if hoof else .36
        for k in range(4): P.append((x+math.sin(a)*step*k+math.cos(a)*(.07 if k%2 else -.07),y+math.cos(a)*step*k-math.sin(a)*(.07 if k%2 else -.07),a+R.normal(0,.12),hoof,R.uniform(.5,1)))
    def f(X,Y):
        Z=np.zeros_like(X)
        for x,y,a,hoof,deep in P:
            dx=(X-x+PX/2)%PX-PX/2; dy=(Y-y+PY/2)%PY-PY/2; near=(abs(dx)<.2)&(abs(dy)<.2); u=dx[near]*math.cos(a)-dy[near]*math.sin(a); v=dx[near]*math.sin(a)+dy[near]*math.cos(a)
            if hoof: r=np.hypot(u,v*.92); ring=np.exp(-((r-.062)/.02)**2)*(v>-.045); z=-.024*ring-.007*(r<.055)+.009*np.exp(-((r-.1)/.022)**2)
            else: w=.036*(1-.25*np.sin(v*22)); d=np.hypot(u/w,v/.115); z=-.016*np.clip(1.25-d,0,.35)/.35+.007*np.exp(-((d-1.25)/.18)**2)
            Z[near]+=z*deep
        return Z
    return f
def scene(what):
    s=reset(int(os.environ.get('SAMPLES',96)),4.2,.95,False); s.cycles.max_bounces=4; s.view_settings.exposure=.25; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('HILOS',3))
    camera(0,0,0,PX,1024,1024)
    if what in('pasto','seco'):
        n=waves(14,1,4); green=what=='pasto'
        floor(photo('brown_mud_dry',(2,2),(.5,.46,.36),0,.6),lambda x,y:.02*n(x,y))
        A=[(.105,.15,.03),(.15,.19,.045),(.2,.225,.065),(.09,.125,.03),(.25,.24,.09)]; B=[(.42,.33,.16),(.52,.42,.23),(.34,.26,.12),(.28,.25,.1),(.6,.5,.3)]
        a,b=paint('a',A),paint('b',B); g=[tuft(a,A,46,.17,.1,.0065,.75) for _ in range(7)]; d=[tuft(b,B,44,.21,.1,.0055,.9) for _ in range(7)]; short=[tuft(a if green else b,A if green else B,30,.08,.12,.006,1.3) for _ in range(5)]
        if green: sow(short,3000,(.8,1.3)); sow(g,3300,(.6,1.15),lambda x,y:.72+.28*n(x,y)); sow(d,520,(.55,.95),lambda x,y:.5-.5*n(x,y))
        else: sow(short,2500,(.8,1.4)); sow(d,3000,(.55,1.15),lambda x,y:.7+.35*n(x,y)); sow(g,620,(.5,.95),lambda x,y:.45-.5*n(x,y))
    elif what=='tierra':
        n,q,f=waves(16,1,5),waves(40,8,26),prints(360)
        floor(photo('dirt_floor',(2,2),(.92,.86,.8),0,.35,('brown_mud_dry',(1.25,1.1,.95))),lambda x,y:.028*n(x,y)+.006*q(x,y)+1.8*f(x,y),lambda x,y:.3+.34*n(x,y)+.35*q(x,y),.011)
        pebbles([plain('p1',(.36,.27,.18)),plain('p2',(.24,.17,.11)),plain('p3',(.45,.37,.27))],620,(.008,.026)); c=[(.42,.33,.16),(.52,.42,.23)]; sow([tuft(paint('b',c),c,5,.05,.03,.005,1.6) for _ in range(5)],420,(.6,1.2))
    else:
        n,q=waves(16,1,5),waves(40,6,20); floor(photo('rock_face_03',(1,2),(.95,.9,.84),0,1),lambda x,y:.09*n(x,y)+.03*q(x,y)); pebbles([plain('p1',(.3,.25,.2)),plain('p2',(.4,.34,.28))],420,(.012,.05))
        A=[(.2,.21,.07),(.36,.3,.14)]; sow([tuft(paint('a',A),A,26,.12,.06,.006,.9) for _ in range(5)],160,(.6,1.2),lambda x,y:.4-.6*n(x,y))
os.makedirs(OUT+'/suelo',exist_ok=True)
for what in sys.argv[sys.argv.index('--')+1:]: scene(what); render(f'{OUT}/suelo/{what}.png'); print('##',what,flush=True)
