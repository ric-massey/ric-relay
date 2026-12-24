# Cuts the light passes into the pieces the page hangs on the window's edges.
# Each piece is a strip of two or three frames side by side in separate files:
#   <piece>.webp      the box with its lights on (room + lamp + buttons + a little screen)
#   <piece>-off.webp  the same with only the room's light
#   <piece>-glow.webp what the screen adds, in white, for the page to colour
#   <piece>-hallp/-hallb.webp what the machines behind you add, pink side and blue side
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from mix import load,tone,add,img
D,O,q=sys.argv[1],sys.argv[2],float(sys.argv[3]) if len(sys.argv)>3 else 1
P=load(D+'/'+(sys.argv[4] if len(sys.argv)>4 else 'm')); k=P['room'].shape[1]/2400
def sv(i,n,ql=84): i.save(f'{O}/{n}.webp',quality=ql,method=6)
# How strong each light is. The sign's lamp is held down so the neon still shows on a lit box: it is a dark room.
LAMP,HALL,DARK=.5,.6,.55
def frames(P): return {'':tone(add(P,room=DARK,lamp=LAMP,btn=1,crt=.08)),'-off':tone(add(P,room=DARK)),'-glow':tone(add(P,crt=.8)),'-lamp':tone(add(P,room=DARK,lamp=LAMP,crt=.08)),'-hallp':tone(add(P,hallp=HALL)),'-hallb':tone(add(P,hallb=HALL))}
F={n:img(a) for n,a in frames(P).items()}
def c(i,b): return i.crop([round(v*k) for v in b])
SIGN={'':img(tone(add(P,room=DARK,lamp=1))),'-off':F['-off'],**{'-'+g:img(tone(add(P,**{g:.32}))) for g in ('hallp','hallb')}}
WALL={'-glow':img(tone(add(P,crt=.22))),'-hallp':img(tone(add(P,hallp=.25))),'-hallb':img(tone(add(P,hallb=.25)))}
for n,b in dict(sign=(0,44,2400,153),**{'wall-left':(140,152,600,775),'wall-right':(1800,152,2260,775),'side-left':(84,44,140,775),'side-right':(2260,44,2316,775),'deck':(0,774,2400,900)}).items():
    for f,i in F.items():
        if (n=='sign' and f=='-glow') or (f=='-lamp' and n!='deck'): continue
        # the boards beside the screen are matt wood: they barely take the screen's light or the neon's
        if n[:4]=='wall' and f in WALL: i=WALL[f]
        sv(c(SIGN[f] if n=='sign' else i,b),n+f,84 if not f else 78)
def hole(w,h):   # the bezel's opening, bowed like the tube (rr() in cabinet.py)
    r,R=30*k,33*k; x0,y0,x1,y1=r,r,w-r,h-r; X,Y=w/2,h/2; pts=[]
    for cx,cy,s0,ex,ey in ((x1-R,y0+R,-90,x1,y1-R),(x1-R,y1-R,0,x0+R,y1),(x0+R,y1-R,90,x0,y0+R),(x0+R,y0+R,180,x1-R,y0)):
        q=[(cx+R*np.cos(np.radians(s0+90*t/20)),cy+R*np.sin(np.radians(s0+90*t/20))) for t in range(21)]; pts+=q
        pts+=[(q[-1][0]+(ex-q[-1][0])*t/40,q[-1][1]+(ey-q[-1][1])*t/40) for t in range(1,40)]
    return [(x-13*k*((y-Y)/(y1-Y))**2*(x-X)/(x1-X),y-13*k*((x-X)/(x1-X))**2*(y-Y)/(y1-Y)) for x,y in pts]
for f in ('','-off','-hallp','-hallb'):
    b=c(F[f],(600,152,1800,774)); a=Image.new('L',b.size,255); ImageDraw.Draw(a).polygon(hole(*b.size),fill=0); b.putalpha(a.filter(ImageFilter.GaussianBlur(1))); sv(b.resize((2400,1244)),'bezel'+f)
# the reflection on the glass: the lamp and the control panel only, softened, never strong enough to fight the words
t=np.asarray(img(tone(add(P,lamp=1,btn=1,room=.1)))).astype(float); t=np.asarray(c(Image.fromarray(t.astype('uint8')),(630,182,1770,744))).astype(float)
L=t.max(2); al=Image.fromarray(np.clip((L-5)*.32,0,30).astype('uint8')).filter(ImageFilter.GaussianBlur(4*k)); al=np.asarray(al).astype(float); w=al.shape[1]; al=al*np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/(w*.12),0,1)
rgb=np.where(L[...,None]>0,t/np.maximum(L[...,None],1)*255,255); sv(Image.fromarray(np.dstack([rgb,al]).astype('uint8'),'RGBA').resize((1140,562)),'glass')
# the machines behind you, seen in the glass: colour with its own alpha, soft, and faint enough to read through
for g in ('hallp','hallb'):
    t=np.asarray(c(img(tone(add(P,**{g:.8}))),(630,182,1770,744)).filter(ImageFilter.GaussianBlur(2.2*k))).astype(float); L=t.max(2)
    rgb=np.where(L[...,None]>0,t/np.maximum(L[...,None],1)*255,255); sv(Image.fromarray(np.dstack([rgb,np.clip((L-6)*.34,0,56)]).astype('uint8'),'RGBA').resize((1140,562)),'glass-'+g,76)
# the stick's nine positions side by side, pushed away to pulled back
S={'':[],'-off':[]}
for n in range(9):
    Q=load(D+f'/st{n}'); al=np.clip(Q['room'][...,3:],0,1)
    Q={g:np.dstack([v[...,:3]/np.maximum(al,1e-3),al]) for g,v in Q.items()}; Q['room']=Q['room']+.4*(Q['hallp']+Q['hallb'])   # too small to be worth layers of its own
    for f,a in frames(Q).items():
        if f in S: S[f].append((np.dstack([a,al])*255+.5).astype('uint8'))
for f,v in S.items(): sv(Image.fromarray(np.hstack(v),'RGBA'),'stick'+f,86)
# the buttons held down, lit, with the neon at its average (this lies over the page's own neon): the page shows the piece round the one being pressed
Q={g:np.load(f'{D}/dn_{g}.npy').astype('f4') for g in ('room','hallp','hallb','lamp','btn','crt')}
i=img(tone(add(Q,room=DARK,lamp=LAMP,btn=1.25,crt=.25,hallp=.6*HALL,hallb=.6*HALL))); sv(i.crop([round(v*k) for v in (1080,4,1580,130)]),'deck-down',84)
