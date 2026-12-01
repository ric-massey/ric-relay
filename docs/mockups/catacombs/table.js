/* The spiritists' table from your chair (Ric, 2026-12-01: "for 9. i want it to go first person mode when you sit down",
   then no looking round, click the gun to reach for it, the gun at the side of your head, a flash and blood, and better
   models). Two views: a wide one, and one for a phone held upright, where the table is a long oval so that all five fit.
   Drawn with closeups.js's second pass. The room is one picture with the chairs empty; each of the five is a layer of
   their own, cut off where the table hides them, laid on from the back, so any of them can be sitting, dead or missing.
   Your hands, the gun and the prize are layers too. Loaded after closeups.js, only to bake. */
"use strict";
const TVIEW = { L: { w: 540, h: 310, f: 1.3 }, P: { w: 250, h: 420, f: .92 } };
const TPAL = new Float32Array(PAL); ["0a0203", "1c0405", "320709", "4c0b0d", "6a1112", "8a1a18", "a82c24", "cf5a44"].forEach((h, i) => [0, 2, 4].forEach((o, k) => TPAL[(8 * 8 + i) * 3 + k] = parseInt(h.slice(o, o + 2), 16) / 255));
const TSCENE = `
bool shade=false;
vec3 seat(int i){if(uP>.5){float s=i<2?-1.:1.;return i==2?vec3(0.,0.,-2.35):vec3(s*(i==0||i==4?.86:.8),0.,i==0||i==4?-.72:-1.55);}float a=(float(i)+1.)*1.0472;return vec3(-sin(a)*1.32,0.,-.75+cos(a)*1.32);}
float table(vec3 p){vec2 c=uP>.5?vec2(p.x,(p.z+1.05)*.62):vec2(p.x,p.z+.75);float R=uP>.5?.62:.98;float d=length(c)-R;return uP>.5?d:d;}
/* a revolver, barrel along +x, grip down */
vec2 gun(vec3 q){vec2 r=vec2(9.,0.);float b=C(q,vec3(.05,.034,0),vec3(.285,.034,0),.021,.018);b=min(b,B(q,vec3(.16,.054,0),vec3(.12,.006,.007),.003));U(r,max(b,-max(length(q.yz-vec2(.034,0))-.011,.2-q.x)),10.);U(r,max(length(q.yz-vec2(.034,0))-.0105,abs(q.x-.24)-.03),14.);U(r,C(q,vec3(.06,.004,0),vec3(.2,.008,0),.011,.009),7.);
 float an=atan(q.y-.025,q.z),cy=max(length(q.yz-vec2(.025,0))-.05+.006*smoothstep(.5,1.,cos(an*6.)),abs(q.x)-.056);U(r,cy-.002,10.);
 U(r,B(q,vec3(-.075,.028,0),vec3(.03,.058,.02),.012),10.);U(r,B(q,vec3(0,.082,0),vec3(.09,.008,.014),.004),10.);float gr=smn(C(q,vec3(-.1,.01,0),vec3(-.135,-.06,0),.03,.032),C(q,vec3(-.135,-.06,0),vec3(-.185,-.14,0),.034,.041),.03);gr=max(gr,abs(q.z)-.027);U(r,gr+.0015*sin(q.y*160.)*sin(q.x*160.),12.);U(r,max(gr-.004,abs(abs(q.z)-.027)-.003)+.006*step(.018,length(q.xy-vec2(-.14,-.06))),9.);
 U(r,C(q,vec3(-.1,.075,0),vec3(-.125,.115,0),.013,.01),10.);U(r,C(q,vec3(-.125,.115,0),vec3(-.15,.112,0),.01,.008),10.);U(r,B(q,vec3(.275,.066,0),vec3(.011,.013,.005),.003),9.);U(r,length(vec2(length(q.xy-vec2(-.035,-.045))-.035,q.z))-.0065,9.);U(r,C(q,vec3(-.04,-.02,0),vec3(-.03,-.06,0),.007,.005),10.);return r;}
/* a hand lying down: fingers along +z, palm down, thumb to +x */
float hand(vec3 q,float curl){float f=E(q,vec3(0,0,.0),vec3(.043,.021,.052));for(int i=0;i<4;i++){float k=(float(i)-1.5)*.023,L=.052-.008*abs(float(i)-1.3);vec3 a=vec3(k,.007,.034),b=vec3(k*1.16,.017-.01*curl,.034+L*.6),c=vec3(k*1.22,-.006-.02*curl,.034+L*1.35);f=smn(f,C(q,a,b,.0135,.012),.008);f=smn(f,C(q,b,c,.012,.009),.006);}f=smn(f,C(q,vec3(.03,.0,-.01),vec3(.066,.004,.03),.015,.012),.012);f=smn(f,C(q,vec3(.066,.004,.03),vec3(.062,-.006,.062),.012,.009),.008);return f;}
vec3 loc(vec3 q,vec2 to){return vec3(q.x*to.y-q.z*to.x,q.y,q.x*to.x+q.z*to.y);}
vec2 chair(vec3 q){vec2 r=vec2(9.,0.);
 /* the chair: two posts, a carved top rail, spindles, a stuffed back */
 vec3 c=vec3(abs(q.x),q.y,q.z+.3);U(r,C(c,vec3(.25,-.5,.0),vec3(.27,.56,-.04),.028,.024),12.);U(r,length(c-vec3(.27,.6,-.04))-.037,12.);float tr=B(c,vec3(0,.5-.18*c.x*c.x,-.03),vec3(.26,.055,.022),.02);tr=smn(tr,E(c,vec3(0,.56,-.03),vec3(.1,.07,.026)),.05);U(r,tr+.008*sin(c.x*44.)*smoothstep(.02,.0,abs(c.y-.5)),12.);U(r,E(c,vec3(0,.17,-.0),vec3(.2,.25,.035)),4.);
 return r;}
vec2 empty(vec3 p,int i){vec3 s=seat(i);vec2 mid=uP>.5?vec2(0.,i==0||i==4?-.5:i==2?-.75:-1.2):vec2(0.,-.75);vec2 to=normalize(mid-s.xz);vec3 q=loc(p-s,to);float bd=length(q-vec3(0,.0,-.1))-.95;if(bd>.3)return vec2(bd,0.);vec2 r=chair(q); U(r,B(q,vec3(0,-.26,-.03),vec3(.27,.04,.27),.03),4.);U(r,C(vec3(abs(q.x),q.yz),vec3(.24,-.3,.2),vec3(.23,-.95,.2),.03,.022),12.);return r;}
#if MODE==5
vec2 sitter(vec3 p,int i){vec3 s=seat(i);vec2 mid=uP>.5?vec2(0.,i==0||i==4?-.5:i==2?-.75:-1.2):vec2(0.,-.75);vec2 to=normalize(mid-s.xz);vec3 q=loc(p-s,to);
 vec2 r=vec2(9.,0.);float bd=length(q-vec3(0,.1,.15))-1.1;if(bd>.35)return vec2(bd,0.);
 vec2 c0=chair(q);U(r,c0.x,c0.y);

 float d=uD,ra=uJ*(1.-d),ai=uA*(1.-d),br=.007*sin(uT*1.6+float(i)*1.7);vec3 b=q;b.y-=br;float ln=-.6*d;b.yz-=vec2(-.25,-.05);b.yz*=R(ln);b.yz+=vec2(-.25,-.05);vec3 a=vec3(abs(b.x),b.yz);bool lady=i==2||i==4;
 float cm=i==0?12.:i==1?2.:i==2?2.:i==3?6.:4.;
 float body=E(b,vec3(0,-.06,0),vec3(lady?.23:.28,.42,.19));body=smn(body,C(a,vec3(.07,.235,-.01),vec3(lady?.23:.275,.165,-.01),.1,.105),.1);if(lady){body=smn(body,E(a,vec3(.085,.06,.1),vec3(.1,.1,.11)),.09);body=smn(body,E(b,vec3(0,-.36,.02),vec3(.36,.22,.28)),.1);}
 body+=.005*sin(b.x*34.+b.y*9.+3.*sin(b.y*7.))*smoothstep(.0,.2,a.x)+.004*ns(b*18.);U(r,body,cm);
 if(!lady){/* a shirt front, a waistcoat, lapels, buttons */float fr=body-.006;vec2 v=vec2(a.x,b.y);if(b.z>.02){U(r,max(fr,v.x-.02-.19*smoothstep(-.1,.3,v.y)*.55),5.);U(r,max(fr-.006,max(v.x-.115,max(-(v.x-.0)-.0,v.y-(.02+v.x*2.)))),i==0?4.:i==1?12.:9.);U(r,max(fr-.012,abs(v.x-.075-.17*smoothstep(-.15,.3,v.y))-.026),i==3?7.:cm);for(int j=0;j<4;j++)U(r,length(vec3(b.x,b.y-.02+.085*float(j),b.z-.188+.01*float(j)))-.012,9.);}
  if(i==0)for(int j=0;j<7;j++){float k=float(j)/6.;U(r,length(vec3(b.x-.01-.13*k,b.y+.07+.09*k*(1.-k)*2.,b.z-.19+.035*k))-.009,9.);}
  float ne=E(b,vec3(0,.285,.085),vec3(.05,.036,.035));ne=min(ne,E(a,vec3(.045,.285,.085),vec3(.04,.03,.025)));U(r,ne,i==1?2.:i==3?4.:5.);U(r,max(length(b.xz-vec2(0,.01))-.085,abs(b.y-.31)-.03),5.);}
 else if(i==4){float la=length(vec2(length(b.xz-vec2(0,.0))-.14,b.y-.27))-.035+.012*sin(atan(b.x,b.z)*26.);U(r,la,5.);U(r,length(b-vec3(0,.25,.155))-.024,9.);U(r,length(b-vec3(0,.25,.172))-.014,8.);for(int j=0;j<4;j++)U(r,length(vec3(b.x,b.y-.17+.08*float(j),b.z-.2+.0*float(j)))-.011,9.);}
 /* arms. left: on the table. right: on the table, at their own temple, or held out at you */
 vec3 sl=mix(vec3(-.29,.16,0.),vec3(-.28,.1,.3),d),el=mix(vec3(-.37,-.02,.2),vec3(-.42,.04,.38),d),hl=vec3(-.17,.045,.47);
 float L=smn(C(q,sl,el,.082,.068),C(q,el,hl,.068,.047),.05);U(r,L+.004*sin(q.y*50.+q.x*31.),cm);U(r,C(q,mix(el,hl,.86),hl+normalize(hl-el)*.018,.052,.05),lady?5.:5.);vec3 hq=q-hl-vec3(.02,-.005,.075);hq.xz*=R(-.35);U(r,hand(hq,.5),1.);
 vec3 sr=mix(vec3(.29,.16,0.),vec3(.28,.1,.3),d);vec3 ey=loc(vec3(0,.5,.5)-s,to);vec3 out_=sr+normalize(ey-sr)*.5;vec3 er=mix(mix(vec3(.37,-.02,.2),vec3(.42,.04,.38),d),vec3(.46,.17,.1),ra),hr=mix(vec3(.17,.045,.47),vec3(.275,.505,.03),ra);er=mix(er,sr+normalize(ey-sr)*.26+vec3(.04,-.05,0),ai);hr=mix(hr,out_,ai);
 U(r,smn(C(q,sr,er,.082,.068),C(q,er,hr,.068,.047),.05)+.004*sin(q.y*50.+q.x*31.),cm);U(r,C(q,mix(er,hr,.86),hr+normalize(hr-er)*.018,.052,.05),5.);
 if(ra>.25||ai>.25){vec3 g=q-hr;if(ai>.25){vec3 x=normalize(ey-hr),z=normalize(cross(x,vec3(0,1,0))),y=cross(z,x);g=vec3(dot(g,x),dot(g,y),dot(g,z))-vec3(.1,.09,0);}else{g-=vec3(-.045,.1,.02);g.xy*=R(-.06);g.x=-g.x;}g/=.82;vec2 gg=gun(g);U(r,gg.x*.82,gg.y);float f=E(g,vec3(-.14,-.05,.0),vec3(.046,.06,.05));for(int j=0;j<3;j++){float k=float(j);f=smn(f,C(g,vec3(-.15-.013*k,-.045-.036*k,.045),vec3(-.095-.015*k,-.05-.036*k,.032),.021,.019),.012);f=smn(f,C(g,vec3(-.095-.015*k,-.05-.036*k,.032),vec3(-.1-.013*k,-.055-.036*k,-.03),.02,.015),.01);}f=smn(f,C(g,vec3(-.11,-.01,.035),vec3(-.05,-.025,.03),.018,.013),.012);f=smn(f,C(g,vec3(-.13,.02,-.03),vec3(-.08,.05,-.03),.02,.016),.015);U(r,f*.82,1.);}
 else{hq=q-hr-vec3(-.02,-.005,.075);hq.xz*=R(.35);hq.x=-hq.x;U(r,hand(hq,.5),1.);}
 /* the head. d puts it down on the cloth */
 vec3 h=b-vec3(0,.5-.05*d,.03+.1*d);h.yz*=R(-.55*d);h.xy*=R(.5*d*(mod(float(i),2.)<.5?1.:-1.)-.05*sin(uT*.7+float(i)*2.)-.12*ra);h.xz*=R(.25*d);vec3 k=vec3(abs(h.x),h.yz);
 float nk=C(b,vec3(0,.2,0),vec3(0,.41,.02),.066,.06);nk=smn(nk,C(a,vec3(.05,.42,.02),vec3(.02,.26,.075),.012,.012),.02);U(r,nk,1.);
 if(i==2){/* the widow: a veil to the waist with a face pressed into it, a small hat, a jet brooch */float v=E(h,vec3(0,.02,.0),vec3(.175,.23,.185));v=smn(v,C(h,vec3(0,-.1,-.02),vec3(0,-.46,-.03),.17,.32),.14);float fo=atan(h.x,h.z+.02);v+=(.012*sin(fo*17.+2.*sin(h.y*8.))+.006*sin(fo*41.))*smoothstep(.12,-.15,h.y-.0);v=smn(v,C(h,vec3(0,.06,.16),vec3(0,-.03,.2),.014,.026),.03);v=smx(v,-E(k,vec3(.062,.04,.19),vec3(.042,.034,.06)),.035);v=smx(v,-E(h,vec3(0,-.11-.012*ra,.19),vec3(.05,.016+.014*ra,.05)),.03);U(r,v+.0025*sin(h.x*150.)*sin(h.y*150.),10.);float ht=E(h,vec3(0,.225,-.04),vec3(.13,.06,.13));U(r,ht,2.);U(r,max(length(h.xz-vec2(0,-.04))-.19-.012*sin(atan(h.x,h.z)*9.),abs(h.y-.19)-.012),2.);for(int j=0;j<3;j++)U(r,E(h,vec3(.08+.03*float(j),.24-.01*float(j),.05-.05*float(j)),vec3(.036,.03,.04)),8.);U(r,length(b-vec3(0,.2,.24))-.024,7.);}
 else{float thin=i==1||i==3?.012:0.;float m=E(h,vec3(0,.06,-.025),vec3(.15,.175,.178));m=smn(m,E(h,vec3(0,-.1,.035),vec3(lady?.095:.112,.12,.12)),.08);m=smn(m,E(h,vec3(0,-.175,.1),vec3(.045,.032,.04)),.05);m=smn(m,E(k,vec3(.088,-.015,.105),vec3(.05,.03,.05)),.05);
  m=smn(m,C(h,vec3(0,.065,.145),vec3(0,-.03,.2),.012,.023),.03);m=smn(m,E(k,vec3(.02,-.035,.172),vec3(.016,.013,.018)),.015);m=smn(m,C(k,vec3(.02,.078,.158),vec3(.105,.076,.122),.018,.013),.028);m=smx(m,-E(k,vec3(.058,.035,.175),vec3(.043,.03,.05)),.02);m=smx(m,-E(k,vec3(.1,-.085,.1),vec3(.034,.06,.05)),.05);
  m=smn(m,E(h,vec3(0,-.088,.158),vec3(.044,.012,.016)),.014);m=smn(m,E(h,vec3(0,-.118-.012*ra,.15),vec3(.036,.012,.017)),.014);m=smx(m,-E(h,vec3(0,-.103-.006*ra,.17),vec3(.04,.004+.01*ra,.04)),.006);m=smx(m,-E(k,vec3(.011,-.05,.2),vec3(.006,.005,.012)),.004);
  m=smn(m,E(k,vec3(.153,.01,-.005),vec3(.018,.042,.028)),.015);m+=.0045*sin(h.y*105.+2.*k.x*20.)*smoothstep(.1,.17,h.y)*smoothstep(.1,.04,k.x)+.004*sin(k.x*95.+h.y*55.)*smoothstep(.07,.1,k.x)*smoothstep(.09,.04,abs(h.y+.0))+.003*ns(h*40.);U(r,m,1.);
  vec3 e=k-vec3(.058,.034,.128);U(r,length(e)-.03,i==4?14.:5.);if(i!=4){float gz=h.x>0.?1.:-1.;U(r,length(h-vec3(.058*gz,.033,.1565))-.0075,14.);U(r,max(length(e)-.0325,e.y*-1.+.012+.004*sin(float(i)*3.)-.006*ra),1.);U(r,max(length(e)-.032,e.y+.017),1.);}
  float an=atan(h.x,h.z);
  if(i==0){float hr_=E(h,vec3(0,.115,-.055),vec3(.163,.145,.168));hr_=max(hr_,-(E(h,vec3(0,.03,.2),vec3(.13,.125,.12))));U(r,hr_+.006*sin(an*38.+h.y*22.),2.);for(int j=0;j<3;j++){float f=float(j);U(r,C(k,vec3(.012+.01*f,-.068-.004*f,.185),vec3(.085+.016*f,-.088+.004*f,.15-.006*f),.013,.006),2.);}U(r,C(k,vec3(.02,.088,.172),vec3(.1,.094,.132),.011,.006),2.);}
  if(i==1){U(r,max(E(h,vec3(0,.075,-.09),vec3(.168,.13,.14)),h.z-.02)+.005*sin(an*44.),10.);float bd_=E(h,vec3(0,-.19,.075),vec3(.09,.12,.07));bd_=smn(bd_,C(k,vec3(.135,-.03,.03),vec3(.07,-.15,.1),.034,.04),.05);bd_=max(bd_,-E(h,vec3(0,-.1,.18),vec3(.048,.022,.06)));U(r,bd_+.007*sin(h.x*90.+6.*sin(h.y*14.)),10.);U(r,length(vec2(length(k.xy-vec2(.06,.03))-.04,h.z-.178))-.005,9.);U(r,C(h,vec3(-.02,.035,.19),vec3(.02,.035,.19),.005,.005),9.);U(r,C(k,vec3(.1,.035,.172),vec3(.155,.03,.0),.005,.005),9.);U(r,C(k,vec3(.02,.09,.172),vec3(.1,.085,.132),.013,.008),10.);}
  if(i==3){float cy=length(h.xz-vec2(0,-.025));U(r,max(cy-.152-.02*smoothstep(.2,.5,h.y),abs(h.y-.34)-.165)-.004,7.);U(r,max(cy-.157,abs(h.y-.215)-.026)-.003,8.);U(r,max(cy-.245,abs(h.y-.175-.28*h.x*h.x)-.009)-.004,7.);U(r,max(E(h,vec3(0,.06,-.06),vec3(.163,.14,.15)),h.y-.17)+.005*sin(an*44.)+step(.06,h.z)*.1,10.);U(r,C(k,vec3(.145,.06,.03),vec3(.125,-.11,.08),.022,.034)+.006*sin(h.y*80.+h.x*30.),10.);U(r,C(k,vec3(.02,.09,.172),vec3(.1,.085,.132),.012,.007),10.);U(r,length(vec2(length(h.xy-vec2(.06,.032))-.041,h.z-.176))-.005,9.);U(r,C(h,vec3(.1,.02,.17),vec3(.13,-.2,.12),.003,.003),9.);}
  if(i==4){float hh=E(h,vec3(0,.11,-.06),vec3(.17,.16,.172));hh=max(hh,-E(h,vec3(0,.02,.2),vec3(.125,.15,.12)));hh+=.007*sin(an*30.+h.y*30.);U(r,hh,12.);U(r,E(h,vec3(0,.23,-.1),vec3(.1,.085,.1))+.008*sin(length(h-vec3(0,.23,-.1))*90.+an*6.),12.);for(int j=0;j<5;j++){float f=float(j);U(r,length(vec2(length(vec2(k.x-.158+.01*f,h.z-.02))-.016,0.))*0.+E(k,vec3(.158-.005*f,.07-.047*f,.025+.004*sin(f*3.)),vec3(.026,.03,.028)),12.);}U(r,length(k-vec3(.152,-.055,.01))-.014,9.);U(r,max(length(vec2(length(h.xz-vec2(0,-.05))-.17,h.y-.17+.3*h.z))-.011,-.02-h.z),9.);U(r,E(h,vec3(0,-.103,.163),vec3(.034,.014,.012)),8.);for(int j=0;j<2;j++)U(r,C(k,vec3(.05+.015*float(j),.0,.16),vec3(.052+.02*float(j),-.07-.04*float(j),.14),.006,.003),14.);}
 }
 /* blood: out of the far side of the head, then down it, then over the cloth */
 if(uB>.0){vec3 w=vec3(-.14,.07,.0);float bl=E(h,w,vec3(.035,.05,.06)*min(1.,uB*1.6));for(int j=0;j<4;j++){float f=float(j);bl=min(bl,C(h,w+vec3(.0,.02-.02*f,.02*f-.02),vec3(-.12+.012*f,-.1-.07*min(1.,uB)-.02*f,.06+.04*f),.012,.007));}U(r,bl,8.);
  if(uB<.95){for(int j=0;j<16;j++){float f=float(j),g=fract(sin(f*12.9)*43.7),v=fract(sin(f*78.2)*43.7),u=uB*1.15;vec3 o=vec3(-.16-(.25+.75*g)*u,.56+(v-.35)*.6*u-.45*u*u*(.4+.6*g),.05+(fract(g*7.)-.5)*.5*u);U(r,E(q,o,vec3(.032,.02,.02)*(.5+.8*v)),8.);}}
  if(uB>.3){float gr=smoothstep(.3,1.,uB);vec2 pc=vec2(-.04+.02*float(i-2),.5);float pa=atan(q.z-pc.y,q.x-pc.x),pd=length((q.xz-pc)*vec2(1.,1.25));float pl=pd-gr*(.2+.03*sin(pa*5.+float(i))+.02*sin(pa*11.));U(r,max(pl,abs(q.y-.01)-.008),8.);for(int j=0;j<9;j++){float f=float(j)*2.4+float(i);vec2 o=pc+vec2(-abs(cos(f))*(.2+.09*fract(f)),sin(f)*.2)*gr;U(r,E(q,vec3(o.x,.01,o.y),vec3(.02+.014*fract(f*3.),.007,.016)),8.);}}}
 if(uF>.5){vec3 m=ai>.5?hr+normalize(ey-hr)*.36:hr+vec3(-.16,.105,.03)*.8+vec3(.0);for(int j=0;j<7;j++){float f=float(j)*.9;U(r,C(q,m,m+vec3(cos(f)*.13,sin(f)*.13,.03),.026,.004),11.);}U(r,length(q-m)-.05,11.);}
 return r;}
#endif
#if MODE==3
/* your own: the right hand goes to the gun and then, with it, to the side of your head */
vec2 mine(vec3 p){vec2 r=vec2(9.,0.);float j=uJ;bool has=uG>.5;bool po=uP>.5;
 for(int s=0;s<2;s++){float e=s==0?-1.:1.;vec3 w=vec3(e*(po?.2:.27),.055,-.02),x=vec3(e*.52,-.02,.5);vec3 gp=po?vec3(.07,.085,-.2):vec3(.14,.085,-.27);
  if(s==1){if(!has)w=mix(w,gp,j);else{vec3 side=po?vec3(.25,.57,.36):vec3(.4,.5,.36);w=j<.5?mix(gp,po?vec3(.2,.32,.02):vec3(.32,.34,.02),j*2.):mix(po?vec3(.2,.32,.02):vec3(.32,.34,.02),side,j*2.-1.);x=mix(x,vec3(po?.5:.62,.1,.55),j);}}
  vec3 ax=normalize(x-w);float sl=C(p,x,w,.1,.056);U(r,sl+.005*sin(length(p-x)*70.+p.y*30.)+.004*ns(p*30.),13.);U(r,C(p,w+ax*.005,w+ax*.035,.064,.066)+.004*sin(length(p-w)*190.),2.);U(r,C(p,w,w-ax*.025,.04,.036),1.);
  if(s==0||!has){vec3 h=p-w-vec3(-e*.018,.0,-.07);h.z=-h.z;h.x*=-e;h.xz*=R(.18);h/=1.12;U(r,hand(h,s==1?mix(.15,-.2,j):.15)*1.12,1.);}
  else{float tw=smoothstep(.45,1.,j);vec3 h=p-w-vec3(-.015,.03,-.03);/* barrel forward, swung round to the left and in at the temple */h.xz*=R(mix(po?-1.1:-1.0,.3,tw));h.x=-h.x;h.xy*=R(mix(.1,-.05,tw));h-=vec3(.13,.075,0);vec2 gg=gun(h);U(r,gg.x,gg.y);float f=E(h,vec3(-.145,-.05,.0),vec3(.046,.062,.05));for(int i=0;i<3;i++){float k=float(i);vec3 A=vec3(-.16-.013*k,-.04-.036*k,-.045),M=vec3(-.1-.015*k,-.046-.036*k,-.04),N=vec3(-.1-.013*k,-.05-.036*k,.032);f=smn(f,C(h,A,M,.021,.02),.012);f=smn(f,C(h,M,N,.02,.015),.01);U(r,E(h,N+vec3(-.006,0,.012),vec3(.009,.008,.006)),5.);}f=smn(f,C(h,vec3(-.12,-.005,-.038),vec3(-.05,-.02,-.036),.019,.015),.012);f=smn(f,C(h,vec3(-.05,-.02,-.036),vec3(-.032,-.035,.012),.014,.011),.01);f=smn(f,C(h,vec3(-.14,.02,.02),vec3(-.08,.045,.034),.022,.016),.015);U(r,f,1.);}}
 return r;}
#endif
#if MODE==4
vec2 prize(vec3 p){vec2 r=vec2(9.,0.);vec3 q=p-vec3(uP>.5?-.1:-.17,.03,-.4);q.xz*=R(.35);float b=B(q,vec3(0),vec3(.021,.017,.16),.005);b=min(b,B(q,vec3(0,.002,-.06),vec3(.095,.017,.021),.005));U(r,b+.002*sin(q.z*90.+q.x*20.),12.);float fi=C(q,vec3(0,.022,-.105),vec3(0,.022,.06),.011,.009);fi=min(fi,C(vec3(abs(q.x),q.yz),vec3(.0,.024,-.07),vec3(.07,.03,-.085),.008,.006));fi=min(fi,E(q,vec3(0,.03,-.115),vec3(.015,.014,.018)));U(r,fi,10.);q=p-vec3(uP>.5?.12:.2,.015,-.4);vec3 k=vec3(abs(q.x),q.yz);U(r,smn(E(q,vec3(0,.075,0),vec3(.05,.085,.042)),E(q,vec3(0,.2,.0),vec3(.046,.055,.046)),.02)+.002*sin(q.y*120.),3.);U(r,length(k-vec3(.018,.21,.038))-.012,14.);U(r,E(q,vec3(0,.172,.043),vec3(.018,.007,.01)),14.);U(r,C(k,vec3(.05,.13,.01),vec3(.012,.075,.05),.014,.012),12.);U(r,E(q,vec3(0,.08,.05),vec3(.015,.018,.01)),8.);for(int i=0;i<4;i++)U(r,length(vec2(length(q.xz)-.047,q.y-.03-.012*float(i)))-.005,4.);return r;}
#endif
#if MODE==0
vec2 room(vec3 p){vec2 r=vec2(9.,0.);float d=table(p),a=atan(p.x,p.z+(uP>.5?1.05:.75));
 /* the cloth, its hem and fringe */U(r,max(d,abs(p.y+.02)-.02)-.006+.0004*ns(p*70.),4.);float fo=.02*sin(a*21.)+.008*sin(a*47.);U(r,max(abs(d-.0-fo)-.008,abs(p.y+.17)-.17)*.8,4.);U(r,max(abs(d-fo)-.012,abs(p.y+.35+.012*sin(a*160.))-.03)*.7,9.);U(r,max(abs(d+.05)-.006,abs(p.y-.005)-.004),9.);
 vec3 cp=uP>.5?vec3(-.17,0.,-.85):vec3(-.24,0.,-.85);vec3 q=p-cp;if(!shade){/* a brass candlestick with a candle run down it */U(r,max(length(q.xz)-.085,abs(q.y-.01)-.01)-.004,9.);U(r,length(vec2(length(q.xz)-.07,q.y-.02))-.012,9.);U(r,C(q,vec3(0,.02,0),vec3(0,.12,0),.022,.016),9.);U(r,length(vec2(length(q.xz)-.018,q.y-.06))-.014,9.);U(r,max(length(q.xz)-.05,abs(q.y-.125)-.006)-.003,9.);U(r,C(q,vec3(0,.13,0),vec3(0,.27,0),.03,.026)+.003*sin(atan(q.x,q.z)*5.+q.y*20.),3.);for(int i=0;i<6;i++){float k=float(i)*1.05;U(r,C(q,vec3(cos(k)*.024,.265-.02*float(i-3)*.3,sin(k)*.024),vec3(cos(k)*.031,.2-.015*float(i),sin(k)*.031),.008,.011),3.);}U(r,E(q,vec3(.004*sin(uT*9.),.325,0),vec3(.014,.042+.005*sin(uT*13.),.014)),11.);}
 /* what is left on the table: two glasses, a planchette, cards, a stain */
 for(int i=0;i<2;i++){vec3 g=p-(i==0?vec3(uP>.5?.2:.36,0.,-1.05):vec3(uP>.5?-.24:-.5,0.,uP>.5?-1.4:-.62));U(r,max(length(g.xz)-.045,abs(g.y-.006)-.005),10.);U(r,C(g,vec3(0,.01,0),vec3(0,.08,0),.007,.007),10.);float bo=E(g,vec3(0,.13,0),vec3(.046,.06,.046));U(r,max(bo,g.y-.165),g.y<.135?8.:10.);}
 q=p-vec3(uP>.5?.22:.5,.015,uP>.5?-.62:-.55);q.xz*=R(.6);U(r,max(max(abs(q.x)-.075+q.z*.35,abs(q.z)-.1),abs(q.y)-.008)-.006,12.);U(r,max(length(q.xz-vec2(0,.03))-.018,abs(q.y-.014)-.004),9.);
 for(int i=0;i<4;i++){float k=float(i);q=p-vec3((uP>.5?-.05:-.1)+.05*k,.006+.002*k,(uP>.5?-1.25:-1.15)+.02*sin(k*3.));q.xz*=R(.5-.4*k);U(r,B(q,vec3(0),vec3(.033,.0025,.048),.002),5.);U(r,B(q,vec3(0,.002,0),vec3(.01,.0025,.014),.002),i==1||i==3?14.:8.);}
 for(int i=0;i<5;i++){vec2 s=empty(p,i);U(r,s.x,s.y);}
 /* the wall, with skulls set in a niche all the way round */
 float Rw=uP>.5?2.2:3.1;vec2 wc=uP>.5?vec2(p.x,(p.z+1.05)*.75):vec2(p.x,p.z+.75);float wa=atan(wc.x,wc.y)*(uP>.5?7.:9.);float w=Rw-length(wc);float row=floor(p.y*2.6);vec2 br=abs(vec2(fract(wa*.5+.5*mod(row,2.))-.5,fract(p.y*2.6)-.5));w+=-.02*ns(p*6.)+.035*smoothstep(.43,.5,max(br.x,br.y));U(r,w*.7,12.);
 float n=uP>.5?26.:38.,si=6.28318/n,ai=floor(atan(wc.x,wc.y)/si+.5)*si;vec2 sd=vec2(sin(ai),cos(ai))*(Rw-.05);vec3 sk=vec3(uP>.5?vec2(sd.x,sd.y/.75-1.05):vec2(sd.x,sd.y-.75),0.).xzy;sk.y=.86;vec3 v=p-sk;vec2 dr=normalize(vec2(-sin(ai),-cos(ai)));v=vec3(v.x*dr.y-v.z*dr.x,v.y,v.x*dr.x+v.z*dr.y);float sw=E(v,vec3(0,.02,0),vec3(.13,.14,.14));sw=smn(sw,E(v,vec3(0,-.1,.04),vec3(.08,.06,.09)),.04);vec3 va=vec3(abs(v.x),v.yz);sw=smx(sw,-E(va,vec3(.05,.0,.13),vec3(.036,.034,.06)),.015);sw=smx(sw,-E(v,vec3(0,-.055,.14),vec3(.015,.024,.04)),.01);U(r,sw*.8,3.);
 U(r,p.y+.95,12.);return r;}
#endif
vec2 wld(vec3 p){
#if MODE==0
return room(p);
#elif MODE==5
vec2 r=vec2(max(table(p),abs(p.y+.2)-.2)-.006,15.);vec2 s=sitter(p,SEATI);U(r,s.x,s.y);return r;
#elif MODE==1
vec2 r=vec2(9.,0.);vec3 q=p-(uP>.5?vec3(.03,.045,-.3):vec3(.06,.045,-.42));q.xz*=R(uG);vec3 g=vec3(q.x,q.z,-q.y)/1.05;vec2 s=gun(g);U(r,s.x,s.y);return r;
#elif MODE==3
return mine(p);
#else
return prize(p);
#endif
}`;
const TFS = (mode, seat, up) => `#version 300 es
#define MODE ${mode}
#define SEATI ${seat}
#define uP ${up ? "1." : "0."}
#define uM float(MODE)
precision highp float;out vec4 o;uniform vec2 uR;uniform float uT,uG,uJ,uD,uA,uB,uF,uV;uniform int uN;
${LIB.replace(/\/\* four fingers[\s\S]*$/, "").replace(/float arm[^\n]*\n/, "")}
${TSCENE}
void main(){vec2 u=(gl_FragCoord.xy*2.-uR)/uR.y;float yaw=u.x/uV;float pt=uP>.5?-.3:-.36;vec3 rd=normalize(vec3(sin(yaw),u.y/uV+pt,-cos(yaw))),ro=vec3(0,.58,.56);float t=.05;vec2 h=vec2(9.,0.);for(int i=0;i<130+uN;i++){h=wld(ro+rd*t);if(h.x<.001||t>7.)break;t+=h.x*.78;}
 if(t>7.||h.y==15.){o=vec4(0,0,1,1);return;}
 vec3 p=ro+rd*t;vec3 n=vec3(0);for(int i=0;i<4+uN;i++){vec3 e=.5773*(2.*vec3(float(((i+3)>>1)&1),float((i>>1)&1),float(i&1))-1.);n+=e*wld(p+e*.0015).x;}n=normalize(n);
 vec3 lp=uP>.5?vec3(-.17,.4,-.85):vec3(-.24,.4,-.85),l=lp-p;float D=length(l);l/=D;float dif=max(dot(n,l),0.),sh=1.,st=.03;shade=true;if(uM<.5||uM>4.5)for(int i=0;i<34+uN;i++){if(st>D-.05)break;float d=wld(p+n*.008+l*st).x;sh=min(sh,24.*d/st);st+=clamp(d*.8,.012,.1);if(sh<.02)break;}sh=clamp(sh,0.,1.);
 float ao=0.;for(int i=1;i<5+uN;i++){float s=float(i)*.03;ao+=(s-wld(p+n*s).x)/(s*float(i));}shade=false;ao=clamp(1.-ao*.5,0.,1.);
 float v=(.05+1.3*dif*sh/(1.+.85*D*D)+.05*max(n.y,0.))*ao;v+=.1*pow(max(1.+dot(n,rd),0.),2.)*max(dot(n,l)+.3,0.);if(uM>.5&&uM<4.5)v+=.18*max(dot(n,-rd),0.)+.1*max(n.y,0.);if(uM>2.5&&uM<3.5)v=v*1.25+.06;float sp=pow(max(dot(reflect(rd,n),l),0.),h.y==10.||h.y==7.||h.y==9.?18.:30.);v+=sp*sh*(h.y==10.||h.y==7.||h.y==9.?.5:h.y==5.?.35:h.y==8.?.5:.06);
 if(h.y==11.)v=.35+.6*max(dot(n,-rd),0.);if(p.y>-.9&&(uP>.5?p.z<-2.6||abs(p.x)>1.5:length(p.xz-vec2(0,-.75))>2.5))v*=.62;if(h.y==4.)v*=.72;if(h.y==5.)v*=.72;if(h.y==2.)v*=.8;if(h.y==3.&&p.y>.6)v*=1.5;
 o=vec4((h.y+.01)/16.,clamp(v,0.,.999),clamp(t/7.,0.,1.),1.);}`;
