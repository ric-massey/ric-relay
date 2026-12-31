"use strict";
/* Segment aerodynamics for the living body. Z up, the character's own coordinates (not map Y up).
   Clarke & Gutman (2022), sections 3.5–3.6: sum local lift, drag and r×F; integrate momentum and quaternion.
   This reduced model is NOT their experimentally validated implementation. See FLIGHT.md for estimates and omissions. */
const Flight = (() => {
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), add=(a,b)=>a.map((x,i)=>x+b[i]), scale=(a,s)=>a.map(x=>x*s), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>scale(a,1/(Math.hypot(...a)||1));
  const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
  const turn=(q,v)=>add(v,scale(add(scale(cross(q,v),q[3]),cross(q,cross(q,v))),2)), conj=q=>[-q[0],-q[1],-q[2],q[3]];
  const inverse=(m,v)=>{ const a=cross(m[1],m[2]), b=cross(m[2],m[0]), c=cross(m[0],m[1]), det=dot(m[0],a); return Math.abs(det)>1e-8?scale(add(add(scale(a,v[0]),scale(b,v[1])),scale(c,v[2])),1/det):[0,0,0]; };
  // Dimensions in metres; areas include an estimated 0.85 exposure factor for mutual shielding, set so that belly down he falls at the 54 m/s (120 mph) skydivers do (it was 0.68, and 61). They are not fitted motion-capture data.
  const PARTS=[['spine_01','spine_03',.22,.48,.25],['neck_01','head',.035,.08,.30],...['_l','_r'].flatMap(s=>[['upperarm'+s,'lowerarm'+s,.035,.028,.20],['lowerarm'+s,'hand'+s,.028,.022,.20],['thigh'+s,'calf'+s,.065,.10,.20],['calf'+s,'foot'+s,.045,.055,.20],['foot'+s,'ball'+s,.015,.006,.16]])];
  function surfaces(s,guy){ return PARTS.map(([a,b,area,mass,edge])=>{const i=guy.id[a],j=guy.id[b], A=s.H[i],B=s.H[j];return {p:scale(add(A,B),.5),normal:turn(s.Q[i],[0,-1,0]),area:area*.85,mass,length:Math.max(.12,Math.hypot(...add(B,scale(A,-1)))),edge};}); }
  /* The paper's 1.8 belongs to its own way of measuring areas. With ours it pushed a body lying level along its own surface harder than the drag held it back, so doing nothing he skated off
     sideways and ended up falling at 33 m/s (measured 2026-12-30). Half the drag's 1.2 is where a flat thing is pushed square to itself and no more: he goes forward because he tips, as people do. */
  const LIFT=.62, CUPPED=1.05;      // cupped: tracking, legs straight and shoulders rolled forward, he makes a rough wing of himself (env.cup, 0 to 1), set so he glides as good trackers are said to: about 40 m/s down and nearly as much ahead
  function diver({mass=85,rho=1.225}={}){
    const d={q:[0,0,0,1],momentum:[0,0,0],omega:[0,0,0],force:[0,0,0],torque:[0,0,0],surfaces:[],speed:0};
    d.start=yaw=>{d.q=[0,0,-Math.sin(yaw/2),Math.cos(yaw/2)];d.momentum=[0,0,0];d.omega=[0,0,0];return d;};
    d.step=(dt,v,parts,env={})=>{
      if(!(dt>0)||!parts.length)return d; const density=env.rho??rho, wind=env.wind||[0,0,0], total=parts.reduce((s,p)=>s+p.mass,0), center=[0,1,2].map(k=>parts.reduce((s,p)=>s+p.p[k]*p.mass,0)/total);
      const local=parts.map(p=>({...p,r:add(p.p,scale(center,-1)),m:mass*p.mass/total})), I=Array.from({length:3},(_,i)=>[0,1,2].map(j=>local.reduce((s,p)=>s+p.m*((i===j?dot(p.r,p.r)+p.length*p.length/12:0)-p.r[i]*p.r[j]),0)+(i===j?.35:0)));
      const steps=Math.max(1,Math.ceil(dt*240)), h=dt/steps;
      for(let t=0;t<steps;t++){
        const omega=turn(d.q,inverse(I,turn(conj(d.q),d.momentum))); let force=[0,0,0], torque=[0,0,0]; const report=[];
        for(const p of local){
          const r=turn(d.q,p.r), n=unit(turn(d.q,p.normal)), rel=add(add(v,scale(wind,-1)),cross(omega,r)), speed=Math.hypot(...rel), direction=unit(rel), cosine=dot(n,direction), tangent=add(n,scale(direction,-cosine)), sine=Math.hypot(...tangent), q=.5*density*speed*speed*p.area;
          // Lift is orthogonal to local flow; drag is dissipative. The sin(2 alpha) law uses the paper's coefficients, with our own projected-area approximation.
          const drag=scale(direction,-q*1.2*(p.edge+(1-p.edge)*Math.abs(cosine))), lift=scale(unit(tangent),-q*(LIFT+(CUPPED-LIFT)*(env.cup||0))*2*cosine*sine), f=add(drag,lift);
          const moment=scale(cross(n,direction),q*p.length*.12*cosine); force=add(force,f); torque=add(torque,add(cross(r,f),moment)); report.push({...p,force:f});
        }
        // Clarke & Gutman eq. 14/28: aerodynamic moment damping, in the character frame. It vanishes with airspeed/density, preserving momentum in a vacuum.
        const rel=add(v,scale(wind,-1)), area=local.reduce((s,p)=>s+p.area,0), bodyOmega=turn(conj(d.q),omega), damping=scale(bodyOmega.map((x,k)=>x*[3,.5,6][k]),-.005*density*area*dot(rel,rel)*1.8288);
        torque=add(torque,turn(d.q,damping));
        // The paper also requires conscious aerodynamic input moments for advanced manoeuvres (section 7).
        // These are dimensionless, estimated control derivatives, not a direct angular-velocity command.
        if(env.control) torque=add(torque,turn(d.q,scale(env.control,.5*density*area*dot(rel,rel)*1.8288)));
        /* He flies himself. Nobody lies still on the wind: a skydiver feels himself tip and moves his arms and legs to put it right, all the time (the paper closes this loop with a controller too).
           pilot: q, the way he means to lie, or rate, how fast he means to turn about each of his own axes (null: he lets it go). It is a moment and never more than his limbs could get out of this much air
           (REACH, judged), so with no air he has next to nothing, and a spin he has thrown himself into has to be stopped, not switched off. */
        if(env.pilot){
          const P=env.pilot, REACH=[.13,.05,.12], own=turn(conj(d.q),torque), got=turn(conj(d.q),d.momentum), o=inverse(I,got); let ask;
          if(P.q){ let e=mul(conj(d.q),P.q); if(e[3]<0)e=scale(e,-1); const l=Math.hypot(e[0],e[1],e[2]), g=l>1e-6?2*Math.atan2(l,e[3])/l:2, k=P.firm??3.6; ask=[0,1,2].map(i=>k*k*e[i]*g-2*(P.damp??1)*k*(o[i]-(P.rate?P.rate[i]:0))); }
          else ask=P.rate.map((r,i)=>r===null?null:(P.firm??4)*(r-o[i]));
          const most=.5*density*area*dot(rel,rel)*1.8288; torque=add(torque,turn(d.q,[0,1,2].map(i=>{ if(ask[i]===null)return 0; const need=I[i].reduce((s,x,j)=>s+x*(ask[j]??0),0)-own[i], lim=most*REACH[i]+(P.push??4); return Math.max(-lim,Math.min(lim,need)); })));
        }
        d.momentum=add(d.momentum,scale(torque,h)); d.omega=turn(d.q,inverse(I,turn(conj(d.q),d.momentum)));
        const speed=Math.hypot(...d.omega), angle=speed*h/2, dq=[...scale(d.omega,speed>1e-9?Math.sin(angle)/speed:h/2),Math.cos(angle)]; d.q=unit(mul(dq,d.q));
        for(let k=0;k<3;k++)v[k]+=(force[k]/mass-(k===2?9.81:0))*h;
        d.force=force;d.torque=torque;d.surfaces=report;
      }
      d.speed=Math.hypot(...add(v,scale(wind,-1)));return d;
    };return d;
  }
  return {diver,surfaces,PARTS,turn,mul,conj,inverse};
})();
if(typeof module==='object')module.exports=Flight;
