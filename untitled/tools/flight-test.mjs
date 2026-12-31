// Physics invariants and the actual live game path. No browser, Blender or external packages.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const require=createRequire(import.meta.url), A=require('../air.js'), F=require('../flight.js'), P=require('../person.js'), B=require('../body.js'), R=require('../ragdoll.js');
const unpack=name=>{const b=gunzipSync(readFileSync(new URL('../person/'+name+'.bin',import.meta.url)));return P.unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));}, moves=unpack('moves'), guy=P.make(moves);
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`), evolve=(w,v,pull=[0,0],env={},seconds=12,h=1/120)=>{for(let i=0;i<Math.round(seconds/h);i++)w.step(h,v,pull,1,0,()=>1,env);return v;};
near(A.CANOPY.area,22.2967296); assert.ok(A.density(1500)<A.density(0));
{
 const w=A.wing().start(0),v=[0,-4,-9.4];evolve(w,v);near(v[1],-4,.02);near(v[2],-9.4,.02);
 for(const input of [[0,1],[1,0],[1,1],[.5,.5]])for(let i=0;i<480;i++){w.step(1/120,v,input,1,0,()=>1);assert.ok(w.power<=1e-7,'lift cannot inject kinetic energy; drag must remove it');}
}
{
 const a=[0,-4,-9.4],wind=[5,0,-2],b=a.map((x,i)=>x+wind[i]);const wa=A.wing().start(0),wb=A.wing().start(0);
 evolve(wa,a,[0,.62]);evolve(wb,b,[0,.62],{wind});for(let i=0;i<3;i++)near(b[i]-a[i],wind[i],1e-8);near(wa.yaw,wb.yaw,1e-8);
 const heavy=evolve(A.wing({mass:170}).start(0),[0,-5,-12],[0,0],{},25), thin=evolve(A.wing().start(0),[0,-5,-12],[0,0],{rho:A.CANOPY.rho/2},25);
 near(heavy[1]/-4,Math.SQRT2,.03);for(let i=0;i<3;i++)near(heavy[i],thin[i],.03);
 const deep=A.wing().start(0),v=[0,-4,-9.4];evolve(deep,v,[1,1],{},20);assert.ok(deep.stall<.05&&v[1]>-5,'no invented automatic collapse');
 const front=evolve(A.wing().start(0),[0,-4,-9.4],[0,0],{risers:[1,1]},20);assert.ok(front[1]<-4&&Math.abs(front[2])>9.4,'front risers steepen and speed up flight');
 const dt1=evolve(A.wing().start(0),[0,-4,-9.4],[0,.62],{},8,1/30),dt2=evolve(A.wing().start(0),[0,-4,-9.4],[0,.62],{},8,1/120);for(let i=0;i<3;i++)near(dt1[i],dt2[i],.15);
}
{
 const p=A.payload(),length=3.5;p.angle[0]=.1;let first=null,last=.1;
 for(let i=0;i<1000;i++){p.step(1/240,[0,0,9.81]);if(last>0&&p.angle[0]<=0&&first===null)first=i/240;last=p.angle[0];}
 assert.ok(first>.6&&first<2,'suspended mass has a finite pendulum response');assert.ok(Math.abs(p.angle[0])<.03,'physical damping settles it');
 const parts=F.surfaces(guy.solve(guy.at('fall',0)),guy),d=F.diver().start(0),v=[0,0,-10];d.momentum=[1,2,3];const L=[...d.momentum];
 for(let i=0;i<120;i++)d.step(1/120,v,parts,{rho:0});for(let i=0;i<3;i++)near(d.momentum[i],L[i],1e-9);near(Math.hypot(...d.q),1,1e-9);assert.ok(Math.hypot(...d.omega)>.01,'releasing inputs cannot reset rotation');
 const normal=F.diver().start(0),fall=[0,0,-10];for(let i=0;i<1200;i++)normal.step(1/120,fall,parts);assert.ok(-fall[2]>40&&-fall[2]<75,'body-surface neutral fall stays in a plausible range, not independent validation');assert.ok(normal.surfaces.length===12,'torso, head, arms, legs and feet all contribute');
}
for(const way of ['belly','feet','dive','back']){
 const c=unpack('open_'+way),source=moves.info.openings[way];assert.match(source,/^[a-f0-9]{64}$/);assert.equal(c.info.source,source,'body and wing share one Blender export');
 const q=moves['open_'+way+':q'];assert.equal(q.size[1],53);assert.equal(q.size[0],199);assert.ok(c.info.at.every((t,i)=>!i||t>c.info.at[i-1]));near(c.info.at.at(-1),6.6,.001);
 if(process.env.UNTITLED_OPENINGS){const path=process.env.UNTITLED_OPENINGS+'/opening_'+way+'.glb';assert.ok(existsSync(path));assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),source,'local Blender export has changed: rebuild openings');}
}
{
 const m=B.make({depth:(x,y)=>x<0?-y:-10000-y,top:x=>x<0?0:-10000},R,P,moves);m.surfaceFlight=true;m.wind=null;m.luck=()=>1;m.place(-3,0,Math.PI/2,5);
 for(let i=0;i<180&&m.doing!=='sky';i++)m.step(1/60,[4.5,0],false,Math.PI/2);assert.equal(m.doing,'sky');
 for(let i=0;i<300;i++)m.step(1/60,[0,0],false,Math.PI/2);assert.ok(m.flight.surfaces.length&&m.flight.speed>20,'live body uses the segment force solver');assert.ok([...m.v,...m.flight.q,...m.flight.omega].every(Number.isFinite));
 m.ready.belly=true;assert.equal(m.canopyAt([50,300,0],0),true);assert.equal(m.chute.at,6.6);assert.ok(Math.abs(m.v[1]+4)<.1);assert.ok(m.pack==='open'&&!m.chute.bad);
 m.windSpeed=3;m.wind=[1,0];for(let i=0;i<120;i++)m.step(1/60,[0,0],false,0,[0,.62]);assert.ok(m.payload.omega.some(x=>Math.abs(x)>.001),'live suspended body has its own angular state');assert.ok(m.chute.fly.slice(0,2).every(x=>x>=0&&x<=1),'stall state never extends the toggle stroke');
}
console.log('Flight: force/work, wind invariance, loading/density, risers, time steps, payload, angular momentum, four matched exports and live transitions passed.');
