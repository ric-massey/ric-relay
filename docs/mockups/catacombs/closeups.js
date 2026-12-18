/* The close-ups: what fills the screen when one of them gets you (Ric, 2026-12-01: "im okay with the scares covering
   the entire screen … as if the monster is coming out of the phone … but the pixel art has to be on point").

   Each is a solid shape in a room behind the glass, traced at about 200 pixels across and turned into pixel art in a
   second pass: every material has its own ramp of eight hand-picked colours, the light picks one of the eight, a lone
   pixel that agrees with none of its neighbours is cleaned up, and anything in front of something else gets a dark
   line. There is no border (Ric, 2026-12-01): it is on black to the edge
   of the real screen, and the hands hold that. No library. */
"use strict";
const RAMPS = { // dark to light. Shadows lean cold, lights lean warm
  1: ["0c0a10", "1c141c", "352430", "5a3d42", "875f57", "b08a74", "d3b598", "efe0c2"], // dead skin
  2: ["08080c", "10101a", "1a1a26", "282734", "3b3945", "545059", "716b6e", "938a86"], // dark cloth, hair
  3: ["1a120e", "38281c", "60482e", "8c7048", "b39a68", "d3c08c", "ebdfb4", "fbf6da"], // bone and teeth
  4: ["060204", "130509", "270a10", "431218", "661c20", "8c2c2a", "b04a3c", "d07a5c"], // inside a mouth
  5: ["0a0808", "2e2422", "6c5a50", "a8998a", "d2c8b8", "ece6d8", "f8f5ea", "ffffff"], // the white of an eye
  6: ["0b0d0b", "171c17", "252d24", "364134", "4b5846", "66735b", "869274", "acb594"], // wool, rubber
  7: ["030306", "08080d", "0e0e16", "161722", "212431", "353a4a", "565d6e", "8c95a4"], // black and wet
  8: ["060506", "0b0a0b", "110f0f", "181514", "201c1a", "2a2522", "373029", "463d33"], // the edge of the screen
  9: ["1e1008", "462812", "784a1e", "a87434", "cf9f56", "e8c680", "f7e4ae", "fff8dc"], // wax
  10: ["0a0b0d", "16181c", "272a30", "3c4149", "565d66", "78818a", "a3acb2", "d8dee0"], // metal
  11: ["ff6a1c", "ff7c24", "ff9430", "ffac44", "ffc662", "ffdc88", "fff0b8", "fffce8"], // fire
  12: ["100e0c", "221d18", "3a3128", "574a3a", "78674f", "9b8868", "bfac88", "e2d3b0"], // rock
  14: ["000000", "020203", "040406", "07070a", "0b0c10", "121318", "1e2028", "3a3e4a"], // black that stays black
  13: ["080c10", "101c22", "1c3036", "2e4a4c", "486864", "688a80", "94b2a0", "c8dcc4"] // drowned skin
};
const LIB = `
float E(vec3 p,vec3 c,vec3 r){vec3 q=p-c;float a=length(q/r),b=length(q/(r*r));return a*(a-1.)/max(b,1e-4);}
float C(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(ra,rb,h);}
float B(vec3 p,vec3 c,vec3 b,float r){vec3 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smx(float a,float b,float k){return -smn(-a,-b,k);}
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
void U(inout vec2 r,float d,float m){if(d<r.x)r=vec2(d,m);}
float arm(vec3 p,float ex,float y,float g){return g<.03?9.:C(p,vec3(ex-sign(ex)*.3,y,-.4),vec3(sign(ex)*.42,-.85,uZ-1.5),.16,.24);}
/* four fingers over the edge of the screen at height y. g is how far they have come, each a little after the last */
float hold(vec3 p,float ex,float y,float g,float s,out float nail){float d=9.;nail=9.;float sx=sign(ex);p.x*=sx;ex=abs(ex);for(int i=0;i<4;i++){float k=float(i),gg=smoothstep(0.,1.,clamp(g*2.2-k*.35,0.,1.)),yy=y+(k-1.5)*.15*s,L=(.36+.07*sin(k*1.9+.6))*s;if(gg<.01)continue;vec3 a=vec3(ex-.34,yy*.96,-.5),b=vec3(ex-.12*s,yy+.03,.2*gg),c=vec3(ex+(L*.55-.12)*gg,yy+(k-1.5)*.03,.24*gg),e=vec3(ex+(L-.1)*gg,yy+(k-1.5)*.06,.07+.04*gg);d=smn(d,C(p,a,b,.085*s,.07*s),.03);d=smn(d,C(p,b,c,.072*s,.056*s),.03);d=smn(d,length(p-b)-.083*s,.04);d=smn(d,C(p,c,e,.058*s,.034*s),.03);vec3 n=e+vec3(.05*s,0,-.01);nail=min(nail,C(p,e+vec3(-.02,0,.026*s),n+vec3(.05*s,0,.0),.03*s,.008*s));}return d;}
`;
/* every scare: what it is made of (mon), how it moves (key), the moment for its still, and where it looks */
const SCARES = {
  52: { name: "The wax man", still: .3, dur: 1.5, light: [.3, -.25, 1.7], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,-.02,uZ);q.xy*=R(uTilt);q/=.86;float drip=.05*sin(q.x*13.)*smoothstep(.6,-.9,q.y);vec3 a=vec3(abs(q.x),q.yz);
 float m=E(q,vec3(0,.28,-.2),vec3(.74,.82,.72));m=smn(m,E(q,vec3(0,-.4,.0),vec3(.56,.66,.55)),.3);m=smn(m,E(a,vec3(.4,-.05,.3),vec3(.23,.16,.2)),.16);m=smn(m,C(a,vec3(.1,.28,.5),vec3(.5,.24,.32),.11,.07),.12);m=smn(m,C(q,vec3(0,.2,.52),vec3(0,-.16,.72),.06,.12),.12);
 m=smx(m,-E(a,vec3(.28,.08,.56),vec3(.19,.17+.05*uJ,.28)),.09);
 float sl=uJ*.34*smoothstep(-.1,-.9,q.y);m=smx(m,-E(q,vec3(0.+.04*sin(q.y*9.),-.52-uJ*.14,.52),vec3(.2+.1*uJ,.09+.34*uJ,.4)),.1);
 for(int i=0;i<7;i++){float k=float(i),x=-.6+k*.2,l=.2+.32*fract(k*.618+.2)+.14*uJ;m=smn(m,C(q,vec3(x,-.5-.2*(1.-x*x),.36-.5*x*x),vec3(x*.95,-.75-l-.2*(1.-x*x),.4-.5*x*x),.08,.05+.02*sin(k*3.)),.14);}
 m+=.018*sin(q.y*7.+sin(q.x*9.)*1.5);U(r,m,9.);
 U(r,E(q,vec3(0,.12,-.1),vec3(.56,.62,.5)),4.);U(r,length(a-vec3(.28,.07,.4))-.105,5.);U(r,length(q-vec3(.28*sign(q.x)-.01,.07,.485))-.035,7.);
 float te=9.;vec3 tq=q-vec3(0,-.44,.4);float ti=clamp(floor(tq.x/.075+.5),-3.,3.);te=E(tq,vec3(ti*.075,0.,-.12*abs(tq.x)),vec3(.034,.085,.05));vec3 tb=q-vec3(0,-.6-.42*uJ,.36);te=min(te,E(tb,vec3(ti*.075,0.,-.1*abs(tb.x)),vec3(.032,.07,.05)));U(r,te,3.);
 for(int i=0;i<5;i++){float k=float(i)-2.;vec3 o=vec3(k*.27,.98-.07*k*k,-.12);U(r,C(q,o,o+vec3(k*.03,.26+.06*sin(k*5.),0),.1,.085),9.);vec3 f=o+vec3(k*.03+.012*sin(uT*9.+k*2.),.42+.06*sin(k*5.),0);U(r,E(q,f,vec3(.05,.12+.02*sin(uT*13.+k),.05)),11.);}
 return r;}` },
  50: { name: "The buried man", still: .3, dur: 1.3, light: [-.7, -.55, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,-.02,uZ);q.xy*=R(uTilt*.7);q/=.9;vec3 a=vec3(abs(q.x),q.yz);
 float J=uJ*.5;vec3 j=q-vec3(0,-.12,-.1);j.yz*=R(-J);
 float m=E(q,vec3(0,.36,-.25),vec3(.76,.8,.74));m=smn(m,E(a,vec3(.42,-.04,.22),vec3(.26,.17,.24)),.14);m=smn(m,C(a,vec3(.08,.3,.5),vec3(.52,.36,.3),.14,.11),.1);m=smn(m,C(q,vec3(0,.26,.5),vec3(.02,-.12,.7),.08,.14),.1);m=smn(m,E(q,vec3(0,-.2,.22),vec3(.4,.2,.36)),.15);
 float lj=E(j,vec3(0,-.42,.28),vec3(.5,.26,.42));lj=smn(lj,C(vec3(abs(j.x),j.yz),vec3(.5,.02,-.05),vec3(.4,-.4,.2),.15,.16),.12);m=smn(m,lj,.08);
 m=smx(m,-E(a,vec3(.29,.12,.58),vec3(.18,.14,.22)),.05);m=smx(m,-E(q,vec3(0,-.34-J*.35,.5),vec3(.35,.1+.5*J,.5)),.06);
 vec3 c=q*3.4;float ck=abs(ns(c+3.)-.5),pl=ns(floor(q*5.+.35*ns(q*9.))+2.)*.045;m+=-pl+.02-.028*smoothstep(.05,.0,ck)*-1.;
 U(r,m,q.x+.25*ns(q*4.)>.18||q.y>.72?12.:1.);U(r,E(q,vec3(0,-.3,.12),vec3(.36,.5,.32)),4.);
 vec3 ea=q-vec3(-.29,.12,.46);U(r,length(ea)-.125,5.);U(r,length(ea-vec3(.02,-.01,.105))-.042,7.);U(r,length(vec2(length(ea.xy-vec2(.02,-.01))-.05,ea.z-.105))-.012,4.);
 for(int i=0;i<7;i++){float k=float(i);vec3 o=vec3(sin(k*2.4)*.22,-.42-J*.34+cos(k*3.7)*(.05+.2*J),.42+.1*sin(k*1.3));vec3 b=q-o;b.xy*=R(k*1.7);b.yz*=R(k);U(r,B(b,vec3(0),vec3(.1+.03*sin(k*4.),.075,.08),.025),12.);}
 float ti=clamp(floor(q.x/.1+.5),-2.,2.);U(r,E(q,vec3(ti*.1,-.26,.56-.2*abs(q.x)),vec3(.04,.085*(.7+.3*sin(ti*5.)),.05)),3.);
 for(int i=0;i<6;i++){float k=float(i);vec3 o=vec3(sin(k*1.9)*(.95+.2*uG),.62-k*.3,-.3+.25*sin(k*3.));vec3 b=p-o-vec3(0,0,uZ*.6);b.xy*=R(k*2.+uG*.4);b.xz*=R(k);U(r,B(b,vec3(0),vec3(.2+.07*sin(k*3.),.17,.2),.03)+.02*ns(b*9.),12.);}
 float n;float h=hold(p,HX,-.42,uG,1.15,n);U(r,h-.012*ns(p*14.),12.);h=hold(p,-HX,.28,uG2,1.15,n);U(r,h-.012*ns(p*14.),1.);U(r,n,12.);
 U(r,arm(p,HX,-.42,uG),12.);U(r,arm(p,-HX,.28,uG2),1.);return r;}` },

  51: { name: "The swallower", still: .3, dur: 1.0, light: [.4, .5, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,0,uZ-.5);if(uR.y>uR.x)q.y/=mix(1.,min(ASP,1.45),.75);else{q.x/=mix(1.,min(ASP,1.9),.75);q.y/=.78;}q.xy*=R(.15*sin(uT*3.)+uTilt);float a=atan(q.y,q.x),R0=length(q.xy);
 float open=mix(.5,1.12,uJ);float d=length(vec2(R0-open-.1,q.z-.15))-.3;d-=.045*sin(a*11.+sin(uT*4.))+.02*ns(vec3(a*6.,q.z*7.,R0*6.));U(r,d,1.);
 float tube=max(open+.02-.32*(-q.z-.1)-R0,q.z-.1);tube=abs(R0-(open-.02+.28*min(q.z,0.)))-.05;tube=max(tube,q.z-.2);tube=max(tube,-q.z-2.8);tube+=-.04*sin(q.z*13.+uT*6.)*smoothstep(0.,-.4,q.z)-.03*sin(a*9.);U(r,tube*.7,4.);
 for(int k=0;k<4;k++){float kk=float(k),n=17.-kk*3.,s=6.28318/n,ai=floor(a/s+.5*mod(kk,2.)+.5)-.5*mod(kk,2.),aa=ai*s+kk*.13*0.;float id=ai+kk*31.,rr=open-.04-kk*.17,len=(.3-kk*.02)*(.75+.5*fract(sin(id*12.9)*43.7));vec2 c=vec2(cos(aa),sin(aa));float z=.3-kk*.42;vec3 A=vec3(c*(rr+.1),z),Bz=vec3(c*(rr+.02),z+.12),D=vec3(c*(rr-len),z+.16);float t=min(C(q,A,Bz,.09-.008*kk,.075),C(q,Bz,D,.072-.006*kk,.008));U(r,t*.8,3.);}
 U(r,C(q,vec3(0,-.5,-1.6),vec3(.12*sin(uT*7.),-.2+.1*sin(uT*5.),-.2+.4*uJ),.2,.09),4.);return r;}` },
  53: { name: "The one who hums", still: .3, dur: 1.2, light: [.12, .1, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,uR.x>uR.y?.2:0.,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.42,-.22),vec3(.6,.74,.6));m=smn(m,E(q,vec3(0,-.4-.22*J,.02),vec3(.43,.56+.16*J,.42)),.26);m=smn(m,E(a,vec3(.36,-.1,.24),vec3(.17,.1,.16)),.14);m=smn(m,C(q,vec3(0,.16,.44),vec3(0,-.16,.56),.03,.055),.08);
 m=smx(m,-E(a,vec3(.3,.2,.5),vec3(.25,.27,.26)),.06);m=smx(m,-E(a,vec3(.03,-.18,.6),vec3(.018,.03,.07)),.02);
 vec3 mo=q-vec3(0,-.5-.16*J,.38);float mw=.27+.04*J,mh=.035+.36*J;float lips=E(mo,vec3(0),vec3(mw+.045,mh+.05,.24));m=smn(m,lips,.05);m=smx(m,-E(mo,vec3(0,0,.1),vec3(mw,mh,.5)),.035);
 float ve=abs(ns(q*vec3(3.2,2.6,3.2)+4.)-.5);m-=.018*smoothstep(.05,0.,ve);m+=.012*sin(q.y*34.)*smoothstep(.45,.2,abs(q.x))*smoothstep(.5,.75,q.y);U(r,m,13.);
 U(r,E(q,vec3(0,-.5-.1*J,-.06),vec3(.34,.6,.26)),4.);
 vec3 ey=a-vec3(.3,.2,.28);U(r,length(ey)-.235,14.);float ir=abs(length(ey.xy)-.168)-.008;U(r,max(ir,abs(length(ey)-.236)-.006),11.);U(r,length(ey-vec3(.05,.07,.212))-.014,5.);
 float ti=clamp(floor(q.x/.056+.5),-4.,4.),tx=ti*.056;U(r,E(q,vec3(tx,-.5-.16*J+mh*.82*sqrt(max(0.,1.-tx*tx/(mw*mw)))-.03,.42-.5*tx*tx),vec3(.023,.085+.02*sin(ti*7.),.03)),3.);U(r,E(q,vec3(tx,-.5-.16*J-mh*.82*sqrt(max(0.,1.-tx*tx/(mw*mw)))+.03,.4-.5*tx*tx),vec3(.022,.075+.02*sin(ti*5.),.03)),3.);
 for(int i=0;i<6;i++){float k=(float(i)-2.5)/2.5,x=k*(mw-.01),h=(mh+.055)*sqrt(max(.05,1.-k*k*.8)),c=-.5-.16*J;vec3 A=vec3(x,c+h,.6-.3*x*x),D=vec3(x+.03*sin(k*7.),c-h,.56-.3*x*x);U(r,length(q-A)-.02,4.);U(r,length(q-D)-.02,4.);bool torn=(i==1||i==2||i==4);if(!torn)U(r,C(q,A,mix(A,D,.5)+vec3(0,0,.05),.011,.01),14.);if(!torn)U(r,C(q,mix(A,D,.5)+vec3(0,0,.05),D,.01,.011),14.);else{U(r,C(q,A,A+vec3(.05*sin(uT*9.+k*3.),-.16,.08),.011,.006),14.);U(r,C(q,D,D+vec3(.04*cos(uT*8.+k),-.1,.09),.011,.006),14.);}}
 U(r,E(q,vec3(0,-1.5,-.6),vec3(.34,.9,.34)),13.);U(r,E(q,vec3(0,-1.8,-.75),vec3(1.3,.5,.4))+.03*sin(q.x*17.),2.);
 float n;float h=hold(p,HX,-.3,uG,1.3,n);U(r,h,13.);U(r,n,2.);h=hold(p,-HX,.12,uG2,1.3,n);U(r,h,13.);U(r,n,2.);U(r,arm(p,HX,-.3,uG),13.);U(r,arm(p,-HX,.12,uG2),13.);return r;}` },
  54: { name: "The thing", still: .3, dur: 1.0, light: [.25, .55, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.05:-.08,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.3,-.15),vec3(.58,.62,.6));m=smn(m,E(q,vec3(0,-.3-.12*J,.08),vec3(.38,.46+.14*J,.4)),.28);m=smn(m,E(a,vec3(.33,.0,.26),vec3(.17,.1,.15)),.14);
 m=smx(m,-E(a,vec3(.24,.17,.42),vec3(.19,.21,.45)),.05);m=smx(m,-E(a,vec3(.045,-.08,.56),vec3(.018,.06,.09)),.02);m=smx(m,-E(q,vec3(0,-.42-.1*J,.4),vec3(.1+.13*J,.08+.28*J,.5)),.07);
 m-=.008*smoothstep(.04,0.,abs(ns(q*vec3(3.,2.4,3.)+9.)-.5));m+=.01*sin(length(q.xy-vec2(0,-.42))*52.)*smoothstep(.62,.36,length(q.xy-vec2(0,-.45)));U(r,m,1.);U(r,E(q,vec3(0,.0,-.08),vec3(.46,.75,.34)),14.);U(r,length(a-vec3(.22,.17,.3))-.011,5.);
 for(int i=0;i<14;i++){float k=float(i)*.4488;vec2 c=vec2(cos(k)*(.1+.11*J),sin(k)*(.08+.25*J));vec3 o=vec3(c.x,c.y-.42-.1*J,.36);U(r,C(q,o,o-vec3(c.x*.42,c.y*.26,.05),.026,.006),3.);}
 float b=C(a,vec3(.3,-.62,-.7),vec3(1.0,-.1,-.75),.2,.13);b=smn(b,C(a,vec3(.3,-.5,-1.),vec3(.62,.35,-.95),.22,.16),.1);b=smn(b,E(q,vec3(0,-.5,-1.),vec3(.75,.6,.6)),.2);U(r,b+.01*ns(q*11.),1.);
 float n;float h=hold(p,HX,-.6,uG,1.35,n);U(r,h,1.);U(r,n,2.);h=hold(p,-HX,-.45,uG2,1.35,n);U(r,h,1.);U(r,n,2.);U(r,arm(p,HX,-.6,uG),1.);U(r,arm(p,-HX,-.45,uG2),1.);return r;}` },
  8: { name: "The hooded men", still: .3, dur: 1.2, light: [-.55, .35, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.12:.1,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.24,-.15),vec3(.6,.72,.6));m=smn(m,E(q,vec3(0,-.34,.04),vec3(.48,.55,.46)),.22);m=smn(m,C(q,vec3(0,.66,-.1),vec3(.2,1.0,-.75),.36,.12),.25);m=smn(m,C(q,vec3(0,.2,.4),vec3(0,-.06,.52),.07,.1),.1);m=smn(m,C(q,vec3(0,-.25,-.12),vec3(0,-1.15,-.2),.52,1.0),.2);
 m=smx(m,-E(q,vec3(0,-.34,.62),vec3(.24,.1+.06*J,.17)),.12);m+=.022*sin(q.x*17.+q.y*4.)*smoothstep(-.35,-.8,q.y)+.014*sin(q.y*15.+3.*q.x)*smoothstep(.25,.5,a.x);m-=.012*smoothstep(.02,0.,abs(q.x-.02*sin(q.y*30.)))*step(.1,q.y);
 vec3 e=a-vec3(.23,.17,.46);e.xy*=R(-.18);float ho=E(e,vec3(0),vec3(.145,.078,.34));m=smx(m,-ho,.02);U(r,m,2.);
 U(r,E(q,vec3(0,.15,-.08),vec3(.45,.5,.47)),1.);U(r,length(a-vec3(.23,.17,.31))-.125,5.);U(r,length(q-vec3(.22*sign(q.x)-.0,.155,.415))-.046,14.);float lid=E(a,vec3(.23,.255,.34),vec3(.17,.085,.12));U(r,max(lid,ho),1.);
 U(r,max(abs(ho)-.016,abs(m)-.014),12.);
 float co=E(a,vec3(.55,-1.35,-.35),vec3(.75,.6,.55))+.02*ns(q*9.);U(r,co,12.);U(r,max(abs(q.x*.75+q.y+1.16)-.07,co-.035),2.);U(r,max(abs(-q.x*.75+q.y+1.16)-.07,co-.035),2.);
 vec3 g=q-vec3(.3,-.62,.2);float ba=max(length(g.xy)-.125,abs(g.z-.25)-.65);ba=max(ba,-(length(vec2(mod(g.z+.09,.18)-.09,abs(abs(g.x)-.0)*0.+g.y-.11))-.042));U(r,ba,10.);U(r,length(vec2(length(g.xy)-.11,g.z-.9))-.035,10.);U(r,max(length(g.xy)-.082,abs(g.z-.9)-.012),14.);U(r,B(g,vec3(0,.16,.78),vec3(.022,.07,.04),.01),10.);U(r,B(g,vec3(0,-.02,-.2),vec3(.17,.19,.35),.04),10.);
 float f=9.;for(int i=0;i<4;i++){float k=float(i);f=smn(f,C(g,vec3(-.22,-.1,-.06+k*.13),vec3(.2,-.14,-.02+k*.12),.07,.06),.03);f=smn(f,C(g,vec3(.2,-.14,-.02+k*.12),vec3(.17,.06,.02+k*.11),.06,.05),.03);}U(r,f,2.);U(r,C(g,vec3(-.2,-.12,0),vec3(-1.1,-.6,-.5),.15,.26),12.);return r;}` },
  46: { name: "The demon", still: .3, dur: 1.2, light: [0, -.75, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.08:.02,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.28,-.25),vec3(.58,.58,.6));m=smn(m,C(a,vec3(.06,.34,.4),vec3(.55,.46,.12),.13,.12),.1);m=smn(m,E(a,vec3(.4,-.06,.16),vec3(.22,.18,.24)),.12);m=smn(m,C(q,vec3(0,.2,.4),vec3(0,-.14,.6),.1,.16),.12);m=smn(m,E(q,vec3(0,-.28,.3),vec3(.36,.2,.36)),.14);
 vec3 j=q-vec3(0,-.12,-.15);j.yz*=R(-J*.62);vec3 ja=vec3(abs(j.x),j.yz);float lj=C(ja,vec3(.46,-.08,0),vec3(.2,-.5,.5),.16,.14);lj=smn(lj,E(j,vec3(0,-.54,.56),vec3(.26,.14,.18)),.12);m=smn(m,lj,.05);
 m=smx(m,-E(a,vec3(.28,.17,.52),vec3(.15,.085,.2)),.05);m=smx(m,-E(a,vec3(.07,-.14,.72),vec3(.035,.05,.08)),.03);
 vec3 w=q*2.7+vec3(.4*ns(q*3.),.4*ns(q*3.+5.),0);vec3 cc=floor(w);float d1=9.,d2=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=cc+vec3(x,y,z);vec3 o=c+vec3(h1(c+1.),h1(c+7.),h1(c+13.))*.8;float d=length(w-o);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}float cr=d2-d1;m+=.03*smoothstep(.14,0.,cr);U(r,m*.85,cr<.055&&q.z>-.2?11.:12.);if(r.y==12.&&m<.5)r.y=7.;
 U(r,E(q,vec3(0,-.3,-.06),vec3(.36,.42,.3)),4.);U(r,E(q,vec3(0,-.42-.1*J,-.06),vec3(.17,.15,.22)),11.);U(r,E(j,vec3(0,-.4,.3),vec3(.17,.09,.28)),4.);U(r,E(a,vec3(.28,.165,.37),vec3(.115,.07,.1)),11.);U(r,E(a,vec3(.27,.165,.468),vec3(.016,.06,.03)),14.);
 for(int i=0;i<4;i++){float k=float(i),s=i==2?.27:.15;vec3 o=vec3(.05+.095*k,-.34+.02*k,.6-.07*k*k*.6);U(r,C(a,o,o+vec3(-.01,-s,.05),.05,.006),3.);vec3 u=vec3(.045+.085*k,-.46+.05*k,.6-.09*k);U(r,C(ja,u,u+vec3(0,(i==1?.26:.15),.07),.045,.006),3.);}
 float hn=C(a,vec3(.4,.6,-.1),vec3(.85,.95,.0),.17,.13);hn=smn(hn,C(a,vec3(.85,.95,0),vec3(1.05,.75,.45),.13,.08),.06);hn=smn(hn,C(a,vec3(1.05,.75,.45),vec3(.82,.4,.8),.08,.012),.05);hn+=.014*sin(length(a-vec3(.4,.6,-.1))*36.);U(r,hn*.8,3.);
 U(r,E(q,vec3(0,-1.25,-.7),vec3(1.25,.75,.5))+.07*ns(q*6.),2.);
 float n;float h=hold(p,HX,-.35,uG,1.45,n);U(r,h+.02*ns(p*12.),7.);U(r,n,3.);h=hold(p,-HX,-.5,uG2,1.45,n);U(r,h+.02*ns(p*12.),7.);U(r,n,3.);U(r,arm(p,HX,-.35,uG),7.);U(r,arm(p,-HX,-.5,uG2),7.);return r;}` },
  15: { name: "The wall dead", still: .3, dur: 1.1, light: [.5, .6, 1.5], mon: `
