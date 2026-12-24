# Cuts the light passes into the pieces the page hangs on the window's edges.
# Each piece is a strip of two or three frames side by side in separate files:
#   <piece>.webp      the box with its lights on (room + lamp + buttons + a little screen)
#   <piece>-off.webp  the same with only the room's light
#   <piece>-glow.webp what the screen adds, in white, for the page to colour
#   <piece>-hallp/-hallb.webp what the machines behind you add, pink side and blue side
import sys,os,json
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from mix import load,tone,add,img
D,O,q=sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else 1
P=load(D+'/'+(sys.argv[4] if len(sys.argv)>4 else 'm')); k=P['room'].shape[1]/2400
# 'tube' and 'deck' render only their own part of the scene; where they exist they go over the full picture
for n,(x,y) in (('tb',(600,152)),('dk',(0,774))):
    if os.path.exists(f'{D}/{n}_crt.npy'):
        for g,a in load(f'{D}/{n}').items(): y0,x0=round(y*k),round(x*k); P[g][y0:y0+a.shape[0],x0:x0+a.shape[1]]=a[...,:P[g].shape[2]]
def sv(i,n,ql=84): i.save(f'{O}/{n}.webp',quality=ql,method=6)
# How strong each light is. The sign's lamp is held down so the neon still shows on a lit box: it is a dark room.
LAMP,HALL,DARK=.5,.6,.55
def frames(P): return {'':tone(add(P,room=DARK,lamp=LAMP,btn=1,crt=.08)),'-off':tone(add(P,room=DARK)),'-glow':tone(add(P,crt=.8)),'-lamp':tone(add(P,room=DARK,lamp=LAMP,crt=.08)),'-hallp':tone(add(P,hallp=HALL)),'-hallb':tone(add(P,hallb=HALL))}
F={n:img(a) for n,a in frames(P).items()}
def c(i,b): return i.crop([round(v*k) for v in b])
SIGN={'':img(tone(add(P,room=DARK,lamp=1))),'-off':F['-off'],**{'-'+g:img(tone(add(P,**{g:.32}))) for g in ('hallp','hallb')}}
WALL={'-glow':img(tone(add(P,crt=.22))),'-hallp':img(tone(add(P,hallp=.25))),'-hallb':img(tone(add(P,hallb=.25)))}
for n,b in dict(sign=(0,44,2400,153),**{'wall-left':(140,152,600,775),'wall-right':(1800,152,2260,775),'deck':(0,774,2400,900)}).items():
    for f,i in F.items():
        if (n=='sign' and f=='-glow') or (f=='-lamp' and n!='deck'): continue
        # the boards beside the screen are matt wood: they barely take the screen's light or the neon's
        if n[:4]=='wall' and f in WALL: i=WALL[f]
        sv(c(SIGN[f] if n=='sign' else i,b),n+f,84 if not f else 78)
# The two sides, cut to their own outline, with the shadow they throw where they touch the board and the panel.
# They reach 56px down over the panel, so you see them stand on it and the seam run toward you (Ric, 2026-12-23:
# "where the side wall connects to the board looks flat").
A_=np.clip(np.load(D+'/ft_room.npy').astype('f4')[...,3],0,1)
for n,x in (('left',79),('right',2225)):
    b=(x,44,x+96,830); al=A_[:,round(x*k):round((x+96)*k)]; m=Image.fromarray((al*255).astype('uint8')); out=np.asarray(m)<128
    # the shadow is soft and gets weaker away from the wall
    sh=sum(w*np.asarray(m.filter(ImageFilter.GaussianBlur(r*k))).astype(float)/255 for r,w in ((2.5,.75),(11,.6)))
    fade=np.clip((np.arange(al.shape[1])/k if n=='right' else (al.shape[1]-np.arange(al.shape[1]))/k)/16,0,1)
    sh=np.clip(sh,0,.8)*fade
    for f,i in F.items():
        if f=='-lamp': continue
        p=np.asarray(c(i,b)).astype(float); e=al
        if f=='-off': e=al+(1-al)*sh; p=p*(al/np.maximum(e,1e-3))[...,None]
        sv(Image.fromarray(np.dstack([p,e*255]).astype('uint8'),'RGBA'),f'side-{n}{f}',84 if not f else 78)
