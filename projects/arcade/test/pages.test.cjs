const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ROOT=path.resolve(__dirname,'../../..');
const ids=['solitaire','tictactoe','chess','wordle','sudoku','minesweeper','tetris','checkers','snake'];
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

test('nine games have independent, directly playable Arcade entries with three page-owned styles',()=>{
  const arcade=read('arcade.html');
  assert(!arcade.includes('classics/'));
  assert(!/The Classics/i.test(arcade));
  for(const id of ids){
    assert(arcade.includes(`href="${id}/index.html"`),`${id} links directly from the Arcade`);
    const page=read(`${id}/index.html`);
    assert(page.includes(`data-game="${id}"`));
    assert(page.includes('<style>'),`${id} owns its look`);
    // Pages either theme by number (body[data-skin="N"], Checkers and Snake) or,
    // since their round-three rewrite, by name (body[data-look="name"]). Either
    // way every style in the menu has rules of its own on the page.
    const looks=[...page.match(/<select id="style-switch"[^>]*>(.*?)<\/select>/s)[1].matchAll(/data-look="([a-z-]+)"/g)].map(m=>m[1]);
    if(page.includes('body[data-skin="1"]'))assert(page.includes('body[data-skin="2"]'),`${id}: numbered styles`);
    else for(const look of looks)assert(page.includes(`body[data-look="${look}"]`),`${id}: the ${look} style has its own rules`);
    assert(/<(section|main) id="playroom"[^>]*aria-label/.test(page),`${id} opens on its game`);
    assert(!/Classics|catalog|lobby-title/.test(page));
    const styles=page.match(/<select id="style-switch"[^>]*>(.*?)<\/select>/s)[1];
    // Three styles each until a game's round-three pass (TODO.md) gives it six
    // real ones, each named by data-look and one of them Terminal.
    const count=(styles.match(/<option /g)||[]).length;
    assert(count===3||count===6,`${id} has 3 or 6 styles`);
    if(count===6){const looks=[...styles.matchAll(/data-look="([a-z-]+)"/g)].map(m=>m[1]);assert.equal(new Set(looks).size,6,`${id}: six distinct looks`);assert(looks.includes('terminal'),`${id}: a Terminal style`);}
    for(const [,src] of page.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="([^"]+)"/g)){
      if(/^(https?:|data:)/.test(src))continue;
      assert(fs.existsSync(path.resolve(ROOT,id,src)),`${id}: ${src} exists`);
    }
    assert(fs.existsSync(path.join(ROOT,`assets/games/${id}.jpg`)));
    assert(fs.existsSync(path.join(ROOT,`assets/frontdoor/thumbs/${id}.jpg`)));
    assert.equal(page.includes('../projects/arcade/words.js'),id==='wordle','only Wordle downloads the word dictionary');
  }
});

test('old shared links resolve only to known game pages or the Arcade',()=>{
  const page=read('classics/index.html');
  const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];
  for(const id of ids){let result;vm.runInNewContext(script,{location:{hash:'#'+id,replace:url=>result=url}});assert.equal(result,`../${id}/index.html`);}
  for(const hash of ['','#unknown','#https://other.invalid','#../../admin/']){let result;vm.runInNewContext(script,{location:{hash,replace:url=>result=url}});assert.equal(result,'../arcade.html');}
});

