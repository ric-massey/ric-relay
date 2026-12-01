/* A FUTURE MOCKUP, not loaded by anything. The spiritists' table (card 9) played from your own chair, as it was when
   it was taken off the card on 2026-12-01 (Ric: "card 9 for now make it so its the top down view for now. with the 3d
   being a future mockup"). It is the OLD one-view game (look round, buttons); the new models are in table.js and baked
   by bake-table.py. What it should become is in projects/catacombs/README.md, "Later: the spiritists' table in first
   person". To try it, it needs a #full canvas, a #tbar div, a #c9>div to sit in, and TD from bake-table.py. */
/* ---- the table, first person: card 9. Pictures baked from table.js ---- */
/* const TD = (table.json, one view) */
const TABLE=(()=>{
const full=document.getElementById("full"),bar=document.getElementById("tbar"),fx=full.getContext("2d"),W=TD.w,H=TD.h,IM={};let G=null,rig=null;
const get=async n=>IM[n]||(IM[n]=await createImageBitmap(new Blob([Uint8Array.from(atob(TD.f[n].d),c=>c.charCodeAt(0))],{type:"image/webp"})));
const room=document.createElement("canvas");room.width=W;room.height=H;const rx=room.getContext("2d");
function paint(g,now){const lay=n=>{const f=TD.f[n];rx.drawImage(IM[n],f.x,f.y)},k=Math.floor(now/1.1);lay("room");for(const i of[2,1,3,0,4])if(g.seat[i]!=="empty")lay("s"+i+(g.seat[i]==="idle"?"idle"+(k+i)%4:g.seat[i]));
 if(g.gun!=null)lay("gun"+(Math.round(g.gun)%16+16)%16);if(g.prize)lay("prize");if(!g.lift)lay("hands")}
function show(g,now,x,CW,CH){paint(g,now);x.imageSmoothingEnabled=false;x.fillStyle="#000";x.fillRect(0,0,CW,CH);if(g.black)return;
 const z=Math.max(CH/H,Math.min(CW/W,CH/H*1.15)),vw=Math.min(W,CW/z),vh=CH/z,px=(W-vw)/2*(1+g.look),oy=Math.min(0,(H-vh))*-.5,dx=(CW-vw*z)/2;x.drawImage(room,px,H-Math.min(H,vh),vw,Math.min(H,vh),dx,Math.max(0,(CH-H*z)/2),vw*z,Math.min(H,vh)*z);
 /* the gun in your hand is yours: it stays where it is however you look */
 if(g.lift){const f=TD.f["mine"+(g.lift-1)],nar=Math.max(0,(330-vw)/2)*.8;x.drawImage(IM["mine"+(g.lift-1)],CW/2+(f.x-W/2-nar)*z,CH-(H-f.y)*z-Math.max(0,(CH-H*z)/2),f.w*z,f.h*z)}}
const AT=[-.95,-.45,0,.45,.95,0],AIM=[8.5,6.2,4.4,2.8,15.2,12];
async function play(seed){if(G)return;const g=G={seat:[0,1,2,3,4].map(()=>"empty"),look:0,to:0,gun:4.4,lift:0,black:1,log:[]};for(const i of[0,1,2,3,4])if(Math.random()<.55)g.seat[i]="idle";if(!g.seat.includes("idle"))g.seat[2]="idle";
 full.classList.add("on");document.body.style.overflow="hidden";if(!rig&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen().catch(()=>{});await Promise.all(Object.keys(TD.f).map(get));if(G!==g)return;g.black=0;
 const live=()=>G===g,wait=s=>new Promise(r=>setTimeout(r,rig?1:s*1000)),say=t=>g.log.push(t);
 const loop=now=>{if(!live())return;if(full.width!==innerWidth||full.height!==innerHeight){full.width=innerWidth;full.height=innerHeight}g.look+=(g.to-g.look)*.1;show(g,now/1000,fx,full.width,full.height);requestAnimationFrame(loop)};requestAnimationFrame(loop);
 const ask=(...o)=>new Promise(r=>{bar.innerHTML="";bar.classList.add("on");for(const t of o){const b=document.createElement("button");b.textContent=t;b.onclick=e=>{e.stopPropagation();bar.innerHTML="";bar.classList.remove("on");r(t)};bar.append(b)}if(rig)setTimeout(()=>{bar.innerHTML="";bar.classList.remove("on");r(rig(o))},1)});
 const left=()=>[0,1,2,3,4].filter(i=>g.seat[i]==="idle"),loaded=()=>rig?Math.random()<1/6:crypto.getRandomValues(new Uint32Array(1))[0]%6===0;
 const spin=async i=>{g.to=0;const g0=g.gun,n=48+((AIM[i]-g0)%16+16)%16;for(let k=1;k<=50&&live();k++){g.gun=g0+n*(1-Math.pow(1-k/50,3));await wait(.05)}g.gun=AIM[i];await wait(.5)};
 let pulled=0;await wait(1.2);
 /* spun once for who goes first, then round the table from your left: 0 1 2 3 4 and you */
 const all=[...left(),5];let turn=all[Math.floor(Math.random()*all.length)];await spin(turn);
 while(live()){
  if(turn===5){g.to=0;const c=await ask(...(pulled?["Pick it up"]:["Pick it up","Get up and leave"]));if(!live())return;if(c!=="Pick it up"){say("left");break}
   g.gun=null;for(let k=1;k<=5&&live();k++){g.lift=k;await wait(.12)}await ask("Pull it");if(!live())return;pulled=1;await wait(.7);
   if(loaded()){say("dead");g.black=1;await wait(2);break}say("click");await wait(.9);for(let k=4;k>=0&&live();k--){g.lift=k;await wait(.1)}g.gun=AIM[5]}
  else{g.to=AT[turn];await wait(.7);g.gun=null;for(const f of["up1","up2","up3"]){if(!live())return;g.seat[turn]=f;await wait(.22)}await wait(1.1);if(!live())return;
   if(loaded()){say(turn+" dead");g.black=1;await wait(.09);g.black=0;for(const f of["hit1","hit2","dead"]){g.seat[turn]=f;await wait(.09)}await wait(1.4)}else{await wait(.5);for(const f of["up2","up1","idle"]){if(!live())return;g.seat[turn]=f;await wait(.16)}}g.gun=AIM[turn];g.to=0;await wait(.5)}
  if(!live())return;if(!left().length){g.gun=null;g.prize=1;g.to=0;say("won");await wait(.6);await ask("Take them");break}
  const ring=[0,1,2,3,4,5];let n=turn;do n=ring[(ring.indexOf(n)+1)%6];while(n!==5&&g.seat[n]!=="idle");turn=n;if(!pulled&&n!==5&&turn!==5){const c=await Promise.race([ask("Get up and leave"),wait(.9).then(()=>0)]);bar.innerHTML="";bar.classList.remove("on");if(!live())return;if(c){say("left");break}}}
 if(live())stop()}
function stop(){if(!G)return;window.lastTable=G;G=null;bar.innerHTML="";bar.classList.remove("on");full.classList.remove("on");document.body.style.overflow="";for(const n in IM){IM[n].close();delete IM[n]}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
/* look round: the mouse across the screen, or drag with a finger */
let down=null;full.addEventListener("pointerdown",e=>{if(G)down=[e.clientX,G.to]});full.addEventListener("pointermove",e=>{if(!G)return;if(e.pointerType==="mouse")G.to=Math.max(-1,Math.min(1,(e.clientX/innerWidth-.5)*2.2));else if(down)G.to=Math.max(-1,Math.min(1,down[1]-(e.clientX-down[0])/innerWidth*1.6))});full.addEventListener("pointerup",()=>down=null);
addEventListener("keydown",e=>{if(e.key==="Escape")stop()});document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement&&G&&!rig&&!G.black)stop()});
/* on the card: the same room, with everybody in it */
{const at0=document.querySelector("#c9>div"),d=document.createElement("div"),cv=document.createElement("canvas"),b=document.createElement("button");d.className="cu";cv.width=480;cv.height=270;cv.setAttribute("role","img");cv.setAttribute("aria-label","The table, from your chair");b.textContent="Sit down";b.onclick=cv.onclick=()=>play();d.append(cv,b);d.insertAdjacentHTML("beforeend",'<p style="color:var(--dim);font-size:15px;margin:4px 0 0">You can play it. Move the mouse or drag to look round. Escape gets you out.</p>');at0.append(d);
 const still=matchMedia("(prefers-reduced-motion:reduce)").matches,g={seat:["idle","idle","idle","idle","idle"],look:0,gun:2,lift:0};CARD=Object.keys(TD.f).filter(n=>/idle|room|gun2$|hands/.test(n));let seen=false,ok=false;new IntersectionObserver(async q=>{seen=q[0].isIntersecting;if(seen&&!ok){await Promise.all(CARD.map(get));ok=true;show(g,0,cv.getContext("2d"),480,270)}},{rootMargin:"300px"}).observe(cv);
 if(!still)setInterval(async()=>{if(!seen||G||!ok)return;if(!IM.room){await Promise.all(CARD.map(get))}if(G)return;g.look=.55*Math.sin(performance.now()/2600);show(g,performance.now()/1000,cv.getContext("2d"),480,270)},60)}
return{play,stop,show,get,set rig(f){rig=f},get on(){return G}}})();