float skl(vec3 q,float J){vec3 a=vec3(abs(q.x),q.yz);float m=E(q,vec3(0,.34,-.2),vec3(.6,.6,.66));m=smn(m,E(a,vec3(.32,-.02,.26),vec3(.2,.11,.18)),.1);m=smn(m,E(q,vec3(0,-.14,.28),vec3(.3,.22,.28)),.12);m=smn(m,C(a,vec3(.08,.26,.4),vec3(.42,.28,.28),.08,.06),.07);m=smx(m,-E(a,vec3(.235,.1,.46),vec3(.165,.15,.3)),.04);m=smx(m,-E(q,vec3(0,-.1,.56),vec3(.06+.03*step(q.y,-.1),.12,.16)),.02);m=smx(m,-E(a,vec3(.43,-.2,.1),vec3(.11,.14,.2)),.05);m+=.012*smoothstep(.03,0.,abs(q.x-.1*sin(q.y*9.)-.14))*step(.45,q.y);vec3 j=q-vec3(0,-.12,-.1);j.yz*=R(-J);vec3 ja=vec3(abs(j.x),j.yz);float lj=C(ja,vec3(.4,.0,0),vec3(.33,-.32,.08),.07,.08);lj=smn(lj,C(ja,vec3(.33,-.32,.08),vec3(.1,-.44,.5),.09,.08),.08);return min(m,lj);}
float tth(vec3 q,float J){vec3 j=q-vec3(0,-.12,-.1);j.yz*=R(-J);float i=clamp(floor(q.x/.066+.5),-4.,4.),x=i*.066;float gap=step(.5,abs(i-2.));float d=E(q,vec3(x,-.35,.52-1.5*x*x),vec3(.03,.075,.04))+(1.-gap)*.4;i=clamp(floor(j.x/.062+.5),-4.,4.);x=i*.062;return min(d,E(j,vec3(x,-.34,.58-1.6*x*x),vec3(.028,.075,.036))+(abs(i+3.)<.5?.4:0.));}
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);float J=uJ*.6;vec3 q=p-vec3(0,LS?.12:.06,uZ);q.xy*=R(uTilt);q/=.84;U(r,skl(q,J)+.012*ns(q*9.),3.);U(r,tth(q,J),3.);U(r,E(q,vec3(0,-.2,-.16),vec3(.3,.4,.24)),14.);U(r,E(q,vec3(0,.14,.0),vec3(.46,.34,.26)),14.);U(r,length(q-vec3(.235,.09,.3))-.02,11.);U(r,length(q-vec3(-.235,.09,.3))-.02,11.);
 vec3 b=p-vec3(-.82,-.62,uZ-.75);b.xy*=R(.35);b/=.7;U(r,skl(b,J*.7)*.7+.008*ns(b*9.),12.);U(r,tth(b,J*.7)*.7,3.);b=p-vec3(.84,.72,uZ-.95);b.xy*=R(-.5);b/=.7;U(r,skl(b,J*.9)*.7+.008*ns(b*9.),12.);U(r,tth(b,J*.9)*.7,3.);b=p-vec3(.78,-.82,uZ-1.);b.xy*=R(-.25);b/=.66;U(r,skl(b,.1)*.66,12.);b=p-vec3(-.8,.8,uZ-1.1);b.xy*=R(.2);b/=.64;U(r,skl(b,J)*.64,12.);
 vec3 w=p-vec3(0,0,-1.3);vec2 id=floor(w.xy/.6+.5);id=clamp(id,-4.,4.);w.xy-=id*.6;w/=.46;float ws=E(w,vec3(0,.1,0),vec3(.6,.62,.55));vec3 wa=vec3(abs(w.x),w.yz);ws=smx(ws,-E(wa,vec3(.22,.02,.5),vec3(.16,.15,.25)),.04);ws=smx(ws,-E(w,vec3(0,-.24,.55),vec3(.07,.1,.2)),.03);U(r,ws*.46,12.);
 float n;float h=hold(p,HX,-.15,uG,.95,n);U(r,h,3.);h=hold(p,-HX,.2,uG2,.95,n);U(r,h,3.);h=hold(p,HX,-.85,uG,.85,n);U(r,h,12.);h=hold(p,-HX,-.7,uG2,.85,n);U(r,h,12.);return r;}` },
  21: { name: "The washerwoman", still: .3, dur: 1.2, light: [-.35, -.35, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.14:.04,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.3,-.14),vec3(.56,.62,.56));m=smn(m,E(q,vec3(0,-.36-.12*J,.04),vec3(.44,.46+.12*J,.42)),.24);m=smn(m,E(a,vec3(.33,-.06,.25),vec3(.17,.1,.16)),.12);m=smn(m,C(q,vec3(0,.22,.4),vec3(0,-.06,.52),.04,.06),.09);m=smn(m,C(a,vec3(.05,.27,.42),vec3(.42,.22,.32),.07,.05),.07);m=smx(m,-E(a,vec3(.34,-.28,.4),vec3(.13,.2,.14)),.14);
 m=smx(m,-E(a,vec3(.22,.12,.5),vec3(.16,.12,.26)),.06);float cy=-.42-.1*J+.55*q.x*q.x;vec3 mo=vec3(q.x,q.y-cy,q.z);m=smx(m,-E(mo,vec3(0,0,.42),vec3(.39,.04+.25*J,.42)),.035);m+=.013*sin(q.y*31.+6.*q.x*q.x)*smoothstep(.1,-.2,q.y)*smoothstep(.05,.2,a.x)+.008*sin(a.x*46.)*smoothstep(.3,.5,q.y)-.012*smoothstep(.04,0.,abs(ns(q*vec3(3.4,2.8,3.4)+3.)-.5));U(r,m,13.);
 U(r,E(q,vec3(0,-.42,-.04),vec3(.4,.5,.3)),14.);U(r,length(a-vec3(.22,.12,.33))-.1,5.);U(r,length(a-vec3(.22,.12,.425))-.014,14.);
 float ti=clamp(floor(q.x/.048+.5),-7.,7.),x=ti*.048,ty=-.42-.1*J+.55*x*x,mh=(.04+.25*J)*sqrt(max(.04,1.-x*x/.152)),id=fract(sin(ti*12.9)*43.7);U(r,C(q,vec3(x,ty+mh,.5-.9*x*x),vec3(x+.01*sin(ti),ty+mh-.1-.12*id,.55-.9*x*x),.024,.005),3.);U(r,C(q,vec3(x,ty-mh,.46-.9*x*x),vec3(x,ty-mh+.08+.1*(1.-id),.52-.9*x*x),.023,.005),3.);
 for(int i=0;i<6;i++){float k=float(i)-2.5;vec3 o=vec3(k*.09,ty*0.-.64-.2*J+.02*k*k,.46-.02*k*k);U(r,C(q,o,vec3(k*.11+.03*sin(uT*14.+k*2.),-1.2-.6*fract(k*.37+.5),.55),.026,.012),10.);}
 vec3 h=q;h.x+=.05*sin(q.y*4.+uT*1.6);vec3 ha=vec3(abs(h.x),h.yz);float hr=9.;for(int i=0;i<9;i++){float k=float(i);vec3 o=vec3(.02+.06*k,.9-.04*k,.14-.06*k),e=vec3(.36+.055*k+.03*sin(k*4.),.16+.05*sin(k*3.),.36-.07*k);hr=smn(hr,C(ha,o,e,.075,.05),.025);hr=smn(hr,C(ha,e,vec3(.36+.085*k+.05*sin(k*5.),-1.1-.3*sin(k*2.),.3-.07*k),.05,.016),.015);}
 for(int i=0;i<5;i++){float k=float(i);vec3 o=vec3(-.3+.15*k,.82-.06*abs(k-2.),.26-.03*abs(k-2.)),e=vec3(-.3+.14*k+.05*sin(k*3.),.3,.5-.06*abs(k-2.)),f=vec3(-.34+.15*k+.06*sin(k*5.),-.1-.32*fract(k*.62),.52-.06*abs(k-2.));hr=smn(hr,C(h,o,e,.045,.026),.02);hr=smn(hr,C(h,e,f,.026,.005),.01);}
 hr=smn(hr,E(q,vec3(0,.66,-.24),vec3(.58,.44,.56)),.06);hr+=.008*sin(h.x*62.+h.y*3.);U(r,hr*.8,2.);
 for(int i=0;i<3;i++){float k=float(i);vec3 o=vec3(-.5+.46*k,.5,.34-.1*abs(k-1.));U(r,C(h,o,o+vec3(.07*sin(k*4.),-.5-.2*k,.1),.02,.008),6.);}
 U(r,E(q,vec3(0,-1.6,-.5),vec3(1.1,.75,.5))+.03*sin(q.x*13.+q.y*3.),6.);
 float n;float g=hold(p,HX,-.4,uG,1.25,n);U(r,g-.012*ns(p*18.),13.);U(r,n,2.);g=hold(p,-HX,-.1,uG2,1.25,n);U(r,g-.012*ns(p*18.),13.);U(r,n,2.);U(r,arm(p,HX,-.4,uG),13.);U(r,arm(p,-HX,-.1,uG2),13.);return r;}` },
  22: { name: "The Ankou", still: .3, dur: 1.3, light: [.55, .1, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?-.02:-.02,uZ);q.xy*=R(uTilt);q/=.86;vec3 a=vec3(abs(q.x),q.yz);float J=uJ*.34;
 float m=E(q,vec3(0,.3,-.2),vec3(.5,.58,.56));m=smn(m,E(a,vec3(.31,-.06,.22),vec3(.16,.08,.16)),.08);m=smn(m,E(q,vec3(0,-.24,.24),vec3(.25,.3,.26)),.12);m=smn(m,C(a,vec3(.07,.24,.38),vec3(.38,.3,.26),.08,.06),.07);
 m=smx(m,-E(a,vec3(.22,.08,.44),vec3(.15,.16,.3)),.04);m=smx(m,-E(q,vec3(0,-.14,.54),vec3(.05+.03*step(q.y,-.15),.13,.16)),.02);m=smx(m,-E(a,vec3(.36,-.28,.12),vec3(.11,.2,.2)),.06);
 vec3 j=q-vec3(0,-.16,-.1);j.yz*=R(-J);vec3 ja=vec3(abs(j.x),j.yz);float lj=C(ja,vec3(.36,.0,0),vec3(.29,-.45,.08),.06,.07);lj=smn(lj,C(ja,vec3(.29,-.45,.08),vec3(.09,-.6,.46),.08,.09),.08);m=min(m,lj);m+=.01*ns(q*13.)-.012*smoothstep(.04,0.,abs(ns(q*3.)-.5));U(r,m,3.);
 float ti=clamp(floor(q.x/.06+.5),-4.,4.),x=ti*.06;U(r,E(q,vec3(x,-.49,.47-1.5*x*x),vec3(.027,.085,.035)),3.);ti=clamp(floor(j.x/.057+.5),-4.,4.);x=ti*.057;U(r,E(j,vec3(x,-.46,.55-1.6*x*x),vec3(.025,.09,.033)),3.);U(r,E(q,vec3(0,-.1,-.08),vec3(.32,.5,.26)),14.);U(r,length(a-vec3(.215,.08,.3))-.032,11.);
 vec3 t=q-vec3(0,.62,-.1);t.yz*=R(.14);float br=E(t,vec3(0,.03*sin(atan(t.z,t.x)*3.),0),vec3(1.5,.075,1.0))+.02*sin(atan(t.z,t.x)*11.);U(r,br*.6,2.);U(r,E(t,vec3(0,.2,-.1),vec3(.62,.45,.55)),2.);U(r,length(vec2(length(t.xz-vec2(0,-.1))-.62,t.y-.07))-.05,12.);
 for(int i=0;i<7;i++){float k=float(i);vec3 o=vec3(.4+.03*k,.55,.1-.07*k);U(r,C(a,o,vec3(.46+.07*k+.03*sin(uT*3.+k),-1.2+.2*sin(k*3.),.1-.05*k),.04,.012),10.);}
 U(r,E(q,vec3(0,-1.35,-.5),vec3(1.3,.8,.55))+.05*sin(q.x*15.+q.y*5.),2.);
 vec3 s=p-vec3(-.02,LS?-.34:-.4,uZ+.34);s.xy*=R(.12+uTilt);vec2 c=s.xy-vec2(.1,-1.25);float R0=length(c),an=atan(c.x,c.y);float wd=.16*smoothstep(1.02,-.5,an)+.004;float bl=max(abs(R0-1.02+.5*wd)-.5*wd,abs(s.z+.12*R0-.12)-.008-.03*smoothstep(0.,.16,1.02-R0));bl=max(bl,abs(an)-.98);U(r,bl*.75,10.);
 U(r,C(s,vec3(-.72,-.66,.02),vec3(-.98,-2.2,-.1),.065,.07),12.);U(r,C(s,vec3(-.72,-.66,.02),vec3(-.62,-.42,.02),.075,.06),12.);
 float f=9.;for(int i=0;i<4;i++){float k=float(i);vec3 o=vec3(-.76-.03*k,-.95-.14*k,.02);f=min(f,C(s,o+vec3(-.14,.02,0),o+vec3(-.02,.0,.12),.04,.034));f=min(f,C(s,o+vec3(-.02,0,.12),o+vec3(.12,-.02,.04),.034,.024));f=min(f,length(s-o-vec3(-.02,0,.12))-.044);}U(r,f,3.);
 float n;float h=hold(p,HX,-.3,uG,1.1,n);U(r,h,3.);U(r,C(p,vec3(HX-.3,-.3,-.4),vec3(.4,-.9,uZ-1.5),.1,.2),2.);return r;}` },
  20: { name: "The White Lady", still: .3, dur: 1.1, light: [.15, .5, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.16:.06,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.3,-.12),vec3(.5,.6,.52));m=smn(m,E(q,vec3(0,-.3-.24*J,.02),vec3(.34,.5+.22*J,.38)),.28);m=smn(m,E(a,vec3(.27,-.04,.24),vec3(.15,.11,.15)),.14);m=smn(m,C(q,vec3(0,.22,.38),vec3(0,-.06,.5),.04,.06),.08);m=smn(m,C(a,vec3(.07,.28,.37),vec3(.36,.24,.3),.05,.03),.07);
 m=smx(m,-E(a,vec3(.2,.13,.44),vec3(.125,.1+.05*J,.2)),.05);vec3 mo=q-vec3(0,-.38-.22*J,.34);m=smn(m,E(mo,vec3(0),vec3(.14+.04*J,.08+.36*J,.16)),.07);m=smx(m,-E(mo,vec3(0,0,.1),vec3(.09+.06*J,.03+.34*J,.5)),.04);m+=.006*sin(q.y*30.)*smoothstep(-.3,-.7,q.y)-.009*smoothstep(.025,0.,abs(ns(q*vec3(3.,2.,3.)+2.)-.5));U(r,m,5.);
 U(r,E(q,vec3(0,-.5-.2*J,-.04),vec3(.28,.7,.24)),14.);U(r,length(a-vec3(.2,.13,.3))-.135,14.);U(r,length(a-vec3(.19,.16,.43))-.012,5.);
 for(int i=0;i<3;i++){float k=float(i)-1.;float y=.02+.0*k;U(r,C(a,vec3(.2+.05*k,.04,.385-.02*abs(k)),vec3(.215+.065*k+.015*sin(k*4.),-.42-.2*k*k+.1*k,.335-.05*abs(k)),.022,.009),14.);}
 vec3 h=q;h.x+=.05*sin(q.y*3.5+uT*1.6);vec3 ha=vec3(abs(h.x),h.yz);float hr=9.;for(int i=0;i<10;i++){float k=float(i);vec3 o=vec3(.03+.05*k,.88-.035*k,.12-.05*k),e=vec3(.36+.045*k,.1+.04*sin(k*3.),.34-.07*k);hr=smn(hr,C(ha,o,e,.07,.055),.03);hr=smn(hr,C(ha,e,vec3(.4+.07*k+.04*sin(k*5.),-1.9,.2-.06*k),.055,.03),.02);}hr+=.008*sin(h.x*70.);U(r,hr*.85,2.);U(r,E(q,vec3(0,.6,-.32),vec3(.58,.5,.56)),2.);U(r,C(h,vec3(.06,.9,.14),vec3(-.16,.3,.47),.05,.03),2.);U(r,C(h,vec3(-.16,.3,.47),vec3(-.3,-.5,.42),.03,.008),2.);
 U(r,E(q,vec3(0,-1.65,-.5),vec3(1.0,.72,.45))+.04*sin(q.x*19.+2.*q.y),10.);
 float n;float f=hold(p,HX,.1,uG,1.05,n);U(r,f,5.);U(r,n,14.);f=hold(p,-HX,-.15,uG2,1.05,n);U(r,f,5.);U(r,n,14.);U(r,arm(p,HX,.1,uG),10.);U(r,arm(p,-HX,-.15,uG2),10.);return r;}` },
  11: { name: "La Voisin", still: .3, dur: 1.4, light: [-.5, .25, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.14:.12,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;float bu=smoothstep(-.02,.14,q.x+.16*(ns(q*5.)-.5)+.08*q.y);
 float m=E(q,vec3(0,.24,-.14),vec3(.52,.6,.54));m=smn(m,E(q,vec3(0,-.34,.04),vec3(.4,.42,.42)),.24);m=smn(m,E(a,vec3(.29,-.06,.25),vec3(.18,.13,.16)),.12);m=smn(m,C(q,vec3(0,.2,.38),vec3(0,-.08,.56),.05,.085),.09);m=smn(m,C(a,vec3(.08,.28,.4),vec3(.38,.27,.3),.06,.045),.07);
 m=smx(m,-E(a,vec3(.21,.13,.47),vec3(.135,.085+.04*bu,.2)),.04);float cy=-.3+.5*q.x*q.x;vec3 mo=vec3(q.x,q.y-cy,q.z);m=smx(m,-E(mo,vec3(0,-.03,.44),vec3(.27+.17*bu,.035+.09*J+.05*bu,.4)),.03);m+=bu*(.05*(ns(q*11.)-.3)+.02*sin(q.y*26.+q.x*13.))+(1.-bu)*.007*sin(q.x*38.-q.y*21.)*smoothstep(.24,.4,a.x);U(r,m*.85,bu>.5?(ns(q*7.)>.56?4.:7.):1.);
 U(r,E(q,vec3(0,-.3,.0),vec3(.4,.32,.36)),4.);U(r,length(a-vec3(.21,.13,.33))-.13,5.);U(r,length(q-vec3(.2*sign(q.x)+.01,.125,.425))-.05,q.x>0.?5.:14.);
 float ti=clamp(floor(q.x/.06+.5),-5.,7.),x=ti*.06,ty=-.3+.5*x*x;U(r,E(q,vec3(x,ty+.015,.49-.9*x*x),vec3(.027,.065,.032)),3.);U(r,E(q,vec3(x,ty-.12-.06*J,.46-.9*x*x),vec3(.025,.055,.03)),3.);
 float co=E(q,vec3(0,.24,-.28),vec3(.86,.98,.62));co=max(co,-E(q,vec3(0,.02,.4),vec3(.56,.82,.75)));co+=.035*sin(atan(q.y-.2,q.x)*23.)*smoothstep(.1,.45,q.z);U(r,co*.75,5.);U(r,E(q,vec3(0,-1.35,-.45),vec3(1.2,.72,.6))+.035*sin(q.x*9.+2.*sin(q.y*4.)),4.);for(int i=0;i<5;i++){float k=float(i)-2.;U(r,E(q,vec3(k*.34,-1.0-.05*k*k*0.,.12-.06*k*k),vec3(.09,.07,.04)),9.);}
 vec3 g=p-vec3(LS?-.62:-.42,LS?-.5:-.82,uZ+.25);g.xy*=R(-.25+uTilt);float gl=max(length(g.xz)-.19-.06*g.y,abs(g.y)-.2);gl=max(gl,-max(length(g.xz)-.16-.06*g.y,-g.y-.12));U(r,gl*.8,10.);U(r,max(length(g.xz)-.165,abs(g.y-.1-.01*sin(g.x*20.+uT*8.))-.03),6.);U(r,C(g,vec3(0,-.2,0),vec3(0,-.5,0),.035,.035),10.);U(r,max(length(g.xz)-.16,abs(g.y+.5)-.02),10.);for(int i=0;i<3;i++){float k=float(i);U(r,C(g,vec3(.17-.1*k,.1,.17-.03*k),vec3(.17-.1*k,-.12-.16*fract(k*.6+.3),.2-.03*k),.02,.028),6.);}
 float f=9.;for(int i=0;i<4;i++){float k=float(i);f=smn(f,C(g,vec3(-.3,-.28-.085*k,-.04),vec3(-.06,-.28-.08*k,.13),.055,.045),.02);f=smn(f,C(g,vec3(-.06,-.28-.08*k,.13),vec3(.1,-.27-.08*k,.04),.042,.028),.02);}U(r,f,1.);U(r,C(g,vec3(-.3,-.4,-.06),vec3(-.9,-1.0,-.4),.14,.3),4.);return r;}` },
  27: { name: "The wisp", still: .3, dur: 1.2, light: [.25, -.15, 1.7], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,LS?.1:.04,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.16,-.16),vec3(.56,.66,.58));m=smn(m,E(q,vec3(0,-.36,.02),vec3(.44,.48,.44)),.24);m=smn(m,E(a,vec3(.42,-.05,.1),vec3(.14,.2,.2)),.14);
 vec3 h=q-vec3(0,-.06,.3);float R0=length(h.xy/vec2(1.,1.22)),an=atan(h.y,h.x);float hr=.28+.1*J;m=smn(m,length(vec2(R0-hr-.05,h.z-.12))-.085-.012*sin(an*15.),.08);m=smx(m,-max(R0-hr,-h.z-.62),.05);
 m+=.016*sin(an*15.+2.*sin(R0*9.))*smoothstep(.75,.35,R0)*smoothstep(hr-.02,hr+.06,R0)-.012*smoothstep(.04,0.,abs(ns(q*3.)-.5));U(r,m*.85,1.);
 float th=abs(R0-hr*(1.-.28*clamp((.1-h.z)/.7,0.,1.))-.03)-.045+.022*sin(h.z*34.)+.015*sin(an*9.+h.z*7.);th=max(th,h.z-.1);th=max(th,-h.z-.85);U(r,th*.65,4.);
 for(int k=0;k<3;k++){float kk=float(k),n=15.-kk*2.,s=6.28318/n,ai=floor(an/s+.5*mod(kk,2.)+.5)-.5*mod(kk,2.),aa=ai*s,rr=hr*(1.-.1*kk),z=.12-kk*.2,L=.09+.06*fract(sin((ai+kk*17.)*12.9)*43.7);vec2 c=vec2(cos(aa),sin(aa)*1.22);U(r,C(h,vec3(c*(rr+.02),z),vec3(c*(rr-L),z+.06),.032,.005)*.85,3.);}
 U(r,E(h,vec3(0,0,-.62),vec3(.15,.16,.1)),11.);U(r,length(vec2(length(h.xy)-.17,h.z+.58))-.03,10.);
 vec3 c=q-vec3(0,.42,-.1);float cp=E(c,vec3(0),vec3(.7,.56,.76));cp=max(cp,-c.y-.06+.05*c.z);U(r,cp,4.);float bi=E(c,vec3(0,-.04,.46),vec3(.62,.06,.5));U(r,max(bi,-c.z+.1),4.);for(int i=0;i<3;i++){float k=float(i)-1.;U(r,C(c,vec3(k*.3,-.02,.76-.16*k*k),vec3(k*.22,.5,.12),.012,.01),2.);}U(r,E(c,vec3(0,.58,0),vec3(.06,.04,.06)),2.);
 for(int i=0;i<7;i++){float k=float(i);U(r,C(a,vec3(.42+.03*k,.34,.1-.09*k),vec3(.5+.02*k,-.3+.06*sin(k*3.),.12-.09*k),.05,.02),2.);}
 U(r,E(q,vec3(0,-1.35,-.5),vec3(1.2,.72,.55))+.035*sin(q.x*9.+q.y*5.),13.);U(r,C(a,vec3(.42,-.75,-.05),vec3(.55,-1.8,.1),.1,.1),12.);
 float n;float g=hold(p,HX,-.3,uG,1.1,n);U(r,g,1.);U(r,n,2.);g=hold(p,-HX,-.45,uG2,1.1,n);U(r,g,1.);U(r,n,2.);U(r,arm(p,HX,-.3,uG),13.);U(r,arm(p,-HX,-.45,uG2),13.);return r;}` },
  47: { name: "The Mare", still: .3, dur: 1.1, light: [-.45, .7, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,.06+.16*uJ,uZ);q.xy*=R(uTilt);q.yz*=R(.5*uJ);q/=.95;vec3 a=vec3(abs(q.x),q.yz);float J=uJ*.82;
 float m=E(q,vec3(0,.5,-.35),vec3(.5,.46,.6));m=smn(m,C(q,vec3(0,.36,.0),vec3(0,-.55,.5),.4,.23),.2);m=smn(m,C(a,vec3(.2,.62,.1),vec3(.52,.32,.0),.1,.13),.08);m=smn(m,C(a,vec3(.5,.24,.05),vec3(.27,-.22,.3),.1,.06),.08);m=smn(m,E(q,vec3(0,-.72,.52),vec3(.25,.18,.26)),.1);
 m=smx(m,-E(a,vec3(.36,.36,.32),vec3(.17,.17,.3)),.05);m=smx(m,-C(a,vec3(.08,-.52,.85),vec3(.13,-.72,.8),.06,.085),.03);m=smx(m,-E(a,vec3(.4,-.02,.22),vec3(.06,.18,.2)),.05);
 m+=.008*ns(q*vec3(16.,7.,16.))+.006*sin(q.y*40.)*smoothstep(.2,.5,a.x);U(r,m,3.);
 vec3 j=q-vec3(0,.12,-.2);j.yz*=R(-J);vec3 ja=vec3(abs(j.x),j.yz);float lj=C(ja,vec3(.42,.0,-.05),vec3(.17,-1.0,.5),.12,.09);lj=smn(lj,E(j,vec3(0,-1.08,.58),vec3(.22,.13,.16)),.1);U(r,lj,3.);U(r,E(q,vec3(0,-.35,-.12),vec3(.24,.55,.22)),4.);U(r,C(j,vec3(0,-.2,.0),vec3(.05*sin(uT*8.),-.86,.62),.11,.08),4.);
 float ti=clamp(floor(q.x/.072+.5),-2.,2.);U(r,E(q,vec3(ti*.072,-.92+.2*q.x*q.x,.7-.35*abs(q.x)),vec3(.032,.13,.05)),3.);U(r,E(j,vec3(ti*.066,-1.0,.72-.35*abs(j.x)),vec3(.03,.14,.045)),3.);
 for(int i=0;i<4;i++){float k=float(i);U(r,E(a,vec3(.235+.02*k,-.62+.15*k,.5-.12*k),vec3(.05,.09,.055)),3.);U(r,E(ja,vec3(.19+.035*k,-.86+.15*k,.56-.1*k),vec3(.045,.09,.05)),3.);}
 U(r,length(a-vec3(.36,.35,.2))-.045,11.);
 for(int i=0;i<9;i++){float k=float(i)-4.;U(r,C(q,vec3(k*.1,.9-.02*k*k,-.4),vec3(k*.25+.08*sin(uT*2.+k),.2-.22*abs(k)*.5-.4,-.7+.05*k),.13,.04),2.);}
 U(r,E(q,vec3(0,-.5,-1.),vec3(1.1,1.2,.5))+.05*ns(q*7.),2.);
 float n;float h=hold(p,HX,-.55,uG,1.3,n);U(r,h,2.);U(r,n,3.);h=hold(p,-HX,-.35,uG2,1.3,n);U(r,h,2.);U(r,n,3.);U(r,arm(p,HX,-.55,uG),2.);U(r,arm(p,-HX,-.35,uG2),2.);return r;}` },
  48: { name: "The operator", still: .3, dur: 1.4, light: [.6, .7, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,.06,uZ);q.xy*=R(uTilt);q/=.88;vec3 a=vec3(abs(q.x),q.yz);
 float m=E(q,vec3(0,.2,-.25),vec3(.74,.84,.72));m=smn(m,E(q,vec3(0,-.42,.08),vec3(.5,.46,.5)),.22);m=smn(m,C(q,vec3(0,.3,.46),vec3(0,-.3,.6),.09,.2),.16);m+=.014*sin(q.y*18.-a.x*9.)*smoothstep(.0,-.5,q.y);m-=.02*smoothstep(.03,.0,abs(abs(q.x)-.62+.1*q.y));U(r,m,6.);
 vec3 l=a-vec3(.34,.16,.42);l.xz*=R(.28);float ringd=length(vec2(length(l.xy)-.255,l.z))-.07;U(r,ringd,10.);vec3 lb=l;float sc=9.;float an=atan(l.y,l.x),si=floor(an/.785+.5)*.785;U(r,length(l-vec3(cos(si)*.255,sin(si)*.255,.07))-.02,3.);
 float gl=E(l,vec3(0,0,.0),vec3(.23,.23,.05));U(r,max(gl,q.x<0.?-.1:-.1),q.x>0.&&uJ>.02?5.:7.);
 if(q.x>0.){vec3 ey=l-vec3(0.,0.,.015);U(r,length(ey-vec3(0,0,-.08))-.18,5.);U(r,E(ey,vec3(.0,.0,.085),vec3(.085,.085,.018)),1.);U(r,E(ey,vec3(.0,.0,.1),vec3(.03+.02*uJ,.03+.02*uJ,.03)),7.);for(int i=0;i<5;i++){float k=float(i)*1.25+.4;U(r,C(ey,vec3(cos(k)*.16,sin(k)*.16,.02),vec3(cos(k+.2)*.1,sin(k+.2)*.1,.075),.006,.004),4.);}}
 float can=max(length(q.xy-vec2(0,-.5))-.25,abs(q.z-.86)-.26);U(r,can-.02,10.);float rim=length(vec2(length(q.xy-vec2(0,-.5))-.25,q.z-1.12))-.035;U(r,rim,6.);
 vec2 hq=q.xy-vec2(0,-.5);hq=mod(hq+.045,.09)-.045;if(length(q.xy-vec2(0,-.5))<.2)U(r,max(length(hq)-.026,abs(q.z-1.14)-.02),7.);
 U(r,length(vec2(length(q.yz-vec2(.1,-.2))-.94,a.x*0.+q.x))-.07,10.);U(r,E(a,vec3(.8,.0,-.1),vec3(.16,.27,.27)),7.);U(r,C(a,vec3(.5,.42,.36),vec3(.78,.75,-.2),.05,.05),2.);U(r,C(a,vec3(.5,-.16,.36),vec3(.76,-.3,-.2),.05,.05),2.);
 U(r,E(q,vec3(0,-1.25,-.45),vec3(1.2,.5,.5))+.02*sin(q.x*30.),6.);
 float n;float h=hold(p,HX,-.1,uG,1.15,n);U(r,h,1.);U(r,n,3.);h=hold(p,-HX,-.5,uG2,1.15,n);U(r,h,1.);U(r,n,3.);
 for(int i=0;i<3;i++){float k=float(i);vec3 w=p-vec3(0,HY*(k<1.?.96:k<2.?-.9:.55),.06);w.y+=.09*sin(w.x*2.6+k*2.+uT*.7)-.1*w.x*(k-1.);float g=clamp(uG*2.6-k*.35,0.,1.);if(g>0.)U(r,max(length(w.yz-vec2(0,.12+.03*sin(w.x*5.)))-.035,abs(w.x+(1.-g)*HX)-(HX+.4)*g),7.);}
 U(r,arm(p,HX,-.1,uG),6.);U(r,arm(p,-HX,-.5,uG2),6.);return r;}` },
  16: { name: "The one who laughs", still: .3, dur: 1.5, light: [0, -.8, 1.6], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,uR.x>uR.y?.2:.02,uZ);q.xy*=R(uTilt);q/=.9;vec3 a=vec3(abs(q.x),q.yz);float J=uJ;
 float m=E(q,vec3(0,.3,-.2),vec3(.6,.72,.62));m=smn(m,E(a,vec3(.36,-.02,.26),vec3(.24,.16,.2)),.12);m=smn(m,E(q,vec3(0,-.42-.2*J,.06),vec3(.5,.44+.12*J,.46)),.2);m=smn(m,C(q,vec3(0,.26,.44),vec3(0,-.04,.62),.06,.1),.09);m=smn(m,C(a,vec3(.12,.34,.46),vec3(.42,.24,.36),.07,.05),.08);
 m=smx(m,-E(a,vec3(.25,.15,.54),vec3(.17,.12+.02*J,.22)),.06);
 float cy=-.26+.75*q.x*q.x*(1.-.3*J)-.16*J;vec3 mo=vec3(q.x,q.y-cy+.14,q.z);m=smx(m,-E(mo,vec3(0,0,.4),vec3(.44,.11+.28*J,.42)),.04);
 m+=.014*sin(a.x*30.-q.y*18.)*smoothstep(.2,.05,abs(length(a.xy-vec2(.42,-.1))-.2))+.01*sin(q.y*40.)*smoothstep(.55,.75,q.y);U(r,m,1.);
 U(r,E(q,vec3(0,-.4,-.14),vec3(.42,.5,.28)),4.);U(r,length(a-vec3(.25,.15,.34))-.13,7.);U(r,length(a-vec3(.25,.15,.46))-.026,11.);
 float ti=clamp(floor(q.x/.07+.5),-5.,5.);float tx=ti*.07;float ty=-.2+.75*tx*tx*(1.-.3*J);U(r,E(q,vec3(tx,ty-.09-.02*J,.52-.45*tx*tx*2.),vec3(.032,.1,.045)),3.);U(r,E(q,vec3(tx,ty-.28-.46*J+.2*tx*tx,.46-.45*tx*tx*2.),vec3(.031,.095,.045)),3.);
 U(r,E(q,vec3(0,-.62-.24*J,.2),vec3(.2,.07,.16)),4.);
 vec3 h0=q-vec3(0,.12,-.28);float hd=E(h0,vec3(0),vec3(.98,1.12,.75));hd=max(hd,-E(h0,vec3(0,-.06,.62),vec3(.68,.95,.8)));hd+=.03*sin(atan(h0.y,h0.x)*17.)*smoothstep(-.3,.4,h0.z);U(r,hd*.8,2.);U(r,E(q,vec3(0,-1.35,-.4),vec3(1.2,.7,.5))+.04*sin(q.x*14.),2.);
 float n;float h=hold(p,HX,-.5,uG,1.05,n);U(r,h,1.);U(r,n,3.);h=hold(p,-HX,-.5,uG2,1.05,n);U(r,h,1.);U(r,n,3.);U(r,arm(p,HX,-.5,uG),2.);U(r,arm(p,-HX,-.5,uG2),2.);return r;}` },
  55: { name: "The third man", still: .3, dur: 1.3, light: [.5, -.45, 1.5], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(-.04,-.08,uZ);q.xy*=R(uTilt*.8);q/=.94;vec3 a=vec3(abs(q.x),q.yz);float J=uJ*.4;
 float m=E(q,vec3(0,.2,-.22),vec3(.66,.8,.68));m=smn(m,E(a,vec3(.36,.0,.26),vec3(.2,.14,.2)),.1);m=smx(m,-E(a,vec3(.35,-.3,.34),vec3(.16,.2,.2)),.12);
 m=smn(m,C(q,vec3(0,.2,.52),vec3(.02,-.08,.7),.05,.1),.08);m=smx(m,-E(a,vec3(.05,-.1,.72),vec3(.035,.03,.05)),.02);m=smn(m,E(q,vec3(0,-.46-J*.2,.12),vec3(.35,.22,.33)),.14);
 m=smx(m,-E(a,vec3(.24,.15,.54),vec3(.16,.13,.2)),.05);m=smx(m,-E(q,vec3(0,-.34-J*.25,.52),vec3(.25,.07+.3*J,.44)),.05);
 m+=.035*ns(q*6.)-.017+.01*sin(q.y*40.+ns(q*7.)*6.);float dirt=ns(q*3.2+1.7)+.35*ns(q*11.)+.5*smoothstep(-.2,-.75,q.y);U(r,m,dirt>.95?12.:13.);
 U(r,E(q,vec3(0,-.3,.14),vec3(.3,.44,.3)),4.);
 float ti=clamp(floor(q.x/.085+.5),-2.,2.);U(r,E(q,vec3(ti*.085+.01*sin(ti*7.),-.27,.58-.2*abs(q.x)),vec3(.032,.07*(.6+.4*fract(sin(ti*9.)*7.)),.045)),3.);
 for(int i=0;i<9;i++){float k=float(i);vec3 o=vec3(sin(k*2.1)*.17,-.36-J*.25+cos(k*3.3)*(.04+.1*J),.5+.05*sin(k*1.7));vec3 b=q-o;b.xy*=R(k*1.3);b.yz*=R(k*.7);U(r,B(b,vec3(0),vec3(.06+.02*sin(k*4.),.045,.05),.015)+.02*ns(b*18.),12.);}
 vec3 ea=a-vec3(.24,.13,.44);U(r,length(ea)-.07,5.);U(r,length(ea-vec3(-.01,-.012,.06))-.032,7.);
 vec3 h=q-vec3(0,.82,-.15);h.yz*=R(-.3);float hr=length(h.xz);h.y+=.14*smoothstep(.4,.95,hr)+.03*sin(atan(h.z,h.x)*3.);
 float brim=length(vec2(max(hr-.92,0.),h.y))-.04,crown=E(h,vec3(0,.2,0),vec3(.5,.3,.48));crown=smx(crown,-E(h,vec3(0,.55,0),vec3(.28,.14,.28)),.08);U(r,min(brim,crown)+.015*ns(h*11.),2.);
 for(int i=0;i<7;i++){float k=float(i),sx=mod(k,2.)*2.-1.,x=sx*(.55+.03*k);U(r,C(q,vec3(x,.62,-.15-.03*k),vec3(x*1.05+.03*sin(k*5.),-.05-.12*sin(k*2.7),.0+.02*k),.035,.012),2.);}
 vec3 s0=vec3(.92,-.42,uZ+.45),s=p-s0;s.xy*=R(.62+.08*sin(uT*8.));s.yz*=R(-.45);s.xz*=R(.55);float bl=max(B(s,vec3(0),vec3(.33,.44,.025),.02),length(s.xy-vec2(0,.42))-.84);bl=smx(bl,-length(s.xy-vec2(.12,-.48))+.08,.02);bl+=.01*ns(s*20.);
 float rust=ns(s*7.)+.4*ns(s*21.)-.3*smoothstep(-.3,-.44,s.y);U(r,bl,rust>.55?12.:10.);
 vec3 up=vec3(-sin(.62),cos(.62),0.);vec3 hd=s0+up*.42,he=s0+up*2.2;U(r,C(p,s0+up*.3,hd,.08,.05),10.);U(r,C(p,hd,he,.055,.06)+.006*ns(p*30.),3.);
 vec3 gh=s0+up*.95;U(r,E(p,gh,vec3(.16,.13,.15))+.02*ns(p*9.),13.);for(int f=0;f<4;f++){float k=float(f)-1.5;U(r,C(p,gh+vec3(-.12,k*.07,.08),gh+vec3(.06,k*.075,.16),.04,.032),13.);}
 for(int i=0;i<10;i++){float k=float(i);vec3 o=vec3(sin(k*1.7)*(1.05+.25*uG),.75-k*.18,-.2+.3*sin(k*2.6));vec3 b=p-o-vec3(0,0,uZ*.6);b.xy*=R(k*2.3+uG*.5);b.xz*=R(k);U(r,B(b,vec3(0),vec3(.07+.04*sin(k*3.),.06,.065),.02)+.035*ns(b*12.),12.);}
 float n;float hh=hold(p,-HX,.15,uG2,1.15,n);U(r,hh-.012*ns(p*14.),13.);U(r,n,12.);U(r,arm(p,-HX,.15,uG2),2.);return r;}` },
  45: { name: "The Seven", still: .3, dur: 0.9, light: [-.6, .5, 1.9], mon: `
vec2 mon(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(0,0,uZ);q.xy*=R(uTilt);vec3 k0=q/vec3(1.,1.2,.9);float b=(length(k0)-.5);float an0=atan(q.y,q.x),R0=length(q.xy);
 b+=.05*sin(an0*7.+3.*R0)*smoothstep(.02,.4,R0)-.05*ns(q*5.+uT*.6);vec3 cell=floor(q*9.);b-=.075*pow(ns(q*11.),3.);b+=.012*sin(an0*34.+6.*sin(R0*14.));U(r,b*.7,7.);
 for(int i=0;i<7;i++){float k=float(i),an=k*.8976+.35+.06*sin(uT*3.+k),s=sin(k*2.3);vec2 c=vec2(cos(an),sin(an));float ex=min(HX/max(abs(c.x),.001),HY/max(abs(c.y),.001));float g=smoothstep(0.,1.,clamp(uG*2.6-k*.22,0.,1.));vec3 hip=vec3(c*.3,uZ+.12);vec3 foot=vec3(c*(ex+.05)*mix(.35,1.,g),mix(uZ-.2,.08,g));float L=length(foot-hip);vec3 sd=vec3(-c.y,c.x,0.);vec3 n1=mix(hip,foot,.3)+sd*.12*s+vec3(0,0,.3),n2=mix(hip,foot,.72)-sd*.1*s+vec3(0,0,.3);float l=C(p,hip,n1,.15,.085);l=min(l,C(p,n1,n2,.1,.05));l=min(l,C(p,n2,foot,.062,.026));l=smn(l,E(p,n1,vec3(.1)),.05);l=min(l,C(p,n1,n1+vec3(sd.xy*s*.16,.16),.05,.004));l=min(l,C(p,n2,n2+vec3(-sd.xy*s*.13,.13),.035,.003));
 for(int f=0;f<4;f++){float ff=(float(f)+.6)/4.6;vec3 o=mix(n1,n2,ff),oo=mix(n2,foot,ff);l=min(l,C(p,o,o+sd*.13*(mod(float(f),2.)*2.-1.)+vec3(0,0,.06),.026,.002));l=min(l,C(p,oo,oo+sd*.1*(mod(float(f),2.)*2.-1.)+vec3(0,0,.03),.018,.002));}
 if(g>.5)for(int f=0;f<3;f++){float ff=float(f)-1.;vec2 e=vec2(cos(an+ff*.8),sin(an+ff*.8));vec3 m1=foot+vec3(e*.1,.06);l=min(l,min(C(p,foot,m1,.034,.026),C(p,m1,foot+vec3(e*.24,-.01),.026,.003)));}U(r,l*.8,7.);}
 return r;}` }
};
/* How each of them comes (Ric, 2026-12-01: "apearing on the screen has to be really fast. its a jump scare you know?").
   No build-up of any kind: before 0 there is only the game. At 0 it is already most of the way out, with its hands on
   the edges and its mouth open; IN seconds later it fills the screen. Then it stays, shaking and pressing closer, and
   is cut to black. Nothing flashes. */