test('every page palette keeps body and panel text above 4.5:1',()=>{
  const properties=s=>Object.fromEntries([...s.matchAll(/--([a-z-]+):(#[a-f\d]{3,6})\b/gi)].map(m=>[m[1],m[2]]));
  const light=h=>{if(h.length===4)h='#'+[...h.slice(1)].map(c=>c+c).join('');return h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,b,i)=>a+b*[.2126,.7152,.0722][i],0);};
  const contrast=(a,b)=>{a=light(a);b=light(b);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
  for(const id of ids){
    const page=read(`${id}/index.html`),baseRule=page.match(/body\{--paper:[^}]+\}/);
    if(!baseRule){
      // Named styles (round three): each look sets its own palette, under the
      // page's own names. Where a look declares a flat panel or paper colour,
      // its ink and muted text must read on it.
      const looks=[...page.match(/<select id="style-switch"[^>]*>(.*?)<\/select>/s)[1].matchAll(/data-look="([a-z-]+)"/g)].map(m=>m[1]);
      for(const look of looks){
        const rules=[...page.matchAll(new RegExp('body\\[data-look="'+look+'"\\]\\{([^}]*)\\}','g'))].map(m=>m[1]).join(';');
        const v=properties(rules);
        for(const text of ['ink','muted'])for(const bg of ['paper','panel'])if(v[text]&&v[bg])assert(contrast(v[text],v[bg])>=4.5,`${id}/${look}: ${text} on ${bg}`);
      }
      continue;
    }
    const base=properties(baseRule[0]);
    const skins=[...page.match(/<select id="style-switch"[^>]*>(.*?)<\/select>/s)[1].matchAll(/<option value="(\d+)"/g)].map(m=>m[1]);
    for(const skin of skins){
      const extra=skin==='0'?'':page.match(new RegExp('body\\[data-skin="'+skin+'"\\]\\{[^}]+\\}'))[0];
      const v={...base,...properties(extra)};
      // Minesweeper's chrome and prose sit on its panel; the teal desktop
      // carries a separately white heading, not the panel's dark ink.
      for(const text of ['ink','muted'])for(const bg of id==='minesweeper'?['panel']:['paper','panel'])assert(contrast(v[text],v[bg])>=4.5,`${id}/${skin}: ${text} on ${bg}`);
    }
  }
});

test('style changes preserve gameplay and existing scoreboard, initials and daily storage contracts',()=>{
  const app=read('projects/arcade/app.js');
  const body=app.slice(app.indexOf('  function applyStyle()'),app.indexOf('  const savedStyle='));
  assert(!/\b(start|route|cleanup|finish)\s*\(/.test(body),'changing style never starts a new game');
  assert(body.includes('drawAction()'),'canvas games redraw the existing position');
  assert(app.includes("localStorage.getItem('classics:'+k)"),'existing local records remain readable');
  assert(app.includes("'/arcade/scores'"),'all pages retain the deployed shared scoreboard');
  assert(app.includes('const id=document.body.dataset.game'),'the page determines its game, never a collection hash');
  new vm.Script(read('projects/arcade/preview.js'));
});

test('all front-door game previews use the real engines without loading game pages or the dictionary',()=>{
  const preview=read('projects/arcade/preview.js');
  assert(!/\b(fetch|iframe|XMLHttpRequest)\b/.test(preview));
  assert(!preview.includes('words.js'));
  const context={window:{},globalThis:{}};
  context.globalThis=context;
  vm.runInNewContext(read('projects/arcade/engine.js'),context);
  context.window.ArcadeGames=context.ArcadeGames;
  vm.runInNewContext(preview,context);
  const ctx=new Proxy({}, {get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
  for(const id of ids){const state={r:()=>.42};context.window.ArcadePreview.draw(id,ctx,440,380,0,state);context.window.ArcadePreview.draw(id,ctx,440,380,5,state);assert(state.game,`${id} draws a real game state`);}
});

/* Ric's games lead the Arcade's menu, Catacombs first (Ric, 2026-12-23: "Catacombs
   goes first"), and the nine classics follow. */
test('the nine sit after Ric’s own games, in the Arcade’s own design',()=>{
  const arcade=read('arcade.html');
  const menu=arcade.slice(arcade.indexOf('<div class="menu">'),arcade.indexOf('</ul>'));
  const mine=['catacombs','offramp','starfield','kondrite','farlight','piano-tiles'];
  const rows=[...menu.matchAll(/<a id="([\w-]+)" href="([\w-]+)\/index\.html"/g)];
  assert.deepEqual(rows.map(m=>m[2]),[...mine,...ids]);
  for(const m of rows)assert.equal(m[1],m[2],`arcade.html#${m[2]} lands on its row`);
  assert(arcade.includes(`<span>${rows.length} games</span>`),'the count at the foot is right');
});

/* Every picture, clip and script the page asks for is in the repo. */
test('the Arcade’s pictures are all there',()=>{
  const arcade=read('arcade.html');
  const files=new Set([...arcade.matchAll(/(?:url\(|src="|data-img="|data-clip="|href=")((?:assets|projects)\/[^")#]+)/g)].map(m=>m[1]));
  for(const m of arcade.match(/Promise\.all\(\[([^\]]+)\]/)[1].matchAll(/'([\w-]+)'/g))files.add(`assets/gaming/cabinet/${m[1]}.webp`);
  assert(files.size>40);
  for(const f of files)assert(fs.existsSync(path.join(ROOT,f)),`${f} exists`);
});

/* Ric, 2026-12-23: the buttons press and the stick moves, but only as extras. The
   frame must never take a click anywhere else or hold the only way to a game. */
test('the cabinet’s stick and buttons are extras over plain links',()=>{
  const arcade=read('arcade.html');
  const frame=arcade.slice(arcade.indexOf('<div class="cabinet" aria-hidden="true">'),arcade.indexOf('<main>'));
  assert(frame.length>100&&!/<(a|button|input)\b|tabindex/.test(frame),'nothing in the hidden frame can take focus');
  assert(/\.cabinet > \* \{[^}]*pointer-events: none/.test(arcade));
  assert.deepEqual([...arcade.matchAll(/\.([\w-]+) \{[^}]*pointer-events: auto/g)].map(m=>m[1]),['knob','key'],'only the stick and the buttons can be touched');
  const does=arcade.slice(arcade.indexOf('var does = {'),arcade.indexOf('function dip('));
  for(const [,k] of frame.matchAll(/data-do="(\w+)"/g))assert(new RegExp(`\\b${k}:`).test(does),`${k} does something`);
});

/* Ric, 2026-12-23: "i dont want there to be aton of prose". One short line each,
   and the words a screen reader hears are the words on the screen. */
test('every game has one short, matching description',()=>{
  const rows=[...read('arcade.html').matchAll(/data-who="([^"]+)" data-what="([^"]+)">[^<]+<span class="sr">([^<]+)</g)];
  assert.equal(rows.length,15);
  for(const [,who,what,sr] of rows){assert(what.length<=56,what);assert.equal(sr,`. ${what} ${who}.`);}
});

/* Typing a game's name at the terminal opens it — one word or two. */
test('every game opens by name from the terminal',()=>{
  const term=read('terminal.html');
  for(const id of ids)assert(new RegExp(`\\["${id}", \\[`).test(term),`${id} is in PROJECTS`);
  assert(term.includes('projectLookup.get(normalizeTarget(normalizedRaw))'),'a two-word name like "tic tac toe" is tried whole');
  assert(/gaming: "arcade"/.test(term),'"gaming" still opens the Arcade');
});
