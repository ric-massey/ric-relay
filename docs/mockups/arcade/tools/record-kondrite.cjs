const {chromium}=require('playwright'),fs=require('fs');const [,,seed,t0,out,N=360,every=1]=process.argv;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:760},deviceScaleFactor:2.25});p.on('pageerror',e=>console.log(e.message));
await p.addInitScript(()=>{const r=window.requestAnimationFrame.bind(window);let go=true;window.requestAnimationFrame=f=>go?r(f):0;window.__stop=()=>go=false;});
await p.goto('http://127.0.0.1:8912/kondrite/index.html');await p.waitForTimeout(2500);await p.evaluate(()=>__stop());await p.waitForTimeout(150);fs.mkdirSync(out,{recursive:true});
console.log(await p.evaluate(([s,t0,WV])=>{let q=s*7919;Math.random=()=>{q=(q*16807)%2147483647;return q/2147483647};
 startGame('survival',1,4);ships[0].bot=true;ships[0].localKeys=null;lives=99;wave=+WV;rocks=[];spawnWave();window.drawHUD=()=>{};window.drawBanner=()=>{};window.drawKillFeed=()=>{};
 window.T=last;window.paint=false;window.__a=()=>{T+=1000/30;for(let k=0;k<1;k++)tick(T,paint)};for(let i=0;i<30*t0;i++)__a();
 paint=true;const src=document.getElementById('game'),c=document.createElement('canvas');c.width=1440;c.height=720;const x=c.getContext('2d');const K=src.width/1280;
 let fx,fy;const SC=1280/SCREEN_W>760/SCREEN_H?760/SCREEN_H:1280/SCREEN_W;
 const pos=o=>[640+(o.x-cam.x)*cam.scale*SC,380+(o.y-cam.y)*cam.scale*SC];const W=+(720),h=W/2;
 const best=()=>{const P=[...ships.filter(s=>s.alive).map(o=>[...pos(o),3]),...rocks.map(o=>[...pos(o),1]),...bullets.map(o=>[...pos(o),.5])];let m=-1,r=[640,380];
  for(let X=W/2+102;X<=1178-W/2;X+=30)for(let Y=h/2+4;Y<=756-h/2;Y+=30){let v=0;for(const [a,b,k] of P){const u=Math.abs(a-X)/(W/2),z=Math.abs(b-Y)/(h/2);if(u<.95&&z<.95)v+=k}v-=(fx===undefined?0:Math.hypot(X-fx,Y-fy)*.012);if(v>m){m=v;r=[X,Y]}}return r};
 let tx,ty,vx=0,vy=0,n=0;window.__f0=()=>{__a();};window.__f=()=>{__a();if(n++%15==0)[tx,ty]=best();if(fx===undefined){fx=tx;fy=ty}vx=(vx+(tx-fx)*.0016)*.93;vy=(vy+(ty-fy)*.0016)*.93;fx+=vx;fy+=vy;x.drawImage(src,(fx-W/2)*K,(fy-h/2)*K,W*K,h*K,0,0,1440,720);return c.toDataURL('image/png')};
 return JSON.stringify([state,wave,arena.w,arena.h,cam.scale,SCREEN_W,SCREEN_H,rocks.length,ships.filter(s=>s.alive).length])},[+seed,+t0,process.env.WV||6]));
for(let i=0;i<N/every;i++){const u=await p.evaluate(e=>{for(let k=1;k<e;k++)__f0();return __f()},+every);fs.writeFileSync(`${out}/${String(i).padStart(4,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))}await b.close()})()