def hole(w,h):   # the tube's outline, bowed like it (tr() in cabinet.py)
    r,q,R=66*k,42*k,33*k; x0,y0,x1,y1=r,q,w-r,h-q; X,Y=w/2,h/2; pts=[]
    for cx,cy,s0,ex,ey in ((x1-R,y0+R,-90,x1,y1-R),(x1-R,y1-R,0,x0+R,y1),(x0+R,y1-R,90,x0,y0+R),(x0+R,y0+R,180,x1-R,y0)):
        c_=[(cx+R*np.cos(np.radians(s0+90*t/20)),cy+R*np.sin(np.radians(s0+90*t/20))) for t in range(21)]; pts+=c_
        pts+=[(c_[-1][0]+(ex-c_[-1][0])*t/40,c_[-1][1]+(ey-c_[-1][1])*t/40) for t in range(1,40)]
    return [(x-13*k*((y-Y)/(y1-Y))**2*(x-X)/(x1-X),y-13*k*((x-X)/(x1-X))**2*(y-Y)/(y1-Y)) for x,y in pts]
F['-glow-b']=img(tone(add(P,crt=.55)))   # the walls round the tube are the one thing the picture really lights
for f in ('','-off','-hallp','-hallb','-glow-b'):
    b=c(F[f],(600,152,1800,774)); a=Image.new('L',b.size,255); ImageDraw.Draw(a).polygon(hole(*b.size),fill=0); a=a.filter(ImageFilter.GaussianBlur(1))
    if f!='-glow-b': b.putalpha(a); sv(b.resize((2400,1244)),'bezel'+f); continue
    # one picture for each of red, green and blue: a stretched border can't be tinted, but three can be mixed
    for i,n in enumerate('rgb'):
        z=np.zeros(np.asarray(b).shape,'uint8'); z[...,i]=np.asarray(b).max(2); q=Image.fromarray(z); q.putalpha(a); sv(q.resize((2400,1244)),'bezel-glow-'+n,78)
# Reflections, as colour with their own alpha, faint enough to read through. Two sheets of them: 'glass' is the
# tube's own curved face; 'pane' is the flat plexiglass two inches in front of it. The page slides one over the other.
def sheet(p,n,gain,top,blur,size):
    t=np.asarray(p.filter(ImageFilter.GaussianBlur(blur*k))).astype(float); L=t.max(2); al=np.clip((L-6)*gain,0,top)
    h,w=al.shape; e=np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/(w*.05),0,1)
    rgb=np.where(L[...,None]>0,t/np.maximum(L[...,None],1)*255,255); sv(Image.fromarray(np.dstack([rgb,al*e]).astype('uint8'),'RGBA').resize(size),n,76)
T=(666,194,1734,732)
sheet(c(img(tone(add(P,lamp=1,btn=1,room=.1))),T),'glass',.26,24,3,(1068,538))
for g in ('hallp','hallb'): sheet(c(img(tone(add(P,**{g:.8}))),T),'glass-'+g,.22,34,2.6,(1068,538))
N=load(D+'/pn')
sheet(img(tone(add(N,lamp=1,btn=1,room=.1))),'pane-lamp',.20,26,.9,(1200,622))
for g in ('hallp','hallb'): sheet(img(tone(add(N,**{g:.8}))),'pane-'+g,.30,40,1.3,(1200,622))
# the stick's nine positions side by side, pushed away to pulled back
S={'':[],'-off':[]}
for n in range(9):
    Q=load(D+f'/st{n}'); al=np.clip(Q['room'][...,3:],0,1)
    Q={g:np.dstack([v[...,:3]/np.maximum(al,1e-3),al]) for g,v in Q.items()}; Q['room']=Q['room']+.4*(Q['hallp']+Q['hallb'])   # too small to be worth layers of its own
    for f,a in frames(Q).items():
        if f in S: S[f].append((np.dstack([a,al])*255+.5).astype('uint8'))
for f,v in S.items(): sv(Image.fromarray(np.hstack(v),'RGBA'),'stick'+f,86)
# The buttons half and all the way down. Every layer of the control panel again, cut to the outline each cap has
# standing up, so a press moves the cap and changes nothing round it (Ric, 2026-12-23: "i want them to just move").
caps=json.load(open(D+'/dn_caps.json')); a=Image.new('L',(1000,252)); d=ImageDraw.Draw(a)
for q in caps.values():
    d.polygon([(x*2,y*2) for x,y in q],fill=255); d.line([(x*2,y*2) for x,y in q+q[:1]],fill=255,width=3)
# one mask for the whole stack of layers: a soft edge on each of them would draw a dark line round the cap
a=a.filter(ImageFilter.GaussianBlur(.8)); m=Image.new('RGBA',a.size); m.putalpha(a); m.save(O+'/deck-caps.webp',lossless=True)
for n,o in (('dn','down'),('h','half')):
    for f,x in frames(load(f'{D}/{n}')).items():
        sv(img(x).resize((1000,252)),f'deck-{o}{f}',84)
