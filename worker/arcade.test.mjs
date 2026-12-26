import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {memoryD1,haveSqlite} from './d1-memory.mjs';
const origin='https://ricmassey.com';
const env=()=>({STATS:memoryD1(),LOG:{idFromName:n=>n,get:()=>({fetch:()=>{throw Error('Scores must not ask the owner log.');}})}});
const request=(env,board='snake',body=null,headers={})=>worker.fetch(new Request('https://example.test/arcade/scores?board='+encodeURIComponent(board),body?{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)}:{headers:{origin,...headers}}),env,{});
let sequence=0;const row=(board,score,initials='ABC')=>({id:'test-score-'+String(++sequence).padStart(10,'0'),board,score,initials});
test('public boards share scores, keep highest/fastest separate, deduplicate retries, expose only public fields',{skip:!haveSqlite},async()=>{const e=env();const r=row('snake',50);assert.equal((await request(e,'snake',r)).status,200);await request(e,'snake',r);await request(e,'snake',row('snake',120,'XYZ'));await request(e,'solitaire',row('solitaire',210));await request(e,'solitaire',row('solitaire',90));let data=await(await request(e)).json();assert.deepEqual(data.scores.map(x=>x.score),[120,50]);assert.deepEqual(Object.keys(data.scores[0]).sort(),['at','initials','score']);data=await(await request(e,'solitaire')).json();assert.deepEqual(data.scores.map(x=>x.score),[90,210]);assert(!e.STATS.raw.prepare("SELECT name FROM sqlite_master WHERE name='views'").get());});
test('scores reject unknown boards, script initials, floats, impossible ranges and malformed requests',{skip:!haveSqlite},async()=>{const e=env();for(const r of [row('../stats',10),row('snake',15),row('snake',4000),row('snake',-10),row('snake',Infinity),row('tetris',1.5),row('wordle-practice',7),row('sudoku-easy',0),row('snake',10,'<b>')])assert.equal((await request(e,'snake',r)).status,400);assert.equal((await request(e,'bad')).status,400);assert.equal((await request(e,'snake',row('snake',10),{origin:'https://elsewhere.test'})).status,403);const today='wordle-'+new Date().toISOString().slice(0,10);assert.equal((await request(e,today,row(today,3))).status,200);const bad=await worker.fetch(new Request('https://example.test/arcade/scores',{method:'POST',headers:{'content-type':'application/json'},body:'{'}),e,{});assert.equal(bad.status,400);const large=await worker.fetch(new Request('https://example.test/arcade/scores',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(2050)}),e,{});assert.equal(large.status,400);});
test('the shared write throttle spans requests; reads still work and other clients can submit',{skip:!haveSqlite},async()=>{const e=env();for(let i=0;i<10;i++)assert.equal((await request(e,'tetris',row('tetris',i+1))).status,200);assert.equal((await request(e,'tetris',row('tetris',20))).status,429);assert.equal((await request(e,'tetris')).status,200);assert.equal((await request(e,'tetris',row('tetris',30),{'cf-connecting-ip':'test-another-client'})).status,200);const data=await(await request(e,'tetris')).json();assert.equal(data.scores.length,10);assert.equal(data.scores[0].score,30);});
test('scoreboard routes are explicit, unavailable storage is honest, preflight and methods behave',async()=>{const e=env();delete e.STATS;assert.equal((await request(e)).status,503);for(const [path,method,expected]of [['scores','OPTIONS',204],['scores','DELETE',405],['nope','GET',404],['scores/extra','GET',404]]){const r=await worker.fetch(new Request('https://example.test/arcade/'+path,{method}),e,{});assert.equal(r.status,expected);}});
/* 2026-11-21: the expert minefield and the daily Sudoku/Solitaire boards. */
test('expert mines and dated daily puzzle boards are accepted; old days and made-up names are not',{skip:!haveSqlite},async()=>{const e=env(),day=new Date().toISOString().slice(0,10);for(const b of ['mines-expert','sudoku-expert','tetris-sprint','tetris-timed','sudoku-daily-'+day,'solitaire-daily-'+day])assert.equal((await request(e,b,row(b,321))).status,200,b);const old='sudoku-daily-2020-01-01';assert.equal((await request(e,old,row(old,100))).status,400);for(const b of ['mines-insane','tetris-daily-'+day,'sudoku-daily-'+day+'x'])assert.equal((await request(e,b,row(b,100))).status,400,b);const data=await(await request(e,'mines-expert')).json();assert.deepEqual(data.scores.map(x=>x.score),[321]);});
/* 2026-12-25: Black Tiles. Races are milliseconds, fastest first; Speed and Endless are tiles, most first.
   2026-12-26: a run is sent with its taps and played again here; what can't be shown to be real waits for Ric. */
