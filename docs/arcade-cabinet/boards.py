# Turns the flat print art into used things: the side art onto two painted plywood boards, and the
# control panel's sheet with a few years of hands on it. Also draws the glass in front of the tube.
#   python boards.py <WORK> <repo>/assets/gaming/cabinet
# Reads WORK/art_b/{left,right,deck}.png (art-shots.cjs), writes board-left/right.png, grain.png,
# deck-used.png there and pane.webp into the repo.
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
D,O=sys.argv[1]+'/art_b/',sys.argv[2]
rng=np.random.default_rng(5)
def noise(h,w,sy,sx,oct=4):   # smooth noise, 0..1, stretched by sy, sx pixels
    t=np.zeros((h,w)); a=1; tot=0
    for _ in range(oct):
        n=rng.random((max(2,int(h/sy)+2),max(2,int(w/sx)+2))).astype('f4')
        t+=a*np.asarray(Image.fromarray(n).resize((w,h),Image.BICUBIC)); tot+=a; a*=.55; sy=max(1,sy/2); sx=max(1,sx/2)
    t/=tot; return (t-t.min())/(t.max()-t.min())
def step(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def scratches(h,w,n,lo,hi,width=2,seed=1,bias=0):
    r=np.random.default_rng(seed); i=Image.new('L',(w,h)); d=ImageDraw.Draw(i)
    for _ in range(n):
        x,y=r.random()*w,r.random()*h; l=r.uniform(lo,hi); a=bias+r.normal(0,.5); b=r.normal(0,.12)
        d.line([(x+np.cos(a+b*t)*l*t,y+np.sin(a+b*t)*l*t) for t in np.linspace(0,1,9)],fill=int(r.uniform(60,255)),width=width)
    return np.asarray(i.filter(ImageFilter.GaussianBlur(.7)))/255
# ── the boards ──
H,W_=1920,1440
grain=.55*noise(H,W_,900,9,4)+.45*noise(H,W_,300,3,2)
wave=noise(H,W_,700,260,3); rings=.5+.5*np.sin((np.arange(W_)[None]/34+wave*9)*2*np.pi/1.7)
grain=np.clip(.72*grain+.28*rings,0,1)
Image.fromarray((grain*255).astype('uint8')).save(D+'grain.png')
for n in ('left','right'):
    art=Image.open(D+n+'.png').convert('RGBA').resize((W_,H),Image.LANCZOS); a=np.asarray(art).astype(float)/255
    ply=np.array([.62,.45,.28])*(.62+.5*grain[...,None])
    # thin black paint: the grain telegraphs through it
    paint=np.array([.115,.108,.108])*(.45+1.0*grain[...,None])
    pr=a[...,:3]; g=pr.mean(2,keepdims=True); pr=(g+(pr-g)*.78)*.70*(.86+.2*grain[...,None])
    patch=noise(H,W_,420,300,3); fine=noise(H,W_,26,7,3)
    print_on=a[...,3]*(1-.85*step(fine+.42*patch,1.10,1.17))   # ink rubbed off along the grain, in patches
    c=paint*(1-print_on[...,None])+pr*print_on[...,None]
    # knocks: paint gone to the wood, mostly down the edge next to the screen, where the board meets the surround
    x=np.arange(W_)[None]/W_; edge=(1-x) if n=='left' else x
    knock=step(noise(H,W_,34,13,3)+.30*np.exp(-edge*70)+.08*patch,.97,1.01)
    c=c*(1-knock[...,None])+ply*knock[...,None]
    s=scratches(H,W_,46,40,260,2,3 if n=='left' else 8,1.2)[...,None]*.16; c=c*(1-s)+.34*s
    c*=(.80+.28*noise(H,W_,600,500,3))[...,None]              # old polish, uneven
    Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(D+f'board-{n}.png')
# ── the control panel ── art is 2400 x 300, back edge at the top; the view squashes its height about 3.3 times
i=Image.open(D+'deck.png').convert('RGB'); k=i.width/2400; a=np.asarray(i).astype(float)/255; h,w=a.shape[:2]
Y,X=np.mgrid[0:h,0:w].astype('f4')/k
def blob(cx,cy,rx,ry): return np.exp(-(((X-cx)/rx)**2+((Y-cy)/ry)**2))
n1=noise(h,w,60*k/2,60*k/2,5); n2=noise(h,w,14,40,4)
rub=np.clip(blob(970,215,120,62)+.9*blob(1385,232,190,50)+.35*blob(1150,262,300,26),0,1)     # where hands rest
dirt=np.clip(.9*(np.exp(-((np.hypot(X-970,(Y-140))-84)/9)**2)+sum(np.exp(-((np.hypot(X-x,Y-y)-49)/6)**2) for x,y in ((1290,165),(1385,140),(1480,150)))),0,1)+.8*np.exp(-Y/16)
white=step(a.min(2),.55,.75)
c=a*(1-.13*(dirt*(.5+.8*n1))[...,None]*white[...,None]*np.array([.85,1,1.25]))
c*=1-(.10*rub*(.4+n1)*white)[...,None]*np.array([.6,1,1.7])                                  # skin oil yellows it
worn=step(n2+.62*rub,1.24,1.32)*white; c=c*(1-.45*worn[...,None])+np.array([.36,.33,.30])*.45*worn[...,None]
s=(scratches(h,w,70,20*k,120*k,2,21)*.5+scratches(h,w,60,8*k,50*k,2,22)*rub)[...,None]*white[...,None]*.38; c=c*(1-s)+.93*s
# somebody's cigarette, a long time ago
for cx,cy,ang,sc in ((1168,236,.18,1.0),):
    u=(X-cx)*np.cos(ang)+(Y-cy)/3.1*np.sin(ang); v=-(X-cx)*np.sin(ang)+(Y-cy)/3.1*np.cos(ang); q=np.hypot(u/(15*sc),v/(3.1*sc))+.16*(n1-.5)
    halo=(1-step(q,.9,1.75))*.55; core=1-step(q,.55,1.0)
    c=c*(1-halo[...,None])+np.array([.50,.33,.15])*halo[...,None]; c=c*(1-core[...,None])+np.array([.07,.05,.04])*core[...,None]
Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(D+'deck-used.png')
# ── the glass ── one sheet in front of the tube and its surround: a strip light bent by nothing (the
# sheet is flat), dust in the corners, and what a cloth leaves behind. White or black with alpha, and
# held under 7% where there are words.
h,w=622,1200; Y,X=np.mgrid[0:h,0:w].astype('f4'); u,v=X/w,Y/h
d=u*1.0+v*.42
band=lambda c,wd,s: step(d,c-s,c)*(1-step(d,c+wd,c+wd+s))
al=.040*band(.20,.13,.012)+.026*band(.355,.03,.010)+.022*band(1.05,.10,.02)
al*=1-.55*step(v,.35,1)
edge=np.minimum(np.minimum(u*w,(1-u)*w),np.minimum(v*h,(1-v)*h))
al+=.055*np.exp(-edge/16)*noise(h,w,40,60,4)**1.5                                              # dust gathers at the frame
al+=.075*np.exp(-((1-v)*h)/26)*noise(h,w,14,30,4)**2
cl=scratches(h,w,60,30,220,1,31,.5); al+=.05*cl*(.3+noise(h,w,200,200,2))                      # hairlines
spk=rng.random((h,w)); al+=.16*np.asarray(Image.fromarray(((spk>.99935)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)))/255*2
for fx,fy,t in ((.915,.86,.5),(.93,.80,.35),(.075,.885,-.4)):                                  # finger marks, by the corners
    x,y=X-fx*w,Y-fy*h; p,q=x*np.cos(t)+y*np.sin(t),-x*np.sin(t)+y*np.cos(t); r=np.hypot(p/9,q/13)
    al+=.055*(1-step(r,.75,1.05))*(.45+.55*np.sin(np.hypot(p,q*.8+5)*2.5))
Image.fromarray(np.dstack([np.full((h,w,3),255),np.clip(al,0,.16)*255]).astype('uint8'),'RGBA').save(O+'/pane.webp',quality=80,method=6)