const IN = .05, key = { 54: [.1, .95, .4, .16], 8: [-.1, .75, .3, .05], 46: [-.1, .8, .4, .08], 15: [-.1, .85, .4, .1], 21: [0, .9, .32, .07], 22: [-.1, .8, .3, .05], 20: [.1, .98, .34, .1], 11: [0, .85, .25, .06],
  53: [.1, .98, .34, .08], // how far out it already is at 0, where it ends, how much nearer it presses while it stays, tilt
  27: [0, .95, .35, .1], 50: [.0, .9, .3, -.1], 51: [-.9, .45, .55, .1], 52: [-.1, 1.0, .28, .07], 47: [-.1, .8, .4, -.1], 48: [-.1, .72, .35, .09], 16: [.1, 1.0, .25, .1], 45: [-.4, .85, .5, .25], 55: [-.1, .88, .32, .08] };
const ease = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
let pose = function (n, t) {
  const k = key[n], d = SCARES[n].dur; if (t < 0) return { f: 0, dark: 0, hit: 0, g: 0, g2: 0, z: -3, j: 0, tilt: 0, sx: 0, sy: 0, out: 0 };
  const hit = 1 - Math.pow(1 - Math.min(1, t / IN), 2), sh = .07 * Math.exp(-t * 5) + .012, over = .16 * Math.exp(-t * 16) * hit;
  return { f: 1, dark: 1, hit, g: 1, g2: 1, z: k[0] + (k[1] - k[0]) * hit + over + k[2] * Math.min(1, t / d) * hit, j: .7 + .3 * hit - .16 * Math.max(0, Math.sin(t * 19)) * ease(.2, .3, t), tilt: k[3] * Math.cos(t * 7), sx: Math.sin(t * 97) * sh, sy: Math.cos(t * 83) * sh, out: t >= d ? 1 : 0 };
};
const VS = `#version 300 es
in vec2 v;void main(){gl_Position=vec4(v,0,1);}`;
const FS1 = n => `#version 300 es
precision highp float;out vec4 o;uniform vec2 uR,uS;uniform float uT,uG,uG2,uZ,uJ,uTilt,uDark,uF;uniform sampler2D uPic;
#define ASP (max(uR.y,uR.x)/min(uR.x,uR.y))
#define LS (uR.x>uR.y)
#define HX ((uR.x>uR.y?ASP:1.)-.06)
#define HY ((uR.y>uR.x?ASP:1.)-.02)
${LIB}
${SCARES[n].mon}
vec2 wld(vec3 p){return mon(p);}
void main(){vec2 u=(gl_FragCoord.xy*2.-uR)/min(uR.x,uR.y)+uS;vec3 ro=vec3(0,0,3.3),rd=normalize(vec3(u,-3.3));float t=.8;vec2 h=vec2(9.,0.);for(int i=0;i<90;i++){h=wld(ro+rd*t);if(h.x<.0025||t>10.)break;t+=h.x*.82;}
 float pic=0.;vec2 f=abs(u)-vec2(HX,HY);
 if(t>10.||(uDark<.999&&h.y!=8.)){if(f.x<0.&&f.y<0.&&uDark<.999){vec4 c=texture(uPic,(u/vec2(HX,HY))*.5+.5);o=vec4(15./16.,(c.r*.4+c.g*.4+c.b*.2)*(1.-uDark),1.,1.);return;}o=vec4(0,0,1,1);return;}
 vec3 p=ro+rd*t;vec2 e=vec2(.004,0);vec3 n=normalize(vec3(wld(p+e.xyy).x-wld(p-e.xyy).x,wld(p+e.yxy).x-wld(p-e.yxy).x,wld(p+e.yyx).x-wld(p-e.yyx).x));
 vec3 lp=vec3(${SCARES[n].light.map(v => (v * 1.7).toFixed(2)).join(",")});vec3 l=normalize(lp-p);float dif=max(dot(n,l),0.);
 float sh=1.,st=.06;for(int i=0;i<18;i++){float d=wld(p+n*.015+l*st).x;sh=min(sh,9.*d/st);st+=clamp(d,.03,.2);if(sh<.02||st>2.5)break;}sh=clamp(sh,0.,1.);
 float ao=0.;for(int i=1;i<5;i++){float s=float(i)*.07;ao+=(s-wld(p+n*s).x)/(s*float(i));}ao=clamp(1.-ao*.55,0.,1.);
 vec3 l2=normalize(vec3(-lp.x,.5,-.35));float rim=pow(max(1.+dot(n,rd),0.),2.2)*max(dot(n,l2)+.25,0.);
 float deep=smoothstep(-4.2,-.2,p.z);float v=(.05+.84*dif*sh+.1*max(dot(n,vec3(0,0,1)),0.))*ao+.34*rim;float sp=pow(max(dot(reflect(rd,n),l),0.),h.y==7.||h.y==5.||h.y==4.?26.:14.);v+=sp*sh*(h.y==7.?.85:h.y==5.?.6:h.y==4.?.45:h.y==9.?.4:h.y==10.?.5:.08);
 if(h.y==11.)v=.35+.6*max(dot(n,-rd),0.);else v*=.12+.88*deep;if(h.y==8.)v=v*.55;if(h.y==3.||h.y==9.)v=pow(v,1.35)*.86;if(h.y==2.)v*=.62;if(h.y==13.)v=pow(v,1.7)*.82;if(h.y==12.)v=min(v,.62);if(h.y==4.)v*=.72;
 if(h.y==3.)v*=mix(.72,1.,smoothstep(-.2,.35,n.z));
 ${n === 20 ? 'if(h.y==5.)v=pow(min(v,1.),1.5)*.72;' : ''}o=vec4((h.y+.01)/16.,clamp(v,0.,.999),clamp(t/10.,0.,1.),1.);}`;