const {default:P}=await import('../black-tiles/rules.js'),{judge}=await import('./tiles.mjs');
const MODE={'tiles-20':'20','tiles-50':'50','tiles-100':'100','tiles-200':'200','tiles-endless':'speed','tiles-calm':'endless'};
/* a believable player: `rate` taps a second, unevenly, never on a tile that isn't there yet */
function play(board,id,{rate=7,tiles=0,wobble=.3,burst=0,random=P.seeded('hand'+id)}={}){
  const mode=MODE[board],s=P.create(mode,P.seeded(id)),n=s.goal||tiles;let ms=0,told=0,text='';
  for(let i=0;i<n;i++){
    if(i)ms+=Math.max(1,Math.round(1000/(i<burst?30:rate)*(1+wobble*(random()*2-1))));
    const eager=.4+random();if(!s.goal)while(P.reach(mode,ms/1000)+P.ROWS<i+eager)ms+=7;
    text+=P.mark(P.column(s,i),ms-told);told=ms;
  }
  return{id,board,initials:'REM',taps:text,score:s.goal?ms:n,ms};
}
const ticket=async(e,headers={})=>(await(await worker.fetch(new Request('https://example.test/arcade/runs',{method:'POST',headers:{origin,...headers}}),e,{})).json()).ticket;
const age=(e,t,ms)=>e.STATS.raw.prepare('UPDATE arcade_tickets SET at = at - ? WHERE id = ?').run(ms,t);
const sent=async(e,r,headers)=>{const{ms,...body}=r,a=await request(e,r.board,body,headers);return{status:a.status,...await a.json()};};
const aside=e=>e.STATS.raw.prepare('SELECT id,state,why FROM arcade_aside').all().map(r=>({...r}));
test('Black Tiles: a run that was played goes on its board, ranked the right way round, in every mode',{skip:!haveSqlite},async()=>{
  const e=env(),t=await ticket(e);assert.match(t,/^[0-9a-f]{24}$/);age(e,t,864e5);let k=0;
  for(const [b,a,z]of [['tiles-20',{rate:5},{rate:8}],['tiles-50',{rate:5},{rate:7}],['tiles-100',{rate:5},{rate:7}],['tiles-200',{rate:5},{rate:9}],['tiles-endless',{rate:9,tiles:90},{rate:9,tiles:400}],['tiles-calm',{rate:6,tiles:70},{rate:6,tiles:2500}]]){
    const slow=play(b,t+'-'+(++k),a),good=play(b,t+'-'+(++k),z);
    for(const r of [slow,good]){const got=await sent(e,r,{'cf-connecting-ip':b});assert.equal(got.status,200);assert.equal(got.held,undefined,b+' '+aside(e).map(x=>x.why));}
    assert.deepEqual((await(await request(e,b)).json()).scores.map(x=>x.score),[good.score,slow.score],b);
  }
});
test('Black Tiles: made-up, bot-even, altered and white-tile runs are held, never on the board and never lost',{skip:!haveSqlite},async()=>{
  const e=env(),t=await ticket(e);age(e,t,864e5);const good=n=>play('tiles-20',t+'-'+n);
  const g=good(1),wrongCol=good(3),s=P.create('20',P.seeded(t+'-3'));wrongCol.taps='ABCD'[(P.column(s,0)+1)%4]+wrongCol.taps.slice(1);
  const slowed=play('tiles-endless',t+'-9',{tiles:120,rate:9});slowed.taps=slowed.taps.replace(/([A-D])([0-9a-z]+)/g,(_,c,x)=>c+(parseInt(x,36)*2).toString(36));
  const cases=[[{id:'0123456789abcdef01234567',board:'tiles-20',initials:'ZZZ',score:950},/without its taps/],[{...g,score:g.score-1000},/taps say/],[{...good(2),id:t+'-77'},/white tile/],[wrongCol,/white tile/],
    [play('tiles-50',t+'-4',{wobble:0}),/too even/],[play('tiles-200',t+'-5',{burst:40}),/too fast/],[slowed,/had gone/],[{...play('tiles-20',t+'-6'),board:'tiles-50'},/not finished|white tile/],[play('tiles-20','a'.repeat(24)+'-1'),/more playing/]];
  for(const [i,[r,why]]of cases.entries()){const got=await sent(e,r,{'cf-connecting-ip':'c'+i});assert.equal(got.status,200);assert.equal(got.held,true,String(why));assert.match(aside(e).find(x=>x.id===r.id).why,why);assert.deepEqual(got.scores,[]);}
  assert.equal(aside(e).length,cases.length);assert.equal((await sent(e,cases[0][0])).held,true,'a retry is told the same');assert.equal(aside(e).length,cases.length);
});
test('Black Tiles: scores can’t come in faster than they could be played, and a retry costs nothing',{skip:!haveSqlite},async()=>{
  const e=env(),t=await ticket(e),a=play('tiles-50',t+'-1',{rate:6}),b=play('tiles-50',t+'-2',{rate:6});
  age(e,t,a.ms+1000);assert.equal((await sent(e,a)).held,undefined);assert.equal((await sent(e,a)).held,undefined);
  assert.equal((await sent(e,b)).held,true);assert.match(aside(e)[0].why,/more playing/);assert.equal((await(await request(e,'tiles-50')).json()).scores.length,1);
});
test('Black Tiles: scores nobody could reach are refused, broken taps never crash it, and other boards take no taps',{skip:!haveSqlite},async()=>{
  const e=env();for(const [b,n]of [['tiles-20',900],['tiles-200',5000],['tiles-20',3600001],['tiles-endless',3301],['tiles-calm',100001],['tiles-30',5000]])assert.equal((await request(e,b,row(b,n))).status,400,b+' '+n);
  for(const x of [undefined,null,'','A','A0A','E0','A0B-1','A0 B1','A0Bzzzzzzzz','A5',{},'A0'.repeat(300)])assert(judge('tiles-20','x',x).why,String(x));
  assert.equal((await request(e,'snake',{...row('snake',50),taps:'A0'.repeat(2000)})).status,400);
});
test('a hundred made-up scores no longer push a real one off for good, and one IPv6 line is one sender',{skip:!haveSqlite},async()=>{
  const e=env(),real=row('snake',10,'REM');await request(e,'snake',real);
  for(let i=0;i<130;i++)assert.equal((await request(e,'snake',row('snake',500,'BAD'),{'cf-connecting-ip':'10.0.0.'+i})).status,200);
  assert(e.STATS.raw.prepare('SELECT 1 FROM arcade_scores WHERE id = ?').get(real.id));
  let last;for(let i=0;i<11;i++)last=(await request(e,'tetris',row('tetris',9),{'cf-connecting-ip':'2001:db8:1:2::'+i.toString(16)})).status;assert.equal(last,429);
  assert.equal((await request(e,'tetris',row('tetris',9),{'cf-connecting-ip':'2001:db8:1:3::1'})).status,200);
});
test('only a site admin can see or change the boards; removing, holding and putting back all undo',{skip:!haveSqlite},async()=>{
  const e={...env(),SITE_SUPABASE_URL:'https://x.supabase.co',SITE_SUPABASE_KEY:'k'},was=globalThis.fetch;
  globalThis.fetch=async(u,o)=>new Response(JSON.stringify(o.headers.authorization==='Bearer ric-session'));
  try{
    const admin=async(body,token='ric-session',board='tiles-20')=>{const r=await worker.fetch(new Request('https://example.test/arcade/admin?board='+board,{method:body?'POST':'GET',headers:{origin,'x-admin-session':token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),e,{});return{status:r.status,...await r.json()};};
    const t=await ticket(e);age(e,t,864e5);const real=play('tiles-20',t+'-1');await sent(e,real);const old=row('tiles-20',2876,'OLD');await request(e,'tiles-20',old);
    for(const tok of ['','someone-else']){const r=await admin(null,tok);assert.equal(r.status,401);assert.equal(r.scores,undefined);assert.equal((await admin({action:'remove',id:real.id},tok)).status,401);}
    let d=await admin();assert.deepEqual([d.scores.map(x=>x.id),d.held.map(x=>x.id),d.total],[[real.id],[old.id],1]);
    const board=async()=>(await(await request(e,'tiles-20')).json()).scores.map(x=>x.initials).sort();
    assert.equal((await admin({action:'restore',id:old.id})).status,200);assert.deepEqual(await board(),['OLD','REM']);
    assert.equal((await admin({action:'remove',id:real.id})).status,200);assert.deepEqual(await board(),['OLD']);
    await sent(e,real);assert.deepEqual(await board(),['OLD'],'sending it again does not bring it back');
    assert.equal((await admin({action:'restore',id:real.id})).status,200);assert.deepEqual(await board(),['OLD','REM']);
    const other=row('tiles-20',4000,'NOP');await request(e,'tiles-20',other);assert.equal((await admin({action:'discard',id:other.id})).status,200);d=await admin();assert.deepEqual([d.held.length,d.removed.map(x=>x.id)],[0,[other.id]]);
    assert.equal((await admin({action:'remove',id:'nothing-by-this-id'})).status,404);assert.equal((await admin({action:'drop',id:real.id})).status,400);
  }finally{globalThis.fetch=was;}
});
/* 2026-11-21: online Chess and Checkers rooms (Ric: "multiplayer for chess and checkers needs to be in"). */
const room=(e,path='',body=null,headers={})=>worker.fetch(new Request('https://example.test/arcade/rooms'+path,body?{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)}:{headers:{origin,...headers}}),e,{});
test('a room: host starts, friend joins once, each seat writes in turn by version, both read the same list',{skip:!haveSqlite},async()=>{
  const e=env();const made=await(await room(e,'',{game:'chess',color:'b'})).json();assert.match(made.code,/^[A-Z]{4}$/);assert.equal(made.seat,'h');
  let st=await(await room(e,'/'+made.code)).json();assert.deepEqual([st.game,st.hostColor,st.guest,st.n,st.events],['chess','b',false,0,[]]);
  const g=await(await room(e,'/'+made.code+'/join',{})).json();assert.equal(g.seat,'g');assert.equal((await room(e,'/'+made.code+'/join',{})).status,409);
  assert.equal((await room(e,'/'+made.code+'/events',{token:g.token,n:0,t:'m',v:'e2e4'})).status,200);
  assert.equal((await room(e,'/'+made.code+'/events',{token:made.token,n:0,t:'m',v:'e7e5'})).status,409,'stale version is refused');
  assert.equal((await room(e,'/'+made.code+'/events',{token:made.token,n:1,t:'m',v:'e7e5'})).status,200);
  assert.equal((await room(e,'/'+made.code+'/events',{token:'not-a-seat',n:2,t:'resign'})).status,403);
  st=await(await room(e,'/'+made.code)).json();assert.equal(st.guest,true);assert.deepEqual(st.events,[{s:'g',t:'m',v:'e2e4'},{s:'h',t:'m',v:'e7e5'}]);
  st=await(await room(e,'/'+made.code+'?from=1')).json();assert.deepEqual(st.events,[{s:'h',t:'m',v:'e7e5'}]);
  assert(!JSON.stringify(e.STATS.raw.prepare('SELECT * FROM arcade_rooms').all()).includes(made.token),'tokens are stored hashed');
});
test('rooms refuse bad games, events, codes and methods; idle rooms expire',{skip:!haveSqlite},async()=>{
  const e=env();for(const b of [{game:'poker',color:'w'},{game:'chess',color:'x'},{}])assert.equal((await room(e,'',b)).status,400);
  const made=await(await room(e,'',{game:'checkers',color:'w'})).json();
  for(const b of [{token:made.token,n:0,t:'hack'},{token:made.token,n:0,t:'m',v:'<script>'},{token:made.token,n:0,t:'resign',v:'x'},{token:made.token,n:'0',t:'resign'}])assert.equal((await room(e,'/'+made.code+'/events',b)).status,400);
  assert.equal((await room(e,'/'+made.code+'/events',{token:made.token,n:0,t:'m',v:'9x18x27'})).status,200);
  for(const g of ['tictactoe','ultimate']){const r=await(await room(e,'',{game:g,color:'w'})).json();assert.equal((await room(e,'/'+r.code+'/events',{token:r.token,n:0,t:'m',v:g==='ultimate'?'e47':'c4'})).status,200);}
  assert.equal((await room(e,'/ZZZZ')).status,404);assert.equal((await room(e,'/abcd')).status,404);assert.equal((await room(e,'/'+made.code+'/other',{})).status,404);
  assert.equal((await worker.fetch(new Request('https://example.test/arcade/rooms/'+made.code,{method:'DELETE'}),e,{})).status,405);
  assert.equal((await room(e,'',{game:'chess',color:'w'},{origin:'https://elsewhere.test'})).status,403);
  e.STATS.raw.prepare('UPDATE arcade_rooms SET touched = 0').run();assert.equal((await room(e,'/'+made.code)).status,404);
});