let tprogs = {}, tpost = null;
function drawTable(view, k) {
  const { w: TW, h: TH, f } = TVIEW[view], cv = gl.canvas; if (size !== TW + "," + TH) { cv.width = TW; cv.height = TH; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); size = TW + "," + TH; }
  const key = [k.m || 0, k.w || 0, view].join(), tprog = tprogs[key] || (tprogs[key] = prog(VS, TFS(k.m || 0, k.w || 0, view === "P"))); tpost = tpost || prog(VS, FS2.replace("if(m==0){o=vec4(0,0,0,1);return;}", "if(m==0){o=vec4(0);return;}"));
  gl.viewport(0, 0, TW, TH); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.useProgram(tprog.p); gl.bindTexture(gl.TEXTURE_2D, picT);
  gl.uniform2f(tprog.u("uR"), TW, TH); for (const [a, b] of [["uT", k.t], ["uG", k.g], ["uJ", k.j], ["uD", k.d], ["uA", k.a], ["uB", k.b], ["uF", k.f], ["uV", f]]) gl.uniform1f(tprog.u(a), b || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(tpost.p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1i(tpost.u("uA"), 0); gl.uniform1i(tpost.u("uPic"), 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform3fv(tpost.u("uP"), TPAL); gl.uniform2f(tpost.u("uR"), TW, TH); gl.uniform2f(tpost.u("uS"), 0, 0); gl.uniform1f(tpost.u("uOut"), 0); gl.uniform1f(tpost.u("uDark"), 1); gl.uniform1f(tpost.u("uF"), 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
/* every frame, by name. m 0 the room, 1 the gun on the cloth, 3 your hands (g: the gun in the right one), 4 the prize, 5 one of them */
const TFRAMES = [["room", { e: 1 }]];
for (let w = 0; w < 5; w++) { const add = (n, k) => TFRAMES.push(["s" + w + n, { m: 5, w, ...k }]);
  for (let i = 0; i < 4; i++) add("idle" + i, { t: i * Math.PI / 2 / 1.6 });
  for (let i = 1; i <= 3; i++) add("up" + i, { t: i, j: i / 3 });
  add("flash", { t: 3, j: 1, f: 1 }); add("hit1", { t: 1, d: .3, b: .2 }); add("hit2", { t: 1, d: .7, b: .5 }); add("hit3", { t: 1, d: 1, b: .8 }); add("dead", { t: 1, d: 1, b: 1 });
  add("aim1", { t: 1, a: .55 }); add("aim2", { t: 1, a: 1 }); add("shoot", { t: 1, a: 1, f: 1 }); }
for (let i = 0; i < 16; i++) TFRAMES.push(["gun" + i, { m: 1, g: i / 16 * 6.2832 }]);
for (let i = 0; i < 4; i++) TFRAMES.push(["reach" + i, { m: 3, j: i / 3 }]);
for (let i = 0; i < 7; i++) TFRAMES.push(["mine" + i, { m: 3, g: 1, j: i / 6 }]);
TFRAMES.push(["prize", { m: 4 }]);
