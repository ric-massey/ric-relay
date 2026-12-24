# Renders the cabinet. Units: 1 = 100 layout px at a 900px-tall window.
import bpy, math, sys, random
from mathutils import Vector
import os
S=os.environ['WORK'].rstrip('/')+'/'; DOWN={'down':.105,'half':.05}.get(sys.argv[1],0)   # how far the buttons are held in
a=sys.argv[1:]; mode=a[0]; W,H=2400,900; pct=float(a[1]); spp=int(a[2]); out=a[3]; sign='s1'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; D=20.0; REF=0.4          # camera distance; depth that is 1:1 with the layout
def P(x,y,d):                                   # layout px -> world, at depth d (toward the viewer)
    k=(D-d)/(D-REF); return Vector(((x-W/2)/100*k,-d,-(y-H/2)/100*k))
GAIN=[]   # (light pass, value node, strength)
def mat(n,col=(.1,.1,.1),rough=.5,metal=0,img=None,emit=0,bump=0,scale=60,wear=0,coat=0,blot=None,grp='lamp',coatr=.18,cbump=0,grime=.62):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=N.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat
    b.inputs['Coat Roughness'].default_value=coatr
    tc=N.new('ShaderNodeTexCoord'); csock=None
    if img:
        i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(img); i.extension='EXTEND'; L.new(tc.outputs['UV'],i.inputs[0]); csock=i.outputs[0]
    if wear or blot:
        # scuffs: stretched noise, thresholded, showing what is under the print
        mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,1.2); L.new(tc.outputs['Object'],mp.inputs[0])
        n1=N.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=2.6; n1.inputs['Detail'].default_value=12; n1.inputs['Roughness'].default_value=.74; L.new(mp.outputs[0],n1.inputs[0])
        r=N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.69-wear*.1; r.color_ramp.elements[1].position=.70-wear*.1; L.new(n1.outputs[0],r.inputs[0])
        mx=N.new('ShaderNodeMix'); mx.data_type='RGBA'; L.new(r.outputs[0],mx.inputs[0]); 
        if csock: L.new(csock,mx.inputs[6])
        else: mx.inputs[6].default_value=(*col,1)
        mx.inputs[7].default_value=(.09,.075,.06,1); csock=mx.outputs[2]
        # grime, darker and rougher in patches
        n2=N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=1.1; n2.inputs['Detail'].default_value=6; L.new(tc.outputs['Object'],n2.inputs[0])
        r2=N.new('ShaderNodeMapRange'); r2.inputs[1].default_value=.3; r2.inputs[2].default_value=.7; r2.inputs[3].default_value=grime; r2.inputs[4].default_value=1; L.new(n2.outputs[0],r2.inputs[0])
        mu=N.new('ShaderNodeMix'); mu.data_type='RGBA'; mu.blend_type='MULTIPLY'; mu.inputs[0].default_value=1; L.new(csock,mu.inputs[6]); L.new(r2.outputs[0],mu.inputs[7]); csock=mu.outputs[2]
        rr=N.new('ShaderNodeMapRange'); rr.inputs[1].default_value=.35; rr.inputs[2].default_value=.65; rr.inputs[3].default_value=rough+.2; rr.inputs[4].default_value=rough-.08; L.new(n1.outputs[0],rr.inputs[0]); L.new(rr.outputs[0],b.inputs['Roughness'])
    if csock and not emit: L.new(csock,b.inputs['Base Color'])
    if emit:
        gm=N.new('ShaderNodeGamma'); gm.inputs[1].default_value=1.7; L.new(csock,gm.inputs[0]); L.new(gm.outputs[0],b.inputs['Emission Color']); L.new(csock,b.inputs['Base Color'])
        # two tubes behind the plastic: hot along the middle, falling away, with a dim joint between them
        sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['UV'],sx.inputs[0])
        def M(op,x,y=None):
            q=N.new('ShaderNodeMath'); q.operation=op
            for k,v in enumerate((x,y)):
                if v is None: continue
                if hasattr(v,'node'): L.new(v,q.inputs[k])
                else: q.inputs[k].default_value=v
            return q.outputs[0]
        v=M('SUBTRACT',sx.outputs[1],.5); v=M('MULTIPLY',v,v); v=M('MULTIPLY',v,-3.1); v=M('ADD',v,1.0)
        u=M('SUBTRACT',sx.outputs[0],.5); u=M('ABSOLUTE',u); u=M('MULTIPLY',u,1.9); u=M('SUBTRACT',1.25,u); u=M('MAXIMUM',u,.32)
        vn=N.new('ShaderNodeValue'); GAIN.append((grp,vn,emit)); L.new(M('MULTIPLY',M('MULTIPLY',u,v),vn.outputs[0]),b.inputs['Emission Strength'])
    if bump:
        nb=N.new('ShaderNodeTexNoise' if bump<1 else 'ShaderNodeTexVoronoi'); nb.inputs['Scale'].default_value=scale; L.new(tc.outputs['Object'],nb.inputs[0])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump%1 or .3; bp.inputs['Distance'].default_value=.02; L.new(nb.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    if cbump: # the clear sheet over the print is never quite flat
        nb=N.new('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value=1.3; nb.inputs['Detail'].default_value=2; L.new(tc.outputs['Object'],nb.inputs[0])
        bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=cbump; bp.inputs['Distance'].default_value=.05; L.new(nb.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Coat Normal'])
    return m
def poly(n,vs,m,uv=((0,0),(1,0),(1,1),(0,1))):  # quad: bottom-left, bottom-right, top-right, top-left
    me=bpy.data.meshes.new(n); me.from_pydata(vs,[],[(0,1,2,3)]); u=me.uv_layers.new()
    for i,c in enumerate(uv): u.data[i].uv=c
    o=bpy.data.objects.new(n,me); sc.collection.objects.link(o); me.materials.append(m); return o
def box(n,lo,hi,m,bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.name=n
    o.location=[(p+q)/2 for p,q in zip(lo,hi)]; o.scale=[abs(q-p) for p,q in zip(lo,hi)]; bpy.ops.object.transform_apply(location=False,scale=True)
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
    return o
black=mat('black',(.012,.012,.013),.42,bump=.25,scale=40,wear=.15)
plastic=mat("plastic",(.03,.03,.034),.42,bump=.12,scale=90,wear=.22)
tmold=mat('tmold',(.85,.022,.16),.3,coat=.3)
silver=mat('silver',(.50,.51,.54),.36,bump=.3,scale=34,coat=.25)
steel=mat('steel',(.62,.6,.57),.26,1); chrome=mat('chrome',(.8,.8,.8),.12,1); alu=mat('alu',(.34,.33,.31),.42,1,bump=.06,scale=120)
trim=mat('trim',(.016,.016,.018),.32,coat=.4,coatr=.2)
dark=mat('dark',(.004,.004,.005),.6)
# the screen hole, in layout px
L_,R_,T_,B_=600+0,1800,152,774; rim=26
back=.0
# art panels either side of the monitor, set back at REF
# The sides are boards, not lit panels (Ric, 2026-12-23: "the sides shouldnt be iliminated. those are
# normally boards"): plywood in thin black paint, the games screen-printed straight onto it, matt all over.
def board(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; N=t.nodes; L=t.links; b=N.get('Principled BSDF')
    c=N.new('ShaderNodeTexImage'); c.image=bpy.data.images.load(S+f'art_b/board-{n}.png'); L.new(c.outputs[0],b.inputs['Base Color'])
    g=N.new('ShaderNodeTexImage'); g.image=bpy.data.images.load(S+'art_b/grain.png'); g.image.colorspace_settings.name='Non-Color'
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.35; bp.inputs['Distance'].default_value=.02; L.new(g.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    b.inputs['Roughness'].default_value=.74; b.inputs['Specular IOR Level'].default_value=.3
    return m
for n,x0,x1 in (('left',120,600),('right',1800,2280)):
    poly('board',[P(x0,790,REF-.03),P(x1,790,REF-.03),P(x1,150,REF-.03),P(x0,150,REF-.03)],board(n))
for x0,x1 in ((-400,120),(2280,2800)): poly('fill',[P(x0,790,REF),P(x1,790,REF),P(x1,150,REF),P(x0,150,REF)],black)
# bezel: moulded surround sloping back to the tube, with rounded corners
BOW=13
def rr(x0,y0,x1,y1,r,n=14,bow=0):
    pts=[]
    for cx,cy,s in ((x1-r,y0+r,-90),(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180)):
        for i in range(n+1):
            t=math.radians(s+90*i/n); pts.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    # fill the straight sides in too, so they can bow, then bow them: a tube's corners sit further in than
    # the middle of its sides. The bow is spread along the whole side, so the page can stretch the picture.
    q=[]
    for i,(x,y) in enumerate(pts):
        u,v=pts[(i+1)%len(pts)]; m=24 if (i+1)%(n+1)==0 else 1
        q+=[(x+(u-x)*k/m,y+(v-y)*k/m) for k in range(m)]
    X,Y=(x0+x1)/2,(y0+y1)/2
    return [(x-bow*((y-Y)/(y1-Y))**2*(x-X)/(x1-X),y-bow*((x-X)/(x1-X))**2*(y-Y)/(y1-Y)) for x,y in q]
# The tube sits two inches behind the plexiglass (Ric, 2026-12-23: "real ones are like a tv an inch or 2 behind
# plexiglass and you can tell"), so the surround is a box you look into: DEEP is how far back it goes, and SX, SY
# how much of its walls you see at the sides and at top and bottom, in layout px, which is what the camera would show.
DEEP=-2.0; SX,SY=66,42
def tr(e,r): return rr(L_+SX+e,T_+SY+e,R_-SX-e,B_-SY-e,r,bow=BOW)
rings=[(rr(L_-3,T_-3,R_+3,B_+3,3),REF-.02),(rr(L_-3,T_-3,R_+3,B_+3,3),REF+.05),(rr(L_,T_,R_,B_,3),REF+.08),(rr(L_+5,T_+5,R_-5,B_-5,4),REF+.08),(rr(L_+7,T_+7,R_-7,B_-7,5),REF+.05),(rr(L_+8,T_+8,R_-8,B_-8,6),REF-.06),
  (tr(-5,28),DEEP+.16),(tr(-2,30),DEEP+.05),(tr(0,32),DEEP-.06),(tr(3,34),DEEP-.3)]
vs=[];fs=[]
for pts,d in rings: vs+= [P(x,y,d) for x,y in pts]
n=len(rings[0][0])
for r in range(len(rings)-1):
    for i in range(n): fs.append((r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i))
me=bpy.data.meshes.new('bezel'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('bezel',me); sc.collection.objects.link(o); me.materials.append(plastic)
for f in me.polygons: f.use_smooth=True
# the plexiglass's own edge, all round the front: a thin pale line that catches the sign
ax=[rr(L_+6.2,T_+6.2,R_-6.2,B_-6.2,5),rr(L_+8.4,T_+8.4,R_-8.4,B_-8.4,6)]; n=len(ax[0]); vs=[P(x,y,REF+.07) for q in ax for x,y in q]
me=bpy.data.meshes.new('acrylic'); me.from_pydata(vs,[],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]); o=bpy.data.objects.new('acrylic',me); sc.collection.objects.link(o); me.materials.append(mat('acrylic',(.30,.42,.42),.25,coat=1,coatr=.08))
# the tube: curved black glass, lit from inside only for other things to catch
g=16; vs=[];fs=[]
for j in range(g+1):
    for i in range(g+1):
        u=i/g*2-1; v=j/g*2-1; p=P(1200+u*585,463+v*300,DEEP-.27); p.y-= .62*(1-(u*u+v*v)/2); vs.append(p)
for j in range(g):
    for i in range(g): k=j*(g+1)+i; fs.append((k,k+1,k+g+2,k+g+1))
me=bpy.data.meshes.new('tube'); me.from_pydata(vs,[],fs); tube=bpy.data.objects.new('tube',me); sc.collection.objects.link(tube)
glass=mat('glass',(.002,.002,.003),.05); me.materials.append(glass)
for f in me.polygons: f.use_smooth=True
# marquee: a lit box that stands proud of the screen
mq=1.05
poly('sign',[P(0,149,mq),P(W,149,mq),P(W,47,mq),P(0,47,mq)],mat('sign',img=S+f'art_b/{sign}.png',rough=.35,emit=1.5,coat=.5,coatr=.1))
box('mtop',P(-300,38,mq-.3),P(W+300,50,mq+.09),alu); box('mbot',P(-300,144.5,mq-.95),P(W+300,153,mq+.09),alu)
def screw(p,ax,r=.045):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=24,ring_count=12); s=bpy.context.object; s.scale=(1,.35,1) if ax=='y' else (1,1,.35); s.data.materials.append(steel)
    for f in s.data.polygons: f.use_smooth=True
    q=.75; lo=[-r*q,-r*.5,-r*.13]; hi=[r*q,r*.1,r*.13]
    b=box('slot',(0,0,0),(1,1,1),dark,0); b.scale=(r*1.5,r*.3,r*.22) if ax=='y' else (r*1.5,r*.22,r*.3); b.location=Vector(p)+(Vector((0,-r*.3,0)) if ax=='y' else Vector((0,0,r*.3))); b.rotation_euler=(0,random.random()*3,0) if ax=='y' else (0,0,random.random()*3)
random.seed(4)
for x in range(40,W,190): screw(P(x,148.7,mq+.09),'y',.03); 
# control panel, tilted
b0,b1=P(0,776,.42),P(0,872,3.3)
A,Bk=(b1.y,b1.z),(b0.y,b0.z)
def DK(x,t): # x in px of layout at REF; t 0 back .. 1 front, on the deck surface
    return Vector(((x-W/2)/100,Bk[0]+(A[0]-Bk[0])*t,Bk[1]+(A[1]-Bk[1])*t))
deck=mat('deck',img=S+'art_b/deck-used.png',rough=.44,wear=.12,coat=.35,coatr=.22,bump=1.3,scale=26,grime=.93)
poly('deck',[DK(0,1),DK(W,1),DK(W,0),DK(0,0)],deck)
poly('decksideL',[DK(-600,1),DK(0,1),DK(0,0),DK(-600,0)],black); poly('decksideR',[DK(W,1),DK(W+600,1),DK(W+600,0),DK(W,0)],black)
f=DK(0,1); box('front',(-20,f.y-.02,f.z-3),(20,f.y+.1,f.z-.02),silver)
bpy.ops.mesh.primitive_cylinder_add(radius=.075,depth=40,location=(0,f.y-.02,f.z-.03),rotation=(0,math.pi/2,0),vertices=48); o=bpy.context.object; o.data.materials.append(tmold)
for q in o.data.polygons: q.use_smooth=True
nrm=(DK(100,0)-DK(0,0)).cross(DK(0,0)-DK(0,1)).normalized()
if nrm.z<0: nrm=-nrm
rot=nrm.to_track_quat('Z','Y').to_euler()
def lathe(prof,at,m,name='l',rt=None,vis=[]):
    vs=[];fs=[];k=64
    for r,z in prof: vs+=[(r*math.cos(i/k*6.28318),r*math.sin(i/k*6.28318),z) for i in range(k)]
    for j in range(len(prof)-1):
        for i in range(k): fs.append((j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i))
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(m); o.location=at; o.rotation_euler=rt or rot
    for q in me.polygons: q.use_smooth=True
    return o
def pl(n,c,**k): return mat(n,c,.3,coat=.35,**k)
def lit(n,c,r,e,edge=.3):   # moulded translucent plastic with a lamp under the middle of it
    m=mat(n,c,.22,coat=1,coatr=.04); t=m.node_tree; N=t.nodes; L=t.links; b=N.get('Principled BSDF')
    b.inputs['Subsurface Weight'].default_value=.45; b.inputs['Subsurface Radius'].default_value=(.12,.12,.12); b.inputs['Subsurface Scale'].default_value=.6
    if e:
        tc=N.new('ShaderNodeTexCoord'); ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'; sp=N.new('ShaderNodeVectorMath'); sp.operation='MULTIPLY'; sp.inputs[1].default_value=(1/r,1/r,0); L.new(tc.outputs['Object'],sp.inputs[0]); L.new(sp.outputs[0],ln.inputs[0])
        rp=N.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation='EASE'; q=rp.color_ramp.elements; q[0].position=0; q[1].position=1
        hot=[min(1,v+.16) for v in c]; q[0].color=(*hot,1); q[1].color=(*[v*edge for v in c],1); k=q.new(.42); k.color=(*[v*.72 for v in c],1)
        L.new(ln.outputs['Value'],rp.inputs[0]); L.new(rp.outputs[0],b.inputs['Emission Color']); vn=N.new('ShaderNodeValue'); L.new(vn.outputs[0],b.inputs['Emission Strength']); GAIN.append(('btn',vn,e))
    return m
def arc(cr,cz,rad,a0,a1,n=7): return [(cr+rad*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+rad*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def button(x,t,c,r=.33,e=3.6):
    at=DK(x,t); q=r/.33
    lathe([(r*1.02,0),(r*1.02,.045*q)]+arc(r*1.02-.04*q,.05*q,.04*q,0,90)+arc(r*.84+.02*q,.07*q,.02*q,90,180)+[(r*.84,-.06*q)],at,lit('collar',c,r,e*.35 if e else 0,.8),'collar')
    lathe([(r*.835,-.02*q),(r*.79,-.02*q)],at,dark,'gap')
    lathe([(r*.79,-.06*q),(r*.79,.15*q)]+arc(r*.79-.055*q,.16*q,.055*q,0,90)+[(r*.55,.206*q),(r*.4,.192*q),(r*.25,.181*q),(r*.12,.176*q),(.0001,.175*q)],at-nrm*DOWN*q,lit('cap',c,r,e),'cap')
button(1290,.55,(.86,.03,.22)); button(1385,.466,(.78,.80,.86),e=1.7); button(1480,.5,(.20,.05,.90),e=5)
button(1120,.2,(.012,.012,.014),.2,0); button(1185,.2,(.012,.012,.014),.2,0)
# stick: dust washer, shaft leaning a little the way the last player left it, ball worn dull.
# LEAN is the stick's nine positions, pushed away from you to pulled toward you.
LEAN=[(4-i)/4*.34 for i in range(9)]
st=[]
at=DK(970,.466)
lathe([(.0001,.035),(.3,.035),(.5,.03),(.55,.022),(.57,.008),(.572,0)],at,mat('washer',(.014,.014,.016),.3,coat=.5))
from mathutils import Euler
pole=bpy.data.objects.new('pole',None); sc.collection.objects.link(pole); pole.location=at
zero=(0,0,0)
st.append(lathe([(.075,0),(.075,.46)],zero,chrome,'shaft',Euler((1e-6,0,0)))); st.append(lathe([(.15,.02),(.13,.12),(.09,.16),(.076,.17)],zero,mat('boot',(.015,.015,.016),.6),'boot',Euler((1e-6,0,0))))
bpy.ops.mesh.primitive_uv_sphere_add(radius=.255,location=(0,0,.6),segments=64,ring_count=32); ball=bpy.context.object
ball.data.materials.append(mat('ball',(.80,.02,.15),.24,coat=1,coatr=.05,cbump=.12)); st.append(ball)
for o in st: o.parent=pole
def lean(a): pole.rotation_euler=(rot.x+.05-a,.09,0)
lean(0)
for q in ball.data.polygons: q.use_smooth=True
for x in (640,860,1210,1580,1790): 
    for t in (.09,.93):
        lathe([(.085,0),(.085,.012),(.078,.03),(.062,.045),(.04,.055),(.018,.06),(.0001,.061)],DK(x,t),steel,'bolt')
# side panels of the cabinet at the far edges, with T-moulding down the front edge
for s in (-1,1):
    x=s*10.6
    box('side',(x-.1*0 if s>0 else x-.8,-1.2,-9),(x+.8 if s>0 else x,2,9),silver)
    bpy.ops.mesh.primitive_cylinder_add(radius=.085,depth=18,location=(x+s*.06,-1.2,0),vertices=48); o=bpy.context.object; o.name='side edging'; o.scale=(1,.7,1); o.data.materials.append(tmold)
    for q in o.data.polygons: q.use_smooth=True
    # Where the side stands on the panel: the panel's own seam runs toward you, finished with a round black
    # strip, and the same strip goes up the corner behind. The edging lands in a small black foot.
    def on(d): t=(d+b0.y)/(b0.y-b1.y); return Vector((x,-d,Bk[1]+(A[1]-Bk[1])*t))
    for p,q in ((on(.43),on(1.27)),(on(.43),Vector((x,-.43,4)))):
        bpy.ops.mesh.primitive_cylinder_add(radius=.05,depth=(q-p).length,location=(p+q)/2,rotation=(q-p).to_track_quat('Z','Y').to_euler(),vertices=32); o=bpy.context.object; o.name='side bead'; o.data.materials.append(trim)
        for f_ in o.data.polygons: f_.use_smooth=True
    e=on(1.2); bpy.ops.mesh.primitive_cylinder_add(radius=.125,depth=.17,location=(x+s*.06,-1.2,e.z+.05),vertices=48); o=bpy.context.object; o.name='side foot'; o.scale=(1,.8,1); o.data.materials.append(trim)
    v=o.modifiers.new('b','BEVEL'); v.width=.025; v.segments=3
    for f_ in o.data.polygons: f_.use_smooth=True
# Light, in four passes that are rendered apart and added up later:
#   room  a dark arcade: a little sky-blue air, two far-off cabinets and a strip light behind you
#   lamp  the tubes in the sign, and what spills out under it
#   btn   the lamps in the buttons
#   crt   the picture tube, in white, so the page can colour it
LT=[]
def area(g,loc,aim,sx,sy,e,c,gloss=True):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=c; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o); o.visible_camera=False; o.visible_glossy=gloss; LT.append((g,o)); return o
z=P(0,154,mq).z
area('lamp',(0,-.95,z-.06),(0,-.62,-6),21,.22,520,(1,.91,.78))
area('lamp',(0,-1.22,z-.05),(0,-3.0,-5),20,.2,240,(1,.94,.85),False)
area('crt',(0,-DEEP+.1,-.1),(0,-9,-1.4),10.5,5.0,420,(1,1,1),False)
for q in (-1,1): area('crt',(q*6.02,-.80,-.15),(q*9.5,-.3,-.15),.12,5.4,40,(1,1,1),False)   # what gets round the bezel onto the art
area('room',(1.5,-10,10),(0,-2,-4),7,.5,150,(.86,.92,1))
# The rest of the arcade, behind you: a row of machines and some neon down each side. The box
# only ever sees them as light and as reflections. Two passes, so the page can move them apart.
def lamp(g,x,y,zz,w_,h_,c,e):
    m=mat('hall',c); t=m.node_tree; b=t.nodes.get('Principled BSDF'); b.inputs['Base Color'].default_value=(0,0,0,1); b.inputs['Emission Color'].default_value=(*c,1); vn=t.nodes.new('ShaderNodeValue'); t.links.new(vn.outputs[0],b.inputs['Emission Strength']); GAIN.append((g,vn,e))
    o=poly('hall',[(x+w_/2,y,zz-h_/2),(x-w_/2,y,zz-h_/2),(x-w_/2,y,zz+h_/2),(x+w_/2,y,zz+h_/2)],m); o.visible_camera=False; o.visible_diffuse=False
random.seed(7)
HP=[(1,.10,.42),(1,.32,.08),(.95,.12,.85),(1,.62,.15)]; HB=[(.08,.55,1),(.10,.95,.75),(.38,.18,1),(.20,.35,1)]
for g,q,C in (('hallp',-1,HP),('hallb',1,HB)):
    for i in range(9):
        x=q*(3.2+i*2.7); c=C[i%4]
        lamp(g,x,-21.5,random.uniform(-.4,.6),1.7,1.25,c,5); lamp(g,x,-21.5,random.uniform(2.6,3.0),2.0,.42,C[(i+1)%4],8)
    lamp(g,q*14,-22,6.4,22,.16,C[0],22); lamp(g,q*11,-22,7.3,14,.12,C[2],18)
    area(g,(q*9.5,-13,2.5),(q*2,0,-1.2),3.2,5,520,C[0],False); area(g,(q*13,-9,-1),(q*6,0,-1),2,3,190,C[2],False)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; BG=w.node_tree.nodes['Background']; BG.inputs[0].default_value=(.030,.036,.052,1)
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); co.location=(0,-D,0); co.rotation_euler=(math.pi/2,0,0); sc.camera=co; bpy.context.view_layer.update()
cam.sensor_width=36; cam.lens=36*(D-REF)/(W/100)
r=sc.render; r.engine='CYCLES'; r.use_persistent_data=True; r.resolution_x=W; r.resolution_y=H; r.resolution_percentage=int(pct); sc.cycles.samples=spp
try:   # the graphics card, where there is one
    c=bpy.context.preferences.addons['cycles'].preferences
    for kind in ('METAL','OPTIX','CUDA'):
        try: c.compute_device_type=kind
        except TypeError: continue
        c.get_devices(); on=[d for d in c.devices if d.type==kind]
        for d in c.devices: d.use=d in on
        if on: sc.cycles.device='GPU'; break
except Exception as e: print('no GPU:',e)
sc.cycles.use_denoising=True; sc.cycles.max_bounces=6
r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_depth='16'
if mode=='stick':
    r.film_transparent=True; r.image_settings.color_mode='RGBA'
    for o in sc.objects:
        if o.type=='MESH' and o not in st: o.visible_camera=False
    b=(900,660,1040,890)
if mode=='deck': b=(0,774,2400,900)
if mode in('down','half'): b=(1080,774,1580,900)
if mode in('tube','pane'): b=(600,152,1800,774)
if mode=='pane':   # the plexiglass alone: flat, so its reflections stay straight while the tube's behind it curve
    for o in sc.objects:
        if o.type=='MESH' and o.name[:4]!='hall': o.visible_camera=False
    poly('pane',[P(600,774,REF+.07),P(1800,774,REF+.07),P(1800,152,REF+.07),P(600,152,REF+.07)],mat('pane',(.002,.002,.003),.035,cbump=0))
if mode=='foot':   # the outline of the two sides, as alpha, for cut.py: what stands in front of the board and the panel
    r.film_transparent=True; r.image_settings.color_mode='RGBA'; b=(0,44,2400,830)
    for o in sc.objects:
        if o.type=='MESH' and o.name[:4]!='side': o.is_holdout=o.visible_camera=o.name.split('.')[0] in('deck','board','fill')
if mode=='sign': b=(0,40,2400,153)
if mode in('stick','sign','deck','down','half','tube','pane','foot'):
    r.use_border=True; r.use_crop_to_border=True; r.border_min_x=b[0]/W; r.border_max_x=b[2]/W; r.border_min_y=1-b[3]/H; r.border_max_y=1-b[1]/H
if mode in('nostick','deck','down','half','tube','pane'):
    for o in st: o.visible_camera=o.visible_glossy=False   # nor in the glass: it moves, and its reflection couldn't
if mode=='down':   # the outline of each cap standing up, for cut.py: nothing outside it changes on a press
    from bpy_extras.object_utils import world_to_camera_view as wc
    from mathutils import geometry
    import json; caps={}
    for name,x,t,r_ in (('solo',1120,.2,.2),('duo',1185,.2,.2),('play',1290,.55,.33),('random',1385,.466,.33),('lights',1480,.5,.33)):
        q=r_/.33; M=rot.to_matrix(); pts=[]
        for rad,z in ((r_*.838,.066*q),(r_*.80,.16*q),(r_*.75,.212*q)):
            for i in range(48):
                v=wc(sc,co,DK(x,t)+M@Vector((rad*math.cos(i/48*6.2832),rad*math.sin(i/48*6.2832),z))); pts.append(Vector((v.x*W-1080,(1-v.y)*H-774)))
        caps[name]=[[round(pts[i].x,1),round(pts[i].y,1)] for i in geometry.convex_hull_2d(pts)]
    json.dump(caps,open(out+'_caps.json','w'))
import numpy as np
def passes(out,which):
    for g in which:
        for q,o in LT: o.hide_render=q!=g
        for q,v,e in GAIN: v.outputs[0].default_value=e if q==g else 0
        BG.inputs[1].default_value=.35 if g=='room' else 0
        r.filepath=f'{out}_{g}.exr'; bpy.ops.render.render(write_still=True)
        i=bpy.data.images.load(r.filepath); i.colorspace_settings.name='Non-Color'; w_,h_=i.size; px=np.empty(w_*h_*i.channels,'f4'); i.pixels.foreach_get(px)
        np.save(f'{out}_{g}.npy',px.reshape(h_,w_,i.channels)[::-1].astype('f2')); bpy.data.images.remove(i)
ALL=a[4].split(',') if len(a)>4 else ('room','hallp','hallb','lamp','btn','crt')
if mode=='stick':
    for n,l in enumerate(LEAN): lean(l); passes(f'{out}{n}',ALL)
else: passes(out,ALL)