const FS2 = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uA,uPic;uniform vec3 uP[128];uniform vec2 uR,uS;uniform float uOut,uDark,uF;
#define ASP (max(uR.y,uR.x)/min(uR.x,uR.y))
vec4 g(ivec2 p){return texelFetch(uA,clamp(p,ivec2(0),ivec2(uR)-1),0);}
float lv(vec4 c,float d){return clamp(floor(pow(c.g,.82)*8.+d),0.,7.);}
void main(){if(uOut>.5){o=vec4(0,0,0,1);return;}ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=g(p);int m=int(c.r*16.+.1);
 if(m==15){vec2 u=(gl_FragCoord.xy*2.-uR)/min(uR.x,uR.y)+uS;vec2 H=uR/min(uR.x,uR.y)-.15*uF+.02*(1.-uF);o=vec4(texture(uPic,(u/H)*.5+.5).rgb*(1.-uDark),1);return;}
 if(m==0){o=vec4(0,0,0,1);return;}
 /* a little checker only where two tones meet, so big areas stay clean */
 float b=mod(float(p.x+p.y),2.)<.5?.035:-.035;float L=lv(c,b);
 vec4 q[4];q[0]=g(p+ivec2(1,0));q[1]=g(p-ivec2(1,0));q[2]=g(p+ivec2(0,1));q[3]=g(p-ivec2(0,1));
 int same=0;float S=0.;bool edge=false;for(int i=0;i<4;i++){float k=lv(q[i],0.);if(int(q[i].r*16.+.1)==m){if(abs(k-lv(c,0.))<.5)same++;S+=k;}else S+=L;if(m!=11&&q[i].b<c.b-.012)edge=true;if(m!=11&&m!=8&&q[i].b>c.b+.03&&(i==1||i==3))edge=true;}
 if(same==0)L=floor(S/4.+.5);if(edge)L=max(0.,L-3.);o=vec4(uP[m*8+int(L)],1);}`;
let gl, progs = {}, post, buf, tex, fb, picT, size = "";
function prog(a, b) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, "v"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const c = new Map(); return { p, u: n => { if (!c.has(n)) c.set(n, gl.getUniformLocation(p, n)); return c.get(n); } }; }
const PAL = new Float32Array(128 * 3); for (const m in RAMPS) RAMPS[m].forEach((h, i) => [0, 2, 4].forEach((o, k) => PAL[(m * 8 + i) * 3 + k] = parseInt(h.slice(o, o + 2), 16) / 255));
function setup(pic) {
  const cv = document.createElement("canvas"); gl = cv.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const T = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  tex = T(); picT = T(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); fb = gl.createFramebuffer(); post = prog(VS, FS2); setPic(pic); return cv;
}
function setPic(pic) { gl.bindTexture(gl.TEXTURE_2D, picT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); }
function drawScare(n, t, W, H) {
  const k = pose(n, t), cv = gl.canvas; if (size !== W + "," + H) { cv.width = W; cv.height = H; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); size = W + "," + H; }
  const P = progs[n] || (progs[n] = prog(VS, FS1(n))); gl.viewport(0, 0, W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.useProgram(P.p); gl.bindTexture(gl.TEXTURE_2D, picT);
  gl.uniform2f(P.u("uR"), W, H); gl.uniform2f(P.u("uS"), k.sx, k.sy); for (const [a, b] of [["uT", t], ["uG", k.g], ["uG2", k.g2], ["uZ", k.z - (W > H && n !== 51 ? .72 * k.hit : 0)], ["uJ", k.j], ["uTilt", k.tilt], ["uDark", k.dark], ["uF", k.f]]) gl.uniform1f(P.u(a), b); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(post.p); gl.uniform1i(post.u("uA"), 0); gl.uniform1i(post.u("uPic"), 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, picT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform3fv(post.u("uP"), PAL); gl.uniform2f(post.u("uR"), W, H); gl.uniform2f(post.u("uS"), k.sx, k.sy); gl.uniform1f(post.u("uOut"), k.out); gl.uniform1f(post.u("uDark"), k.dark); gl.uniform1f(post.u("uF"), k.f); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
