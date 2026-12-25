/* The straight-top-down picture. It reads the world and changes nothing in it.
   Everything is drawn on one grid of pixels, 29 mm each and the same the man is
   drawn on: the walls, the floor, the paint and the light as well. Sight and
   light are worked out from the same distance field bodies walk on, so what you
   see and what you bump into cannot disagree. Only the ground near you is ever
   on the graphics card, so it does not care how big the map gets. */
(function (root) {
  "use strict";
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  /* The floor, built three ways from this one source (`#ifdef`; `LIGHTS` below, README "The light on Windows"): HOUSE is
     only the tutorial's house, FIRST alone only what floor 1 has, and with neither it is everything but the house. The two small
     ones are ready in a tenth of the time and draw their places pixel for pixel as the whole one does, so anything new on
     floor 1 or in the house has to be outside `#ifndef FIRST`, and in `covers`. */
  const FS = `
precision highp float;

#ifdef HOUSE
const float home=1.;
#else
const float home=0.; /* only the house's own light draws the house */
#endif
uniform vec2 house; uniform vec2 at0, me, org, res; uniform float M, win, look, lamp, up, time, gain, shut, steady, tagd, boneTags; uniform vec4 R, Q, TG; uniform float hot;
uniform vec4 ZN[64]; uniform vec2 ZO; uniform vec4 L[4]; uniform vec4 OB[4]; uniform vec4 OR; uniform vec4 LC, LS; uniform vec4 DP[8]; uniform vec4 DI, DJ;
uniform vec3 RM[4]; uniform vec4 SP[6]; uniform sampler2D field, kindT, art, things;
#ifndef FIRST
uniform sampler2D flow; uniform vec4 FL, GT; /* the current from the floodgate (draw/works.js, flow), where it lies, and the gate's mouth: the spot, and the way it faces */
#endif
const float FAR=4.;
#ifdef FIRST
const float floorK=0.;
#else
uniform float floorK;
#endif
float h1(vec2 p){p=fract(mod(p,289.)*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+7.1));}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float D(vec2 p){return (texture2D(field,(p-org)/win).r-.5)*2.*FAR;}
vec2 G(vec2 p){float e=.11;return normalize(vec2(D(p+vec2(e,0))-D(p-vec2(e,0)),D(p+vec2(0,e))-D(p-vec2(0,e)))+1e-5);}
float kind(vec2 p){return floor(texture2D(kindT,(p-org)/win).r*255.+.5);}
vec3 stones(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h2(i+g)*.76+.12;float d=length(g+o-f);if(d<a){b=a;a=d;id=h1(i+g+3.3);}else if(d<b)b=d;}return vec3(a,b,id);}
float bayer(vec2 p){p=mod(floor(p),4.);vec2 q=floor(p*.5),r=mod(p,2.);float f1=mod(2.*r.x+3.*r.y-4.*r.x*r.y,4.);float f2=mod(2.*q.x+3.*q.y-4.*q.x*q.y,4.);return (4.*f1+f2+.5)/16.;}
/* Laid flags do not all run left to right (Ric, 2026-12-20: "need to follow different directions"). They follow the angle
   the place's own ways were dug at (a), and within it lie in square sections S metres across, some along the way, some across
   it and a few cornerwise, cut where two sections meet. Gives the spot in its section, how far it is from the section's edge, and the section's own number. */
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c+p.y*s,p.y*c-p.x*s);}
vec4 lay(vec2 w,float a,float S){vec2 r=rot(w,a),i=floor(r/S),c=r-(i+.5)*S;float t=h1(i+5.);return vec4(rot(c,t<.42?0.:t<.80?1.570796:t<.90?.785398:-.785398),S*.5-max(abs(c.x),abs(c.y)),h1(i+11.));}
/* Can light get from a to b? The last hand's breadth before a wall is not
   asked about, or a wall at a shallow angle would hide behind its own face. */
/* Something low (kind 12, the King's coffin) is not there to the eye or to a light: it lies on the ground, so it throws
   no shadow at all, rim included (Ric, 2026-12-04: "you need to see the other side of the coffin", then "flashlight
   should jkust make thigs brighter. not make shadows ... just shorten the coffin pretend its on the cground"). */
#if defined(FIRST) && !defined(HOUSE)
bool low(vec2 q){return false;}
#else
bool low(vec2 q){float e=.09;return abs(kind(q)-12.)<.5||abs(kind(q+vec2(e,0))-12.)<.5||abs(kind(q-vec2(e,0))-12.)<.5||abs(kind(q+vec2(0,e))-12.)<.5||abs(kind(q-vec2(0,e))-12.)<.5;}
#endif
float shade(vec2 a,vec2 b,float slack){vec2 v=b-a;float L=length(v);if(L<.05)return 1.;v/=L;float t=.06,s=1.,end=L-slack;for(int i=0;i<64;i++){if(t>=end)break;vec2 q=a+v*t;float d=D(q);if(d<.06&&low(q)){t+=.1;continue;}if(d<-.015)return 0.;s=min(s,(d+.015)*30.);t+=max(.03,d*.8);}return t>=end?s:0.;}
/* a light that is not the flashlight: a candle flickers on its own, a television jumps, an oil lantern (4) flickers a little,
   and the red candle (5) flickers like a candle, red (redDim in core.js, Ric 2026-12-04) */
/* another player's flashlight (Ric, 2026-12-03: "my light needs to be seen by the other player"): the same beam as his
   own, from where they stand and the way they look, stopped by the walls between them and the spot. o: x, y, look, power. */
float beam2(vec4 o,float reach,vec2 p,vec2 g,bool wall,float fl){if(o.w<=0.)return 0.;vec2 v=p-o.xy;float L=length(v);if(L>reach)return 0.;
  float off=abs(mod(atan(v.y,v.x)-o.z+9.42477796,6.2831853)-3.14159265);
  float b=(.62*(1.-smoothstep(R.x,R.y,off))+.55*exp(-off*off/(hot*hot)))*(1.-smoothstep(reach*.42,reach,L))/(1.+pow(L/1.9,2.));if(b<.004)return 0.;
  float s=shade(o.xy,p,wall?min(.5,L*.5):.05);if(wall)s*=smoothstep(-.12,.0,dot(g,(o.xy-p)/max(L,.01)));return o.w*b*1.75*fl*s;}
float lantern(vec4 l,float c,float sd,vec2 p,vec2 g,bool wall,float fl){if(l.w<=0.)return 0.;float r=length(p-l.xy);if(r>l.z)return 0.;
  float f=c>5.5?1.:c>4.5?.78+.22*ns(vec2(time*7.+sd*40.,sd)):c>3.5?.87+.13*ns(vec2(time*4.+sd*40.,sd)):c>1.5&&c<2.5?.78+.22*ns(vec2(time*7.+sd*40.,sd)):c>.5&&c<1.5?.7+.3*step(.45,h1(vec2(floor(time*9.),sd))):fl;
  float k=l.w*f*(1.-smoothstep(l.z*.25,l.z,r))/(1.+r*r*.45);if(wall)k*=smoothstep(-.12,.05,dot(g,(l.xy-p)/max(r,.01)));return k>.002?k*shade(l.xy,p,wall?min(.5,r*.5):.05):0.;}
/* 6 and 7: the lamps on the mechanic's machines, red and green, which do not flicker */
vec3 tint(float c){return c>6.5?vec3(.34,1.45,.48):c>5.5?vec3(1.75,.30,.20):c>4.5?vec3(1.55,.42,.30):c<.5?vec3(1.25,.80,.42):c<1.5?vec3(.62,.82,1.30):c<2.5?vec3(1.32,.70,.30):c<3.5?vec3(1.15,1.02,.84):vec3(1.30,.88,.50);}
/* four tones of a colour, darkest first, chosen by t */
vec3 ramp(vec3 a,vec3 b,vec3 c,vec3 e,float t){return t<.25?a:t<.5?b:t<.75?c:e;}
/* writing and pictures, out of one sheet of paint: x,y in pixels of it */
vec4 paint(vec2 xy){return texture2D(art,(floor(xy)+.5)/1024.);}
/* the same paint in another can: turned round the grey axis, and lighter or darker */
vec3 recolour(vec3 c,float t){float a=t*6.2831853,co=cos(a),si=sin(a);vec3 k=vec3(.57735);vec3 r=c*co+cross(k,c)*si+k*dot(k,c)*(1.-co);return clamp(r*(.8+.45*fract(t*7.13)),0.,1.);}
/* the district under a spot: x how much is painted, y water, z how much of the paint is the inspectors' old dates, w the floor:
   2 concrete, and on floor 2 its kind of place in the first decimal with the angle of its ways after it (grounds, below) */
vec4 zone(vec2 w){ w+=vec2((ns(w*.7+5.)-.5)*3.+ns(w*2.9+vec2(0.,8.))-.5,(ns(w*.7+vec2(60.,9.))-.5)*3.+ns(w*2.9+vec2(31.,0.))-.5); vec2 c=floor((w-ZO)/4.); if(c.x<0.||c.y<0.||c.x>7.||c.y>7.)return vec4(1.,0.,.3,0.); int k=int(c.y*8.+c.x); vec4 r=vec4(1.,0.,.3,0.); for(int i=0;i<64;i++){ if(i==k){ r=ZN[i]; } } return r; }
#ifndef HOUSE
/* Stone by stone: w the spot; gives the distance to the stone's edge and its number, its middle, and the middle of the stone over that edge. */
vec2 slab(vec2 p,out vec2 c,out vec2 nb){ vec2 i=floor(p),f=fract(p),mr=vec2(0.),mg=vec2(0.); float m=9.,id=0.; c=p; nb=p;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+h2(i+g)*.8+.1-f; float q=dot(r,r); if(q<m){ m=q; mr=r; mg=g; id=h1(i+g+3.3); } }
  float e=9.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y); if(x==0&&y==0)continue; vec2 r=g+h2(i+g)*.8+.1-f; float q=dot(.5*(mr+r),normalize(r-mr)); if(q<e){ e=q; nb=p+r; } }
  c=p+mr; return vec2(e,id); }
#ifndef FIRST
/* Running water, how high it stands at p: ripples drawn out along the way it runs (v), carried down it. They are carried a
   short way, let go and begun again, two sets in turn, so where a tunnel bends they never wind up. */
float drawn(vec2 p,vec2 v){vec2 s=v*.10;return (ns((p-s*1.5)*13.)+ns((p-s*.5)*13.)+ns((p+s*.5)*13.)+ns((p+s*1.5)*13.))*.25;}
float runs(vec2 p,vec2 v,float sp){float t=time*1.25+ns(p*.6)*.8,a=fract(t),b=fract(t+.5),k=abs(a*2.-1.);
  float x=drawn(p-v*sp*(a-.5)*.8+floor(t)*vec2(3.7,1.9),v)-.5, y=drawn(p-v*sp*(b-.5)*.8+floor(t+.5)*vec2(2.3,5.1)+40.,v)-.5; return .5+(x*(1.-k)+y*k)/sqrt(k*k+(1.-k)*(1.-k));}
/* how far it is to the middle of the nearest trodden way across open ground: one width all along, whatever the noise does */
float walk(vec2 w){ vec2 e=vec2(.12,0.); float a=ns(w*.17+21.), gx=ns((w+e.xy)*.17+21.)-a, gy=ns((w+e.yx)*.17+21.)-a; return abs(a-.5)/max(length(vec2(gx,gy))/.12,.035); }
/* floor 4's heaps: where the nearest one is, how big, and which way it was dragged from */
vec4 heap(vec2 w){ vec2 u=floor(w/6.4); float h=h1(u+17.); return vec4((u+.5)*6.4+(h2(u+3.)-.5)*2.4,h<.62?.75+1.0*h1(u+8.):0.,h1(u+23.)*6.2832); }
/* how thick the bones lie: in the heaps, and drifted against the walls where people pushed them out of the way */
float thick(vec2 w){ vec4 H=heap(w); float r=length(rot(w-H.xy,H.w)*vec2(.8,1.15)), a=H.z>0.?smoothstep(H.z,H.z*.45,r+.5*(ns(w*1.5)-.5)):0.;
  float d=D(w), b=smoothstep(.56,.10,d+.45*(ns(w*1.1+5.)-.5))*smoothstep(.36,.56,ns(w*.33+12.)); return max(a,b*.85); }
#endif
#endif
void main(){
  vec2 cell=vec2(floor(gl_FragCoord.x),floor(res.y-gl_FragCoord.y)), w=at0+(cell+.5)*M; float d=D(w);
  if(shut<=0.||-d>.62){gl_FragColor=vec4(0,0,0,1);return;}
  vec2 g=G(w); bool onlow=d<.06&&low(w); bool wall=d<.0&&!onlow; float in_=-d; vec2 p=w; if(d<.10&&!onlow)p=w+g*(.11-d);   /* under the coffin is lit as floor, not as a wall face */
  vec2 v=p-me; float L0=length(v), off=abs(mod(atan(v.y,v.x)-look+9.42477796,6.2831853)-3.14159265);
  float eye=0.; if(L0<Q.x&&(off<R.w||L0<1.2)) {eye=shade(me,p,wall?min(.5,L0*.5):.05); if(wall)eye*=smoothstep(-.12,.0,dot(g,(me-p)/max(L0,.01)));}
  if(eye<=0.){gl_FragColor=vec4(0,0,0,1);return;}
  float sight=max(1.-smoothstep(R.z,R.w,off),(1.-up)*step(L0,1.2));
  float fl=steady>.5?1.:1.-.035*ns(vec2(time*9.,3.));
  /* the flashlight: bright in its middle, spread round that, and falling off
     as the square of the distance, the way light does */
  float b=(.62*(1.-smoothstep(R.x,R.y,off))+.55*exp(-off*off/(hot*hot)))*(1.-smoothstep(Q.y*.42,Q.y,L0))/(1.+pow(L0/1.9,2.));
  float t1=lamp*up*up*(b*1.75*fl+.045*exp(-L0*1.1)*sight), pool=lamp*(1.-up)*.5*exp(-L0*L0*5.5);
  /* in loops, not written out four times each: the same light, and a sixth less for Windows' compiler to build */
  float l2=0., ob=0.; vec3 lc=vec3(0.);
  for(int i=0;i<4;i++){ float c=i==0?LC.x:i==1?LC.y:i==2?LC.z:LC.w, k0=lantern(L[i],c,i==0?LS.x:i==1?LS.y:i==2?LS.z:LS.w,p,g,wall,fl); l2+=k0; lc+=tint(c)*k0; }
  for(int i=0;i<4;i++)ob+=beam2(OB[i],i==0?OR.x:i==1?OR.y:i==2?OR.z:OR.w,p,g,wall,fl);
  float lit=(t1+pool+ob*sight+l2*1.25*sight+home*.80*max(1.-smoothstep(1.15,R.w,off),.55*step(L0,.9)))*eye*gain*shut;
  if(lit<.006){gl_FragColor=vec4(0,0,0,1);return;}
  /* the district, worked out only for a spot that can be seen (2026-12-20): asked before the eye, it cost every pixel
     near a wall four noises and a loop of 64, a fifth of the frame, for pixels that went on to be drawn black */
  vec4 zn=zone(w);
  float grain=h1(cell+floor(at0/M+.5)), n=ns(w*1.7)*.6+ns(w*5.1)*.4, big=ns(w*.31+40.); vec3 col; float spec=0.;
  if(!wall){
    float k=kind(w-g*(d+.16)), side=smoothstep(.95,.05,d);
    float hgt=0.; /* how high this bit of ground stands: water finds the low ones */ float tone=n*.75+grain*.22;
#ifdef HOUSE
    if(home>.5){ /* the tutorial's house (draw/house.js) */
      vec2 q=w-house; bool tiled=q.x<4.5&&(q.y<-.3||q.y>3.9), flag=q.x>6.5&&q.y>1.5; /* the kitchen and bathroom; the storeroom; page/tutorial.js has the plan */
      if(flag){ /* old flagstones round the hatch */
        float row=floor(w.y/.52), bx=w.x/.68+mod(row,2.)*.5; vec2 f=vec2(fract(bx)*.68,fract(w.y/.52)*.52); float id=h1(vec2(floor(bx),row));
        col=ramp(vec3(.30,.29,.27),vec3(.38,.365,.335),vec3(.45,.43,.395),vec3(.52,.50,.46),id*.5+n*.4+grain*.12); if(f.x<.03||f.y<.03)col*=.5; else if(f.x>.65||f.y>.49)col*=.86;
      } else if(!tiled){ /* oak boards, along the room, each its own length and colour */
        float row=floor(w.y/.145), s=h1(vec2(row,3.)), len=1.5+.6*s, bx=(w.x+s*7.)/len, id=h1(vec2(floor(bx),row)); vec2 f=vec2(fract(bx)*len,fract(w.y/.145)*.145);
        float gr=ns(vec2(w.x*3.+id*30.,w.y*52.))*.6+ns(vec2(w.x*11.,w.y*90.+id*9.))*.4;
        col=ramp(vec3(.33,.205,.115),vec3(.43,.28,.165),vec3(.51,.345,.21),vec3(.58,.41,.26),id*.55+gr*.45); if(f.y<.028||f.x<.028)col*=.55; else if(f.y>.118)col*=.93;
      } else { /* cement tiles, cream and brick, worn paler where people stand */
        vec2 t=w/.32, i=floor(t), f=fract(t); float id=h1(i+9.), odd=mod(i.x+i.y,2.);
        col=odd<.5?ramp(vec3(.55,.50,.41),vec3(.62,.57,.47),vec3(.67,.62,.52),vec3(.72,.67,.57),id*.6+n*.4):ramp(vec3(.36,.17,.12),vec3(.43,.21,.15),vec3(.48,.25,.18),vec3(.53,.29,.21),id*.6+n*.4);
        if(min(f.x,f.y)<.09)col=vec3(.34,.31,.26); col*=.94+.10*ns(w*1.3);
      }
    } else
#endif
#ifndef HOUSE
#ifndef FIRST
    if((floorK>1.5&&floorK<2.5)||zn.w>1.5){
      /* poured concrete, in bays, with a pale line painted along the foot of each wall to find the way out by */
      /* every bay on its own day. Cracks run from a bay's corners and rust runs from iron: bolts, drains, brackets; the line worn through */
      vec2 by=floor(w/3.2), j=fract(w/3.2); float bh=h1(by+3.);
      col=ramp(vec3(.235,.235,.225),vec3(.29,.29,.275),vec3(.335,.335,.32),vec3(.38,.38,.36),n*.55+grain*.28+.16*bh);
      float lo=min(j.x,j.y); if(lo<.010+.012*step(.66,ns(w*2.4)))col*=.50; else if(lo<.02)col*=1.05;
      vec2 q0=(j-.5)*3.2; float iron=0.;
      { vec2 s=sign(q0), u=1.6-abs(q0); float hc=h1(by*4.+s+70.); if(hc<.36){ /* a crack from a corner, thinning as it goes */
          float L1=.9+2.6*hc, aa=.42+1.9*fract(hc*13.7)*.42; vec2 c=rot(u,aa); float wob=(.34*(ns(vec2(c.x*1.4,hc*90.))-.5)+.10*(ns(vec2(c.x*6.,hc*50.))-.5))*smoothstep(0.,.4,c.x), t=c.x/L1;
          if(t>0.&&t<1.){ float v=abs(c.y-wob); if(v<.026*(1.-t)+.006)col*=.36; else if(v<.06*(1.-t))col*=.86; float v2=abs(c.y-wob-(c.x-L1*.42)*.7-.07*(ns(vec2(c.x*8.,4.))-.5)); if(t>.42&&t<.85&&v2<.016)col*=.46; } } }
      if(bh>.91){ vec2 c,nb; vec2 A=slab(w*2.3,c,nb); float r=length(c/2.3-(by+.5)*3.2); if(r<.95){ float fl0=fract(A.y*5.3); col*=fl0>.6?.74:fl0>.3?1.05:.90; if(A.x<.045)col*=.42; } } /* one bay broken in, by something dropped on it */
      else if(h1(by+41.)<.30&&bh>=.16){ /* where a machine was bolted down: its pad, and each bolt bleeding rust the way the floor falls */
        vec2 pq=h1(by+43.)<.5?q0:q0.yx; float pr=max(abs(pq.x)-.74,abs(pq.y)-.48); if(pr<0.)col*=1.13; if(abs(pr)<.016)col*=.60;
        vec2 bq=vec2(abs(pq.x)-.60,abs(pq.y)-.34); float bd=length(bq); vec2 bs=vec2(abs(q0.x)-(h1(by+43.)<.5?.60:.34),abs(q0.y)-(h1(by+43.)<.5?.34:.60)); float side2=sign(q0.y)*sign(q0.x)*.5+.5*sign(q0.y);
        float fy=q0.y>0.?bs.y:-bs.y, ln=.45+.55*h1(by+side2+46.); if(fy>0.&&fy<ln)iron=max(iron,step(abs(bs.x+.05*(ns(w*5.)-.5)),.05*(1.-fy/ln)+.012)*(1.-.6*fy/ln)); iron=max(iron,smoothstep(.13,.05,bd+.04*(ns(w*9.)-.5)));
        col=mix(col,vec3(.33,.175,.085)*(.75+.5*n),.80*iron); if(bd<.040)col=vec3(.085,.075,.07); }
      { float ta=floor(atan(g.y,g.x)*8./3.14159+.5)*3.14159/8., tu=dot(w,vec2(-sin(ta),cos(ta))), sg=floor(tu/1.9), hs=h1(vec2(sg,ta*9.+3.)); if(hs<.34){ /* run down the wall from a bracket, and out across the floor */
          float x=(fract(tu/1.9)-.5)*1.9+.14*(ns(w*2.6)-.5), ln=.5+2.6*hs, t=d/ln; if(t<1.){ float wd=.17*(1.-t)+.03; if(abs(x)<wd)col=mix(col,vec3(.31,.17,.085)*(.75+.5*n),(.72-.45*t)*step(.16,ns(w*vec2(7.)+3.))); else if(abs(x)<wd+.05)col*=.86; } } }
      if(bh<.16){ float r2=max(abs(q0.x),abs(q0.y)), an=atan(q0.y,q0.x), ray=ns(vec2(an*3.2,bh*99.)), ha=smoothstep(.25+1.25*ray,.1,length(q0)); col*=1.-.42*ha; /* a drain, and the dirt that has run to it */
        if(r2<.30&&r2>.23)col=mix(col,vec3(.30,.165,.085),.65*step(.35,ns(w*6.)));
        if(r2<.23)col=r2>.19?vec3(.20,.17,.15):fract(q0.x*15.)<.42?vec3(.24,.20,.175):vec3(.02); hgt=-.6*ha; }
      if(d>.17&&d<.25){ float wear=ns(w*2.1+5.)*.65+ns(w*7.)*.35; if(wear>.40)col=mix(col,vec3(.66,.71,.56),wear>.50?.80:.38); }
    } else if(floorK>2.5){
      /* floor 4: bones in heaps and against the walls, plain trodden dust between them, and in a room the way worn round its pit */
      col=ramp(vec3(.41,.378,.325),vec3(.465,.432,.373),vec3(.515,.482,.42),vec3(.56,.528,.468),n*.34+grain*.36+.16);
      float th=thick(w), tr=walk(w)+.16*(ns(w*2.3)-.5)+.10*(ns(w*7.)-.5);
      { float pk=smoothstep(.46,.20,tr)*(1.-smoothstep(.0,.2,th)); col=mix(col,vec3(.43,.395,.335)*(.88+.24*n),.55*pk); /* where they walked: scuffed, not painted */
        vec2 fu=floor(w*3.4), fc=rot(fract(w*3.4)-.5,h1(fu+4.)*6.28); float ft=length(fc*vec2(.75,2.1)); if(h1(fu+61.)<.42*pk){ if(ft<.24)col*=.86; else if(ft<.33)col*=1.06; }
        if(pk<.05&&tr<.62&&ns(w*3.+8.)>.5)col*=1.05; }
      { vec4 H=heap(w); if(H.z>0.){ vec2 c=rot(w-H.xy,H.w); c.y+=.16*sin(c.x*1.1+H.w)+.06*(ns(w*2.)-.5); float on=step(H.z*.4,c.x)*step(c.x+.7*ns(w*3.),H.z+2.1); /* dragged here: two heels */
          if(on>.5&&abs(c.y)<.15)col=mix(col,vec3(.40,.362,.30)*(.9+.2*n),.55); float t=abs(abs(c.y)-.085); if(on>.5&&t<.020&&ns(w*5.)>.22)col*=.70; else if(on>.5&&t<.048&&ns(w*5.)>.4)col*=1.07; } }
      float best=1.; vec3 rm=vec3(0.);
      for(int i=0;i<4;i++){ if(RM[i].z<=0.)continue; float q=length(w-RM[i].xy)/RM[i].z; if(q<best*2.2&&rm.z<=0.)rm=RM[i]; }
      if(rm.z>0.&&th<.3){ vec2 q=w-rm.xy; float R=length(q), a=atan(q.y,q.x); /* round and round the pit: nobody walks a perfect circle */
        for(int i=0;i<3;i++){ float f=float(i), hh=h1(rm.xy+f), rr=rm.z+.17*f*f+.16*sin(a+hh*6.)+.10*sin(a*2.+hh*20.)+.05*sin(a*5.+hh*40.), wd=.25-.06*f, o=abs(R-rr)+.10*(ns(w*4.+f*9.)-.5), used=f<.5?1.:smoothstep(.42,.60,ns(vec2(cos(a),sin(a))*1.3+hh*30.));
          if(used<.1)continue; if(o<wd){ col=mix(col,vec3(.375,.338,.28)*(.90+.2*n),.74*used*smoothstep(wd,wd-.07,o));
            float st=a*rm.z/.36+hh*5., s=mod(floor(st),2.)*2.-1.; vec2 c=vec2((fract(st)-.5)*.36,R-rr-s*.085); float sh=length(c*vec2(.62,1.55)); if(sh<.066&&h1(vec2(floor(st),f+4.))<.62*used)col*=sh<.045?.80:.90; }
          else if(o<wd+.06&&ns(w*5.)>.45)col*=1.+.09*used; } }
      col*=1.-.30*smoothstep(.1,.8,th); col=mix(col,vec3(.60,.565,.49)*(.82+.3*n),.40*smoothstep(.02,.35,th)*(1.-smoothstep(.45,.8,th))); /* bone dust round a heap, its own shadow in it */
      /* five layers of bones. The loop only finds the top one here and the shadows lying on it; it is drawn once, after */
      vec4 bone=vec4(0.); vec2 bc=vec2(0.); float dim=1.; /* 1 a skull or 2 a long bone, its number, how light its layer is, how far to its edge; the spot in it; the shadows */
      for(int i=0;i<5;i++){ float f=float(i), S=1.92+.13*f; vec2 o=rot(w,.4+f*1.27)*S+f*3.7, u=floor(o); vec2 cw=rot((u+.5-f*3.7)/S,-(.4+f*1.27)); float h=h1(u+f*13.), far=length(w-cw);
        if(far>.27)continue; float tk=thick(cw); if(h>tk*.95+.0015)continue; float h2_=h1(u+f*7.+40.), up=.80+.07*f; vec2 c=rot(w-cw,h2_*6.2832);
        if(h2_*7.-floor(h2_*7.)<.17&&tk>.25){ float r=length(c/vec2(.092,.078)); if(r<1.){ bone=vec4(1.,0.,up,r); bc=c; dim=1.; } else if(r<1.32)dim*=.55; continue; }
        float L2=.11+.10*h1(u+9.), m=min(max(abs(c.x)-L2,abs(c.y)-.016),length(vec2(abs(c.x)-L2,abs(c.y)-.018))-.027);
        if(m<0.){ bone=vec4(2.,h1(u+6.),up,0.); bc=c; dim=1.; } else if(m<.024)dim*=.56; }
      if(bone.x>1.5)col=mix(vec3(.52,.455,.33),vec3(.74,.675,.53),bone.y)*bone.z*(bc.y>.004?.80:1.)*(.94+.12*grain); /* a long bone, knuckled at both ends */
      else if(bone.x>.5){ col=ramp(vec3(.42,.36,.25),vec3(.58,.51,.37),vec3(.68,.61,.46),vec3(.77,.70,.55),1.05-bone.w*.75+.15*grain-.1*bc.y/.08)*bone.z; if(length(vec2(bc.x-.048,abs(bc.y)-.032))<.021)col=vec3(.10,.075,.05); } /* a skull */
      col*=dim;
      col*=1.+.16*smoothstep(.45,.1,d+.2*ns(w*2.)); /* drifted up against the bones */
    } else
#endif
    {
      /* floors 1 to 3: dust and slabs. pc says what kind of place (floor 2): 1 tubes, 2 bare-rock caves, 3 the quarry's
         own workings, 4 ossuary, 5 cellars, 6 the long-wall ways */
      /* where two kinds of ground meet, which one a hand-sized lump belongs to is its own affair, so they break into each other */
      vec3 lm=stones(w*3.1+17.); vec4 zj=zn; if(fract(zn.w)>.01)zj=zone(w+(vec2(lm.z,fract(lm.z*7.31))-.5)*1.9); float pz=fract(zj.w)*10.+.01, pc=floor(pz), pa=floor(fract(pz)*20.)/16.*1.570796; /* and the angle its ways were dug at */
      col=ramp(vec3(.255,.215,.165),vec3(.335,.285,.215),vec3(.415,.355,.265),vec3(.48,.415,.315),tone);
      float sl=big+ns(w*.9)*.22, sm=smoothstep(.57,.80,sl)*smoothstep(.14,.46,d+.16*ns(w*2.7));
      float lump=.10+.34*side*ns(w*1.3+9.);
#ifndef FIRST
      if(pc>.5&&pc<1.5){
        /* tubes: fine silt the water left, in long ripples, and smooth scooped rock where it is bare */
        col=ramp(vec3(.30,.265,.21),vec3(.36,.32,.255),vec3(.41,.37,.30),vec3(.45,.41,.335),n*.6+grain*.18+.1);
        float rp=fract(d*3.2+ns(w*.8)*3.+ns(w*2.3)*.5); float rk=smoothstep(.38,.62,ns(w*1.1+14.)); if(rp<.16)col*=1.-.17*rk;else if(rp<.32)col*=1.+.09*rk;
        if(sl>.64){vec3 c=stones(w*vec2(2.3,2.7)+ns(w*1.7)*.6);col=ramp(vec3(.27,.25,.215),vec3(.33,.305,.265),vec3(.39,.365,.315),vec3(.45,.42,.365),c.x*.95+n*.25+grain*.12);}
        lump=.015;
      } else if(pc>1.5&&pc<2.5){
        /* canyons, braids, joints: the rock breaks in blocks and steps down from the walls, and the water's stones lie in the channel at the bottom */
        vec2 c,nb, rw=rot(w,pa+.35)+(vec2(ns(w*1.1),ns(w*1.1+30.))-.5)*.30; vec2 K=vec2(.78,1.35); vec2 A=slab(rw*K,c,nb); c=rot(c/K,-(pa+.35)); nb=rot(nb/K,-(pa+.35));
        float la=floor(clamp((D(c)+(ns(c*.30+60.)-.5)*3.4)*1.35,0.,3.)), lb=floor(clamp((D(nb)+(ns(nb*.30+60.)-.5)*3.4)*1.35,0.,3.)), e=A.x/1.05;
        col=ramp(vec3(.255,.24,.21),vec3(.31,.29,.255),vec3(.36,.335,.292),vec3(.41,.385,.338),n*.55+grain*.22+.30*A.y-.02)*(1.10-.09*la);
        float ro=.5+.5*ns(w*2.7+11.);
        if(la<2.5){ /* a step of rock: its foot in shadow, its lip worn pale */
          if(lb>la){ if(e<.045)col*=1.26; } else if(lb<la){ if(e<.13*ro)col*=.40; else if(e<.21*ro)col*=.74; } else if(e<.013&&ns(w*1.2+3.)>.46)col*=.60;
          vec2 j=rot(w,pa+1.15); float jl=abs(fract(j.x/2.9+.05*ns(w*.8))-.5)*2.9; if(jl<.014&&ns(j*vec2(.4,.55)+7.)>.52)col*=.45; /* the rock's own joints: long, straight, all one way */
          hgt=1.1-.5*la;
        } else { /* the channel: cobbles packed under the step, gravel, then sand where the water slowed */
          float foot=lb<la?e:.5, sand=smoothstep(.50,.62,ns(rot(w,pa)*vec2(.55,1.3)+70.)+.12*(ns(w*4.)-.5))*smoothstep(.12,.3,foot);
          col=ramp(vec3(.25,.222,.18),vec3(.305,.272,.222),vec3(.355,.318,.262),vec3(.40,.36,.30),n*.5+grain*.4); hgt=-.8;
          vec3 b1=stones(w*3.3+9.), b2=stones(w*7.+2.);
          if(sand<.5){ if(b2.x<.40)col=mix(vec3(.25,.232,.20),vec3(.43,.40,.35),b2.z)*(1.16-b2.x*1.1); else col*=.56;
            if(b1.z>.60-.35*smoothstep(.5,.0,foot)){ if(b1.x<.37)col=mix(vec3(.29,.268,.232),vec3(.49,.458,.40),fract(b1.z*9.7))*(1.22-b1.x*1.25); else if(b1.x<.47)col*=.46; } }
          else { float rp=fract(dot(rot(w,pa),vec2(5.2,0.))+1.6*ns(w*1.3)); if(rp<.2&&sand>.8)col*=.91; if(b2.z>.93&&b2.x<.27)col*=1.22; }
          if(lb<la&&e<.12*ro)col*=.45; }
        lump=.05+.1*side;
      } else if(pc>3.5&&pc<4.5){
        /* ossuary: dark earth trodden hard, crumbs of bone in it, and square flags down the middle */
        col=ramp(vec3(.17,.135,.10),vec3(.225,.18,.135),vec3(.275,.225,.17),vec3(.325,.27,.205),tone);
        if(sm>.25){ vec4 ly=lay(w,pa,1.935); vec2 f=ly.xy*1.55; f.x+=.5*mod(floor(f.y),2.); vec2 i=floor(f)+floor(ly.w*97.),q=fract(f); float e=min(min(min(q.x,1.-q.x),min(q.y,1.-q.y)),ly.z*1.55), id=h1(i); if(id<sm*1.1&&e>.05+.03*ns(w*6.)){col=ramp(vec3(.27,.24,.195),vec3(.32,.285,.235),vec3(.37,.33,.27),vec3(.42,.375,.31),id*.4+n*.4+grain*.15);if(e<.10)col*=1.1;} }
        vec2 u=floor(w*8.); float a=h1(u)*3.14159; vec2 c=fract(w*8.)-.5; c=vec2(c.x*cos(a)+c.y*sin(a),c.y*cos(a)-c.x*sin(a)); if(h1(u+3.)<.012+.13*side&&abs(c.x)<.30&&abs(c.y)<.12)col=mix(vec3(.46,.40,.29),vec3(.66,.59,.44),h1(u+6.));
        lump=.02;
      } else if(pc>4.5&&pc<5.5){
        /* cellars: laid paving in courses, worn, a stone gone here and there and the earth showing */
        vec4 ly=lay(w+(vec2(ns(w*1.3),ns(w*1.3+20.))-.5)*.10,pa,3.12); vec2 wp=ly.xy; float row=floor(wp.y/.78), sd=floor(ly.w*97.), wid=.70+.35*h1(vec2(row,2.+sd)), uu=wp.x/wid+h1(vec2(row,5.+sd)); vec2 f=vec2(fract(uu)*wid,fract(wp.y/.78)*.78); float id=h1(vec2(floor(uu)+sd,row)); float e=min(min(min(f.x,wid-f.x),min(f.y,.78-f.y)),ly.z)-.05*h1(vec2(id,3.))*ns(w*5.);
        float gone=step(.60,ns(vec2(floor(uu)+sd,row)*.45+50.)*.7+id*.35)*step(sl,.70); col*=.86;
        if(gone<.5&&e>.02){ col=ramp(vec3(.285,.265,.23),vec3(.34,.315,.275),vec3(.39,.365,.32),vec3(.435,.41,.36),id*.45+n*.4+grain*.15); if(e<.05)col*=1.09; if(h1(vec2(id,8.))<.22&&abs(f.x-wid*.5+(f.y-.39)*.6+.10*(ns(w*6.)-.5))<.016)col*=.55; } else if(gone<.5&&e>-.01)col*=.74;
        lump=.02+.08*side;
      } else
#endif
      {
        /* the quarry's paving: big stones and small, whole at the middle, broken at its edge, and the bed left where one has gone.
           It stops short of the wall, so the two never read as one thing. Which stones are there is flag() in core.js: change both */
        vec2 c,nb, wq=w+(vec2(ns(w*1.3),ns(w*1.3+30.))-.5)*.20, K=vec2(.88,1.16); vec2 A=slab(wq*K,c,nb); c/=K; float e=A.x/1.0, id=A.y, jw=.016+.024*ns(w*3.3);
        float keep=smoothstep(.42,.74,ns(c*.31+40.)+ns(c*.9)*.22)*smoothstep(.12,.50,D(c)+.1), gone=step(keep*1.45,id), bed=gone*step(.30,keep);
        if(fract(id*17.3)<mix(.98,.30,keep)){ vec2 c2,n2; vec2 B=slab(wq*(1.75+.9*(1.-keep))+id*9.,c2,n2); float e2=B.x/2.2+jw-.011; e=min(e,e2); if(B.y>keep*1.5)gone=1.; id=fract(B.y*.6+id*.4); } /* cracked into pieces, more of them the nearer the edge, and some pieces gone */
        float worn=smoothstep(.5,1.3,d);
        if(gone<.5&&e>jw){ col=ramp(vec3(.295,.27,.23),vec3(.35,.322,.277),vec3(.405,.375,.322),vec3(.455,.42,.362),id*.62+n*.22+grain*.14+.07*worn-.04); if(e<jw+.030)col*=1.10; vec2 sd2=nb/K-c; if(e<jw+.05&&sd2.y>0.)col*=.86; hgt=.35+.9*(id-.3);
          if(fract(id*29.)<.10&&abs(dot(w-c,normalize(vec2(id-.5,.35)))+.10*(ns(w*4.)-.5))<.011)col*=.52; }
        else if(gone<.5){ col*=.58; hgt=-.7; }
        else if(bed>.5){ col*=A.x<.07?.66:.88; hgt=-.8; } /* a stone lifted, its bed still there */
        else { vec3 ch=stones(w*4.4+5.); if(ch.z<.42*smoothstep(.02,.25,keep)){ if(ch.x<.34)col=mix(vec3(.30,.275,.235),vec3(.45,.415,.355),ch.z*2.)*(1.2-ch.x); else if(ch.x<.44)col*=.6; } } /* chips of them, trodden out into the dust */
        lump=.012+.50*side*side*ns(w*1.3+9.);
#ifndef FIRST
        if(pc>2.5&&pc<3.5){ /* galleries and the old diggings: pick strokes all one way in patches, and chippings underfoot */
          vec2 pt=floor(w*.8+ns(w*1.1)*.5); float an=h1(pt)*3.14159, st=fract((w.x*cos(an)+w.y*sin(an))*6.), cr=ns(w*3.+pt*7.); if(st<.16&&cr>.48)col*=.76; else if(st<.28&&cr>.48)col*=1.08;
          lump=.20+.40*side*ns(w*1.3+9.); }
#endif
        if(pc>6.5){ /* the ordinary tunnels of floor 2: older and rougher than floor 1's. Dark earth, one worn line down the middle, loose stone at the sides */
          col=mix(col,ramp(vec3(.165,.125,.09),vec3(.225,.172,.125),vec3(.285,.222,.165),vec3(.345,.275,.205),tone),.80);
          float line=smoothstep(.40,.64,d+.22*(ns(w*1.6)-.5))*(1.-smoothstep(1.3,2.0,d)); col=mix(col,vec3(.45,.395,.31)*(.82+.3*n),.72*line);
          vec3 k2=stones(w*3.4+31.); float loose=smoothstep(.60,.12,d+.2*ns(w*1.9)); if(k2.z<.62*loose+.015){ if(k2.x<.30)col=mix(vec3(.27,.23,.175),vec3(.47,.41,.325),k2.z*1.7)*(1.2-k2.x*1.3); else if(k2.x<.40)col*=.5; }
          lump=.06+.22*side; }
#ifndef FIRST
        else if(pc>5.5){ /* a path trodden pale down the middle of each way, offcuts left along both sides */
          float path=smoothstep(.34,.52,d+.16*(ns(w*2.)-.5)); col=mix(col*.68,col*1.10+.02,path); lump=mix(.80,.02,path); }
#endif
      }
      vec3 q=stones(w*7.+3.); if(q.z>1.-lump){if(q.x<.24)col=mix(vec3(.34,.30,.24),vec3(.56,.50,.40),q.z*1.4-.4)*(1.15-q.x);else if(q.x<.33)col*=.6;}
    }
#else
    {}
#endif
    /* Ground made for one place. SP is where (x, y), what (1 a way down, 2 the wall of the Innocents, 3 the Rue d'Enfer plaque,
       4 the gravediggers' own way, 5 the crypt) and which way it faces. The plaque's is the same all round it, on purpose: nothing
       on the ground may give away the way behind the wall. Where the third gravedigger lies is not marked at all.
       Which place the spot is in is found first, and its ground drawn once after (2026-12-22): with all of it inside the loop,
       Windows' shader compiler wrote it out six times over (README, "The light on Windows"). */
    vec4 S=vec4(0.), Sw=vec4(0.);
    for(int i=0;i<6;i++){ vec4 s=SP[i]; vec2 q=rot(w-s.xy,s.w), a=abs(q);
      if(s.z>.5&&s.z<1.5){ if(length(q)<=2.3)Sw=s; }
      else if(s.z>1.5&&(s.z<2.5?a.x<=2.97&&a.y<=4.:s.z<3.5?a.y<=2.6&&q.x>=-.22&&q.x<=2.:s.z<4.5?q.x>=.95&&q.x<=38.&&abs(q.y-3.75)<=10.2:a.x<=3.9&&a.y<=3.2))S=s; }
#ifndef HOUSE
    if(S.z>1.5){ vec2 q=rot(w-S.xy,S.w); float R=length(q);
      if(S.z<2.5){ /* the Innocents: square flags laid to the wall and from it to the wall across, closed at each end by a kerb; hollowed by
        two centuries of people standing there, soot and wax under the torches (Ric, 2026-12-20: they were a skewed, ragged patch) */
        float ex=2.97-abs(q.x); vec2 f; float e, id; bool kerb=ex<.27;
        if(kerb){ f=vec2(q.y/.99+.25,0.); e=min(min(fract(f.x),1.-fract(f.x))*.99,min(ex,.27-ex)); id=h1(vec2(floor(f.x),sign(q.x)*3.+50.)); }
        else { f=vec2(q.x/.6,q.y/.6+.35); f.x+=.5*mod(floor(f.y),2.); vec2 c=fract(f); e=min(min(min(c.x,1.-c.x),min(c.y,1.-c.y))*.6,ex-.27); id=h1(floor(f)+60.); }
        col=ramp(vec3(.29,.27,.235),vec3(.345,.325,.285),vec3(.40,.375,.33),vec3(.455,.43,.38),id*.45+n*.35+grain*.12+(kerb?.12:0.)); if(e<.02)col*=.50; else if(e<.05)col*=1.08;
        if(!kerb&&h1(vec2(id,8.))<.14&&abs(fract(f.x)-.5+(fract(f.y)-.5)*.6+.2*(ns(w*6.)-.5))<.03)col*=.6;
        float hol=length((q-vec2(0.,1.15))*vec2(.75,1.25)); if(e>=.02)col*=1.+.18*smoothstep(1.2,.2,hol);
        col=mix(col,vec3(.37,.315,.235)*(.8+.35*n),.6*smoothstep(.42,.05,d+.25*ns(w*3.))); /* dust along the foot of the walls */
        vec3 wx=stones(w*9.+3.); float so=.2*ns(w*5.); for(int k=0;k<2;k++){ vec2 t=q-vec2(k==0?-1.3:1.3,.25); col*=1.-.50*smoothstep(.75,.1,length(t)+so); if(length(t)<.62&&wx.z>.72&&wx.x<.27)col=vec3(.60,.53,.39)*(1.15-wx.x); }
      }
#ifndef FIRST
      else if(S.z<3.5){ /* the plaque: small setts laid along the passage from wall to wall, a kerb at each end, trodden smooth where people have
        stopped to read it. It runs as far one way as the other (q.y), past the hidden way's mouth, so nothing in it points there */
        float ex=2.6-abs(q.y); float e, id; bool kerb=ex<.2;
        if(kerb){ float f=q.x/.62+.3; e=min(min(fract(f),1.-fract(f))*.62,min(ex,.2-ex)); id=h1(vec2(floor(f),sign(q.y)*3.+70.)); }
        else { vec2 f=vec2(q.y/.32,q.x/.3); f.x+=.5*mod(floor(f.y),2.); vec2 c=fract(f); e=min(min(min(c.x,1.-c.x)*.32,min(c.y,1.-c.y)*.3),ex-.2); id=h1(floor(f)+80.); }
        col=ramp(vec3(.30,.27,.22),vec3(.365,.33,.275),vec3(.425,.39,.325),vec3(.48,.445,.375),id*.5+n*.3+grain*.12+(kerb?.1:0.)); col*=1.+.12*smoothstep(1.3,.2,R); if(e<.018)col*=.50;
        col=mix(col,vec3(.36,.31,.235)*(.8+.35*n),.55*smoothstep(.30,.05,d+.2*ns(w*3.))); /* dust along the foot of the walls */
      } else if(S.z<4.5){ /* the gravediggers' way: raw earth, the cuts of their spades, and the lime they put on the dead */
        col=ramp(vec3(.135,.10,.072),vec3(.19,.142,.102),vec3(.245,.188,.137),vec3(.305,.238,.175),tone);
        vec2 pt=floor(w*1.15+.5*ns(w*1.2)); vec2 c=rot(w,h1(pt+12.)*3.14159); float st=fract(c.x*4.2); vec2 bl=vec2(st,fract(c.y*3.1+.5*h1(vec2(floor(c.x*4.2),4.)))); if(h1(pt+6.)<.6&&bl.y<.8){ if(st<.13)col*=.55; else if(st<.26)col*=1.18; }
        vec3 cl=stones(w*6.+2.); if(cl.z>.80-.25*side&&cl.x<.28)col=mix(vec3(.17,.125,.09),vec3(.31,.24,.175),cl.z)*(1.2-cl.x);
        float li2=ns(w*.8+90.)*.7+ns(w*3.1+4.)*.3; if(li2>.66)col=mix(col,vec3(.60,.585,.535),(li2>.73?.50:.24)*(.6+.4*step(.4,grain))); /* lime */
      } else { /* the crypt: black and white stone laid cornerwise, a plain border, a path worn round the coffin, dust in the corners */
        float bx=min(3.05-abs(q.x),2.35-abs(q.y)); float id,e,dark;
        if(bx>0.){ vec2 f=rot(q,.785398)/.52, u=floor(f), c=fract(f); e=min(min(min(c.x,1.-c.x),min(c.y,1.-c.y))*.52,bx); id=h1(u+20.); dark=mod(u.x+u.y,2.); }
        else { vec2 f=(abs(q.x)-3.05>abs(q.y)-2.35?q.yx:q.xy)/vec2(.86,1.); e=min(min(fract(f.x),1.-fract(f.x))*.86,-bx); id=h1(vec2(floor(f.x),9.)); dark=.35; }
        vec3 pale=ramp(vec3(.43,.405,.35),vec3(.49,.465,.405),vec3(.545,.52,.46),vec3(.60,.575,.515),id*.4+n*.4+grain*.12), slate=ramp(vec3(.105,.105,.11),vec3(.135,.135,.14),vec3(.165,.165,.17),vec3(.20,.20,.20),id*.4+n*.4+grain*.15);
        col=dark>.9?slate:dark>.1?mix(slate,pale,.42):pale; if(e<.016)col*=.45; if(h1(vec2(id,3.))<.20&&abs(fract(q.x*.9+q.y*.7+.25*ns(w*3.))-.5)<.012)col*=.5;
        float rd=length(q*vec2(1.,.8)); float tr=smoothstep(.45,.0,abs(rd-1.45)); col*=1.+.14*tr; float du=smoothstep(.95,.1,d+.45*ns(w*1.5))*(1.-tr); col=mix(col,vec3(.40,.36,.295)*(.85+.3*n),.72*du); }
#endif
    }
#endif
    if(Sw.z>.5){ /* a way down: a ring of cut stones round it, polished by everybody who has climbed in and out, and the ground worn pale about it */
      vec2 q=rot(w-Sw.xy,Sw.w); float R=length(q), wn=R+.35*(ns(w*2.2)-.5); col=mix(col,vec3(.47,.425,.345)*(.80+.3*n),.55*smoothstep(2.1,1.0,wn));
      float an=atan(q.y,q.x)/6.28318*11.+h1(Sw.xy)*3., id=h1(vec2(floor(an),floor(Sw.x))); float e=min(fract(an),1.-fract(an))*R*.571; if(R<1.02+.05*id&&R>.40){ col=ramp(vec3(.36,.335,.285),vec3(.42,.39,.335),vec3(.48,.45,.39),vec3(.54,.51,.45),id*.45+n*.3+grain*.12+.15*smoothstep(1.,.6,R)); if(e<.022||R>.985+.05*id)col*=.45; else if(e<.05)col*=1.08; } }
#ifndef HOUSE
    if(k>4.5&&k<5.5&&d<1.1){ /* what has come off the bone walls */
      vec2 u=floor(w*5.5); float a=h1(u)*3.14159; vec2 c=fract(w*5.5)-.5; c=vec2(c.x*cos(a)+c.y*sin(a),c.y*cos(a)-c.x*sin(a)); if(h1(u+9.)<.34*(1.1-d)){float e=max(abs(c.x)-.34,abs(c.y)-.075);e=min(e,length(abs(c)-vec2(.33,.05))-.10);if(e<0.)col=mix(vec3(.50,.43,.30),vec3(.72,.65,.49),h1(u+4.))*(.8+.3*grain);else if(e<.06)col*=.5;}
    }
#ifndef FIRST
    if(k>12.5&&k<13.5&&d<.9){ /* earth spilled from the third man's mound: dark crumbs, thinning out from its foot */
      vec3 q=stones(w*9.+7.); float sp=1.-d/.9; if(q.z>1.-.75*sp)col=mix(vec3(.10,.07,.045),vec3(.24,.17,.11),q.z*1.3-.3)*(1.1-q.x*.6); else col=mix(col,vec3(.16,.11,.07),.55*sp*sp);
    }
#endif
#endif
    /* pictures somebody painted or cut into the floor */
    for(int i=0;i<8;i++){ float id=i==0?DI.x:i==1?DI.y:i==2?DI.z:i==3?DI.w:i==4?DJ.x:i==5?DJ.y:i==6?DJ.z:DJ.w; if(id<0.)continue; vec4 P=DP[i]; float sc=1.+fract(id*.37)*.0; float idd=floor(id); vec2 q=w-P.xy; vec2 xy=vec2(dot(q,P.zw),dot(q,vec2(-P.w,P.z)))/M+64.;
      if(xy.x>=0.&&xy.y>=0.&&xy.x<128.&&xy.y<128.){vec4 c=paint(xy+vec2(mod(idd,8.)*128.,512.+floor(idd/8.)*128.)); if(c.a>.5){float worn=ns(w*2.3+idd)*.55+grain*.25; vec3 pc=idd>7.5?recolour(c.rgb,fract(id)):c.rgb; if(worn<.62)col=mix(col,pc*(idd>6.5&&idd<7.5?1.:.92),idd>6.5&&idd<7.5?1.:.9);}}}
    /* water: lying in the low places, or over everything */
#ifndef HOUSE
    float wet=ns(w*.42+70.)*.72+ns(w*1.5+11.)*.28;
    /* no water on the paving at the Innocents and the plaque, and puddles shrink back from its ends (dry in core.js: change both) */
    for(int i=0;i<6;i++){ vec4 S=SP[i]; if(S.z<1.5||S.z>3.5)continue; vec2 q=rot(w-S.xy,S.w);
      if(S.z<2.5){ if(abs(q.y)<4.)wet-=.4*(1.-smoothstep(2.97,4.2,abs(q.x))); } else if(q.x>-.22&&q.x<2.)wet-=.4*(1.-smoothstep(2.6,3.5,abs(q.y))); }
    wet*=1.-home; vec3 mud=vec3(.15,.115,.08)*(.75+.45*n);
    if((floorK>.5&&floorK<1.5)||zn.y>.5){ vec3 col0=col; col=mix(col,mud,.85); /* the dry islands in it are mud */ /* standing water over all of it (the flooded level, or a wet district): dark, a little of the floor under it, and the light lying on top in ripples */
/* shallows with the ground showing, deeps with nothing showing, silt by the walls, and light lying in patches */
      float dp=smoothstep(.40,.66,ns(w*.17+20.)*.7+ns(w*.6+3.)*.3)*smoothstep(.15,1.0,d), e=1.-smoothstep(.86,.89,wet)*step(.62,ns(w*.2));
      vec3 bed=mix(col0,mud*1.5,.35+.5*smoothstep(.55,.1,d)); float bg=dot(bed,vec3(.3,.55,.15)); vec3 shal=mix(vec3(bg),bed,.45)*vec3(.27,.40,.41)+vec3(.0,.012,.016), deep=vec3(.014,.027,.032);
      float step3=floor((dp+.18*(grain-.5))*4.+.5)/4.; col=mix(col,mix(shal,deep,step3),e*smoothstep(.0,.10,d));
      float gust=smoothstep(.42,.70,ns(w*.55+vec2(time*.05,-time*.03)));
      float rip=ns(w*vec2(3.2,7.)+vec2(time*.22,time*.35))*.75+ns(w*vec2(9.,15.)-vec2(time*.4,time*.2))*.25; float crest=smoothstep(.61,.63,rip)-smoothstep(.645,.67,rip);
      float shore=step(.10,d)*step(d,.10+.05*ns(w*4.+time*.1));
      spec=e*(crest*(.10+.90*gust)*(.42+.16*dp)+shore*.12+.06*b)*exp(-L0*.22);
#ifndef FIRST
      /* the water running from the floodgate: this water itself moving, not marks laid over it (Ric, 2026-12-25: "make the water
         flowing actually look like the watter flowing not just pixels over the normal water"). Nothing stands dry in it. */
      if(FL.z>0.){ vec4 fw=texture2D(flow,(w-FL.xy)/FL.zw); float fs=fw.b, on=smoothstep(.03,.20,fs); if(on>0.){
        /* it pours out of the gate's mouth and opens as it goes; the water either side of that is slacker (Ric, 2026-12-25: "it should
           be coming from where the gate is on the machine"). Then it wanders as it runs, or it is spokes and not water */
        vec2 gp=w-GT.xy; float go=max(dot(gp,GT.zw),0.), ga=abs(dot(gp,vec2(-GT.w,GT.z))), gr=length(gp);
        float pour=exp(-go*.8)*smoothstep(.36+.42*go,.16+.24*go,ga), slack=smoothstep(.40+.7*go,.85+1.1*go,ga)*smoothstep(3.2,1.4,gr);
        vec2 fv=normalize(mix(fw.rg*2.-1.,normalize(gp+GT.zw*.42),smoothstep(4.,1.6,gr))+1e-4);
        float turn=((ns(w*.75+vec2(time*.13,-time*.09))-.5)*1.5+(ns(w*2.1+vec2(-time*.31,time*.27)+30.)-.5)*1.1)*(1.-.7*pour); fv=vec2(fv.x*cos(turn)-fv.y*sin(turn),fv.x*sin(turn)+fv.y*cos(turn));
        fs=min(1.,fs*(1.-.6*slack)+.3*pour); float fh=runs(w,fv,.7+2.9*fs)+.09*pour, hard=smoothstep(.15,.75,fs), swell=ns(w*1.1+vec2(time*.31,-time*.23));
        float lev=floor(clamp((fh-.5)*3.2+.5+(swell-.5)*.35+.10*(grain-.5),0.,1.)*5.+.5)/5.;
        vec3 body=mix(vec3(.018,.034,.038),vec3(.115,.185,.185),lev); body=mix(shal,body,.55+.35*hard);
        float top=.665-.055*hard-.10*(swell-.5)-.05*hard*smoothstep(.32,.08,d); /* it breaks white where it runs hardest, in gusts, and along the walls: thin at a ripple's edge, thinner over its back */
        float foam=(smoothstep(top,top+.012,fh)-.72*smoothstep(top+.03,top+.055,fh))*(.45+.55*step(.38,ns(w*17.+fh*9.)));
        col=mix(col,mix(body,vec3(.36,.44,.43),foam*(.35+.55*hard)),on*smoothstep(.0,.10,d));
        spec=mix(spec,(smoothstep(.55,.60,fh)*.05+foam*(.05+.15*hard)+.04*b)*exp(-L0*.22),on); } }
#endif
    }
    /* puddles and mud. WHERE they are is floorAt in core.js (wet over .70 is water, over rim mud): change one, change both. Clean
       water over stone in one place, a mud hole in another, and every step between; P says which */
    else if(wet>.53&&d>.12&&floorK<2.5&&zn.y<.5){
      float conc=step(1.5,zn.w)+step(1.5,floorK), P=conc>.5?0.:smoothstep(.42,.66,ns(w*.23+90.)*.8+ns(w*.8+7.)*.2);
      float fr=wet+.030*(ns(w*4.3)-.5)+.016*(ns(w*12.)-.5)-.034*hgt*(1.-.75*P), rim=mix(.705,.585,P*P*(.65+.35*ns(w*.9+3.)));
      col*=1.-.34*smoothstep(rim-.075,rim+.02,fr+.02*(ns(w*2.)-.5)); /* damp */
      if(P<.55){ float ln=ns(w*1.9+15.); for(int i=0;i<2;i++){ float at=.672-.026*float(i); if(abs(fr-at)<.0035&&ln>.42+.14*float(i))col=mix(col,vec3(.50,.47,.40),.42); } } /* the lime it leaves as it dries back */
      if(conc<.5&&fr>rim){ float into=fr-rim, wetm=smoothstep(.0,.055,into-(.70-rim)*.45); vec3 md=mix(vec3(.205,.158,.108),vec3(.125,.094,.064),wetm)*(.78+.42*n);
        vec3 cr=stones(w*4.4+.4*ns(w*4.)); float old=smoothstep(.72,.95,P)*(1.-wetm); if(old>.4&&cr.y-cr.x<.075)md*=.55; /* cracked only where it has had room to dry */
        vec2 fu=floor(w*1.9), fc=rot(fract(w*1.9)-.5,h1(fu+4.)*6.28); float ft=length(fc*vec2(.62,1.7)); if(P>.5&&h1(fu+61.)<.34&&into>.012){ if(ft<.17)md*=abs(fract(fc.x*9.)-.5)<.2?.62:.78; else if(ft<.23)md*=1.22; } /* boots have been through it */
        col=mix(col,md,smoothstep(0.,.014,into)*mix(.72,1.,P)); spec=wetm*step(.80,ns(w*9.))*.10*exp(-L0*.6); }
      if(fr>.70){ float dp=floor((smoothstep(.70,mix(1.25,.775,P),fr)+.16*(grain-.5))*4.+.5)/4.; float bg=dot(col,vec3(.3,.55,.15)); col=mix(mix(vec3(bg),col,.60)*mix(vec3(.64,.73,.70),vec3(.50,.46,.40),P),mix(vec3(.030,.038,.038),vec3(.082,.064,.043)*(.72+.6*ns(w*vec2(1.3,2.6)+4.)),P),dp*mix(.92,1.,P));
        float gl2=smoothstep(.44,.64,ns(w*.9+vec2(time*.04,0.))), rip=ns(w*vec2(1.7,5.2)+vec2(time*.08,time*.18)), cs=smoothstep(.60,.62,rip)-smoothstep(.635,.66,rip); spec=(cs*.36*gl2+.05*b+step(fr,.7045)*step(.45,ns(w*2.2))*.15)*exp(-L0*.35); } }
#endif
    /* the foot of the wall is in its own shadow */
    col*=mix(.42,1.,smoothstep(.0,.30,d));
  } else {
    float k=kind(w-g*.16), ta=floor(atan(g.y,g.x)*8./3.14159+.5)*3.14159/8.; vec2 gn=vec2(cos(ta),sin(ta)), tn=vec2(-gn.y,gn.x);
    float u=dot(w,tn), z=in_; vec3 a,bb,c,e; float tone=n*.6+grain*.3; float edge=step(z,.045);
    bool sooty=k>6.5&&k<7.5;
#ifdef HOUSE
    if(home>.5){
      /* plaster on a stone wall, seen from above: the skirting at its foot, then paper with a stripe */
      col=ramp(vec3(.50,.47,.40),vec3(.60,.565,.48),vec3(.66,.62,.53),vec3(.71,.67,.58),n*.6+grain*.25);
      vec2 q=w-house; bool plain=q.x<4.5?(q.y<-.3||q.y>3.9):(q.x>6.5&&q.y>1.5); if(!plain){ col*=q.x<4.5?vec3(.80,.90,.92):q.x<6.5?vec3(1.02,.97,.86):vec3(.80,.90,.76); if(q.x<4.5||q.x>6.5){ if(fract(u/.174)<.34)col*=.88; } } if(z<.075)col=vec3(.40,.27,.17)*(.9+.2*grain); else if(z<.10)col*=.6;
    } else
#endif
#ifndef HOUSE
    if((k>4.5&&k<5.5)||sooty){ /* bones stacked: the knuckle ends of long bones in rows, and courses of skulls */
      a=vec3(.085,.06,.04);bb=vec3(.36,.275,.17);c=vec3(.575,.475,.315);e=vec3(.74,.645,.465); float zz=z-.058;
      if(zz>=0.&&zz<.232){ /* a course of skulls, eight pixels to each, looking out */
        float uu=u/.232, id=h1(vec2(floor(uu),floor(ta*9.+w.x*.2))); vec2 f=vec2(floor(fract(uu)*8.),floor(zz/.029)); float x=abs(f.x-3.5), y=7.-f.y;
        float in_s=y<1.?step(x,1.6):y<5.?step(x,3.1):y<6.?step(x,2.6):step(x,1.6);
        col=in_s<.5||f.x<.5?a:ramp(bb,c,c,e,.30+.35*id+.11*(3.-y)*.5+.14*grain-.05*x);
        if(in_s>.5&&f.x>.5){ if(y>2.5&&y<4.5&&x>.9&&x<2.6)col=vec3(.045,.03,.022); else if(y>4.5&&y<5.5&&x<.9)col=vec3(.08,.05,.035); else if(y>6.5&&mod(f.x,2.)<.5)col=a*1.6; else if(y<.5||x>2.4)col*=.72; }
        if(id<.07)col=a;
      } else { float row=floor((zz+.58)/.087); vec2 q=vec2(u/.087+mod(row,2.)*.5,fract((zz+.58)/.087)); float id=h1(vec2(floor(q.x),row)); vec2 f=vec2(floor(fract(q.x)*3.),floor(q.y*3.)); col=f.x<.5||f.y<.5?a:ramp(bb,bb,c,e,.25+.55*id+.2*grain)*(f.x>1.5&&f.y<1.5?.78:1.); }
      /* kind 7, patches of a bone wall: the same bones gone dark with lamp smoke. It was smooth and black with glints sliding
         over it until 2026-12-20, and read as water (Ric: "walls looking like water"): only water and mud shine here. */
      if(sooty)col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.45)*vec3(.60,.56,.52)*(.75+.4*n);
    } else if(k>3.5&&k<4.5){ /* built wall: cut blocks in courses, laid along the wall */
      float row=floor(z/.15), wid=.34+.16*h1(vec2(row,floor(ta*9.))), uu=u/wid+mod(row,2.)*.5+h1(vec2(row,3.))*.3; vec2 f=vec2(fract(uu)*wid,fract(z/.15)*.15); float id=h1(vec2(floor(uu),row));
      a=vec3(.23,.195,.15);bb=vec3(.40,.34,.26);c=vec3(.52,.45,.345);e=vec3(.62,.54,.42); col=ramp(bb*.85,bb,c,e,id*.55+n*.3+grain*.15);
      if(f.x<.026||f.y<.026)col=a*.62;else if(f.x<.056||f.y<.056)col*=1.18;else if(f.x>wid-.03||f.y>.122)col*=.80; if(h1(vec2(floor(uu),row)+5.)<.05)col*=.6;
    } else if(k>2.5&&k<3.5){ /* dry stone holding the packed fill back */
      vec3 s=stones(vec2(u*4.3,z*6.5)+.3*ns(w*3.)); a=vec3(.16,.125,.09);bb=vec3(.31,.255,.19);c=vec3(.43,.36,.27);e=vec3(.53,.455,.345); col=ramp(bb*.8,bb,c,e,s.z*.6+n*.25+grain*.15-s.x*.2+.1); if(s.y-s.x<.10)col=a*.55;else if(s.y-s.x<.19)col*=.78;
    } else if(k>7.5&&k<8.5){ /* fallen roof */
      vec3 s=stones(w*2.7+.4*ns(w*3.)), q=stones(w*7.); a=vec3(.12,.10,.08);bb=vec3(.27,.235,.19);c=vec3(.38,.33,.27);e=vec3(.47,.42,.34); col=ramp(bb*.8,bb,c,e,s.z*.55+n*.3+grain*.2-.1); if(s.y-s.x<.09)col=a*.6; else if(q.y-q.x<.07)col*=.72;
    }
#ifndef FIRST
    else if(k>5.5&&k<6.5){ /* concrete, poured against planks, the grain of the boards still in it */
      a=vec3(.17,.17,.165);bb=vec3(.31,.31,.30);c=vec3(.38,.38,.365);e=vec3(.44,.44,.42); col=ramp(bb*.9,bb,c,e,n*.55+grain*.3+.1*h1(vec2(floor(z/.11),floor(u/1.3))));
      if(fract(z/.11)<.14)col*=.78; if(fract(u/1.3)<.02)col*=.7; if(ns(w*1.1+5.)>.7)col*=vec3(.9,.86,.8);
    } else if(k>9.5&&k<10.5){ /* rock left standing and cut into a shape, smooth, with the chisel's lines */
      a=vec3(.24,.21,.16);bb=vec3(.42,.38,.30);c=vec3(.53,.48,.38);e=vec3(.63,.58,.47); col=ramp(bb*.9,bb,c,e,n*.5+grain*.3+.15); if(fract((u+z)*16.)<.18)col*=.9;
    }
#endif
    else if(k>10.5&&k<12.5){ /* something that was brought down here */
      col=vec3(.10,.085,.07)*(.9+.2*grain);
    }
#ifndef FIRST
    else if(k>12.5&&k<13.5){ /* earth just heaped (the third man's mound): dark and damp, loose clods, the shovel's cuts */
      vec3 s=stones(w*5.5+.5*ns(w*3.)), q=stones(w*13.+2.); a=vec3(.05,.035,.025);bb=vec3(.13,.09,.06);c=vec3(.20,.145,.095);e=vec3(.29,.215,.145);
      col=ramp(bb*.8,bb,c,e,s.z*.6+n*.3+grain*.2-.1); if(s.y-s.x<.08)col=a; else if(q.y-q.x<.06)col*=.7;
      spec=step(.84,ns(w*9.+vec2(look*.4,0.)))*.12*exp(-L0*.5);
    }
#endif
    else { /* the quarry's own rock, in beds, with the pick marks on it */
      float bed=floor((z+.05*ns(vec2(u*2.,3.)))/.13), m=fract(u*5.5+h1(vec2(bed,7.))+z*3.2); a=vec3(.20,.165,.12);bb=vec3(.335,.285,.21);c=vec3(.45,.385,.285);e=vec3(.55,.48,.36); col=ramp(bb*.8,bb,c,e,h1(vec2(bed,floor(u*.8)))*.3+n*.5+grain*.2); if(m<.13)col*=.74;else if(m<.22)col*=1.14; if(fract((z+.05*ns(vec2(u*2.,3.)))/.13)<.17)col*=.66;
    }
#else
    {}
#endif
#ifndef HOUSE
    /* what people wrote on the wall, along the wall, the right way up from the tunnel */
    bool paintable=home<.5&&k<9.5&&(k<4.5||(k>5.5&&!sooty)||boneTags>.5)&&!(k>7.5&&k<8.5);
    /* two layers, cut into different lengths, so writing lands over writing the way it does */
    /* how much this district paints its walls (ground.js, DISTRICTS): the nearest of the centres around him */
    float tz=zn.x, old=zn.z;
    if(paintable&&tagd*tz>0.&&z<.5){ for(int layer=0;layer<2;layer++){ float SL=layer==0?3.95:2.75, sh=layer==0?0.:1.37, seg=floor((u+sh)/SL), hs=h1(vec2(seg+float(layer)*91.,ta*7.13+floor(w.x/400.)+float(layer)*3.));
      if(hs<min(.97,tagd*tz)*(layer==0?1.:.55)){ float h2_=h1(vec2(seg*1.7,ta+11.+float(layer))), wide=h2_<.18?2.:1., x0=3.+floor(h1(vec2(seg,ta+5.))*12.), lift=floor(h1(vec2(seg,ta+8.))*3.);
        vec2 xy=vec2(((u+sh)-seg*SL)/M/wide-x0,(z-.012)/M-lift+1.); if(xy.x>=0.&&xy.x<128.&&xy.y>=0.&&xy.y<12.){ float t=fract(hs/max(min(.97,tagd*tz),.001)*1.618+float(layer)*.5), id=t<.8*(1.-old)?TG.x+floor(t/(.8*(1.-old))*TG.y):TG.z+floor((t-.8*(1.-old))/(1.-.8*(1.-old))*TG.w); id=min(id,335.);
          vec4 c2=paint(xy+vec2(mod(id,8.)*128.,floor(id/8.)*12.)); vec3 pc=id<220.?recolour(c2.rgb,h1(vec2(seg*3.1,ta*5.+float(layer)))):c2.rgb; float fade=layer==1?.75:.92;
          if(c2.a>.5&&ns(w*3.1+id)>.18+.1*float(layer))col=mix(col,pc*.92,fade); } } } }
#endif
    if(edge>.5)col*=1.22; col*=mix(1.12,.0,smoothstep(.16,.60,z)); col*=.80+.28*dot(g,(me-p)/max(L0,.01));
  }
  /* what lies on the floor (things, prints, blood) is painted into its own picture at its own colour, and lit
     here a pixel at a time like the stone under it: half in the beam, half of it is lit (Ric, 2026-11-30: "it
     needs to feel part of the world") */
  { vec4 tp=texture2D(things,(cell+.5)/res); if(tp.a>.01&&(d>-.2||onlow)){ /* the coffin (kind 12) is drawn whole: it is low, and its lid is a top, not a wall */ col=mix(col,tp.rgb,tp.a); spec*=1.-tp.a; } }
  /* what is beside the light and not in it has no colour */
  float clear=max(home,max(max(1.-smoothstep(R.z*.75,R.z*1.5,off),1.-up),step(.02,l2+ob))); col=mix(vec3(dot(col,vec3(.3,.55,.15)))*.7,col,clear);
  vec3 warm=mix(vec3(1.10,.86,.58),vec3(1.10,1.0,.84),clamp(b*1.2,0.,1.)); warm=mix(warm,lc/max(l2,.0001),clamp(l2/(t1+pool+ob+l2+.001),0.,1.));
  warm=mix(warm,vec3(1.03,1.,.93),home); col=mix(col,col*1.12,home);
  /* light comes in steps on the pixel grid, broken up where one meets the next */
  float q=pow(min(lit,1.15),.70)*1.5, N=14.; q=floor(q*N+bayer(cell+floor(at0/M+.5)))/N;
  vec3 o=col*warm*q*1.55+spec*q*warm; o=o/(1.+o*.62); gl_FragColor=vec4(o,1.);
}`;
  const W0 = 224; // cells on the card: 28 m each way
  function View(canvas, over, world, set) {
    /* Firefox never says when a build is done (no KHR_parallel_shader_compile, on any computer), and asking it anything stops
       the page until it is. WebGL 2 has a mark to set behind the build (`fenceSync`) that can be looked at without stopping,
       and draws the same shaders, so a browser without the extension is given that (2026-12-22, Ric, in Firefox: "Is it just
       loading for the computer?"). Asked on a canvas of its own: the game's can only be made one way. */
    const how = { antialias: false, alpha: false, powerPreference: "high-performance" },
      probe = document.createElement("canvas").getContext("webgl"),
      says = !!probe && !!probe.getExtension("KHR_parallel_shader_compile"),
      drop = probe && probe.getExtension("WEBGL_lose_context");
    if (drop) drop.loseContext();
    const gl = (!says && canvas.getContext("webgl2", how)) || canvas.getContext("webgl", how);
    if (!gl) return null;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || !hp.precision) return null;
    let lastPx = 0;
    const tagLayer = document.createElement("div"),
      tags = new Map();
    tagLayer.className = "tags";
    tagLayer.setAttribute("aria-hidden", "true");
    over.after(tagLayer);
    const G = root.CatacombsGround,
      A = root.CatacombsPerson,
      HOUSE = root.CatacombsHouse, // the tutorial's house: daylight and each room's floor while `home` is 1
      MM = A.metre,
      ctx = over.getContext("2d"),
      alb = document.createElement("canvas"),
      actx = alb.getContext("2d"),
      paint = A.Painter(),
      crew = A.Painter(96),
      way = A.Painter(),
      props = A.Painter(150),
      cell = world.levels[0].cell;
    const GR = root.CatacombsGraffiti,
      atlas = GR.atlas();
    let U,
      tf,
      tk,
      ta,
      tt,
      tw, // the current on floor 2
      twKey = "",
      stream = null, // its picture while there is any: only the whole light draws running water
      lost = false,
      win = null;
    const fb = new Uint8Array(W0 * W0),
      kb = new Uint8Array(W0 * W0);
    /* The shader is compiled off the page's thread where the browser can (2026-12-20). Asking COMPILE_STATUS straight
       after compileShader makes the page wait for the driver, and the floor shader doubled that day (17 KB to 34 KB of
       loops): on Windows, where ANGLE hands it to Direct3D's compiler, the title froze on load on some PCs. So `build`
       only starts it, `ready()` asks the driver without waiting (KHR_parallel_shader_compile), and the rest of the set-up
       (`finish`) runs once it says done. Without the extension a WebGL 2 fence is asked instead (`built`). */
    const par = gl.getExtension("KHR_parallel_shader_compile");
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const check = o => {
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
    };
    const tex = f => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f);
      return t;
    };
    const NAMES = [
      "house",
      "at0",
      "me",
      "org",
      "res",
      "M",
      "win",
      "look",
      "lamp",
      "up",
      "time",
      "gain",
      "shut",
      "steady",
      "R",
      "Q",
      "hot",
      "field",
      "kindT",
      "art",
      "floorK",
      "tagd",
      "things",
      "boneTags",
      "TG",
      "LC",
      "LS",
      "DI",
      "DJ",
      "RM",
      "SP",
      "flow",
      "FL",
      "GT"
    ];
    /* Three lights (2026-12-22, Ric: "I want their first experience to be good almost not matter what", "I want it to look
       and work the same way"). The whole floor took Windows' compiler over a minute, and nothing could be drawn until it was
       done. The house and floor 1 are built first, small; the whole one starts when they are done and is there by the time
       anybody is deep enough to need it. If it is not, floor 1's light draws the deep floors plainly rather than stop the game. */
    const LIGHTS = {
      house: { defs: "#define FIRST\n#define HOUSE\n" },
      play: { defs: "#define FIRST\n" },
      whole: { defs: "" } // everything but the house, which only its own light draws
    };
    const KNOWS = { play: [0, 1, 2, 3, 4, 5, 8, 11], house: [0, 4, 12] }; // the kinds of stone the small lights know
    let wiped = false, // the cave's picture is gone, and is wanted again even under an open map (loop.js)
      onlyWhole = false, // tools/check-lights.cjs draws the same spot both ways
      using = "", // the light on the card now
      stone = []; // the kinds near him
    function begin(l) {
      const p = gl.createProgram(),
        v = sh(gl.VERTEX_SHADER, VS),
        f = sh(gl.FRAGMENT_SHADER, l.defs + FS);
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      Object.assign(l, { p, v, f, U: null, bad: false, mark: null });
      if (!par && gl.fenceSync) {
        l.mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
      }
    }
    const built = l =>
      gl.isContextLost() ||
      (par
        ? gl.getProgramParameter(l.p, par.COMPLETION_STATUS_KHR)
        : !l.mark || gl.getSyncParameter(l.mark, gl.SYNC_STATUS) === gl.SIGNALED);
    function build() {
      using = "";
      win = null;
      LIGHTS.whole.p = null;
      begin(LIGHTS.house);
      begin(LIGHTS.play);
      tf = tex(gl.LINEAR);
      tk = tex(gl.NEAREST);
      ta = tex(gl.NEAREST);
      tt = tex(gl.NEAREST);
      tw = tex(gl.LINEAR);
      twKey = "";
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.bindTexture(gl.TEXTURE_2D, ta);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }
    // true once the house and floor 1 can be drawn without the page waiting for it
    function ready() {
      const small = [LIGHTS.house, LIGHTS.play].filter(l => !l.U);
      if (!small.every(built)) return false; // both, before either is asked anything: a question waits behind the other's build
      small.forEach(finish);
      tend();
      const w = LIGHTS.whole;
      return !!par || !w.p || !!w.U || w.bad;
    }
    /* Firefox draws nothing while it builds, so there the whole light can't be made behind floor 1 as it is elsewhere: the
       game would stop in the middle of it. It is begun when somebody goes for the real game (`deep`, from world.js `go` and
       loop.js `goingIn`) and waited for on the going-in page. The tutorial never needs it and never waits for it. */
    let wanted = !!par;
    function deep() {
      wanted = true;
    }
    /* the whole light, begun once the small ones are done so they have the computer to themselves */
    function tend() {
      const w = LIGHTS.whole;
      if (!wanted || w.U || w.bad || gl.isContextLost()) return;
      if (!w.p) return begin(w);
      if (!built(w)) return;
      try {
        finish(w);
      } catch (e) {
        w.bad = true; // the game goes on by floor 1's
        console.error(e);
      }
    }
    function finish(l) {
      const { p, v, f } = l;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        check(v);
        check(f);
        throw new Error(gl.getProgramInfoLog(p));
      }
      const u = (l.U = {});
      for (const n of [...NAMES, "L", "DP", "ZN", "OB", "OR", "ZO"]) u[n] = gl.getUniformLocation(p, n);
      gl.useProgram(p);
      using = "";
      gl.uniform1i(u.things, 3);
      gl.uniform1i(u.field, 0);
      gl.uniform1i(u.kindT, 1);
      gl.uniform1i(u.art, 2);
      gl.uniform1i(u.flow, 4);
      /* One pixel by it now. A graphics card leaves its last work on a light until the first time it draws, and the page stops
         for it: on 2026-12-23 the tutorial stopped over half a second on Start and a second going down the ladder, the first
         time the house's and the cellar's were used. This puts that behind the loading page, or the title for the whole one. */
      const a = gl.getAttribLocation(p, "p"),
        was = gl.getParameter(gl.VIEWPORT);
      [tf, tk, ta, tt, tw].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      // on the page's own canvas: drawn off the screen, the card got ready for that and stopped again for this one
      gl.viewport(0, 0, 1, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      wiped = true;
      gl.viewport(...was);
    }
    /* can a small light draw what is round him exactly? Floor 1's knows the bare quarry and the ordinary tunnels of floor 2
       (0.7 in `KIND`, the tutorial's cellar too), the ways down and the Innocents (SP 1 and 2) */
    function covers(small, st) {
      const home = small === "house";
      if (stream || st.look || stone.some(k => !KNOWS[small].includes(k))) return false;
      for (let i = 0; i < 256; i += 4)
        if (home ? ZN[i + 1] || ZN[i + 3] : ZN[i + 3] && !(ZN[i + 3] > 0.69 && ZN[i + 3] < 0.79)) return false;
      for (let i = 2; i < 24; i += 4) if (SPOTS[i] > (home ? 1 : 2)) return false;
      return true;
    }
    function light(st) {
      const small = HOUSE && HOUSE.home ? "house" : "play",
        k = small === "play" && LIGHTS.whole.U && (onlyWhole || !covers(small, st)) ? "whole" : small,
        l = LIGHTS[k];
      if (using === k) return;
      using = k;
      U = l.U;
      gl.useProgram(l.p);
      const a = gl.getAttribLocation(l.p, "p");
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    }
    build();
    canvas.addEventListener("webglcontextlost", e => {
      e.preventDefault();
      lost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      build();
      lost = false;
    });
    /* Put the ground round a spot on the card, when it has moved far enough, or when the ground itself changed: a gate
       opening (the Rue d'Enfer slab) bumps the floor's `version`, and without this the way stayed drawn as rock until
       you walked 40 cells off (found 2026-12-04, playing the King's Crown through). */
    function load(l, level, x, y) {
      const ci = Math.floor(x / cell),
        cj = Math.floor(y / cell);
      if (
        win &&
        win.level === level &&
        win.v === l.version &&
        win.mv === l.mv &&
        Math.abs(ci - win.ci) < 40 &&
        Math.abs(cj - win.cj) < 40
      )
        return;
      const i0 = ci - W0 / 2,
        j0 = cj - W0 / 2,
        C = G.C,
        P = G.PAD,
        N = G.N,
        F = G.FAR;
      for (let pj = Math.floor(j0 / C); pj <= Math.floor((j0 + W0 - 1) / C); pj++)
        for (let pi = Math.floor(i0 / C); pi <= Math.floor((i0 + W0 - 1) / C); pi++) {
          const pc = l.piece(pi, pj),
            a0 = Math.max(i0, pi * C),
            a1 = Math.min(i0 + W0, pi * C + C),
            b0 = Math.max(j0, pj * C),
            b1 = Math.min(j0 + W0, pj * C + C);
          for (let j = b0; j < b1; j++)
            for (let i = a0; i < a1; i++) {
              const s = (j - pj * C + P) * N + i - pi * C + P,
                t = (j - j0) * W0 + i - i0;
              fb[t] = Math.max(0, Math.min(255, Math.round((pc.f[s] / (2 * F) + 0.5) * 255)));
              kb[t] = pc.kind[s];
            }
        }
      /* the third man's mound (mobs.js `tickMound`): fresh earth over the ground, its own kind (13) so it is drawn as
         earth just heaped, not the quarry's rock */
      if (l.mound && l.mound(0, 0) !== Infinity)
        for (let j = 0; j < W0; j++)
          for (let i = 0; i < W0; i++) {
            const m = l.mound((i0 + i + 0.5) * cell, (j0 + j + 0.5) * cell),
              t = j * W0 + i,
              v = Math.max(0, Math.min(255, Math.round((m / (2 * F) + 0.5) * 255)));
            if (v < fb[t]) {
              fb[t] = v;
              if (m < 0) kb[t] = 13;
            }
          }
      for (const [t, d] of [
        [tf, fb],
        [tk, kb]
      ]) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, W0, W0, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d);
      }
      stone = [...new Set(kb)];
      win = { level, ci, cj, x: i0 * cell, y: j0 * cell, v: l.version, mv: l.mv };
    }
    /* ---- the ground each place has of its own (Ric, 2026-12-20: "i want to improve the floor designs") ----
       What kind of place a spot of floor 2 is goes to the shader in the fraction of its floor code: the kind in the first
       decimal, then the angle its ways were dug at in sixteenths of a right angle, which laid flags follow. */
    const KIND = {
      tubes: 0.1,
      canyons: 0.2,
      braids: 0.2,
      joints: 0.2,
      galleries: 0.3,
      clumps: 0.3,
      raw: 0.3,
      ossuary: 0.4,
      cellars: 0.5,
      hagues: 0.6,
      lattice: 0.7,
      wrong: 0.7
    };
    function grounds(l, level, x, y, floor) {
      if (level !== 1 || floor || l.known(x, y)) return floor || 0;
      const at = l.Q.district(x, y),
        k = KIND[at.place];
      return k ? k + Math.min(15, Math.round(at.ang / (Math.PI / 32))) * 0.005 : 0;
    }
    /* The places near him with ground made for them (`SP`), and floor 4's nearest rooms, which a path is worn round
       (`RM`): worked out again when he has gone a metre. */
    const SPOTS = new Float32Array(24),
      ROOMS = new Float32Array(12);
    let spotsAt = null;
    function nearPlaces(l, level, x, y) {
      if (spotsAt && spotsAt[0] === level && Math.hypot(x - spotsAt[1], y - spotsAt[2]) < 1) return;
      spotsAt = [level, x, y];
      SPOTS.fill(0);
      ROOMS.fill(0);
      const o = [],
        far = q => Math.hypot(q[0] - x, q[1] - y);
      for (const q of l.around(x, y, 18)) if (q.kind === "well") o.push([q.x, q.y, 1, 0]);
      for (const f of l.Q.crown()) {
        if (f.n === 0) o.push([f.x, f.y, 2, 0]);
        else if (f.n === 1) o.push([f.x, f.y, 3, f.things[0].a]);
        else if (f.n === 2) o.push([f.A.x, f.A.y, 4, Math.atan2(f.A.ny, f.A.nx)]);
        else if (f.n === 3) o.push([f.x, f.y, 5, Math.atan2(f.B.ny, f.B.nx)]);
      }
      o.filter(q => far(q) < (q[2] === 4 ? 60 : 20)) // the gravediggers' way runs 39 m from its mouth
        .sort((a, b) => far(a) - far(b))
        .slice(0, 6)
        .forEach((q, i) => SPOTS.set(q, i * 4));
      if (level === 3)
        l.Q.features(x - 16, y - 16, x + 16, y + 16)
          .filter(f => f.kind === "room" || f.kind === "chapel")
          .map(f => {
            // the path is worn a step off the edge of its pit, where it has one
            const pit = l.around(f.x, f.y, f.r).find(q => q.what === "hole");
            return pit ? [pit.x, pit.y, pit.R + 0.5] : [f.x, f.y, f.r * 0.5];
          })
          .sort((a, b) => far(a) - far(b))
          .slice(0, 4)
          .forEach((q, i) => ROOMS.set(q, i * 3));
    }
    const cam = { x: world.me.x, y: world.me.y };
    /* ---- batch 1 of the cast (mobs.js) ----  a pixel at a time on the game's grid, in a disc of radius r round x, y */
    function disc(c, gx, gy, x, y, r, f) {
      const X = x / MM - gx,
        Y = y / MM - gy,
        R = Math.ceil(r / MM);
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const d = Math.hypot(i, j) * MM;
          if (d > r) continue;
          const col = f(i * MM, j * MM, d / r);
          if (col) {
            c.fillStyle = col;
            c.fillRect(Math.round(X + i), Math.round(Y + j), 1, 1);
          }
        }
    }
    const hq = (a, b) => {
      let h = (a * 374761393 + b * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    /* On the floor, lit with it: the swallower's clean round patch, and its mouth when it opens; grit running off a wall
       the buried man is about to come out of; wax dropped a step apart; a melted wax man; candles. */
    function cast(c, p, gx, gy, t) {
      const MS = world.mobs.state,
        now = world.time;
      for (const m of MS.swallower) {
        if (m.level !== p.level) continue;
        if (m.phase === "lie")
          disc(c, gx, gy, m.x, m.y, m.r, (u, v, k) =>
            k > 0.86 ? "rgb(58,50,40)" : hq((u / MM) | 0, (v / MM) | 0) < 0.05 ? "rgb(104,94,78)" : "rgb(118,108,90)"
          );
        else {
          const o = m.phase === "busy" ? 0.08 : Math.min(1, 0.25 + m.t / 1.2);
          disc(c, gx, gy, m.x, m.y, m.r * 1.06, (u, v, k) => {
            const a = Math.atan2(v, u),
              teeth = Math.cos(a * 14) > 0.55,
              kk = k / Math.max(0.05, o);
            if (k > o) return k > 0.93 ? "rgb(150,120,108)" : "rgb(132,104,94)";
            if (kk > 0.82) return teeth ? "rgb(230,214,180)" : "rgb(96,30,30)";
            if (kk > 0.55) return Math.cos(a * 9 + 1) > 0.6 && kk < 0.66 ? "rgb(214,198,164)" : "rgb(70,18,22)";
            return kk > 0.28 ? "rgb(34,10,12)" : "rgb(10,4,5)";
          });
        }
      }
      for (const m of MS.buried)
        if (m.level === p.level && m.phase === "bulge") {
          const q = Math.min(1, m.t / 3);
          disc(c, gx, gy, m.wx - m.nx * 0.1, m.wy - m.ny * 0.1, 0.28 + 0.12 * q, (u, v, k) =>
            k > 0.8 ? null : "rgb(84,76,62)"
          );
          for (let n = 0; n < 26 * q; n++) {
            const a = hq(n, 7) * 6.283,
              d = hq(n, 9) * (0.35 + 0.3 * q),
              f = (now * (1 + hq(n, 3)) + hq(n, 5)) % 1;
            c.fillStyle = hq(n, 4) < 0.5 ? "rgb(150,138,116)" : "rgb(96,88,72)";
            c.fillRect(
              Math.round((m.wx + m.nx * (0.05 + f * 0.4) + Math.cos(a) * d * 0.5) / MM - gx),
              Math.round((m.wy + m.ny * (0.05 + f * 0.4) + Math.sin(a) * d * 0.5) / MM - gy),
              1,
              1
            );
          }
        }
      for (const d of MS.drops)
        if (d.level === p.level && Math.abs(d.x - p.x) < 20 && Math.abs(d.y - p.y) < 20)
          disc(c, gx, gy, d.x, d.y, 0.03 + hq((d.x * 100) | 0, 1) * 0.02, () => "rgb(206,166,96)");
      for (const m of MS.wax)
        if (m.level === p.level && m.phase === "melt")
          disc(c, gx, gy, m.x, m.y, 0.15 + 0.4 * Math.min(1, m.t / 3), (u, v, k) =>
            k > 0.8 ? "rgb(150,106,48)" : "rgb(206,166,100)"
          );
      for (const k of MS.candles)
        if (k.level === p.level) {
          disc(c, gx, gy, k.x, k.y, 0.035, () => "rgb(214,204,176)");
        }
      // the holes the wall dead left, the shape of where they were; the reader's chalk circle and five candles
      // burnt crosses: charred on the floor, warm ash minutes old, a glow fresher still; the priest's altar and its dark threshold
      for (const o of MS.crosses)
        if (o.level === p.level && Math.abs(o.x - p.x) < 20 && Math.abs(o.y - p.y) < 20) {
          const age = now - o.t,
            col = age < 180 ? "rgb(150,60,20)" : age < 900 ? "rgb(70,64,58)" : "rgb(22,18,16)",
            L = o.big ? 0.6 : 0.35;
          disc(c, gx, gy, o.x, o.y, L, (u, v) =>
            (Math.abs(u) < 0.05 && Math.abs(v) < L) || (Math.abs(v + L * 0.35) < 0.05 && Math.abs(u) < L * 0.6)
              ? col
              : null
          );
        }
      for (const m of MS.priest)
        if (m.level === p.level) {
          const ax = m.x - Math.cos(m.door) * 0.55,
            ay = m.y - Math.sin(m.door) * 0.55;
          disc(c, gx, gy, ax, ay, 0.45, (u, v) =>
            Math.abs(u * Math.cos(m.door) + v * Math.sin(m.door)) < 0.18 ? "rgb(10,9,10)" : null
          );
          disc(c, gx, gy, m.x + Math.cos(m.door) * 2.2, m.y + Math.sin(m.door) * 2.2, 1.2, (u, v, k) =>
            k < 0.9 ? "rgb(20,18,18)" : null
          );
        }
      // the Choir's hall: a ring of candles, and the wooden cross on its stone at the far end, turning over when the door shuts
      for (const m of MS.choir)
        if (m.level === p.level) {
          for (let n = 0; n < 14; n++) {
            const a = (n / 14) * 6.283;
            disc(
              c,
              gx,
              gy,
              m.x + Math.cos(a) * (m.R - 0.4),
              m.y + Math.sin(a) * (m.R - 0.4),
              0.04,
              () => "rgb(214,204,176)"
            );
          }
          const fx = m.x - Math.cos(m.door) * (m.R - 1),
            fy = m.y - Math.sin(m.door) * (m.R - 1),
            ang = m.door + Math.PI * (m.cross || 0);
          disc(c, gx, gy, fx, fy, 0.35, () => "rgb(70,66,60)");
          disc(c, gx, gy, fx, fy, 0.32, (u, v) => {
            const a2 = u * Math.cos(ang) + v * Math.sin(ang),
              b2 = -u * Math.sin(ang) + v * Math.cos(ang);
            return (Math.abs(b2) < 0.035 && Math.abs(a2) < 0.3) || (Math.abs(a2 - 0.12) < 0.035 && Math.abs(b2) < 0.16)
              ? "rgb(120,84,48)"
              : null;
          });
          if (m.phase === "red")
            for (let n = 0; n < 9; n++)
              disc(
                c,
                gx,
                gy,
                m.x + Math.cos(n * 2.4) * (n % 4) * 0.6,
                m.y + Math.sin(n * 2.4) * (n % 4) * 0.6,
                0.25 + (n % 3) * 0.12,
                () => "rgb(70,8,8)"
              );
        }
      for (const h of MS.holes)
        if (h.level === p.level)
          disc(c, gx, gy, h.x, h.y, 0.3, (u, v, k) => (k > 0.8 ? "rgb(40,32,24)" : "rgb(6,5,4)"));
      for (const m of MS.reader)
        if (m.level === p.level) {
          disc(c, gx, gy, m.x, m.y, 0.95, (u, v, k) => (k > 0.93 ? "rgb(214,212,200)" : null));
          for (let n = 0; n < 5; n++) {
            const a = (n / 5) * 6.283 + 0.3;
            disc(c, gx, gy, m.x + Math.cos(a) * 0.95, m.y + Math.sin(a) * 0.95, 0.04, () => "rgb(214,204,176)");
          }
        }
    }
    /* In the air, drawn over: the candles' flames while they burn, breath crossing the beam, chalk dust still falling. */
    function air(c, p, gx, gy, t, li) {
      const MS = world.mobs.state,
        now = world.time;
      for (const k of MS.candles)
        if (k.level === p.level && now < k.out) {
          c.fillStyle = "rgb(255,214,120)";
          c.fillRect(Math.round(k.x / MM - gx), Math.round(k.y / MM - gy) - 1, 1, 2);
        }
      // the acolyte's candles in the niches: tall when new, stubs near twenty minutes, out once he has pinched them
      for (const k of MS.niches)
        if (k.level === p.level && Math.abs(k.x - p.x) < 20 && Math.abs(k.y - p.y) < 20) {
          const age = (now - k.t) / world.mobs.MOBS.acolyte.burn,
            on = !k.out && age < 1;
          if (!on && age > 1.4) continue;
          const X = Math.round(k.x / MM - gx),
            Y = Math.round(k.y / MM - gy);
          c.fillStyle = "rgb(214,204,176)";
          c.fillRect(X, Y, 1, age < 0.5 ? 2 : 1);
          if (on) {
            c.fillStyle = "rgb(255,214,120)";
            c.fillRect(X, Y - 1, 1, 1);
          }
        }
      for (const m of MS.reader)
        if (m.level === p.level && m.phase !== "dead")
          for (let n = 0; n < 5; n++) {
            const a = (n / 5) * 6.283 + 0.3;
            // not through the wall of his small room
            if (bright(p, m.x + Math.cos(a) * 0.95, m.y + Math.sin(a) * 0.95, li) < 0.05) continue;
            c.fillStyle = "rgb(255,214,120)";
            c.fillRect(
              Math.round((m.x + Math.cos(a) * 0.95) / MM - gx),
              Math.round((m.y + Math.sin(a) * 0.95) / MM - gy) - 1,
              1,
              2
            );
          }
      // dust off a bone wall somebody is running against, and at one and a half seconds the skulls rattle
      for (const d of MS.dust)
        if (d.level === p.level) {
          const k = bright(p, d.x, d.y, li);
          if (k < 0.05) continue;
          c.globalAlpha = Math.min(0.8, k) * (1 - (now - d.t) / 1.5);
          c.fillStyle = d.rattle ? "rgb(200,184,150)" : "rgb(150,138,116)";
          c.fillRect(
            Math.round(d.x / MM - gx + (d.rattle ? Math.sin(t * 60) : 0)),
            Math.round(d.y / MM - gy + (now - d.t) * 6),
            1,
            1
          );
        }
      c.globalAlpha = 1;
      for (const b of MS.breath)
        if (b.level === p.level) {
          const age = (now - b.t) / 2;
          for (let n = 0; n < 40; n++) {
            const s = hq(n, 3) - 0.5,
              x = b.x + Math.cos(b.a) * (age * 1.2 - 0.6 + s * 0.5) + (hq(n, 5) - 0.5) * 0.25,
              y = b.y + Math.sin(b.a) * (age * 1.2 - 0.6 + s * 0.5) + (hq(n, 6) - 0.5) * 0.25,
              k = world.shone(p, x, y);
            if (k < 0.05) continue;
            c.globalAlpha = Math.min(0.5, k * 1.6) * Math.sin(Math.PI * Math.min(1, age));
            c.fillStyle = "rgb(210,214,220)";
            c.fillRect(Math.round(x / MM - gx), Math.round(y / MM - gy), 1, 1);
          }
          c.globalAlpha = 1;
        }
      // the operator's phones and board on the walls, and his wire along the floor from the board to his headset
      for (const ph of MS.phones)
        if (ph.level === p.level && Math.abs(ph.x - p.x) < 40 && Math.abs(ph.y - p.y) < 40) {
          const k = paint.phone(ph, 1, t);
          c.drawImage(k, Math.round(ph.x / MM) - gx - (k.width >> 1), Math.round(ph.y / MM) - gy - (k.height >> 1));
        }
      for (const m of MS.operator)
        if (m.level === p.level) {
          const k = paint.board(m, 1, t);
          c.drawImage(k, Math.round(m.bx / MM) - gx - (k.width >> 1), Math.round(m.by / MM) - gy - (k.height >> 1));
          c.strokeStyle = "rgb(14,14,15)";
          c.lineWidth = 1;
          c.beginPath();
          m.wire
            .concat([[m.x, m.y]])
            .forEach(([x, y], i) =>
              c[i ? "lineTo" : "moveTo"](Math.round(x / MM - gx) + 0.5, Math.round(y / MM - gy) + 0.5)
            );
          c.stroke();
        }
      for (const d of MS.chalk)
        if (d.level === p.level) {
          const age = now - d.t;
          for (let n = 0; n < 14; n++) {
            const f = (age * 0.7 + hq(n, 2)) % 1,
              x = d.x + (hq(n, 8) - 0.5) * 0.3,
              y = d.y + (hq(n, 9) - 0.5) * 0.3 + f * 0.25,
              k = bright(p, x, y, li);
            if (k < 0.05) continue;
            c.globalAlpha = Math.min(1, k) * (1 - age / 6) * (1 - f);
            c.fillStyle = "rgb(226,226,220)";
            c.fillRect(Math.round(x / MM - gx), Math.round(y / MM - gy), 1, 1);
          }
          c.globalAlpha = 1;
        }
    }
    /* The other players' flashlights near enough to be seen by p, nearest first (two at most, as the shader takes). */
    let BEAMS = []; // this frame's, worked out once where the floor is drawn
    function beamsBy(p) {
      const o = [];
      for (const q of world.players) {
        if (q === p || q.out || q.dead || q.level !== p.level) continue;
        const w = world.power(q) * (world.kindOf(q) === "head" ? world.RULES.head.bright : 1);
        if (w <= 0 || world.lifted(q) <= 0.5) continue;
        const r = world.reachOf(q),
          d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < r + world.RULES.sight) o.push({ x: q.x, y: q.y, look: q.look, w, r, d });
      }
      /* the cataphiles' headlamps (Ric, 2026-12-03: "their headlamps surround them, it needs to be more like the flashlight") */
      for (const l of world.lights(p, 8))
        if (l.head != null) {
          const d = Math.hypot(l.x - p.x, l.y - p.y);
          o.push({ x: l.x, y: l.y, look: l.head, w: 0.8, r: world.RULES.head.reach, d, cata: true });
        }
      return o.sort((a, b) => a.d - b.d).slice(0, 4);
    }
    /* How much of a beam falls on a spot, as world.shone works it out for a player's, for the ones that are not a player's */
    const beamOn = (b, level, x, y) => {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d > b.r || d < 0.05) return 0;
      const R = world.RULES,
        a = Math.atan2(y - b.y, x - b.x),
        off = Math.abs(((((a - b.look) % 6.2832) + 9.4248) % 6.2832) - 3.1416);
      const k =
        (0.62 * (off < R.beam ? 1 : off > R.beamEdge ? 0 : 1 - (off - R.beam) / (R.beamEdge - R.beam)) +
          0.55 * Math.exp(-Math.pow(off / R.hot, 2))) *
        (1 - d / b.r) *
        b.w;
      return k > 0.004 && world.levels[level].ray(b.x, b.y, a, d) >= d - 0.06 ? k : 0;
    };
    /* How much light there is on a spot that p can see, 0 to about 1. */
    function bright(p, x, y, lights) {
      let b = shoneOn(p, x, y) * 1.7;
      const d = Math.hypot(x - p.x, y - p.y);
      if (world.power(p) > 0 && d < 0.8) b = Math.max(b, (1 - world.lifted(p)) * 0.5 * Math.exp(-d * d * 5.5));
      if (b < 0.95 && d < world.RULES.sight && (d < 0.5 || sees(x, y, p))) {
        for (const l of lights) {
          const r = Math.hypot(x - l.x, y - l.y);
          if (r < l.r) b += l.i * (1 - r / l.r) * 0.9;
        }
        for (const q of world.players)
          if (q !== p && !q.out && q.level === p.level) {
            b += shoneOn(q, x, y) * 1.7;
            if (world.power(q) > 0 && Math.hypot(x - q.x, y - q.y) < 0.8) b = Math.max(b, 0.45);
          }
        for (const q of BEAMS) if (q.cata) b += beamOn(q, p.level, x, y) * 1.7;
      } // in another player's beam, or holding one; or in a cataphile's
      return Math.min(1, b);
    }
    /* A thing standing in stone is lit on the side that faces you. */
    const face = (p, o) => {
      const d = Math.hypot(o.x - p.x, o.y - p.y) || 1,
        r = o.k ? Math.min(o.R, d * 0.9) + 0.06 : 0;
      return [o.x - ((o.x - p.x) / d) * r, o.y - ((o.y - p.y) / d) * r];
    };
    /* Blood on the ground, in the light there is on it. */
    const h1 = (a, b) => {
      let h = (a * 374761393 + b * 668265263) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    /* Footprints: a sole and a heel pressed darker into the dust, pointing the way he went, fading as they age.
       Drawn on the same pixel grid as everything else, and lit by the same light. */
    function steps(c, p, gx, gy, reach) {
      const life = world.RULES.prints,
        now = world.time,
        P = world.prints;
      for (const f of P) {
        if (f.level !== p.level || Math.abs(f.x - p.x) > reach || Math.abs(f.y - p.y) > reach) continue;
        const age = (now - f.t) / (f.life || life),
          fade = Math.pow(1 - age, 1.3);
        if (fade < 0.02 || age >= 1) continue;
        const co = Math.cos(f.a),
          si = Math.sin(f.a),
          X = f.x / MM - gx,
          Y = f.y / MM - gy;
        // mud takes the deepest print; dust a plain one; on stone it is only the water or mud the boot brought
        const deep = f.on === "mud" ? 1 : f.on === "stone" ? 0.55 : 0.8;
        c.globalAlpha = Math.min(1, fade * deep * 0.9);
        c.fillStyle =
          f.on === "mud" ? "rgb(22,15,9)" : f.mud ? "rgb(60,40,22)" : f.wet ? "rgb(18,16,14)" : "rgb(50,40,30)";
        for (let j = -7; j <= 7; j++)
          for (let i = -7; i <= 7; i++) {
            const u = (i * co + j * si) * MM,
              v = (-i * si + j * co) * MM * f.side; // along the foot, across it
            const sole = ((u - 0.055) / 0.105) ** 2 + ((v + 0.008) / 0.058) ** 2 < 1,
              heel = ((u + 0.125) / 0.05) ** 2 + (v / 0.048) ** 2 < 1; // a boot: sole, a gap at the arch, heel
            // bare feet (one of the small things, mobs.js): a ball, a heel and toes, smaller than a boot
            const bare =
              f.bare &&
              (((u - 0.03) / 0.065) ** 2 + ((v + 0.006) / 0.042) ** 2 < 1 ||
                ((u + 0.085) / 0.035) ** 2 + (v / 0.032) ** 2 < 1 ||
                [-0.026, -0.008, 0.01, 0.027].some(
                  (o, n) => ((u - 0.105 + n * 0.006) / 0.016) ** 2 + ((v - o) / 0.013) ** 2 < 1
                ));
            if (f.bare ? bare : sole || heel) c.fillRect(Math.round(X + i), Math.round(Y + j), 1, 1);
          }
      }
      c.globalAlpha = 1;
    }
    /* Heaps of bones across a tunnel (ground.js, `heaps`): drawn once each, bones every way and a skull now and then,
       thinning at the edges, with the dark of the gap he can crawl through showing at each end. */
    const heapArt = new Map();
    function heapPic(h) {
      let c = heapArt.get(h.id);
      if (c) return c;
      const x0 = Math.min(h.x0, h.x1) - h.r,
        y0 = Math.min(h.y0, h.y1) - h.r,
        w = Math.ceil((Math.max(h.x0, h.x1) + h.r - x0) / MM) + 2,
        ht = Math.ceil((Math.max(h.y0, h.y1) + h.r - y0) / MM) + 2;
      c = document.createElement("canvas");
      c.width = w;
      c.height = ht;
      const g = c.getContext("2d"),
        dx = h.x1 - h.x0,
        dy = h.y1 - h.y0,
        L2 = dx * dx + dy * dy || 1,
        L = Math.sqrt(L2);
      const inside = (X, Y) => {
        const t = Math.max(0, Math.min(1, ((X - h.x0) * dx + (Y - h.y0) * dy) / L2));
        return 1 - Math.hypot(X - h.x0 - dx * t, Y - h.y0 - dy * t) / h.r;
      };
      let s = (h.s * 1e6) | 0;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      // long bones a forearm to a thigh long (0.22 to 0.46 m), two pixels thick with knobbed ends and a dark line
      // under each, and skulls: big enough to read as bones and not as grit
      const n = Math.round((L + 2 * h.r) * 2 * h.r * 30);
      for (let k = 0; k < n; k++) {
        const X = x0 + r() * w * MM,
          Y = y0 + r() * ht * MM,
          e = inside(X, Y);
        if (e <= 0 || r() > Math.min(1, e * 2.4)) continue;
        const px = (X - x0) / MM,
          py = (Y - y0) / MM,
          sh = 0.62 + r() * 0.38;
        if (r() < 0.09) {
          const R0 = (0.08 + r() * 0.02) / MM;
          g.fillStyle = "rgb(30,24,18)";
          g.beginPath();
          g.arc(px + 1, py + 1, R0 + 1, 0, 6.283);
          g.fill();
          g.fillStyle = `rgb(${(206 * sh) | 0},${(192 * sh) | 0},${(156 * sh) | 0})`;
          g.beginPath();
          g.arc(px, py, R0, 0, 6.283);
          g.fill();
          const a = r() * 6.283;
          g.fillStyle = "rgb(26,21,16)";
          for (const e2 of [-1, 1])
            g.fillRect(
              Math.round(px + Math.cos(a) * R0 * 0.4 - Math.sin(a) * e2 * R0 * 0.35) - 1,
              Math.round(py + Math.sin(a) * R0 * 0.4 + Math.cos(a) * e2 * R0 * 0.35) - 1,
              2,
              2
            );
          continue;
        }
        const a = r() * 6.283,
          len = (0.22 + r() * 0.24) / MM,
          c = Math.cos(a),
          si = Math.sin(a);
        g.fillStyle = "rgb(30,24,18)";
        for (let q = -len / 2; q <= len / 2; q += 0.6)
          g.fillRect(Math.round(px + c * q) + 1, Math.round(py + si * q) + 1, 2, 2);
        g.fillStyle = `rgb(${(196 * sh) | 0},${(180 * sh) | 0},${(142 * sh) | 0})`;
        for (let q = -len / 2; q <= len / 2; q += 0.6)
          g.fillRect(Math.round(px + c * q), Math.round(py + si * q), 2, 2);
        g.fillStyle = `rgb(${(226 * sh) | 0},${(212 * sh) | 0},${(176 * sh) | 0})`;
        for (const q of [-len / 2, len / 2]) g.fillRect(Math.round(px + c * q) - 1, Math.round(py + si * q) - 1, 3, 3);
      }
      // the way in, dark along the floor, at each end
      g.fillStyle = "rgb(16,13,10)";
      for (const [ex, ey, sg] of [
        [h.x0, h.y0, -1],
        [h.x1, h.y1, 1]
      ])
        for (let q = 0; q < 0.5; q += MM * 0.7) {
          const X = ex + (dx / L) * q * -sg,
            Y = ey + (dy / L) * q * -sg;
          g.beginPath();
          g.arc((X - x0) / MM, (Y - y0) / MM, (0.16 - q * 0.2) / MM, 0, 6.283);
          g.fill();
        }
      c.x0 = x0;
      c.y0 = y0;
      heapArt.set(h.id, c);
      if (heapArt.size > 120) heapArt.delete(heapArt.keys().next().value);
      return c;
    }
    function heapsOn(c, l, p, gx, gy, reach) {
      const Q = l.Q;
      if (!Q || !Q.heaps) return;
      const G = Q.G,
        i0 = Math.floor((p.x - reach) / G) - 1,
        i1 = Math.floor((p.x + reach) / G) + 1,
        j0 = Math.floor((p.y - reach) / G) - 1,
        j1 = Math.floor((p.y + reach) / G) + 1;
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          for (const h of Q.heaps(i, j)) {
            const pic = heapPic(h);
            c.drawImage(pic, Math.round(pic.x0 / MM) - gx, Math.round(pic.y0 / MM) - gy);
          }
    }
    /* The red candle (crown.js `prints`, Ric 2026-12-04): where a red candle held lit reaches, the third gravedigger's
       footprints from long ago show fluorescent green on the floor, left and right a stride apart, from among the heaps
       to where he lies, brightest near the flame and gone at the edge of its light. In any other light, nothing. */
    const GREEN = "rgb(118,255,96)";
    const redAt = (R, x, y) => {
      let b = 0;
      for (const q of R) b = Math.max(b, 1 - Math.hypot(x - q.x, y - q.y) / q.r);
      return b;
    };
    /* the same, but only where the candle's light truly falls and you can see it: past a wall or his mound the prints are
       in the dark and not seen (Ric, 2026-12-17: "if they are in the dark you can't see them"), and they fade as the light
       on the floor does, the shader's own candle falloff (`lantern`), not a straight line to the edge of its reach: they
       glowed on past where the floor had gone dark (Ric, the same day: "His footprints are lighting up in the darkness.
       It should only be lighting up if it's in eyesight and the red candle"). `me`: whoever is looking. */
    const fall = (r, z) => {
      const t = Math.max(0, Math.min(1, (r - z * 0.25) / (z * 0.75)));
      return (1 - t * t * (3 - 2 * t)) / (1 + r * r * 0.45);
    };
    /* how much of a spot is in sight, the shader's own `eye` and `sight`: within 1.2 m all round (the lamp not lifted),
       further only in the way you face, fading at the cone's edge, and never past a wall between you and it */
    const sm = (a, b, v) => {
      const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const inSight = (L, me, x, y) => {
      const R = world.RULES,
        d = Math.hypot(x - me.x, y - me.y);
      if (d > R.sight) return 0;
      const off = Math.abs(
        ((((Math.atan2(y - me.y, x - me.x) - me.look) % 6.2831853) + 9.42477796) % 6.2831853) - 3.14159265
      );
      if (!(off < R.side || d < 1.2)) return 0;
      const u = world.lifted(me),
        up = u * u * (3 - 2 * u),
        s = Math.max(1 - sm(R.clear, R.side, off), d <= 1.2 ? 1 - up : 0);
      return s > 0 && world.open(L, me.x, me.y, x, y) ? s : 0;
    };
    const redSeen = (R, L, x, y, me) => {
      const eye = me ? inSight(L, me, x, y) : 1;
      if (eye <= 0) return 0;
      let b = 0;
      for (const q of R) {
        const v = fall(Math.hypot(x - q.x, y - q.y), q.r);
        if (v > b && world.open(L, q.x, q.y, x, y)) b = v;
      }
      return b * eye;
    };
    // a shoe from above: the sole, a gap, the heel, about 26 cm long
    const shoe = (c, x, y, ux, uy, gx, gy) => {
      for (const [a, w] of [
        [0.08, 0.045],
        [0.04, 0.05],
        [0, 0.045],
        [-0.06, 0.035],
        [-0.1, 0.035]
      ])
        for (let e = -w; e <= w; e += MM * 0.8) {
          const X = Math.round((x + ux * a - uy * e) / MM) - gx,
            Y = Math.round((y + uy * a + ux * e) / MM) - gy;
          c.fillRect(X, Y, 1, 1);
        }
    };
    /* HORROR-2's prints: the third man's beside yours, only for you and only in your own red candle's light (only you
       see him, prints included), none before its moment (they are laid a beat late); and "One set too many", in anybody's
       red light, because it happens to the group. Fresh, so they fade only as they age. */
    function hauntPrints(c, p, gx, gy, RED) {
      const MS = world.mobs && world.mobs.state,
        T = world.time;
      if (!MS || p.level < 1) return; // floors 2 to 4: he comes wherever you hold the red candle (2026-12-16)
      const own = RED.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 0.01),
        sets = [];
      for (const m of MS.third || []) if (m.who === p.id && own.length) sets.push([m.prints, own]);
      for (const m of MS.oneset || []) if (RED.length) sets.push([m.prints, RED]);
      c.fillStyle = GREEN;
      for (const [prints, R] of sets)
        for (const f of prints) {
          if (f.t > T) continue;
          // his last run at you glows on its own, so it is seen coming out of the dark (mobs.js `rush`)
          const b = f.run ? (Math.hypot(f.x - p.x, f.y - p.y) < 14 ? 1 : 0) : redSeen(R, p.level, f.x, f.y, p);
          if (b <= 0) continue;
          c.globalAlpha = Math.min(1, f.run ? b : b * 1.4) * Math.max(0, 1 - (T - f.t) / f.life);
          shoe(c, f.x, f.y, Math.cos(f.a), Math.sin(f.a), gx, gy);
        }
      c.globalAlpha = 1;
    }
    /* The Court of Miracles: the slumped figures are everybody's (bones are bones), but for whoever the Court has come
       to, one that has moved is up and stands where it got to; nobody else sees it move. In the dark of their ending,
       nothing at all. */
    function courtOf(p, lit, put) {
      const MS = world.mobs && world.mobs.state;
      if (!MS || p.level !== 2) return;
      const m = (MS.court || []).find(c => c.who === p.id || (c.all && c.all.includes(p.id))),
        up = new Set();
      if (m) for (const f of m.figs) if (f.up) up.add(f.s);
      if (m && m.end) return;
      for (const o of MS.slumps || [])
        if (o.level === 2 && !up.has(o.id) && Math.hypot(o.x - p.x, o.y - p.y) < 30) {
          const b = lit(o.x, o.y, 0);
          if (b > 0.012) put(paint.beggar({ dir: o.a, up: false }, b, world.time), o.x, o.y);
        }
      if (m)
        for (const f of m.figs)
          if (f.up) {
            const b = lit(f.x, f.y, 0);
            if (b > 0.012) put(paint.beggar({ dir: f.dir, up: true, gait: f.gait }, b, world.time), f.x, f.y);
          }
    }
    function footprints(c, p, gx, gy) {
      const T = world.crown && world.crown.prints && world.crown.prints(p);
      if (!T) return;
      const P = T.path,
        steps = [];
      let gone = 0,
        n = 0;
      for (let k = 0; k + 1 < P.length; k++) {
        const [x0, y0] = P[k],
          [x1, y1] = P[k + 1],
          L = Math.hypot(x1 - x0, y1 - y0),
          ux = (x1 - x0) / L,
          uy = (y1 - y0) / L;
        for (let s = (0.35 - (gone % 0.35)) % 0.35; s < L; s += 0.35) {
          const side = n++ % 2 ? 0.1 : -0.1;
          steps.push([x0 + ux * s - uy * side, y0 + uy * s + ux * side, ux, uy]);
        }
        gone += L;
      }
      c.fillStyle = GREEN;
      const L = world.levels[p.level],
        under = (x, y) => L.mound && L.mound(x, y) < 0.05; // his trail runs on under the third man's mound, unseen
      for (const [x, y, ux, uy] of steps) {
        if (redAt(T.at, x, y) <= 0 || under(x, y)) continue;
        const b = redSeen(T.at, p.level, x, y, p);
        if (b <= 0) continue;
        c.globalAlpha = Math.min(1, b * 1.4);
        shoe(c, x, y, ux, uy, gx, gy);
      }
      c.globalAlpha = 1;
    }
    /* him, under the red candle: the picture washed fluorescent green, as bright as the red light on him */
    function greened(c) {
      if (!c) return c;
      const x = c.getContext("2d"),
        im = x.getImageData(0, 0, c.width, c.height),
        d = im.data;
      // each pixel's own brightness, squared, in green: the pale bones shine, his rags and the stain under him stay dark
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        let v = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
        v = Math.min(1, v * v * 1.5);
        d[i] = 110 * v;
        d[i + 1] = 255 * v;
        d[i + 2] = 90 * v;
      }
      x.putImageData(im, 0, 0);
      return c;
    }
    /* Chalk marks, in the colour of the coat of whoever made them, a little broken where the chalk skipped. On a wall
       the mark sits across the wall's edge, which is where the picture shows the wall's face. */
    const CHALK = [152, 196, 194];
    function chalked(c, p, gx, gy, reach) {
      for (const m of world.marks) {
        if (m.level !== p.level || Math.abs(m.x - p.x) > reach || Math.abs(m.y - p.y) > reach) continue;
        const col = m.colour || CHALK,
          co = Math.cos(m.a),
          si = Math.sin(m.a),
          X = m.x / MM,
          Y = m.y / MM,
          S = 0.17 / MM,
          seed = ((m.t * 997) | 0) + m.by * 31;
        c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
        c.globalAlpha = 0.9;
        const dot = (u, v) => {
          const x = Math.round(X + (u * co - v * si) * S) - gx,
            y = Math.round(Y + (u * si + v * co) * S) - gy;
          if (h1(seed + x * 7, y) < 0.18) return;
          c.fillRect(x, y, 1, 1);
        };
        const line = (a, b, e, f) => {
          const n = Math.max(2, Math.ceil(Math.hypot(e - a, f - b) * S * 1.5));
          for (let i = 0; i <= n; i++) dot(a + ((e - a) * i) / n, b + ((f - b) * i) / n);
        };
        // across the way he faced: u along it, v across it
        if (m.kind === "arrow") {
          line(-1, 0, 1, 0);
          line(1, 0, 0.45, 0.45);
          line(1, 0, 0.45, -0.45);
        } else if (m.kind === "cross") {
          line(-0.7, -0.7, 0.7, 0.7);
          line(-0.7, 0.7, 0.7, -0.7);
        } else if (m.kind === "circle") {
          const n = Math.ceil(6.3 * S * 1.2);
          for (let i = 0; i < n; i++) dot(Math.cos((i / n) * 6.283) * 0.75, Math.sin((i / n) * 6.283) * 0.75);
        } else {
          for (let k = 0; k < 4; k++) line(-0.6 + k * 0.4, -0.6, -0.6 + k * 0.4, 0.6);
          line(-0.85, -0.5, 0.85, 0.5);
        }
        c.globalAlpha = 1;
      }
    }
    /* Rings spreading from where somebody stepped in water, seen as the light caught on them. */
    /* HORROR-2 P4, the silent twins: with the sound at zero a sign is shown, not heard, for a few seconds: grit trickling
       out of the wall where the digging is, a few coins on the floor where the begging or the cup was. The page decides
       this (page/loop.js); the world never knows. */
    const twins = [];
    function twin(e) {
      twins.push({ what: e.what || e.type, x: e.x, y: e.y, level: e.level, t: world.time });
      if (twins.length > 12) twins.shift();
    }
    function twinsOn(c, p, gx, gy, li) {
      for (let i = twins.length; i--;) {
        const o = twins[i],
          age = world.time - o.t;
        if (age > 6 || age < 0) {
          twins.splice(i, 1);
          continue;
        }
        if (o.level !== p.level) continue;
        const X = Math.round(o.x / MM) - gx,
          Y = Math.round(o.y / MM) - gy,
          a = Math.min(1, (6 - age) / 1.5) * Math.max(0.35, Math.min(1, bright(p, o.x, o.y, li) * 2));
        c.globalAlpha = a;
        // the wisp's click: a pinprick of light coming on; the red one's feet: grit kicked up in a quick line (2b)
        if (o.what === "click") {
          c.fillStyle = "rgb(255,236,190)";
          if (age % 1 < 0.6) c.fillRect(X, Y, 1, 1);
        } else if (o.what === "patter" || o.what === "giggle") {
          c.fillStyle = "rgb(150,98,52)";
          for (let k = 0; k < 5; k++) if ((age * 3 + k / 5) % 1 < 0.5) c.fillRect(X - 4 + k * 2, Y + (k % 2), 1, 1);
        } else if (o.what === "shovel") {
          c.fillStyle = "rgb(150,132,104)";
          for (let k = 0; k < 9; k++) {
            const f = (age * 1.3 + k / 9) % 1,
              dx = Math.round(Math.sin(k * 2.3) * 3);
            c.fillRect(X + dx, Y - 6 + Math.round(f * 12), 1, 1);
          }
        } else {
          for (let k = 0; k < 3; k++) {
            const dx = Math.round(Math.cos(k * 2.1) * 3),
              dy = Math.round(Math.sin(k * 2.1) * 2);
            c.fillStyle = "rgb(150,98,52)";
            c.fillRect(X + dx, Y + dy, 2, 2);
            c.fillStyle = "rgb(214,160,96)";
            c.fillRect(X + dx, Y + dy, 1, 1);
          }
        }
      }
      c.globalAlpha = 1;
    }
    function ripples(p, li, k, gx, gy) {
      const now = world.time;
      for (const r of world.ripples) {
        if (r.level !== p.level || Math.abs(r.x - p.x) > 8 || Math.abs(r.y - p.y) > 8) continue;
        const age = now - r.t,
          life = world.RULES.ripple;
        if (age < 0 || age > life) continue;
        const b = bright(p, r.x, r.y, li) * k;
        if (b < 0.03) continue;
        for (const [sp, w] of [
          [1, 1],
          [0.62, 0.7]
        ]) {
          const rad = (0.06 + world.RULES.rippleSpeed * age * sp) / MM,
            n = Math.max(8, Math.ceil(rad * 6.3)),
            fade = (1 - age / life) ** 1.5 * w;
          ctx.globalAlpha = Math.min(1, fade * 0.9 * Math.min(1, b * 2.5));
          ctx.fillStyle = `rgb(${Math.min(255, 230 * b + 40) | 0},${Math.min(255, 205 * b + 36) | 0},${Math.min(255, 160 * b + 28) | 0})`;
          const X = r.x / MM - gx,
            Y = r.y / MM - gy;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.2832;
            if (Math.sin(a * 3 + r.s) > 0.55) continue;
            ctx.fillRect(Math.round(X + Math.cos(a) * rad), Math.round(Y + Math.sin(a) * rad * 0.92), 1, 1);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    function stains(c, p, gx, gy, reach) {
      for (const m of world.blood) {
        if (m.level !== p.level || Math.hypot(m.x - p.x, m.y - p.y) > reach) continue;
        const r = m.r / MM,
          n = Math.ceil(r + 1),
          X = Math.round(m.x / MM) - gx,
          Y = Math.round(m.y / MM) - gy;
        for (let j = -n; j <= n; j++)
          for (let i = -n; i <= n; i++) {
            const d = Math.hypot(i, j * 1.12) - (h1(m.s + i * 7, j) - 0.5) * 1.5;
            if (d > r) continue;
            const q = d < r * 0.5 ? 1 : 0.72;
            c.fillStyle = `rgb(${(150 * q) | 0},${(16 * q) | 0},${(12 * q) | 0})`;
            c.fillRect(X + i, Y + j, 1, 1);
          }
      }
    }
    /* Dust hanging in the air, seen only where the beam goes through it. */
    const motes = [];
    for (let i = 0; i < 90; i++) motes.push({ x: 0, y: 0, z: Math.random(), s: Math.random() * 1e3, new: true });
    function dust(p, gx, gy, t, k) {
      if (!world.shining(p)) return;
      for (const m of motes) {
        const dx = m.x - p.x,
          dy = m.y - p.y;
        if (m.new || dx * dx + dy * dy > 30) {
          const a = p.look + (Math.random() - 0.5) * 1.4,
            r = 0.6 + Math.random() * 4.4;
          m.x = p.x + Math.cos(a) * r;
          m.y = p.y + Math.sin(a) * r;
          m.new = false;
        }
        m.x += Math.sin(t * 0.3 + m.s) * 0.0016;
        m.y += Math.cos(t * 0.23 + m.s * 1.3) * 0.0016;
        const b = world.shone(p, m.x, m.y) * k;
        if (b < 0.18) continue;
        const tw = 0.5 + 0.5 * Math.sin(t * (1 + m.z) + m.s);
        ctx.fillStyle = `rgba(255,236,200,${Math.min(0.55, b * 0.45 * tw).toFixed(3)})`;
        ctx.fillRect(Math.round(m.x / MM) - gx, Math.round(m.y / MM) - gy, 1, 1);
      }
    }
    /* Nobody is told how hurt they are. It runs down over their eyes, on the same grid as everything else. */
    const runs = [];
    let due = 0;
    // The cave is no longer drawn while choosing a way back in. Clear the last frame as well as its streaks.
    function clearBlood() {
      runs.length = 0;
      due = 0;
      ctx.clearRect(0, 0, over.width, over.height);
    }
    function splash(share) {
      const n = 5 + Math.round(share * 30);
      for (let i = 0; i < n; i++) {
        const e = Math.random(),
          side = e < 0.36 ? Math.random() * 0.22 : e > 0.64 ? 1 - Math.random() * 0.22 : Math.random();
        runs.push({
          u: side,
          y: 0,
          v: 16 + Math.random() * 60,
          w: 1 + Math.floor(Math.random() * Math.random() * 4),
          len: (0.12 + Math.random() * Math.random() * 0.75) * (0.45 + share),
          age: -Math.random() * 0.5,
          hold: 5 + Math.random() * 7,
          s: (Math.random() * 1e6) | 0
        });
      }
    }
    /* ?debug (2026-12-02, Ric: "when I spawn in I get a guy which follows what I do but doesn't move"): every figure
       drawn in your shape this frame, numbered on screen and listed in the corner with where the rules have it. A copy of
       you with no number on it is not anybody in the world: it is the drawing. Off unless the address asks for it. */
    const DEBUG = typeof location !== "undefined" && /[?&]debug\b/.test(location.search);
    let dbgEl = null,
      dbgMe = null,
      dbgDraws = [];
    /* ...and every picture drawn within 4 m of you, boxed and lettered, with the lines of this file that drew it (Ric's
       copy came back with no number on it, so it is the drawing; this says which part of it). Debug only: reading the
       stack on every draw is slow. */
    if (DEBUG) {
      const real = ctx.drawImage;
      ctx.drawImage = function (img, ...a) {
        if (dbgMe && (a.length === 2 || a.length === 4) && img.width >= 8) {
          const w = a.length === 4 ? a[2] : img.width,
            h = a.length === 4 ? a[3] : img.height;
          if (Math.hypot(a[0] + w / 2 - dbgMe[0], a[1] + h / 2 - dbgMe[1]) * MM < 4)
            dbgDraws.push({
              x: a[0],
              y: a[1],
              w,
              h,
              from: [...String(new Error().stack).matchAll(/view2d\.js:(\d+)/g)]
                .map(m => m[1])
                .slice(1)
                .join("<")
            });
        }
        return real.call(this, img, ...a);
      };
    }
    function debugDraw(p, gx, gy, MS) {
      const rows = [],
        mark = (n, x, y, c) => {
          const sx = Math.round(x / MM) - gx,
            sy = Math.round(y / MM) - gy;
          ctx.fillStyle = c;
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
          ctx.font = "8px monospace";
          ctx.fillText(String(n), sx + 3, sy - 3);
        };
      const f = v => v.toFixed(1);
      dbgMe = null;
      dbgDraws.forEach((d, i) => {
        const n = String.fromCharCode(65 + (i % 26));
        ctx.strokeStyle = "#0ff";
        ctx.lineWidth = 1;
        ctx.strokeRect(d.x + 0.5, d.y + 0.5, d.w - 1, d.h - 1);
        ctx.fillStyle = "#0ff";
        ctx.font = "8px monospace";
        ctx.fillText(n, d.x + 1, d.y + 8);
        rows.push(
          `${n} drawn by line ${d.from || "?"}, ${d.w}x${d.h}, ${f((d.x + d.w / 2 - Math.round(p.x / MM) + gx) * MM)},${f((d.y + d.h / 2 - Math.round(p.y / MM) + gy) * MM)} m from you`
        );
      });
      world.players.forEach((o, i) => {
        rows.push(
          `${rows.length + 1} player ${i}${o === p ? " (you)" : ""} L${o.level} ${f(o.x)},${f(o.y)} look ${f(o.look)}${o.out ? " out" : ""}${o.climb ? " climbing" : ""}`
        );
        if (o.level === p.level && !o.out) mark(rows.length, o.x, o.y, o === p ? "#6f6" : "#f66");
      });
      if (MS)
        for (const [k, list] of [
          ["borrowed", MS.borrowed],
          ["wisp", MS.wisps],
          ["cataphile", MS.cataphiles]
        ])
          for (const m of list) {
            rows.push(`${rows.length + 1} ${k} L${m.level} ${f(m.x)},${f(m.y)} ${m.phase || ""}`);
            if (m.level === p.level) mark(rows.length, m.x, m.y, "#ff6");
          }
      if (!dbgEl) {
        dbgEl = document.createElement("pre");
        dbgEl.style.cssText =
          "position:fixed;left:8px;bottom:8px;margin:0;padding:6px 8px;background:#000c;color:#cfc;font:11px/1.3 monospace;z-index:99;pointer-events:none;max-width:60vw;white-space:pre-wrap";
        document.body.append(dbgEl);
      }
      dbgEl.textContent =
        `debug: ${world.players.length} player(s) in the world, floor ${p.level + 1}\n` + rows.join("\n");
    }
    function running(p, dt, W, H, t) {
      if (p.out) return;
      due -= dt * p.bleed * (1 + (1 - p.hp) * 2);
      if (p.bleed > 0.04 && due <= 0) {
        due = 0.8 + Math.random() * 1.2;
        const side = Math.random();
        runs.push({
          u: side < 0.5 ? side * 0.5 : 1 - (side - 0.5) * 0.5,
          y: 0,
          v: 10 + Math.random() * 26,
          w: 1 + (Math.random() < 0.3),
          len: 0.06 + Math.random() * 0.4 * (1.2 - p.hp),
          age: 0,
          hold: 4 + Math.random() * 5,
          s: (Math.random() * 1e6) | 0
        });
      }
      const base = Math.max(0, 1 - p.hp - 0.1); // a rim that closes in while he is badly hurt
      if (base > 0) {
        const d = Math.ceil(Math.min(W, H) * 0.1 * base * (1 + 0.06 * Math.sin(t * 2.6)));
        ctx.fillStyle = "rgb(52,6,6)";
        for (let x = 0; x < W; x += 1) {
          const n = (d * (0.35 + 0.75 * h1(x >> 1, 3))) | 0;
          if (n) {
            ctx.globalAlpha = 0.62;
            ctx.fillRect(x, 0, 1, n);
            ctx.fillRect(x, H - ((n * 0.6) | 0), 1, n);
          }
        }
        for (let y = 0; y < H; y++) {
          const n = (d * (0.35 + 0.75 * h1(y >> 1, 9))) | 0;
          if (n) {
            ctx.fillRect(0, y, n, 1);
            ctx.fillRect(W - n, y, n, 1);
          }
        }
        ctx.globalAlpha = 1;
      }
      for (let i = runs.length - 1; i >= 0; i--) {
        const r = runs[i];
        r.age += dt;
        if (r.age < 0) continue;
        const end = r.len * H;
        if (r.y < end) r.y = Math.min(end, r.y + r.v * dt * (0.35 + 0.65 * Math.max(0, Math.sin(r.age * 2.2 + r.s))));
        const gone = Math.max(0, (r.age - r.hold) / 5);
        if (gone >= 1) {
          runs.splice(i, 1);
          continue;
        }
        const x0 = Math.round(r.u * W);
        let x = x0;
        for (let y = 0; y < r.y; y++) {
          if (h1(r.s + y, 1) < 0.07) x += h1(r.s + y, 2) < 0.5 ? 1 : -1;
          const tip = r.y - y;
          if (h1(r.s + y * 3, 5) < gone * 1.15) continue;
          const w = tip < 3 ? r.w + 1 : Math.max(1, r.w - (tip > r.y * 0.6 ? 1 : 0));
          ctx.fillStyle = tip < 2 ? "rgb(138,20,16)" : h1(r.s + y, 8) < 0.2 ? "rgb(66,8,8)" : "rgb(98,12,11)";
          ctx.fillRect(x - (w >> 1), y, w, 1);
        }
      }
      if (p.hit > 0.4) {
        ctx.fillStyle = `rgba(120,10,8,${(p.hit - 0.4) * 0.5})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
    /* A drawn prop is kept for each step of light it is seen in, since the light comes in steps anyway. */
    /* Seen, or seen over something low (kind 12, the King's coffin) that stands in the way: the rules' own `sees` stops
       at it as at a wall, and what is past it went undrawn in a lit room (Ric, 2026-12-04: "you need to see the other
       side of the coffin"). Drawing only; the rules still see what they saw. */
    let LOWS = [];
    // a flashlight on something low: the rules' beam stops at its edge, so it is asked of the edge nearest the light
    function shoneOn(q, x, y) {
      const v = world.shone(q, x, y);
      if (v) return v;
      for (const c of LOWS) {
        const D = Math.hypot(x - c.x, y - c.y);
        if (D > c.R) continue;
        const a = Math.atan2(q.y - c.y, q.x - c.x);
        return world.shone(q, c.x + Math.cos(a) * (c.R + 0.05), c.y + Math.sin(a) * (c.R + 0.05));
      }
      return 0;
    }
    function sees(x, y, p) {
      if (world.sees(x, y, p)) return true;
      if (!LOWS.length || world.facing(x, y, p) <= 0) return false;
      const dx = x - p.x,
        dy = y - p.y,
        L = Math.hypot(dx, dy) || 1,
        ux = dx / L,
        uy = dy / L;
      for (const c of LOWS) {
        const t = (c.x - p.x) * ux + (c.y - p.y) * uy;
        if (t < 0 || t > L) continue;
        const off = Math.abs((c.x - p.x) * uy - (c.y - p.y) * ux);
        if (off > c.R) continue;
        const e = Math.min(L, t + Math.sqrt(Math.max(0, c.R * c.R - off * off)) + 0.05);
        if (e >= L - 0.05 || world.sees(x, y, { ...p, x: p.x + ux * e, y: p.y + uy * e })) return true;
      }
      return false;
    }
    const kept = new Map();
    /* The bone wall grinding open and the coffin's lid sliding off (crown.js, Ric 2026-12-04: "you see the wall open
       there is an animation on the 2d of it opening"): how far along each is, from the world's clock, set on the thing
       for the drawing (person2d.js) and in steps for the key, so a finished one is one picture again. */
    const along = (at, d, lag = 0) => (at == null ? 1 : Math.max(0, Math.min(1, (world.time - at - lag) / d)));
    function anim(o) {
      if (o.what === "torch") return o.doused ? "x" : "";
      if (o.what === "bonedoor") {
        o.k = o.gone ? along(o.at, 2.6, 0.4) : 0;
        return (o.gone ? "g" : "") + Math.round(o.k * 30);
      }
      if (o.what === "coffin") {
        o.kl = o.lid ? along(o.lidAt, 1.2, 0.35) : 0;
        o.held = !!o.taken && along(o.takenAt, 0.1, 0.5) < 1;
        return (o.lid ? "l" : "") + Math.round(o.kl * 24) + (o.taken && !o.held ? "t" : "") + (o.king ? "k" : "");
      }
      return "";
    }
    function sprite(o, b, t, fl) {
      if (
        o.what === "candles" ||
        o.what === "tv" ||
        o.what === "lamp" ||
        o.what === "end" ||
        o.what === "clock" ||
        o.what === "camp"
      )
        return props.prop(o, b, t, fl);
      o.open = world.searched.has(o.id);
      const step = Math.round(b * 18),
        gs = fl ? Math.round(fl.grey * 6) : -1,
        ws = fl ? Math.round(fl.w[2] * 10) : 0,
        key = o.id + ":" + step + ":" + gs + ":" + ws + (o.open ? "o" : "") + anim(o);
      let c = kept.get(key); // the coffin's lid and crown and the bone door change how they look, and move
      if (!c) {
        const s = props.prop(
          o,
          fl ? (step / 18) * 2.4 : step / 18,
          t,
          fl ? { grey: gs / 6, w: [1.1, ws / 10 + 0.28, ws / 10] } : null
        );
        if (!s) return null;
        c = document.createElement("canvas");
        c.width = s.width;
        c.height = s.height;
        c.getContext("2d").drawImage(s, 0, 0);
        kept.set(key, c);
        if (kept.size > 260) kept.delete(kept.keys().next().value);
      }
      return c;
    }
    const ZN = new Float32Array(256),
      PL = new Float32Array(16),
      PD = new Float32Array(32),
      OB = new Float32Array(16);
    function draw(t, dt, p = world.me) {
      if (lost) return null;
      for (const l of [LIGHTS.house, LIGHTS.play]) if (!l.U) finish(l); // a caller that did not wait for ready() waits here
      tend();
      wiped = false;
      const l = world.levels[p.level],
        R = world.RULES,
        s = set(),
        st = l.style;
      // the picture leans the way he looks, and leans less when he cannot look
      const k = 1 - Math.exp(-dt * 4),
        ahead = 1.1 * p.up;
      cam.x += (p.x + Math.cos(p.look) * ahead - cam.x) * k;
      cam.y += (p.y + Math.sin(p.look) * ahead - cam.y) * k;
      if (Math.hypot(cam.x - p.x, cam.y - p.y) > 9) {
        cam.x = p.x;
        cam.y = p.y;
      }
      /* metres across the short side of the screen; a phone gets closer. It opens at 10 and goes in to 5 (Ric, 2026-12-05:
         "i always have it at the closest. so it just needs to be initially zomed in to the clossest. with the ability to
         zoom way more in"). Closer than about 8.5 the 5 m beam runs past the screen's edge when he looks up or down. */
      const px = (lastPx = Math.max(Math.min(innerWidth, innerHeight) / s.across, 41)),
        W = Math.ceil(innerWidth / px / MM) + 2,
        H = Math.ceil(innerHeight / px / MM) + 2;
      for (const c of [canvas, over, alb]) {
        if (c.width !== W || c.height !== H) {
          c.width = W;
          c.height = H;
        }
      }
      const gx = Math.floor(cam.x / MM - W / 2),
        gy = Math.floor(cam.y / MM - H / 2);
      if (DEBUG) {
        dbgDraws = [];
        dbgMe = [Math.round(p.x / MM) - gx, Math.round(p.y / MM) - gy];
      }
      const dx = innerWidth / 2 - (cam.x - gx * MM) * px,
        dy = innerHeight / 2 - (cam.y - gy * MM) * px;
      for (const c of [canvas, over]) {
        c.style.width = W * MM * px + "px";
        c.style.height = H * MM * px + "px";
        c.style.transform = `translate(${dx}px,${dy}px)`;
      }
      load(l, p.level, p.x, p.y);
      const ox = Math.floor(p.x / 4) * 4 - 16,
        oy = Math.floor(p.y / 4) * 4 - 16;
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const zx = ox + i * 4 + 2,
            zy = oy + j * 4 + 2,
            z = world.block(l, zx, zy);
          ZN.set([z.tg, z.wet, z.old, grounds(l, p.level, zx, zy, z.floor)], (j * 8 + i) * 4);
        }
      nearPlaces(l, p.level, p.x, p.y);
      const WP = root.CatacombsWorksProps;
      stream = WP ? WP.flow(world, p.level) : null;
      light(st);
      const lamps = WP ? WP.lamps(world, p, R.sight) : []; // on the mechanic's machines
      const from = o => Math.hypot(o.x - p.x, o.y - p.y) - o.r * 0.5;
      const li = world
        .lights(p, 8)
        .map(o => (o.head != null ? { ...o, r: 1.1, i: 0.2 } : o))
        .concat(lamps.map(o => ({ x: o.lx, y: o.ly, r: 2.4, i: 0.5, c: o.on ? 7 : 6, s: 0 })))
        .sort((a, b) => from(a) - from(b))
        .slice(0, 4); // a headlamp is a beam (beamsBy), and only spills a little round its wearer
      const reach = (Math.hypot(W, H) * MM) / 2 + 1,
        near = l.around(p.x, p.y, reach + 2);
      LOWS = near.filter(o => o.kind === "prop" && o.k === 12);
      PL.fill(0);
      const lc = [0, 0, 0, 0],
        ls = [0, 0, 0, 0];
      li.forEach((o, i) => {
        PL.set([o.x, o.y, o.r, o.i], i * 4);
        lc[i] = o.c || 0;
        ls[i] = o.s || 0;
      });
      // the pictures on the floor nearest him
      // the recolour rides in the fraction, so the same picture is never quite the same twice
      const di = [-1, -1, -1, -1, -1, -1, -1, -1];
      PD.fill(0);
      near
        .filter(o => o.d != null)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
        .slice(0, 8)
        .forEach((o, i) => {
          PD.set([o.x, o.y, Math.cos(o.a), Math.sin(o.a)], i * 4);
          di[i] = o.d + Math.min(0.999, o.s || 0);
        });
      const nerve =
        p.dread > 0.25 && !s.steady
          ? 1 - (p.dread - 0.25) * 0.9 * (Math.sin(t * 31) * Math.sin(t * 13.7) > 0.35 ? 1 : 0)
          : 1;
      const shut = p.dead
        ? Math.max(0, 1 - (R.dead - p.dead) * 2.2)
        : p.climb
          ? Math.pow(Math.abs((p.climb / R.climb) * 2 - 1), 1.3)
          : 1;
      const grp = GR.GROUPS,
        g1 = grp[st.props],
        g2 = st.mix === "war" ? grp.war : p.level < 2 ? grp.plaque : grp.cata;
      gl.viewport(0, 0, W, H);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tf);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tk);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, ta);
      {
        const F = stream;
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, tw);
        if (F && F.key !== twKey) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, F.w, F.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, F.px);
          twKey = F.key;
        }
        gl.uniform4f(U.GT, ...(F ? F.mouth : [0, 0, 0, 0]));
        gl.uniform4f(U.FL, F ? F.x : 0, F ? F.y : 0, F ? F.w : 0, F ? F.h : 0);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(U.at0, gx * MM, gy * MM);
      gl.uniform2f(U.org, win.x, win.y);
      gl.uniform2f(U.me, p.x, p.y);
      gl.uniform2f(U.res, W, H);
      gl.uniform1f(U.M, MM);
      gl.uniform1f(U.win, W0 * cell);
      gl.uniform1f(U.look, p.look);
      gl.uniform1f(U.lamp, world.power(p) * (world.kindOf(p) === "head" ? world.RULES.head.bright : 1) * nerve);
      {
        const u = world.lifted(p);
        gl.uniform1f(U.up, u * u * (3 - 2 * u));
      }
      gl.uniform1f(U.time, t % 1000);
      gl.uniform1f(U.gain, s.gain);
      gl.uniform1f(U.shut, shut);
      gl.uniform1f(U.steady, s.steady ? 1 : 0);
      gl.uniform1f(U.hot, R.hot);
      gl.uniform4f(U.R, R.beam, R.beamEdge, R.clear, R.side);
      gl.uniform4f(U.Q, R.sight, world.reachOf(p), 0, 0);
      gl.uniform4fv(U.L, PL);
      {
        OB.fill(0);
        const ob = (BEAMS = beamsBy(p));
        ob.forEach((q, i) => OB.set([q.x, q.y, q.look, q.w], i * 4));
        gl.uniform4fv(U.OB, OB);
        gl.uniform4f(U.OR, ...[0, 1, 2, 3].map(i => (ob[i] ? ob[i].r : 0)));
      }
      gl.uniform4f(U.LC, ...lc);
      gl.uniform4f(U.LS, ...ls);
      gl.uniform4fv(U.DP, PD);
      gl.uniform4f(U.DI, di[0], di[1], di[2], di[3]);
      gl.uniform4f(U.DJ, di[4], di[5], di[6], di[7]);
      gl.uniform2f(U.house, HOUSE ? HOUSE.x : 0, HOUSE ? HOUSE.y : 0);
      gl.uniform1f(U.floorK, st.look || 0);
      gl.uniform1f(U.tagd, st.tags || 0);
      gl.uniform4fv(U.ZN, ZN);
      gl.uniform2f(U.ZO, ox, oy);
      gl.uniform3fv(U.RM, ROOMS);
      gl.uniform4fv(U.SP, SPOTS);
      gl.uniform1f(U.boneTags, st.props === "wrong" ? 1 : 0);
      gl.uniform4f(U.TG, g1[0], g1[1], g2[0], g2[1]);
      /* Everything that lies on the floor is painted at its own colour into `alb`, and the floor's shader lights it
         a pixel at a time with the stone (see `things` there). Only what gives off light of its own (candles, a
         lamp, a screen) and the way out are drawn over it, already lit. */
      const put = (c, x, y, into = ctx) =>
        into.drawImage(c, Math.round(x / MM) - gx - (c.width >> 1), Math.round(y / MM) - gy - (c.height >> 1));
      /* What is drawn over the lit floor later in the frame is copied first (Ric, 2026-12-02: "a guy appears right where
         you are and it doesnt move but it looks everywhere you do"). The way out and some lit props are painted on a
         canvas the painters share and redraw for everything after them, the man last of all; held by reference until
         drawn, the way out at the entrance could come up as whatever that canvas held then: him,
         standing where he came in, turning as he turns. Copying each onto a canvas of its own first did not cure
         it on an iPhone (Ric's screenshots, 5 pm the same day), so nothing is held at all now: each is painted at
         the moment it is drawn, as every figure is, and nothing comes between the painting and the drawing. That did not
         cure it either (5:55 pm, ?debug on: a copy with no number, a metre from him, where the hole is), so the way out
         has a painter of its own (`way`) that never paints anybody: whatever an iPhone reads from it is the hole. */
      actx.clearRect(0, 0, W, H);
      ctx.clearRect(0, 0, W, H);
      const glow = [];
      const things = near.filter(o => o.kind === "well");
      for (const o of world.places) if (o.level === p.level && Math.hypot(o.x - p.x, o.y - p.y) < reach) things.push(o);
      for (const o of world.entrances)
        if (o.level === p.level && Math.hypot(o.x - p.x, o.y - p.y) < reach) things.push(o);
      for (const o of things) {
        if (o.kind === "way") {
          const b = bright(p, o.x, o.y, li) * shut * s.gain;
          if (b > 0.02 || Math.hypot(o.x - p.x, o.y - p.y) < 1.6) glow.push([() => way.well(b, o.kind), o.x, o.y]);
        } else put(paint.well(1, o.sheet ? "down" : o.kind), o.x, o.y, actx);
      }
      // the mechanic's machines (draw/works.js), and their lamps, which are lit whatever he holds
      if (root.CatacombsWorksProps)
        root.CatacombsWorksProps.lay(world, p, reach, t, MM, (c, x, y) => put(c, x, y, actx));
      for (const o of lamps) if (shut > 0.5 && sees(o.lx, o.ly, p)) glow.push([() => o.art, o.x, o.y]);
      steps(actx, p, gx, gy, reach);
      stains(actx, p, gx, gy, reach);
      chalked(actx, p, gx, gy, reach);
      heapsOn(actx, l, p, gx, gy, reach);
      const MS = world.mobs ? world.mobs.state : null,
        onMaw = (x, y) =>
          MS && MS.swallower.some(m => m.level === p.level && Math.hypot(x - m.x, y - m.y) < m.r + 0.15);
      if (MS) cast(actx, p, gx, gy, t);
      // the third gravedigger: only where he lies, green under a red candle, all but invisible in any other light
      const RED = world.crown && world.crown.reds ? world.crown.reds(p.level) : [];
      for (const o of near)
        if (o.den != null && o.him) {
          const b = redAt(RED, o.x, o.y);
          if (b > 0) {
            if (sees(o.x, o.y, p)) glow.push([() => greened(sprite(o, Math.min(1, 0.45 + b), t)), o.x, o.y]);
          } else {
            const c = sprite(o, 1, t);
            if (c) {
              actx.globalAlpha = 0.07;
              put(c, o.x, o.y, actx);
              actx.globalAlpha = 1;
            }
          }
        }
      for (const o of near)
        if (o.kind === "prop" && o.d == null && o.den == null && !onMaw(o.x, o.y)) {
          const self = o.light && !o.doused && o.what !== "door" ? 0.55 : 0;
          if (self) {
            if (sees(o.x, o.y, p)) {
              const v = Math.max(self, Math.min(1, bright(p, o.x, o.y, li))) * shut;
              if (sprite(o, v, t)) glow.push([() => sprite(o, v, t), o.x, o.y]);
            }
          } else {
            const c = sprite(o, 1, t);
            if (c) put(c, o.x, o.y, actx);
          }
        }
      for (const o of world.items(p.level, p.x, p.y, reach))
        if (!onMaw(o.x, o.y)) put(paint.item(o, 1), o.x, o.y, actx);
      /* the third man's shovels, one each side of his mound, blade to the earth (mobs.js `tickMound`; Ric, 2026-12-17:
         "add a shovel on the ground next to the mound on both sides"): drawn only, lit like anything on the floor */
      for (const o of (world.mobs && world.mobs.state.mounds) || [])
        if (o.level === p.level && Math.hypot(o.x - p.x, o.y - p.y) < reach + 3)
          for (const side of [-1, 1]) {
            const a = o.a || 0,
              d = o.r + 0.5,
              x = o.x + Math.cos(a) * d * side - Math.sin(a) * 0.22 * side,
              y = o.y + Math.sin(a) * d * side + Math.cos(a) * 0.22 * side;
            if (world.levels[p.level].dist(x, y) > 0.12)
              put(paint.item({ what: "shovel", a: a + (side > 0 ? Math.PI : 0) + 0.35 * side }, 1), x, y, actx);
          }
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, tt);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, alb);
      gl.activeTexture(gl.TEXTURE0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // things and people, on the same grid
      footprints(ctx, p, gx, gy);
      hauntPrints(ctx, p, gx, gy, RED);
      for (const [draw, x, y] of glow) put(draw(), x, y);
      // the glimpse on floor 3 (crown.js `glint`): gold at the edge of the beam for half a second, then nothing
      const G = world.crown && world.crown.state && world.crown.state.glint;
      if (G && G.who === p.id && p.level === 2 && world.time - G.at < 0.5) {
        const a = 1 - (world.time - G.at) / 0.5,
          X = Math.round(G.x / MM) - gx,
          Y = Math.round(G.y / MM) - gy;
        ctx.globalAlpha = a;
        ctx.fillStyle = "rgb(255,214,96)";
        ctx.fillRect(X - 1, Y, 3, 1);
        ctx.fillRect(X, Y - 1, 1, 3);
        ctx.fillStyle = "rgb(255,248,200)";
        ctx.fillRect(X, Y, 1, 1);
        ctx.fillRect(X + 3, Y + 1, 1, 1);
        ctx.globalAlpha = 1;
      }
      twinsOn(ctx, p, gx, gy, li);
      ripples(p, li, shut * s.gain, gx, gy);
      const g = world.thing;
      if (g.mode !== "gone" && g.level === p.level) {
        const b = Math.min(1, bright(p, g.x, g.y, li) * 1.15) * shut * s.gain;
        if (b > 0.012) put(paint.thing(g, b, t), g.x, g.y);
      }
      // batch 1 of the cast (mobs.js): the buried man out of the wall, and the wax man, lit by his own five candles
      if (MS) {
        for (const m of MS.buried)
          if (m.level === p.level && (m.phase === "hand" || m.phase === "chase")) {
            const b = Math.min(1, bright(p, m.x, m.y, li)) * shut * s.gain;
            if (b > 0.012) put(crew.buried(m, b, t), m.x, m.y);
          }
        for (const m of MS.wax)
          if (m.level === p.level && (m.phase === "melt" || sees(m.x, m.y, p) || bright(p, m.x, m.y, li) > 0.05))
            put(crew.waxman(m, Math.max(0.5, Math.min(1, bright(p, m.x, m.y, li))) * shut * s.gain, t), m.x, m.y);
        // batch 2: the Seven, the wall dead, the man reading (lit by his own candles), and the Mare for those it haunts
        const lit = (x, y, floor) => Math.max(floor, Math.min(1, bright(p, x, y, li))) * shut * s.gain;
        /* The Seven. A ball is drawn over the floor, not into it (Ric, 2026-12-05: "make sure you can see it in the
           water"): drawn into the floor, standing water's shading covered it. In water it rocks and rings the surface. */
        for (const m of MS.seven)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, 0),
              round = m.phase === "sleep" || m.phase === "hide";
            if (b <= 0.012) continue;
            const wet = round && world.floorAt && world.floorAt(world.levels[p.level], m.x, m.y) === "water";
            if (wet) {
              const X = m.x / MM - gx,
                Y = m.y / MM - gy;
              for (let k = 0; k < 2; k++) {
                const age = (t * 0.45 + k * 0.5 + ((m.x * 3) % 1)) % 1,
                  rad = (0.13 + age * 0.32) / MM,
                  n = Math.max(10, Math.ceil(rad * 6.3));
                ctx.globalAlpha = (1 - age) * 0.8 * Math.min(1, b * 2.5);
                ctx.fillStyle = `rgb(${Math.min(255, 220 * b + 40) | 0},${Math.min(255, 200 * b + 36) | 0},${Math.min(255, 160 * b + 30) | 0})`;
                for (let i = 0; i < n; i++) {
                  const a = (i / n) * 6.2832;
                  ctx.fillRect(Math.round(X + Math.cos(a) * rad), Math.round(Y + Math.sin(a) * rad * 0.92), 1, 1);
                }
              }
              ctx.globalAlpha = 1;
            }
            put(
              crew.seven({ ...m, wet, side: round ? 0.9 : world.levels[p.level].dist(m.x, m.y) + 0.03 }, b, t),
              m.x,
              m.y
            );
          }
        const WALLS = world.mobs.MOBS.walls;
        for (const o of MS.bones)
          if (o.level === p.level && o.phase !== "off") {
            const b = lit(o.x, o.y, 0);
            if (b > 0.012)
              put(
                crew.bonewalker({ ...o, since: o.rest > 0 ? WALLS.rest - o.rest : 9, down: WALLS.down }, b, t),
                o.x,
                o.y
              );
          }
        for (const m of MS.reader)
          if (m.level === p.level && (sees(m.x, m.y, p) || m.phase === "dead")) {
            const b = lit(m.x, m.y, m.phase === "dead" ? 0 : 0.55);
            if (b > 0.012) put(crew.reader(m, b, t), m.x, m.y);
          }
        // the Mare's pieces and the whole of it, for friends too (Ric, 2026-12-02: "i want your friends to see it too")
        for (const o of MS.pieces)
          if (o.level === p.level) put(crew.mare({ ...o, age: world.time - o.t }, lit(o.x, o.y, 0.3), t), o.x, o.y);
        for (const o of MS.mares) if (o.level === p.level) put(crew.mare(o, lit(o.x, o.y, 0.3), t), o.x, o.y);
        // batch 3: cataphiles (their headlamps light them), acolytes, the Ankou and his cart. Cataphiles wear the new look,
        // helmet, coveralls and satchel (Ric, 2026-12-16: "go in the cataphile"); the Borrowed keeps the old one
        for (const m of MS.cataphiles)
          if (m.level === p.level && sees(m.x, m.y, p)) put(paint.other(m, R, t, lit(m.x, m.y, 0.5), "new"), m.x, m.y);
        for (const m of MS.acolytes)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, m.phase === "listen" ? 0 : 0.45);
            if (b > 0.012 && sees(m.x, m.y, p)) put(crew.acolyte(m, b, t), m.x, m.y);
          }
        for (const m of MS.ankou)
          if (m.level === p.level) {
            const bc = lit(m.cx, m.cy, 0);
            if (bc > 0.012) put(crew.ankoucart({ dir: Math.atan2(m.y - m.cy, m.x - m.cx) }, bc, t), m.cx, m.cy);
            const b = lit(m.x, m.y, 0);
            if (b > 0.012) put(crew.ankou(m, b, t), m.x, m.y);
          }
        // batch 4: the washerwoman (under the water only a paler patch), the hooded men and their shots, the priest, his demon
        for (const m of MS.washer)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, 0) * (m.phase === "swim" || m.phase === "under" ? 0.6 : 1);
            if (b > 0.012) put(crew.washer(m, b, t), m.x, m.y, m.phase === "swim" || m.phase === "under" ? actx : ctx);
          }
        // and on the mechanic's job, in the floodgate's water (rules/works.js, `her`): going by under it, up beside the gate
        // while her face is at the edge of the screen, and with her hands on whoever she has
        const her = world.works && world.works.live() && p.level === 1 ? world.works.state.her : null;
        if (her && (her.ph === "by" || her.ph === "drag" || her.up)) {
          const by = her.ph === "by",
            b = lit(her.x, her.y, 0);
          if (b > 0.012 && sees(her.x, her.y, p)) {
            const what = her.ph === "drag" ? "hold" : by ? "glide" : "watch";
            // just under: the running water is drawn by the light itself, so she goes over it, let through a little
            ctx.globalAlpha = by ? 0.8 : 1;
            put(crew.washer({ phase: what, dir: her.dir + (what === "hold" ? Math.PI : 0) }, b, t), her.x, her.y);
            ctx.globalAlpha = 1;
          }
        }
        for (const m of MS.hooded)
          if (m.level === p.level && !m.dead) {
            const b = lit(m.x, m.y, 0);
            if (b > 0.012) put(crew.hooded(m, b, t), m.x, m.y);
          }
        for (const o of MS.shots)
          if (o.level === p.level) {
            ctx.strokeStyle = "rgba(255,226,150,.85)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(o.x / MM - gx, o.y / MM - gy);
            ctx.lineTo(o.tx / MM - gx, o.ty / MM - gy);
            ctx.stroke();
          }
        for (const m of MS.priest)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, 0.5);
            put(crew.priest(m, b, t), m.x, m.y);
          }
        for (const d of MS.demon)
          if (d.level === p.level) {
            const b = lit(d.x, d.y, 0.25);
            put(crew.demon(d, b, t), d.x, d.y, d.phase === "lying" && d.t < 1 ? actx : ctx);
          }
        /* The red ones, real for everybody. Past the end of your light their eyes shine back at it, two and two, for as far
           as you can see down the way (Ric, 2026-12-24: "you can see like 20 or 30 chasing you if you look back with a
           flashlight on full"): brighter for a fuller battery, none with it off. One on a friend's back is drawn over him,
           after the players. */
        const beam = world.lightOf(p);
        for (const m of MS.reds)
          if (m.level === p.level && m.phase !== "climb" && m.phase !== "on") {
            const b = lit(m.x, m.y, 0),
              d = Math.hypot(m.x - p.x, m.y - p.y);
            if (b > 0.03) put(crew.redone(m, b, t), m.x, m.y);
            if (
              b < 0.3 &&
              beam > 0 &&
              m.phase !== "bolt" &&
              d < 14 &&
              world.facing(m.x, m.y, p) > 0.2 &&
              sees(m.x, m.y, p)
            ) {
              const c = Math.cos(m.dir),
                s2 = Math.sin(m.dir);
              ctx.fillStyle = "rgb(255,206,70)";
              ctx.globalAlpha = Math.min(1, beam * (1.05 - d / 15)) * shut;
              for (const e of [-1, 1])
                ctx.fillRect(
                  Math.round((m.x + c * 0.13 - s2 * e * 0.06) / MM) - gx,
                  Math.round((m.y + s2 * 0.13 + c * e * 0.06) / MM) - gy,
                  1,
                  1
                );
              ctx.globalAlpha = 1;
            }
          }
        // batch 5, only for the one they came to: the wisp turned round, the Borrowed
        for (const m of MS.wisps)
          if (
            m.who === p.id &&
            m.level === p.level &&
            (m.phase === "back" || m.phase === "turned") &&
            sees(m.x, m.y, p)
          )
            put(
              paint.faceless(
                {
                  ...p,
                  x: m.x,
                  y: m.y,
                  look: m.phase === "turned" ? m.dir + Math.PI : m.dir,
                  body: m.phase === "turned" ? m.dir + Math.PI : m.dir,
                  face: m.phase === "turned" ? m.dir + Math.PI : m.dir,
                  speed: 0,
                  vx: 0,
                  vy: 0
                },
                R,
                t,
                lit(m.x, m.y, 0.35)
              ),
              m.x,
              m.y
            );
        // the Borrowed, an ordinary wanderer by the look of him (Ric, 2026-12-02), and only for his own; walked through, not there
        for (const m of MS.borrowed)
          if (m.who === p.id && m.level === p.level && m.seen && !(m.gone > world.time)) {
            const b = lit(m.x, m.y, 0);
            if (b > 0.03 && sees(m.x, m.y, p))
              put(paint.other({ ...m, phase: (m.speed || 0) > 0.2 ? "walk" : "wait" }, R, t, b), m.x, m.y);
          }
        // batch 6: La Voisin and the White Lady in their narrow ways; the Choir, in rows facing the door, and what follows
        for (const m of MS.voisin)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, 0);
            if (b > 0.02) put(crew.voisin(m, b, t), m.x, m.y);
          }
        for (const m of MS.lady)
          if (m.level === p.level && sees(m.x, m.y, p)) put(crew.lady(m, lit(m.x, m.y, 0.45), t), m.x, m.y);
        for (const m of MS.choir)
          if (m.level === p.level) {
            const red = m.phase === "red",
              dark = m.phase === "black" || m.phase === "black2";
            if (!dark)
              for (let n = 0; n < 7; n++) {
                const [x, y] = world.mobs.singers(m)[n];
                if (red && n === 3) continue;
                const b = red ? 0.35 : lit(x, y, 0);
                if (b > 0.02)
                  put(
                    crew.singer(
                      { dir: m.door, dead: red, open: m.phase === "pray", eyes: m.phase !== "sing", seed: n * 0.7 },
                      b,
                      t
                    ),
                    x,
                    y
                  );
              }
            if (red) put(crew.singer({ dir: m.door + Math.PI, laugh: true }, 0.45, t), m.x, m.y);
          }
        courtOf(p, lit, put);
        // the operator, walking his corridors or over you
        for (const m of MS.operator)
          if (m.level === p.level) {
            const b = lit(m.x, m.y, 0);
            if (b > 0.012) put(crew.operator(m, b, t), m.x, m.y);
          }
        air(ctx, p, gx, gy, t, li);
      }
      const putS = (c, x, y, s) => {
        if (s === 1) return put(c, x, y);
        const w = c.width * s,
          h = c.height * s;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          c,
          Math.round(x / MM - gx - w / 2),
          Math.round(y / MM - gy - h / 2),
          Math.round(w),
          Math.round(h)
        );
      };
      const size = o => {
        if (!o.climb) return 1;
        const u = 1 - o.climb / R.climb,
          sm = v => v * v * (3 - 2 * v);
        return u < 0.5
          ? o.climbDown
            ? 1 - 0.45 * sm(u * 2)
            : 1 + 0.4 * sm(u * 2)
          : o.climbDown
            ? 1.4 - 0.4 * sm(u * 2 - 1)
            : 0.55 + 0.45 * sm(u * 2 - 1);
      };
      for (const o of world.players)
        if (o.level === p.level && !o.out) {
          const b = o === p ? 1 : bright(p, o.x, o.y, li);
          if (b > 0.02)
            putS(
              paint.person(
                o.act ? { ...o, actU: Math.min(1, (world.time - o.act.at) / o.act.dur) } : o,
                R,
                t,
                (o === p ? (world.lightOf(o) > 0 ? 1 : Math.max(0.34, Math.min(0.9, bright(p, o.x, o.y, li)))) : b) *
                  (p.climb ? Math.max(0.1, shut) : 1)
              ),
              o.x,
              o.y,
              size(o)
            );
        }
      // the red one on somebody else's back: over him, as lit as that spot is. Never your own (Ric, 2026-12-24: "you shouldnt be
      // able to see them on your back but other people can and can hit them off")
      for (const m of (world.mobs && world.mobs.state.reds) || [])
        if (m.phase === "on" && m.level === p.level && m.who !== p.id) {
          const b = bright(p, m.x, m.y, li);
          if (b > 0.03 && sees(m.x, m.y, p)) put(paint.redone(m, b * shut, t), m.x, m.y);
        }
      /* With a gun out, a line from you to where a round would go: the first thing in the way, or the wall (Ric, 2026-12-02:
         "if you have a weapon out it should have a line to as far as you can see of where the bullet will hit"). It is
         `aim` in core.js, the same that `fire` uses, so the line is the shot. Yours only: it is what you know, not a light. */
      if (p.arm && R.arms[p.arm] && R.arms[p.arm].gun && !p.dead && !p.out && !p.climb && world.aim) {
        const a = world.aim(p),
          x0 = p.x / MM - gx,
          y0 = p.y / MM - gy,
          x1 = a.x / MM - gx,
          y1 = a.y / MM - gy;
        ctx.save();
        ctx.globalAlpha = 0.55 * shut;
        ctx.strokeStyle = "rgb(210,60,40)";
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.9 * shut;
        ctx.fillStyle = "rgb(230,80,50)";
        ctx.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3);
        ctx.restore();
      }
      /* everybody else's name over them while you can see them (Ric, 2026-12-02); never yours (Ric, 2026-12-03: "you dont neerd ur name on your head"), by id as well as by object. Page text, not the canvas:
         the canvas is a few pixels a metre blown up, and a name drawn on it came out a smudge. */
      const shown = new Set();
      for (const o of world.players)
        if (
          o !== p &&
          o.id !== p.id &&
          o.id !== (world.me && world.me.id) &&
          o.name &&
          o.level === p.level &&
          !o.out &&
          !o.dead
        ) {
          const b = Math.min(1, bright(p, o.x, o.y, li)) * shut;
          if (b > 0.12 && sees(o.x, o.y, p)) {
            let e = tags.get(o.id);
            if (!e) {
              e = document.createElement("span");
              tagLayer.append(e);
              tags.set(o.id, e);
            }
            if (e.textContent !== o.name) e.textContent = o.name;
            shown.add(o.id);
            e.style.opacity = Math.min(1, b * 1.4).toFixed(2);
            e.style.transform = `translate(${Math.round(innerWidth / 2 + (o.x - cam.x) * px)}px,${Math.round(innerHeight / 2 + (o.y - cam.y - 0.75) * px)}px) translate(-50%,-100%)`;
          }
        }
      for (const [id, e] of tags)
        if (!shown.has(id)) {
          e.remove();
          tags.delete(id);
        }
      // something thrown (step 4): in the air, turning over, bigger at the top of its arc as it comes up toward the eye
      for (const f of world.flying)
        if (f.level === p.level) {
          const q = world.aloft(f),
            b = Math.min(1, bright(p, q.x, q.y, li)) * shut * s.gain;
          if (b > 0.02) putS(paint.item({ what: f.what, a: q.a }, b), q.x, q.y, 1 + 0.45 * q.h);
        }
      if (!s.steady) dust(p, gx, gy, t, shut * s.gain);
      if (MS)
        for (const m of MS.choir)
          if (m.level === p.level && m.inside.includes(p.id)) {
            if (m.phase === "red") {
              ctx.fillStyle = "rgba(90,0,0,.38)";
              ctx.fillRect(0, 0, W, H);
            } else if (m.phase === "black" || m.phase === "black2") {
              ctx.fillStyle = "#000";
              ctx.fillRect(0, 0, W, H);
            }
          }
      if (DEBUG) debugDraw(p, gx, gy, MS);
      running(p, dt, W, H, t);
      // the ground he is about to need, here and at the foot of any shaft near him
      // (dug by the page's worker when it has one, rules/digger.js; else here, a piece a frame)
      const sh2 = near.find(o => o.kind === "well" && Math.hypot(o.x - p.x, o.y - p.y) < 8);
      if (root.catacombsDig) root.catacombsDig(world, p, sh2 ? [[sh2.to, sh2.x, sh2.y]] : []);
      else {
        l.ahead(p.x, p.y);
        if (sh2) world.levels[sh2.to].ahead(sh2.x, sh2.y, 1);
      }
      return { px, sx: innerWidth / 2 + (p.x - cam.x) * px, sy: innerHeight / 2 + (p.y - cam.y) * px };
    }
    return {
      draw,
      ready,
      deep,
      wiped: () => wiped,
      // which of the three lights drew the last frame, and drawing by the whole one alone, for tools/check-lights.cjs
      light(whole) {
        if (whole != null) onlyWhole = whole;
        return using;
      },
      cam,
      splash,
      clearBlood,
      twin,
      toScreen: (x, y) => [innerWidth / 2 + (x - cam.x) * lastPx, innerHeight / 2 + (y - cam.y) * lastPx],
      hideTags() {
        for (const e of tags.values()) e.remove();
        tags.clear();
      },
      error: () => gl.getError(),
      snap(p = world.me) {
        cam.x = p.x;
        cam.y = p.y;
      }
    };
  }
  root.CatacombsView2D = View;
})(self);
