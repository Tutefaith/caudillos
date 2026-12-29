# The stakes of the palisade, standing and fallen, and the posts of its gates:
# blender -b -P zanja.py    Then tools/zanja.mjs puts them in the sheet of aire.py.
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from builds import bmats
import random
PPU=60; K=41/math.hypot(38,41); OUT=os.environ.get('SALIDA',OUT); os.makedirs(OUT+'/zanja',exist_ok=True)
def wood():
    # Ñandubay: hard and crooked, reddish inside, grey where the weather gets.
    return tex('corteza','bark_willow',1.3,(1.0,.84,.68),.9,sat=.7,val=1.5),tex('hachado','rough_wood',1.6,(1.0,.72,.48),.5,sat=.9,val=1.05),tex('cuero','brown_leather',3,(.8,.62,.45),.5)
def stake(bark,cut,P,r,tall,seed,base=0.0):
    """A trunk with its bark, crooked, and a point cut with four blows of an axe."""
    g=random.Random(seed); n=9; seg=9; vs=[]; fs=[]; lean=(g.uniform(-.035,.035),g.uniform(-.03,.03)); knot=g.uniform(.3,.8)
    for i in range(n+1):
        u=i/n; w=r*(1.08-.14*u)*(1+.1*math.exp(-((u-knot)/.07)**2)); x=lean[0]*math.sin(u*3)+lean[0]*u; y=lean[1]*math.sin(u*2.4)
        for k in range(seg): a=k/seg*2*math.pi; q=w*(1+g.uniform(-.09,.09)); vs.append((x+q*math.cos(a),y+q*math.sin(a),base+u*tall*.9))
    for i in range(n):
        for k in range(seg): fs.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    fs.append(tuple(range(seg))[::-1]); me=bpy.data.meshes.new('t'); me.from_pydata(vs,[],fs); smooth(me); link(me,bark,P)
    top=[vs[n*seg+k] for k in range(seg)]; cx=sum(v[0] for v in top)/seg; cy=sum(v[1] for v in top)/seg; z=base+tall*.9
    tip=(cx+g.uniform(-.25,.25)*r,cy+g.uniform(-.25,.25)*r,base+tall*g.uniform(.985,1.02)); me=bpy.data.meshes.new('p'); me.from_pydata([(v[0],v[1],z-.004) for v in top]+[tip],[],[(k,(k+1)%seg,seg) for k in range(seg)]); link(me,cut,P)
def lash(hide,P,r,z):
    for d in(-.022,.022): lathe(hide,P,(0,0,z+d),[(r*1.02,-.02),(r*1.13,0),(r*1.02,.02)],seg=12,sub=1)
def shot(name,w,h,z,f,shade):
    MATS.clear(); reset(72); bpy.context.scene.view_settings.exposure=.2; m=wood(); P=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(P)
    if shade: catcher(30)
    f(m,P); px,py=round(w*PPU),round(h*PPU); camera(0,0,z,px/PPU,px,py); render(f'{OUT}/zanja/{name}.png'); json.dump([px/2,py/2+z*PPU*K],open(f'{OUT}/zanja/{name}.json','w')); print('##',name,flush=True)
for n,(r,tall) in enumerate(((.128,1.72),(.118,1.8),(.136,1.66),(.112,1.75))):
    # They carry no shade: the ground draws one for the whole row.
    def one(m,P): stake(m[0],m[1],P,r,tall,n+3); (n in(0,2)) and lash(m[2],P,r,1.22)
    shot(f'estaca{n+1}',.6,2.2,.85,one,False)
def lying(turns):
    def f(m,P):
        for k,(x,y,a,L) in enumerate(turns):
            Q=bpy.data.objects.new('q',None); bpy.context.scene.collection.objects.link(Q); Q.parent=P; stake(m[0],m[1],Q,.12,L,k+20); Q.rotation_euler=(math.pi/2-.05,0,a); Q.location=(x,y,.1+.05*k)
        g=random.Random(len(turns))
        # A stump, broken low, and splinters.
        S=bpy.data.objects.new('s',None); bpy.context.scene.collection.objects.link(S); S.parent=P; S.location=(-.12,.1,0); stake(m[0],m[1],S,.125,.34,40+len(turns))
        for _ in range(7): x,y=g.uniform(-.5,.5),g.uniform(-.35,.3); a=g.uniform(0,3); rod(m[1],P,(x,y,.02),(x+.14*math.cos(a),y+.14*math.sin(a),.04),.016,.004)
    return f
shot('caida1',2.6,1.9,.2,lying([(.55,-.1,1.9,1.5)]),True); shot('caida2',2.6,1.9,.2,lying([(-.3,.35,.5,1.45),(.5,.1,-2.2,1.2)]),True); shot('caida3',2.6,1.9,.2,lying([(.1,-.45,2.7,1.55)]),True)
def post(m,P): stake(m[0],m[1],P,.185,2.35,60); lash(m[2],P,.18,2.02); lash(m[2],P,.18,1.9)
shot('poste',2.4,2.9,1.0,post,True)
