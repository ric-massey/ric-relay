/* The six floors drawn again (Ric, 2026-12-20: "yes, mock up all 6"), as GLSL put into view2d.js's shader in place of the
   floor it has, for floors-again.html. The fault in all six was the same: things spread evenly, when on a real floor each
   is where it is for a reason. Nothing here is in the game. To put it there, move each piece over the code it replaces, and
   give floorAt in core.js the same edge for mud (`rim` in PUDDLES). `again` stops with an error if that code has moved. */
"use strict";
const HELP = `
/* Stone by stone: w the spot; gives the distance to the stone's edge and its number, its middle, and the middle of the stone over that edge. */
vec2 slab(vec2 p,out vec2 c,out vec2 nb){ vec2 i=floor(p),f=fract(p),mr=vec2(0.),mg=vec2(0.); float m=9.,id=0.; c=p; nb=p;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),r=g+h2(i+g)*.8+.1-f; float q=dot(r,r); if(q<m){ m=q; mr=r; mg=g; id=h1(i+g+3.3); } }
  float e=9.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=mg+vec2(x,y); if(x==0&&y==0)continue; vec2 r=g+h2(i+g)*.8+.1-f; float q=dot(.5*(mr+r),normalize(r-mr)); if(q<e){ e=q; nb=p+r; } }
  c=p+mr; return vec2(e,id); }
/* how far it is to the middle of the nearest trodden way across open ground: one width all along, whatever the noise does */
float walk(vec2 w){ vec2 e=vec2(.12,0.); float a=ns(w*.17+21.), gx=ns((w+e.xy)*.17+21.)-a, gy=ns((w+e.yx)*.17+21.)-a; return abs(a-.5)/max(length(vec2(gx,gy))/.12,.035); }
/* floor 4's heaps: where the nearest one is, how big, and which way it was dragged from */
vec4 heap(vec2 w){ vec2 u=floor(w/6.4); float h=h1(u+17.); return vec4((u+.5)*6.4+(h2(u+3.)-.5)*2.4,h<.62?.75+1.0*h1(u+8.):0.,h1(u+23.)*6.2832); }
/* how thick the bones lie: in the heaps, and drifted against the walls where people pushed them out of the way */
float thick(vec2 w){ vec4 H=heap(w); float r=length(rot(w-H.xy,H.w)*vec2(.8,1.15)), a=H.z>0.?smoothstep(H.z,H.z*.45,r+.5*(ns(w*1.5)-.5)):0.;
  float d=D(w), b=smoothstep(.56,.10,d+.45*(ns(w*1.1+5.)-.5))*smoothstep(.36,.56,ns(w*.33+12.)); return max(a,b*.85); }
`;
/* floor 4: bones in heaps and against the walls, plain trodden dust between them, and in a room the way worn round its pit */
const WORKINGS = `      col=ramp(vec3(.41,.378,.325),vec3(.465,.432,.373),vec3(.515,.482,.42),vec3(.56,.528,.468),n*.34+grain*.36+.16);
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
      for(int i=0;i<5;i++){ float f=float(i), S=1.92+.13*f; vec2 o=rot(w,.4+f*1.27)*S+f*3.7, u=floor(o); vec2 cw=rot((u+.5-f*3.7)/S,-(.4+f*1.27)); float h=h1(u+f*13.), far=length(w-cw);
        if(far>.27)continue; float tk=thick(cw); if(h>tk*.95+.0015)continue; float h2_=h1(u+f*7.+40.), ang=h2_*6.2832; vec2 c=rot(w-cw,ang); float up=.80+.07*f;
        if(h2_*7.-floor(h2_*7.)<.17&&tk>.25){ vec2 k=c/vec2(.092,.078); float r=length(k); /* a skull */
          if(r<1.){ col=ramp(vec3(.42,.36,.25),vec3(.58,.51,.37),vec3(.68,.61,.46),vec3(.77,.70,.55),1.05-r*.75+.15*grain-.1*c.y/.08)*up; if(length(vec2(c.x-.048,abs(c.y)-.032))<.021)col=vec3(.10,.075,.05); } else if(r<1.32)col*=.55; continue; }
        float L2=.11+.10*h1(u+9.), m=min(max(abs(c.x)-L2,abs(c.y)-.016),length(vec2(abs(c.x)-L2,abs(c.y)-.018))-.027); /* a long bone, knuckled at both ends */
        if(m<0.)col=mix(vec3(.52,.455,.33),vec3(.74,.675,.53),h1(u+6.))*up*(c.y>.004?.80:1.)*(.94+.12*grain); else if(m<.024)col*=.56; }
`;
/* floor 2's bare rock: it breaks in blocks and steps down from the walls, and the water's stones lie in the channel at the bottom */
const CANYONS = `        vec2 c,nb, rw=rot(w,pa+.35)+(vec2(ns(w*1.1),ns(w*1.1+30.))-.5)*.30; vec2 K=vec2(.78,1.35); vec2 A=slab(rw*K,c,nb); c=rot(c/K,-(pa+.35)); nb=rot(nb/K,-(pa+.35));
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
`;
/* the bunkers: cracks run from the corners of a bay, rust runs from iron */
const BUNKERS = `      float lo=min(j.x,j.y); if(lo<.010+.012*step(.66,ns(w*2.4)))col*=.50; else if(lo<.02)col*=1.05;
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
`;
/* the quarry's paving, floor 1 and the galleries: big stones and small, whole at the middle, broken at its edge, and the bed left where one has gone */
const PAVING = `vec2 c,nb, wq=w+(vec2(ns(w*1.3),ns(w*1.3+30.))-.5)*.20, K=vec2(.88,1.16); vec2 A=slab(wq*K,c,nb); c/=K; float e=A.x/1.0, id=A.y, jw=.016+.024*ns(w*3.3);
        float keep=smoothstep(.42,.74,ns(c*.31+40.)+ns(c*.9)*.22)*smoothstep(.12,.50,D(c)+.1), gone=step(keep*1.45,id), bed=gone*step(.30,keep);
        if(fract(id*17.3)<mix(.98,.30,keep)){ vec2 c2,n2; vec2 B=slab(wq*(1.75+.9*(1.-keep))+id*9.,c2,n2); float e2=B.x/2.2+jw-.011; e=min(e,e2); if(B.y>keep*1.5)gone=1.; id=fract(B.y*.6+id*.4); } /* cracked into pieces, more of them the nearer the edge, and some pieces gone */
        float worn=smoothstep(.5,1.3,d);
        if(gone<.5&&e>jw){ col=ramp(vec3(.295,.27,.23),vec3(.35,.322,.277),vec3(.405,.375,.322),vec3(.455,.42,.362),id*.62+n*.22+grain*.14+.07*worn-.04); if(e<jw+.030)col*=1.10; vec2 sd2=nb/K-c; if(e<jw+.05&&sd2.y>0.)col*=.86; hgt=.35+.9*(id-.3);
          if(fract(id*29.)<.10&&abs(dot(w-c,normalize(vec2(id-.5,.35)))+.10*(ns(w*4.)-.5))<.011)col*=.52; }
        else if(gone<.5){ col*=.58; hgt=-.7; }
        else if(bed>.5){ col*=A.x<.07?.66:.88; hgt=-.8; } /* a stone lifted, its bed still there */
        else { vec3 ch=stones(w*4.4+5.); if(ch.z<.42*smoothstep(.02,.25,keep)){ if(ch.x<.34)col=mix(vec3(.30,.275,.235),vec3(.45,.415,.355),ch.z*2.)*(1.2-ch.x); else if(ch.x<.44)col*=.6; } } /* chips of them, trodden out into the dust */
        lump=.012+.50*side*side*ns(w*1.3+9.);
`;
/* Puddles: clean water over stone in one place, a mud hole in another, and every step between. P says which. */
const PUDDLES = `else if(wet>.53&&d>.12&&floorK<2.5&&zn.y<.5){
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
`;
function again(src) {
  const cut = (from, to, put) => {
    const i = src.indexOf(from), j = src.indexOf(to, i + 1);
    if (i < 0 || j < 0) throw new Error("floors-again-glsl.js: view2d.js's floor is not where it was: " + from);
    src = src.slice(0, i) + put + src.slice(j);
  };
  cut("void main(){", "  vec2 cell=vec2(floor(gl_FragCoord.x)", HELP + "void main(){\n");
  cut("    float tone=n*.75+grain*.22;", "\n", "    float hgt=0.; /* how high this bit of ground stands: water finds the low ones */ float tone=n*.75+grain*.22;");
  cut("      if(min(j.x,j.y)<.012)col*=.55;", "      if(d>.17&&d<.25){ float wear", BUNKERS);
  cut("      col=ramp(vec3(.40,.37,.32)", "      col*=1.+.16*smoothstep(.45,.1,d+.2*ns(w*2.)); /* drifted", WORKINGS);
  cut("        float bd=fract(sl*5.", "        lump=.05+.1*side;", CANYONS);
  cut("vec3 s=stones(w*vec2(1.25,1.55)", "        if(pc>2.5&&pc<3.5){", PAVING);
  cut("else if(wet>.545&&d>.12", "    /* the foot of the wall is", PUDDLES);
  return src;
}
