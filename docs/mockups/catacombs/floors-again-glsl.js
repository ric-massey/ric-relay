/* The six floors as they were until 2026-12-23, for floors-again.html: the GLSL view2d.js had, put back in its shader for
   the left-hand view. Ric asked if they looked AI-made (2026-12-20); the fault in all six was the same: things spread evenly,
   when on a real floor each is where it is for a reason. The new ones are in the game, in view2d.js (Ric, 2026-12-23: "push the
   floor changes they are great"). `before` stops with an error if that code has moved. */
"use strict";
/* the bunkers: cracks and rust by a noise, anywhere */
const BUNKERS = `      if(min(j.x,j.y)<.012)col*=.55; if(ns(w*.6+3.)>.68)col*=.86;
      { vec3 s=stones(w*.62+.55*ns(w*1.3)+.12*ns(w*6.)); if(s.y-s.x<.016&&ns(w*.5+80.)>.50)col*=.42; /* cracks, here and there */
        vec3 t=stones(w*2.2+.5*ns(w*3.)); if(ns(w*.5+80.)>.74&&ns(w*1.6+6.)>.52){ col*=t.z>.5?.78:.92; if(t.y-t.x<.07)col*=.5; } /* broken up */
        float ru=smoothstep(.62,.80,ns(w*.8+44.)*.75+ns(w*3.7)*.25+.12*side); col=mix(col,vec3(.30,.175,.09)*(.75+.5*n),.62*ru); /* rust */ }
      if(bh<.16){ vec2 q=(j-vec2(.5))*3.2; float r2=max(abs(q.x),abs(q.y)), ha=smoothstep(.95,.12,length(q)+.25*ns(w*3.)); col=mix(col,vec3(.16,.13,.10),.55*ha); /* a drain, and what has run to it */
        if(r2<.23)col=r2>.19?vec3(.20,.19,.18):fract(q.x*15.)<.42?vec3(.23,.21,.19):vec3(.02); }
`;
/* floor 4: bones and drag marks sown evenly, and rings round a room */
const WORKINGS = `      col=ramp(vec3(.40,.37,.32),vec3(.47,.44,.38),vec3(.53,.50,.44),vec3(.58,.55,.49),n*.5+grain*.4);
      col=mix(col,vec3(.36,.325,.27)*(.85+.3*n),.75*smoothstep(.50,.66,ns(w*.55+21.)*.8+ns(w*2.6)*.2)); /* darker earth where it has been walked thin */
      { /* crumbs of bone, thickest along the walls */
        vec2 u=floor(w*6.); float a=h1(u)*3.14159; vec2 c=fract(w*6.)-.5; c=vec2(c.x*cos(a)+c.y*sin(a),c.y*cos(a)-c.x*sin(a)); if(h1(u+3.)<.025+.16*side&&abs(c.x)<.30&&abs(c.y)<.10)col=mix(vec3(.60,.54,.41),vec3(.74,.68,.54),h1(u+6.)); else if(h1(u+3.)<.025+.16*side&&abs(c.x)<.36&&abs(c.y)<.17)col*=.7; }
      { vec2 o=w*1.25+.3*ns(w*.9), u=floor(o), c=rot(fract(o)-.5,h1(u+31.)*6.2832); if(h1(u+7.)<.20){ /* long bones, trodden flat into it */
          float len=.20+.14*h1(u+9.), m=min(max(abs(c.x)-len,abs(c.y)-.022),min(length(vec2(abs(c.x)-len,abs(c.y)-.028))-.042,9.)); float shown=ns(w*3.+u);
          if(m<0.&&shown>.28)col=mix(col,vec3(.70,.64,.50)*(.86+.2*grain),.72); else if(m<.028&&shown>.28)col*=.80; } }
      for(int i=0;i<2;i++){ vec2 o=w/5.5+float(i)*vec2(.5,.37), u=floor(o)+float(i)*40.; if(h1(u+3.)>.55)continue; vec2 c=rot((fract(o)-.5)*5.5,h1(u+5.)*6.2832); c.y+=.35*sin(c.x*.9+h1(u)*6.);
        c.y+=.10*(ns(w*2.1+9.)-.5); float t=abs(abs(c.y)-.08-.07*ns(w*1.2+u))-.034*ns(w*5.); float tw=ns(w*3.3+u)*.6+ns(w*9.)*.4, fd=1.9-abs(c.x)+.8*(ns(w*2.6+u)-.5); if(fd>0.&&tw>.36){ if(t<.012*(tw-.4))col*=.70; else if(t<.03)col*=1.08; } if(fd>.2&&abs(c.y)<.12+.05*tw)col=mix(col,vec3(.43,.385,.315)*(.85+.3*n),.42); }
      float best=1.; vec3 rm=vec3(0.);
      for(int i=0;i<4;i++){ if(RM[i].z<=0.)continue; float q=length(w-RM[i].xy)/RM[i].z; if(q<best){best=q;rm=RM[i];} }
      if(rm.z>0.){ float q=length(w-rm.xy), worn=ns(w*1.3+4.)*.7+ns(w*4.)*.3;
        if(q<.16)col*=.6; else if(q<rm.z*.92&&fract(q*1.45)<.10&&worn>.30)col*=.74; else if(q<rm.z*.92&&fract(q*1.45)<.16&&worn>.30)col*=1.09; }
`;
/* floor 2's bare rock, in bands */
const CANYONS = `        float bd=fract(sl*5.+ns(w*2.2)*.35); col=ramp(vec3(.235,.22,.19),vec3(.30,.28,.245),vec3(.36,.335,.29),vec3(.42,.39,.34),n*.45+grain*.2+.35*bd); float lb=smoothstep(.40,.60,ns(w*1.4+60.)); if(bd<.10)col*=mix(1.,.58,lb); else if(bd<.17)col*=1.+.10*lb;
        vec3 c=stones(w*4.6+9.); float hollow=smoothstep(.50,.72,ns(w*.75+33.)); if(sl<=.64&&c.z<hollow*.95){ if(c.x<.36)col=mix(vec3(.30,.275,.235),vec3(.50,.465,.40),c.z)*(1.18-c.x*1.1); else if(c.x<.46)col*=.5; }
`;
/* the quarry's slabs */
const PAVING = `vec3 s=stones(w*vec2(1.25,1.55)+ns(w*2.)*.25); float gap=s.y-s.x, jw=mix(.30,.085,sm);
        if(s.z<sm*1.25&&gap>jw){ col=ramp(vec3(.30,.275,.235),vec3(.36,.33,.285),vec3(.41,.38,.325),vec3(.455,.42,.36),s.z*.4+n*.35+grain*.15); if(gap<jw+.045)col*=1.10; }
        else if(s.z<sm*1.25&&gap>jw-.05)col*=.70;
`;
/* every puddle with the same brown rim */
const PUDDLES = `else if(wet>.545&&d>.12&&floorK<2.5&&zn.y<.5){
      float fr=wet+.030*(ns(w*4.3)-.5)+.016*(ns(w*12.)-.5), conc=step(1.5,zn.w)+step(1.5,floorK);
      col*=1.-.30*smoothstep(.545,.625,fr); /* damp */
      if(conc<.5&&fr>.61){ vec3 cr=stones(w*5.2+.4*ns(w*4.)); float dry=1.-smoothstep(.635,.665,fr); vec3 md=mud*mix(1.0,1.75,dry)*(.9+.2*cr.z*dry); if(dry>.35&&cr.y-cr.x<.085)md*=.50; else if(dry>.35&&cr.y-cr.x<.15)md*=1.13; col=mix(col,md,smoothstep(.61,.622,fr)); spec=(1.-dry)*step(.80,ns(w*9.))*.10*exp(-L0*.6); }
      if(fr>.70){ float dp=floor((smoothstep(.70,.815,fr)+.16*(grain-.5))*4.+.5)/4.; float bg=dot(col,vec3(.3,.55,.15)); col=mix(mix(vec3(bg),col,.55)*vec3(.50,.55,.53),vec3(.030,.036,.036),dp);
        float rip=ns(w*vec2(2.6,6.5)+vec2(time*.10,time*.22)); float cs=smoothstep(.60,.62,rip)-smoothstep(.635,.66,rip); spec=(cs*.34+.05*b+step(fr,.7055)*.16)*exp(-L0*.35); } }
`;
function before(src) {
  const cut = (from, to, put) => {
    const i = src.indexOf(from), j = src.indexOf(to, i + 1);
    if (i < 0 || j < 0) throw new Error("floors-again-glsl.js: view2d.js's floor is not where it was: " + from);
    src = src.slice(0, i) + put + src.slice(j);
  };
  cut("      float lo=min(j.x,j.y); if(lo<.010", "      if(d>.17&&d<.25){ float wear", BUNKERS);
  cut("      col=ramp(vec3(.41,.378,.325)", "      col*=1.+.16*smoothstep(.45,.1,d+.2*ns(w*2.)); /* drifted", WORKINGS);
  cut("        vec2 c,nb, rw=rot(w,pa+.35)", "        lump=.05+.1*side;", CANYONS);
  cut("vec2 c,nb, wq=w+(vec2(", "#ifndef FIRST\n        if(pc>2.5&&pc<3.5){", PAVING);
  cut("else if(wet>.53&&d>.12", "#endif\n    /* the foot of the wall is", PUDDLES);
  return src;
}
