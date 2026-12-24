# adds the light passes up and turns them into a picture
import sys,numpy as np
from PIL import Image
W=('room','hallp','hallb','lamp','btn','crt')
def load(p): return {g:np.load(f'{p}_{g}.npy').astype('f4') for g in W}
def tone(x,exp=1.0):
    x=np.maximum(x[...,:3],0)*exp; l=x.max(2,keepdims=True)
    # roll the highlights off by the brightest channel, so pink stays pink, and let only the very hot parts go white
    m=1-np.exp(-1.25*l); y=x/np.maximum(l,1e-6)*m; k=np.clip((l-1.6)/6,0,.6); y=y*(1-k)+m*k
    y=np.where(y<=.0031308,12.92*y,1.055*np.maximum(y,1e-6)**(1/2.4)-.055); return np.clip(y,0,1)
def add(P,**k): return sum(P[g]*k.get(g,0) for g in P)
def img(a): return Image.fromarray((a*255+.5).astype('uint8'))
if __name__=='__main__':
    P=load(sys.argv[1]); o=sys.argv[2]; e=float(sys.argv[3]) if len(sys.argv)>3 else 1
    img(tone(add(P,room=1),e)).save(o+'-off.png'); img(tone(add(P,room=1,lamp=1,btn=1,crt=1),e)).save(o+'-on.png')
