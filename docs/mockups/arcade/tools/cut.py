# Cuts the renders into the pieces the page hangs on the window's edges.
import sys
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
S,O=sys.argv[1:3]; m=Image.open(S+'/main.png').convert('RGB'); k=m.width/2400
def c(x0,y0,x1,y1): return m.crop([round(v*k) for v in (x0,y0,x1,y1)])
def sv(i,n,q=86): i.save(f'{O}/{n}.webp',quality=q,method=6)
# the lamp bleaches the ink: put the colour back in the lit part, where the pink dot is
g=c(0,44,2400,153); h=np.asarray(g.convert('HSV')).astype(float); ink=(h[:,:,1]>38)&(h[:,:,2]>150); vio=(h[:,:,0]>140)&(h[:,:,0]<205); h[:,:,1]=np.where(ink,np.minimum(np.where(vio,195,210),h[:,:,1]*2.5),h[:,:,1]); h[:,:,0]=np.where(ink,np.where(vio,184,236),h[:,:,0])  # the site's violet and pink
sv(Image.fromarray(h.astype('uint8'),'HSV').convert('RGB'),'sign')
sv(c(140,152,600,775),'wall-left'); sv(c(1800,152,2260,775),'wall-right')
sv(c(84,44,140,775),'side-left'); sv(c(2260,44,2316,775),'side-right'); sv(c(0,774,2400,900),'deck')
b=c(600,152,1800,774); r=30*k; a=Image.new('L',b.size,255); ImageDraw.Draw(a).rounded_rectangle((r,r,b.width-r-1,b.height-r-1),24*k,fill=0); a=a.filter(ImageFilter.GaussianBlur(1)); b.putalpha(a)
b=b.resize((2400,1244)) if b.width!=2400 else b; sv(b,'bezel')
t=np.asarray(c(630,182,1770,744)).astype(float); L=t.max(2,keepdims=True); al=np.clip((L-5)*.3,0,24); al=np.asarray(Image.fromarray(al[:,:,0].astype('uint8')).filter(ImageFilter.GaussianBlur(9))).astype(float); w=al.shape[1]; al=(al*np.clip(np.minimum(np.arange(w),w-1-np.arange(w))/(w*.12),0,1))[:,:,None]; rgb=np.where(L>0,t/np.maximum(L,1)*255,255)
sv(Image.fromarray(np.dstack([rgb,al]).astype('uint8'),'RGBA').resize((1140,562)),'glass')
Image.open(S+'/st.png').save(O+'/stick.webp',quality=90,method=6)
