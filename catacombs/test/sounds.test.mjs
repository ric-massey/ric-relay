// Real shipped clips plus playback lifecycle. No speakers, network or audio packages needed.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), C = require('../rules/core.js'), map = require('../map/map-data.js');
const at = f => new URL('../' + f, import.meta.url), src = readFileSync(at('sounds/sounds.js'), 'utf8');
function setup(web = false, random = () => .25, more = { quiets: false }) {   // false quiets are tested on their own, below
  const audios = [], started = [], pending = [], loads = [], pans = [];
  class Audio {
    constructor(url) { this.url = url; audios.push(this); }
    play() { this.played = true; return Promise.resolve(); }
    pause() { this.paused = true; }
    removeAttribute() {} load() {}
  }
  const parameter = () => ({ value: 0, calls: [], setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.calls.push(['set', v]); this.value = v; },
    linearRampToValueAtTime(v) { this.calls.push(['ramp', v]); this.value = v; }, cancelScheduledValues() {} });
  const node = () => ({ connect() {}, disconnect() {}, gain: parameter(), pan: parameter() });
  class AC {
    constructor() { this.destination = node(); this.state = 'running'; this.currentTime = 0; }
    createGain() { return node(); } createStereoPanner() { const p = node(); pans.push(p); return p; }
    createBufferSource() { return { ...node(), start() { started.push(this); }, stop(at) { this.stopped = true; this.stopAt = at; } }; }
    decodeAudioData() { return new Promise(resolve => pending.push(resolve)); }
  }
  const self = { Audio, ...(web ? { AudioContext: AC } : {}) };
  const env = { self, setTimeout, clearTimeout, setInterval, clearInterval, fetch: url => { loads.push(url); return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }); }, Date };
  vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
  vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
  vm.runInNewContext(src, env);
  const p = { id: 0, x: 0, y: 0, level: 0, out: false, dead: 0 };
  const s = self.CatacombsSounds.create({ listener: () => p, native: !web, random, ...more });
  const world = { me: p, players: [p, { ...p, id: 1 }], levels: [{}], floorAt: () => 'mud' };
  return { s, p, world, S: self.CatacombsSounds, audios, started, pending, loads, pans };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
{
  const env = { self: {} }; vm.runInNewContext(readFileSync(at('sounds/library.js'), 'utf8'), env);
  const library = JSON.parse(JSON.stringify(env.self.CatacombsSoundLibrary));
  assert.deepEqual(library.clips, JSON.parse(readFileSync(at('sounds/edits.json'))).clips, 'the booth lists the exact game edits');
  assert.equal(library.candidates.length, 67);
  assert.deepEqual(library.candidates, JSON.parse(readFileSync(at('sounds/candidates/edits.json'))));
  assert.deepEqual(library.candidates.map(c => c.file.split('/').at(-1)).sort(), readdirSync(at('sounds/candidates/')).filter(f => f.endsWith('.wav')).sort());
  for (const c of [...library.clips, ...library.candidates]) {
    const source = library.sources[c.source];
    assert(source.creator && /^https:\/\//.test(source.source_url) && source.license_url, 'every playable file has creator/source/license links');
    assert.equal(createHash('sha256').update(readFileSync(at('sounds/' + c.file))).digest('hex'), c.sha256);
  }
  assert.equal(library.sources.S170.license, 'CC-BY 3.0');
  assert.equal(library.sources.S170.creator, 'spookymodem');
  for (const cue of ['pack-open', 'pack-close']) assert(library.clips.filter(c => c.cue === cue).every(c => c.source === 'S171'));
  assert.deepEqual(library.clips.filter(c => c.cue === 'cloth').map(c => c.member), ['Cloth/Cloth_04.wav', 'Cloth/Cloth_05.wav', 'inventory_sound_effects/cloth-inventory.wav', 'inventory_sound_effects/leather_inventory.wav']);
  assert.equal(library.sources.S184.license, 'CC-BY-SA 4.0');
  assert.equal(library.sources.S190.license, 'CC-BY-NC 4.0');
  console.log('ok listening-room catalogue, all 67 candidates (with the three cataphile whimpers), attribution and selected zipper/cloth stay in sync');
}
{
  const { S } = setup(), edits = JSON.parse(readFileSync(at('sounds/edits.json')));
  const files = Object.values(S.RECORDED || S.FILES).flat();
  // ElevenLabs takes (AI-SOUND-BRIEF.md) live apart from the recordings' edits: each one listed is there
  for (const f of Object.values(S.FILES).flat().filter(f => f.startsWith('generated/'))) assert(readdirSync(at('sounds/generated/')).includes(f.slice(10)), f);
  assert.equal(files.length, 221);
  assert.deepEqual([...files].sort(), edits.clips.map(c => c.file).sort());
  assert.deepEqual([...files].sort(), readdirSync(at('sounds/')).filter(f => /\.(wav|mp3)$/.test(f)).sort());
  for (const clip of edits.clips) {
    const b = readFileSync(at('sounds/' + clip.file));
    assert.equal(createHash('sha256').update(b).digest('hex'), clip.sha256);
    if (clip.role && clip.role.endsWith('-music')) {
      assert(clip.duration > 30, 'full music track');
      assert(clip.role === 'title-music' ? !clip.floors.length : clip.floors.length, 'title music stays outside floor pools');
      assert(b.toString('ascii', 0, 3) === 'ID3' || (b[0] === 255 && (b[1] & 224) === 224), 'music is MP3');
      continue;
    }
    assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WAVE');
    let offset = 12, peak = 0, peakFrame = 0, frames = 0;
    while (offset + 8 <= b.length) {
      const size = b.readUInt32LE(offset + 4);
      if (b.toString('ascii', offset, offset + 4) === 'data') {
        frames = size / 2;
        for (let i = 0; i < frames; i++) {
          const sample = Math.abs(b.readInt16LE(offset + 8 + i * 2));
          if (sample > peak) { peak = sample; peakFrame = i; }
        }
        break;
      }
      offset += 8 + size + (size % 2);
    }
    assert(peak > 100 && peak < 25000, clip.file + ' contains audible PCM with headroom');
    if (/^choir-prayer-/.test(clip.cue)) {
      let energy = 0; for (let i = offset + 8; i < offset + 8 + frames * 2; i += 2) energy += b.readInt16LE(i) ** 2;
      assert(Math.sqrt(energy / frames) > 1300, 'each prayer has active audible speech, not a breath-only excerpt');
      assert(clip.processing.includes('atempo=1.4'), 'prayers use the urgent tempo');
    }
    if (clip.fade_out != null) {
      // Re-cut 2026-12-02 (Ric: the clips he had not picked "feel off"). Round-number cuts
      // had begun up to three seconds early or held only boosted silence; a re-cut clip
      // reaches a fifth of its peak within 80 ms and is not mostly hiss below it.
      let first = 0; while (first < frames && Math.abs(b.readInt16LE(offset + 8 + first * 2)) < peak / 5) first++;
      assert(first / 22050 < .08, clip.file + ' starts on its sound, not before it');
      assert(clip.gain <= 12 && peak > 6000, clip.file + ' holds the event itself, not boosted noise');
    }
    if (clip.cue === 'phone-connect') assert(peak > 15000, 'phone connection is an audible contact');
    if (clip.cue === 'hall-bell') assert.equal(clip.source, 'S187', 'clean isolated bell replaces the crowd recording');
    if (clip.cue === 'water-drips') {
      assert(frames / 22050 <= 1.4 && clip.source === 'S180', 'the last selected Ambient Water Drips file replaces the old sequence');
      assert.equal(clip.loop_seam, false, 'the drop is a contact, not a loop');
    }
    if (/^(stone|dust|mud|water)-(walk|run)$/.test(clip.cue)) {
      // Ric rejected extra air, a squeak and coarse box-breaking gravel (2026-12-01).
      // Keep contacts prompt and short; checksum validation alone permits a bad recut.
      assert.equal(clip.rate, 1, 'player contacts retain their recorded pitch');
      assert(peakFrame / 22050 < .1, clip.file + ' lands promptly without a long lead-in');
      assert(frames / 22050 <= (clip.cue.endsWith('-run') ? .32 : .43), clip.file + ' avoids a long handling tail');
      if (clip.cue.startsWith('dust-')) assert.equal(clip.source, 'S170', 'dust uses Ric\'s selected OpenGameArt recording');
      // Ric (2026-12-02): S170 on stone "doesnt sound like footsteps at all".
      if (clip.cue.startsWith('stone-')) assert.equal(clip.source, clip.cue === 'stone-walk' ? 'S036' : 'S037', 'stone uses boot steps on concrete');
      if (clip.cue.startsWith('water-')) assert.equal(clip.source, 'S133', 'selected shoe splashes replace the squeaky take');
    }
  }
  console.log('ok all 221 shipped recordings match the cue list, edit record, PCM headroom and checksums');
}
{
  for (const floor of ['stone', 'dust', 'mud']) for (const pace of ['walk', 'hurry']) {
    let seed = 0x12345;
    const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
    const { s, world, audios } = setup(false, random); s.unlock(); const picks = [];
    for (let i = 0; i < 240; i++) {
      s.event({ type: 'step', who: i % 2, x: 0, y: 0, level: 0, floor, pace }, world);
      picks.push(Number(audios.at(-1).url.match(/-(\d)\.wav$/)[1]));
    }
    if (floor === 'dust' && pace === 'hurry') assert(picks.every(i => i === 1), 'dust running has one consistent contact');
    else {
      assert(picks.every((v, i) => !i || v !== picks[i - 1]), 'multi-take footsteps avoid immediate repeats');
      assert(picks.some((v, i) => i > 3 && v !== picks[i - 3]), 'steps do not follow a fixed three-contact order');
      if (floor === 'stone') {
        assert.equal(new Set(picks).size, pace === 'walk' ? 5 : 6, 'every stone step is used (the remade takes, 2026-12-05: five walking, six running)');
      }
      if (floor === 'mud') assert.equal(new Set(picks).size, 4, 'all mud takes are available');
    }
  }
  console.log('ok random stone/mud/dust walking with repeat control and consistent dust running');
}
{
  const { s, p, world, audios } = setup();
  s.play('light-switch'); assert.equal(audios.length, 0, 'silent before gesture'); s.unlock();
  for (const floor of ['stone', 'dust', 'mud', 'water']) for (const pace of ['walk', 'hurry', 'careful']) {
    s.event({ type: 'step', who: 0, x: 0, y: 0, level: 0, floor, pace }, world);
    assert(audios.at(-1).url.includes(floor + '-' + (pace === 'hurry' ? 'run' : 'walk')));
    if (pace === 'careful') assert(audios.at(-1).volume < .12);
  }
  const count = audios.length;
  s.event({ type: 'step', who: 0, x: 0, y: 0, level: 0, floor: 'stone', crawl: true }, world);
  s.event({ type: 'step', who: 1, x: 0, y: 0, level: 1, floor: 'stone' }, world);
  s.event({ type: 'step', who: 1, x: 100, y: 0, level: 0, floor: 'stone' }, world);
  s.event({ type: 'switched', who: 1 }, world);
  assert.equal(audios.length, count, 'crawl, another floor, distant steps and private actions are silent');
  s.event({ type: 'landed', who: 1, what: 'can', x: 3, y: 0, level: 0 }, world);
  assert(audios.at(-1).url.includes('tin-land') && audios.at(-1).volume < .4);
  s.event({ type: 'smash', who: 1, x: 3, y: 0, level: 1 }, world);
  assert(audios.at(-1).url.includes('tin-land'), 'other-floor impact is silent');
  s.setVolume(0); assert(audios.every(a => a.paused), 'mute stops existing voices immediately');
  s.play('light-switch'); assert.equal(audios.length, count + 1);
  s.setVolume(.5); s.play('light-switch'); assert(audios.at(-1).played);
  s.active(false); assert(audios.every(a => a.paused));
  s.active(true); p.out = true; const n = audios.length; s.play('light-switch'); assert.equal(audios.length, n);
  console.log('ok actual surface/pace routing, private cues, distance, floors, crawling, mute and hidden/surface silence');
}
{
  const { s, world, audios } = setup(); s.unlock();
  for (const floor of ['stone', 'dust', 'mud', 'water']) {
    s.play(floor + '-run', 0, 0, 0); const original = audios.at(-1).volume;
    for (const who of [0, 1]) {
      s.event({ type: 'step', who, x: 0, y: 0, level: 0, floor, pace: 'hurry' }, world);
      assert.equal(audios.at(-1).volume, original * .25, 'both local and remote player sprints use the further reduced gain');
      s.event({ type: 'step', who, x: 0, y: 0, level: 0, floor, pace: 'walk' }, world);
      assert.equal(audios.at(-1).volume, original * .5, 'walking is also half as loud as before the latest request');
      s.event({ type: 'step', who, x: 0, y: 0, level: 0, floor, pace: 'careful' }, world);
      assert.equal(audios.at(-1).volume, original * .14, 'careful feet retain their quieter balance');
      const count = audios.length;
      s.event({ type: 'step', who, x: 0, y: 0, level: 0, floor, pace: 'hurry', squeeze: true }, world);
      assert.equal(audios.length, count, 'squeezing uses body movement rather than ordinary boots');
    }
    s.play(floor + '-run', 0, 0, 0);
    assert.equal(audios.at(-1).volume, original, 'shared recordings retain their base gain outside player steps');
  }
  const levels = [];
  for (const x of [1, 10, 19]) {
    s.event({ type: 'step', who: 1, x, y: 0, level: 0, floor: 'stone', pace: 'hurry' }, world);
    levels.push(audios.at(-1).volume);
  }
  assert(levels[0] > levels[1] && levels[1] > levels[2], 'remote feet fade continuously with proximity');
  const n = audios.length;
  s.event({ type: 'step', who: 1, x: 20, y: 0, level: 0, floor: 'stone', pace: 'hurry' }, world);
  assert.equal(audios.length, n, 'sprinting is inaudible at its 20 m cutoff');
  console.log('ok quieter player walking, sprinting and careful steps on every surface and near/middle/far proximity');
}
{
  const { s, p, audios } = setup(); s.unlock();
  s.play('thing-step', 12, 0, 0); const a = audios.at(-1), distant = a.volume;
  p.x = 10; s.tick(); assert(a.volume > distant, 'a creature gets louder as the listener approaches');
  p.level = 1; s.tick(); assert(a.paused, 'crossing floors stops an active creature sound');
  console.log('ok live proximity follows listener movement and floor changes');
}
{
  const { s, p, pending, started, pans } = setup(true); s.unlock(); await flush();
  const ring = { id: 'moving-phone', name: 'phone-ring', x: 4, y: 0, level: 0 };
  s.keep([ring]); await flush();
  p.x = 100; ring.x = 99; s.keep([ring]); s.tick();
  pending.forEach(resolve => resolve({})); await flush();
  assert.equal(started.length, 1, 'late decoding uses the moving source\'s current distance');
  assert.equal(pans.at(-1).pan.value, -1 / 6, 'late decoding also starts at the current stereo position');
  console.log('ok moving sources retain correct proximity and direction while loading');
}
{
  const { s, S, audios, p } = setup(); s.unlock();
  S.FILES['phone-ring'] = ['light-switch-1.wav']; // exercise a future looping cue without assigning it in the game
  const ring = { id: 'phone', name: 'phone-ring', x: 1, y: 0, level: 0 };
  s.keep([ring]); s.keep([ring]); assert.equal(audios.length, 1); assert(audios[0].loop);
  p.x = 100; s.tick(); assert(audios[0].paused); p.x = 0;
  s.keep([ring]); assert.equal(audios.length, 2); s.keep([]); assert(audios[1].paused);
  for (let i = 0; i < 100; i++) s.play('light-switch');
  assert(audios.filter(a => !a.paused).length <= 32, 'voice bound'); s.stop(); assert(audios.every(a => a.paused));
  console.log('ok persistent loops, distance cleanup, bounded voices and stop');
}
{
  const { s, S, pending, started, loads } = setup(true); s.unlock(); await flush();
  const warm = new Set(Object.entries(S.FILES).filter(([n]) => !S.CUES[n].stream && (!S.CUES[n].loop || S.CUES[n].warm)).flatMap(([, f]) => f)).size; // files, not cues: two cues may share one (the machines')
  /* the title's and paper's cuts at once, the rest three at a time (2026-12-20): never all two hundred together */
  const ui = Object.entries(S.FILES).filter(([n]) => !S.CUES[n].stream && (S.CUES[n].ui || S.CUES[n].title)).flatMap(([, f]) => f).length;
  assert.equal(loads.length, ui + 3, 'the first click asks for the small cuts and three more, not everything');
  for (let i = 0; i < 400 && pending.length; i++) { pending.splice(0).forEach(resolve => resolve({})); await flush(); }
  assert.equal(loads.length, warm, 'gesture warms actions and critical warnings once');
  assert(!loads.some(f => f.includes('choir-song')), 'long music is loaded only near the encounter');
  s.play('light-switch'); s.stop(); pending.forEach(resolve => resolve({})); await flush();
  assert.equal(started.length, 0, 'a decode completing after leaving cannot play');
  s.play('light-switch'); await flush(); assert.equal(started.length, 1);
  s.setVolume(0); assert(started[0].stopped); s.unlock(); assert.equal(loads.length, warm);
  console.log('ok real Web Audio path: cached loads, canceled pending playback and immediate mute');
}
{ // a monster switched off in mobs.js is never heard, so its sounds are never fetched up front (2026-12-20)
  const audio = { Audio: class { play() { return Promise.resolve(); } pause() {} removeAttribute() {} load() {} } };
  class AC { constructor() { this.destination = { connect() {} }; this.state = 'running'; this.currentTime = 0; }
    createGain() { return { connect() {}, gain: { value: 0 } }; } decodeAudioData() { return Promise.resolve({}); } }
  const loads = [], self = { ...audio, AudioContext: AC, CatacombsMobs: { MOBS: { ankou: { off: true }, wisp: { off: true }, thing: {} } } };
  const env = { self, setTimeout, clearTimeout, setInterval, clearInterval, Date, fetch: url => { loads.push(url); return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }); } };
  vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
  vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
  vm.runInNewContext(src, env);
  await self.CatacombsSounds.create({ listener: () => ({ id: 0, x: 0, y: 0, level: 0 }), native: false }).unlock();
  assert(!loads.some(u => /ankou|scythe|cart-creak|wisp/.test(u)), 'nothing of the Ankou or the wisp');
  assert(loads.some(u => /thing-/.test(u)), 'a monster that is on is still warmed');
  console.log('ok switched-off monsters are not downloaded');
}
{
  const w = C.create(map, { above: true, game: 1 }), p = w.me;
  w.goDown(p, w.entrances[0].id); p.climb = 0; w.take();
  w.toggle(p); assert(w.take().some(e => e.type === 'switched'));
  p.charge = 0; w.toggle(p); assert(!w.take().some(e => e.type === 'switched'), 'failed switch makes no click');
  p.charge = .1; assert.equal(w.change(p), true); assert(w.take().some(e => e.type === 'changing'));
  for (let i = 0; i < 330; i++) w.tick(1 / 120, {});
  assert(w.take().some(e => e.type === 'fresh'), 'battery completion is distinct from opening');
  const q = w.join(); Object.assign(q, { out: false, climb: 0, x: p.x + .05, y: p.y }); p.arm = 'bar'; p.look = 0; w.take();
  w.strike(p); assert(!w.take().some(e => e.type === 'impact' && e.targets.includes(q.id)), 'no friendly fire: a swing through another player is no contact and no impact');
  console.log('ok successful actions emit their cues; failed actions do not');
}
{
  const { s, p, world, audios } = setup(); s.unlock();
  s.event({ type: 'scream', level: 0, x: 3, y: 0 }, world);
  assert(audios.at(-1).url.includes('acolyte-scream'), 'a broadcast scream with no who is audible');
  s.event({ type: 'scream', level: 1, x: 3, y: 0 }, world);
  assert.equal(audios.length, 1, 'broadcasts respect floors');
  p.dead = 4; s.event({ type: 'killed', who: p.id }, world);
  assert(audios.at(-1).url.includes('body-fall'), 'the fatal hit can finish audibly');
  console.log('ok broadcast creature events and fatal-hit tails');
}
{
  const open = readFileSync(at('sounds/pack-open-1.wav')), close = readFileSync(at('sounds/pack-close-1.wav'));
  assert.equal(open.length, close.length);
  for (let i = 44; i < open.length; i += 2) assert.equal(open.readInt16LE(i), close.readInt16LE(close.length - (i - 44) - 2));
  const { s, p, world, audios } = setup(); s.unlock();
  for (const mode of ['crawl', 'squeeze']) {
    p[mode] = true; p.speed = 1; s.scene(world);
    assert(audios.some(a => /crawl-drag/.test(a.url) && a.loop && !a.paused), 'crawling and squeezing share the same movement bed');
    p[mode] = false; p.speed = 0; s.scene(world);
    assert(audios.filter(a => /crawl-drag/.test(a.url)).every(a => a.paused), 'stopping movement stops the shared scrape');
  }
  console.log('ok exact reversed zipper and identical crawling/squeezing movement');
}
{
  const { s, p, audios } = setup(); p.out = true;
  s.title(true); assert.equal(audios.length, 0, 'title music waits for a gesture');
  s.unlock(); s.title(true); assert(audios.at(-1).url.includes('music-title'));
  const title = audios.at(-1), count = audios.length; s.title(true); assert.equal(audios.length, count, 'title music is not restarted each frame');
  // entering the game fades the title music out rather than cutting it (2026-12-10, "make it slowly go out")
  title.volume = .5; s.title(false); assert(!title.paused, 'the title music is not cut dead');
  await new Promise(r => setTimeout(r, 1300)); assert(title.volume < .5 && !title.paused, 'it fades');
  await new Promise(r => setTimeout(r, 1900)); assert(title.paused, 'entering the game stops title music, once faded');
  s.title(true); const again = audios.at(-1); again.volume = .5; s.title(false); s.title(true);
  assert(again.paused, 'going back to the title before the fade ends stops the old voice, so two never play');
  s.title(true); s.active(false); assert(audios.every(a => a.paused), 'hidden tab stops title music');
  s.active(true); s.title(true); s.setVolume(0); assert(audios.every(a => a.paused), 'zero volume immediately mutes title music');
  console.log('ok title music gesture, single voice, play transition, hidden tab and mute');
}
{
  // no Web Audio voice starts or stops dead: loops ramp in, and every early stop ramps to silence first
  const ramps = [];
  const { s, p, audios, started, pending } = setup(true); s.unlock(); await new Promise(r => setTimeout(r, 0));
  pending.splice(0).forEach(r => r({ duration: 4 }));
  const loopV = s.play('torch-crackle', 1, 0, 0, 1, true); await new Promise(r => setTimeout(r, 0)); pending.splice(0).forEach(r => r({ duration: 4 })); await new Promise(r => setTimeout(r, 0));
  assert(loopV && loopV.source, 'the loop started'); const G = loopV.gain.gain;
  assert.deepEqual(G.calls.slice(0, 2).map(c => c[0]), ['set', 'ramp'], 'a loop ramps in from silence');
  s.keep([]); s.stop();
  assert(G.calls.some(c => c[0] === 'ramp' && c[1] === 0), 'and ramps to silence before it stops');
  assert(typeof loopV.source.stopAt === 'number' && loopV.source.stopAt > 0, 'it stops after the ramp, not at once');
  console.log('ok loops ramp in and every stop declicks');
}
// The scene observer is exercised with exact phases, then with a real saved
// world. These are playback promises, independent of movement/AI implementation.
function sceneWorld() {
  const g = setup(); g.s.unlock();
  Object.assign(g.world, { time: 10, END: { level: 3, x: 20, y: 20, r: 9.5 },
    sees: () => false, open: () => true, mobs: { state: {}, seat: () => ({}) } });
  return g;
}
{
  const env = { self: {} };
  vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
  vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
  const music = env.self.CatacombsFloorMusic, heard = new Set();
  assert.equal(music.length, 7, 'all selected songs, including both Dark Cavern variants');
  for (let level = 0; level < 4; level++) {
    const pool = music.filter(t => t.floors.includes(level)); assert(pool.length >= 2);
    for (let index = 0; index < pool.length; index++) {
      let kept = [], calls = 0;
      const read = env.self.CatacombsSoundScene({ music, random: () => calls++ ? (index + .5) / pool.length : 0,
        mix() {}, play() {}, cancel() {}, keep(list) { kept = list; } }).read;
      const p = { id: 0, level, x: 0, y: 0 }, world = { me: p, time: 0, levels: [{}], floorAt: () => 'stone' };
      const song = () => kept.find(o => o.id === 'local:floor-music');
      read(world); assert(!song(), 'enter a floor in silence');
      world.time = 29; read(world); assert(!song(), 'initial quiet gap is not skipped');
      world.time = 30; read(world); const chosen = song(); assert.equal(chosen.name, pool[index].cue); heard.add(chosen.name);
      world.time = 34; read(world); assert.equal(song().gain, .5, 'music fades in over eight seconds');
      p.x = 1000; p.y = -2000; world.time = 40; read(world); assert.equal(song().name, chosen.name, 'area/coordinates cannot choose a different song');
      world.time = 30 + pool[index].duration - 4; read(world); assert(Math.abs(song().gain - .5) < 1e-6, 'full track fades out');
      world.time = 30 + pool[index].duration; read(world); assert(!song(), 'silence follows a complete track');
      world.time += 59; read(world); assert(!song(), 'a full quiet interval separates tracks');
      world.time += 200; read(world); assert.notEqual(song().name, chosen.name, 'next random choice avoids immediately repeating the same song');
      p.level = (level + 1) % 4; read(world); assert(!song(), 'changing floor cancels music and restarts the quiet gap');
    }
  }
  assert.equal(heard.size, 7, 'every selected song is reachable in its floor pool');
  console.log('ok random full songs use floors only, with fades, silence, no immediate repeats and floor-change cleanup');
}
// The Borrowed's steps a beat behind yours: only for the first 8 to 10 minutes of a visit (Ric, 2026-12-16)
{
  const env = { self: {} };
  vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
  vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
  const echoesAt = (born, at) => {
    let played = 0;
    const read = env.self.CatacombsSoundScene({ music: [], random: () => .5, mix() {}, play(n) { if (/-walk$/.test(n)) played++; }, cancel() {}, keep() {} }).read;
    const p = { id: 0, level: 1, x: 0, y: 0, steps: 0, speed: 1.3 }, m = { who: 0, level: 1, x: 3, y: 0, born, gait: 0, phase: 'walk' };
    const world = { me: p, players: [p], time: at, levels: [{}, {}], floorAt: () => 'stone', mobs: { state: { borrowed: [m] } } };
    read(world); for (let k = 1; k <= 8; k++) { p.steps = k; world.time = at + k * .5; read(world); world.time += .3; read(world); }
    return played;
  };
  for (const born of [0, 37.5, 1234.2]) {
    assert(echoesAt(born, born + 60) >= 6, 'a minute into a visit, each step comes again');
    assert(echoesAt(born, born + 7.9 * 60) >= 6, 'and just under eight minutes in');
    assert.equal(echoesAt(born, born + 10.1 * 60), 0, 'past ten minutes, none');
  }
  console.log('ok the Borrowed echoes your steps for the first 8 to 10 minutes of a visit only');
}
{
  const { s, audios, loads, S } = setup(true); s.unlock(); await flush();
  const cue = Object.keys(S.FILES).find(n => n.startsWith('music-'));
  s.play(cue, null, null, 0, 1, true); await flush();
  assert(audios.some(a => a.url.endsWith('.mp3') && a.played), 'full songs use streaming media playback');
  assert(!loads.some(f => f.endsWith('.mp3')), 'long songs never enter the Web Audio decode cache');
  s.setVolume(0); assert(audios.every(a => a.paused), 'mute immediately stops streamed songs');
  console.log('ok long floor songs stream without decoded-buffer accumulation and stop on mute');
}
{
  for (const level of [0, 2]) for (const floor of ['stone', 'water', 'mud']) {
    const { s, p, world, audios } = sceneWorld();
    p.level = level; world.floorAt = () => floor;
    const wet = floor === 'water' || (level === 2 && floor === 'mud'), times = [];
    const drops = () => audios.filter(a => a.url.includes('water-drips'));
    for (let time = 0; time <= 300; time++) {
      const before = drops().length;
      world.time = time; s.scene(world);
      assert(audios.some(a => a.url.includes('room-tone') && !a.paused), 'quiet room tone remains');
      if (drops().length > before) {
        const gap = time - (times.at(-1) || 0);
        assert(gap >= (wet ? 25 : 60) && gap <= (wet ? 35 : 90), 'isolated drops have long gaps appropriate to the ground');
        assert.equal(drops().at(-1).loop, false, 'drop never loops'); times.push(time);
      }
      const count = drops().length; s.scene(world);
      assert.equal(drops().length, count, 'repeated frames cannot retrigger the drop');
    }
    assert(times.length >= (wet ? 8 : 3), 'drops remain audible, rather than being removed');
    const count = drops().length; world.time += 1000; s.scene(world);
    assert.equal(drops().length, count + 1, 'a time jump plays one drop without a catch-up burst');
  }
  console.log('ok isolated water drops are sparse, never loop, and never burst on repeated frames or time jumps');
}
{
  const { s, world, audios } = sceneWorld();
  const c = { level: 0, x: 2, y: 0, phase: 'sing', t: 0, inside: [], R: 5 };
  world.mobs.state.choir = [c]; s.scene(world); assert(audios.some(a => a.url.includes('choir-song') && !a.paused));
  c.phase = 'look'; s.scene(world); assert(audios.filter(a => a.url.includes('choir-song')).every(a => a.paused), 'song stops on first entry');
  c.phase = 'pray'; c.t = 2; c.inside = [0]; s.scene(world);
  assert.equal(audios.filter(a => /choir-prayer/.test(a.url) && !a.paused).length, 7);
  c.phase = 'black'; s.scene(world); s.event({ type: 'switched', who: 0 }, world); s.tick();
  assert(audios.every(a => a.paused), 'first blackout is unfilled');
  c.phase = 'red'; c.t = 8; s.scene(world); assert(audios.some(a => a.url.includes('choir-laugh') && !a.paused));
  c.phase = 'black2'; s.scene(world); s.tick(); assert(audios.every(a => a.paused), 'all sources stop for four seconds of silence');
  c.phase = 'after'; s.scene(world); s.event({ type: 'closeup', who: 0, n: 16 }, world);
  assert(audios.at(-1).url.includes('choir-scream'));
  console.log('ok Choir song, entry stop, seven prayer layers, laugh and both exact silence phases');
}
{
  const { s, p, world, audios } = sceneWorld();
  p.hum = { t: 0 }; s.scene(world);
  assert(audios.some(a => a.url.includes('hum-1-')));
  p.hum.t = .99; const n = audios.length; s.scene(world); assert.equal(audios.length, n);
  p.hum.t = 1; s.scene(world); assert(audios.at(-1).url.includes('hum-2-'));
  p.hum.t = 2; s.scene(world); assert(audios.at(-1).url.includes('hum-3-'));
  p.swap = 1; s.scene(world); assert(audios.filter(a => /hum-[123]-/.test(a.url)).every(a => a.paused));
  p.swap = 0; p.hum = null; s.scene(world);
  assert(!audios.some(a => /hum-[123]-/.test(a.url) && !a.paused));
  console.log('ok private three-note warning on simulation seconds, canceled for batteries and rescue');
}
{
  const { s, world, audios } = sceneWorld();
  const a = { x: 1, y: 0, cx: 0, cy: 0, gait: 0, level: 0, phase: 'walk' };
  world.mobs.state.ankou = [a]; s.scene(world); a.x += .1; a.gait += .1; s.scene(world);
  assert(audios.some(v => v.url.includes('cart-creak') && !v.paused));
  a.phase = 'stop'; s.scene(world); assert(audios.filter(v => /cart-creak|ankou-fiddle/.test(v.url)).every(v => v.paused));
  const r = { x: 2, y: 0, level: 0, phase: 'reading' }; world.mobs.state.reader = [r]; s.scene(world);
  assert(audios.some(v => v.url.includes('reader-whisper') && !v.paused));
  r.phase = 'looks'; s.scene(world); assert(audios.filter(v => v.url.includes('reader-whisper')).every(v => v.paused));
  console.log('ok the Ankou stops creak and fiddle before turning; the reader stops whispering when looking up');
}
{
  const { s, world, audios } = sceneWorld();
  world.mobs.state.dust = [{ x: 1, y: 0, level: 0, rattle: true, t: world.time }];
  s.scene(world); assert(audios.some(a => a.url.includes('bones-rattle')), 'the warning is heard before skeletons wake');
  const n = audios.filter(a => a.url.includes('bones-rattle')).length; s.scene(world);
  assert.equal(audios.filter(a => a.url.includes('bones-rattle')).length, n, 'particle density does not spam the warning');
  console.log('ok the wall-dead warning is audible before emergence and is rate limited');
}
{
  const { s, p, world, audios } = sceneWorld(); p.level = 3; p.x = p.y = 20;
  s.scene(world); const n = audios.filter(v => v.url.includes('hall-bell')).length;
  s.scene(world); s.event({ type: 'switched', who: 0 }, world); s.tick();
  assert.equal(n, 1); assert.equal(audios.filter(v => v.url.includes('hall-bell')).length, 1);
  assert(audios.filter(v => !v.paused).every(v => v.url.includes('hall-bell')), 'hall has its entry bell then silence');
  console.log('ok final-hall entry bell is once per entry, with no bed or exit-music substitute');
}
{
  const { S } = setup(); const w = C.create(map, { above: true, game: 4 }); w.goDown(w.me, w.entrances[0].id);
  const s = S.create({ listener: () => w.me, native: true, quiets: false }); s.unlock();
  const before = w.save(); s.scene(w, 1 / 60); s.scene(w, 1 / 60);
  assert(w.save() === before, 'listening changes no saved state, dice or multiplayer fingerprint');
  const control = C.create(map, { above: true, game: 4 }); control.load(before);
  for (let i = 0; i < 180; i++) { const input = { mx: 1, my: 0, pace: 'walk' }; w.tick(1 / 60, input); s.scene(w, 1 / 60); control.tick(1 / 60, input); }
  assert(w.save() === control.save(), 'a populated world also keeps its complete fingerprint while listening');
  console.log('ok observing the real world is byte-identical to not observing it');
}
{ // docs/MUSIC.md (Ric, 2026-12-04: "i mean really do 1-7"; "what about all of floor 2. and floor 3?")
  const playing = (audios, cue) => audios.some(a => a.url.includes(cue) && !a.paused);
  // 2, 3: the threat drone and the riser answer to any hunting thing, here the buried man on floor 3
  { const g = setup(false, () => .25, { quiets: false, mine: () => .99 }); g.s.unlock();
    const m = { level: 2, x: 12, y: 0, phase: 'walk', gait: 0 }; g.p.level = 2; g.world.levels = [{}, {}, {}];
    Object.assign(g.world, { time: 10, sees: () => false, open: () => true, mobs: { state: { buried: [m] }, seat: () => ({}) } });
    for (let t = 10; t < 20; t += .5) { g.world.time = t; g.s.scene(g.world, .5); }
    assert(playing(g.audios, 'menace-low'), 'something awake near you raises the low drone');
    assert(!playing(g.audios, 'menace-high') && !g.audios.some(a => a.url.includes('chase-riser')), 'but only a hunt brings the strings and the riser');
    m.phase = 'chase'; for (let t = 20; t < 30; t += .5) { g.world.time = t; g.s.scene(g.world, .5); }
    assert.equal(g.audios.filter(a => a.url.includes('chase-riser')).length, 1, 'the riser plays once, when the hunt starts');
    assert(playing(g.audios, 'menace-high'), 'hunted, the high strings come in');
    m.phase = 'walk'; g.world.time = 31; g.s.scene(g.world, 1); m.phase = 'chase'; g.world.time = 32; g.s.scene(g.world, 1);
    assert.equal(g.audios.filter(a => a.url.includes('chase-riser')).length, 1, 'and not again within 25 s');
    m.phase = 'sleep'; m.x = 100; for (let t = 32; t < 90; t += 1) { g.world.time = t; g.s.scene(g.world, 1); }
    assert(!playing(g.audios, 'menace-low'), 'with nothing about, the drone dies away');
    g.p.level = 0; m.level = 0; m.x = 10; m.phase = 'chase'; g.world.levels = [{}]; g.world.time = 0;
    for (let t = 0; t < 5; t += .5) { g.world.time = t; g.s.scene(g.world, .5); }
    assert.equal(g.audios.filter(a => a.url.includes('chase-riser')).length, 1, 'a hunt already on when you arrive is not a new one'); }
  // 1: false quiets, with nothing near, silence the room exactly as the King does, and the drips come back first
  { const g = setup(false, () => .25, { quiets: true, mine: () => 0 }); g.s.unlock(); g.p.level = 1; g.world.levels = [{}, {}];
    Object.assign(g.world, { time: 0, sees: () => false, open: () => true, mobs: { state: {}, seat: () => ({}) } });
    for (let t = 0; t <= 179; t++) { g.world.time = t; g.s.scene(g.world, 1); }
    assert(playing(g.audios, 'room-tone'), 'the room is as it was');
    g.world.time = 181; g.s.scene(g.world, 1); assert(!playing(g.audios, 'room-tone'), 'then, for no reason, it goes quiet');
    const drops = g.audios.filter(a => a.url.includes('water-drips')).length;
    g.world.time = 191; g.s.scene(g.world, 1);
    assert(playing(g.audios, 'room-tone') && g.audios.filter(a => a.url.includes('water-drips')).length === drops + 1, 'and comes back, drips first, ten seconds on'); }
  // 4: the exit track plays over the award even on the silent surface, once, and stops when the award closes
  { const g = setup(false, () => .25, { quiets: false, musicFade: .1 }); g.s.unlock(); g.p.out = true; g.s.active(true); g.s.award(true); g.s.award(true);
    assert.equal(g.audios.filter(a => a.url.includes('music-exit')).length, 1, 'the exit track plays once over the award');
    g.audios.forEach(a => { a.volume = .5; }); g.s.award(false); await new Promise(r => setTimeout(r, 250));
    assert(g.audios.filter(a => a.url.includes('music-exit')).every(a => a.paused), 'and goes out when it closes'); }
  // 5: the crypt's swell starts with the crown and stops dead with the last torch
  { const g = setup(); g.s.unlock(); g.p.level = 2; const torches = [{ doused: false }, { doused: false }];
    const world = { crown: { torches: () => torches } };
    g.s.event({ type: 'crowntaken', who: 0, level: 2, x: 2, y: 0 }, world); assert(playing(g.audios, 'crypt-swell'), 'the swell starts');
    torches[0].doused = true; g.s.event({ type: 'torchout', level: 2, x: 2, y: 0 }, world); assert(playing(g.audios, 'crypt-swell'), 'it keeps on while one burns');
    torches[1].doused = true; g.s.event({ type: 'torchout', level: 2, x: 2, y: 0 }, world); assert(!playing(g.audios, 'crypt-swell'), 'and stops dead with the last'); }
  // 6: every scare has three takes
  { const { S } = setup(); for (const cue of ['skeleton-scream', 'skeleton-rise', 'skeleton-attack', 'hooded-sting', 'lady-sting', 'wall-rattle', 'rock-knocks', 'deep-thud', 'chase-riser']) assert.equal(S.FILES[cue].length, 3, cue);
    assert(S.CUES['king-breath'].hrtf, '7: his breath is placed in front of or behind you'); }
  console.log('ok MUSIC.md: drone, riser, false quiets, exit track, crypt swell, three takes a scare');
}
// A download that fails on the way is tried again (2026-12-15: two hundred files asked for at once, one refused by the
// browser, and `mud-run-2` was silent for the whole game). Not again at once, but the next time it plays after RETRY;
// a file the site does not have (404) is never asked for again.
{
  let now = 1e6, refuse = 'network';
  const loads = [], started = [];
  const node = () => ({ connect() {}, disconnect() {}, gain: { value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, pan: { value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} } });
  class AC {
    constructor() { this.destination = node(); this.state = 'running'; this.currentTime = 0; }
    createGain() { return node(); } createStereoPanner() { return node(); } createDynamicsCompressor() { return { ...node(), threshold: node().gain, knee: node().gain, ratio: node().gain, attack: node().gain, release: node().gain }; } createWaveShaper() { return node(); }
    createBufferSource() { return { ...node(), start() { started.push(this); }, stop() {} }; }
    decodeAudioData() { return Promise.resolve({ duration: 1 }); }
  }
  const self = { Audio: class { play() { return Promise.resolve(); } pause() {} removeAttribute() {} load() {} }, AudioContext: AC };
  const env = { self, setTimeout, clearTimeout, setInterval, clearInterval, Date: { now: () => now },
    fetch: url => { loads.push(url); if (!/skull-tap/.test(url) || !refuse) return Promise.resolve({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) });
      return refuse === 'network' ? Promise.reject(new TypeError('net::ERR_NO_BUFFER_SPACE')) : Promise.resolve({ ok: false, status: 404 }); } };
  vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
  vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
  vm.runInNewContext(src, env);
  const p = { id: 0, x: 0, y: 0, level: 0, out: false, dead: 0 };
  const s = self.CatacombsSounds.create({ listener: () => p, native: false, random: () => .25 });
  const flushAll = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  const warmed = s.unlock(); s.active(true); await warmed; await flushAll(); // the warm-up runs three at a time: wait for all of it
  const asked = () => loads.filter(u => /skull-tap/.test(u)).length, a0 = asked();
  assert(a0 >= 1, 'the warm-up asks for it');
  s.play('skull-tap', 0, 0, 0); await flushAll();
  assert.equal(asked(), a0, 'played again at once, it is not asked for again straight away');
  now += 6000; refuse = null; const n0 = started.length;
  s.play('skull-tap', 0, 0, 0); await flushAll();
  assert.equal(asked(), a0 + 1, 'played after the wait, it is asked for again');
  s.play('skull-tap', 0, 0, 0); await flushAll();
  assert(started.length > n0, 'and once it comes it plays');
  assert.equal(asked(), a0 + 1, 'and it is kept: no third download');
  console.log('ok a sound that failed to download is asked for again the next time it plays');
}
// her humming in the black goes with it, if you die there
{ const env = { self: {} }; vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env); vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env); const cut = [];
  const read = env.self.CatacombsSoundScene({ music: [], random: () => .5, mix() {}, play() {}, cancel(t) { cut.push(t); }, keep() {} }).read, p = { id: 0, level: 1, x: 0, y: 0 };
  const world = { me: p, time: 1, levels: [{}, {}], floorAt: () => 'stone', works: { live: () => false, HER: { by: .4 }, state: { her: { ph: 'drag', prey: 0, hum: 0 } } } };
  try { read(world); } catch (e) {} assert(!cut.includes('hers:dark'), 'she hums while she has you'); p.dead = 9; world.time = 1.1; read(world); assert(cut.includes('hers:dark'), 'and not over your death'); console.log('ok her humming stops if you die in the black'); }
// a sound asked for by a name with no recording is silent and says nothing: the wall's "rattle" was, until 2026-12-24
{ const { S } = setup(); let n = 0;
  for (const d of ['draw/', 'page/']) for (const f of readdirSync(at(d)).filter(f => f.endsWith('.js') && f !== 'guide.js'))   // guide.js's go through papers.js's own names
    for (const [, cue] of readFileSync(at(d + f), 'utf8').matchAll(/(?:Sounds\.play|\.sound)\(\s*"([^"]+)"/g)) { n++; assert(S.FILES[cue]?.length, `${d}${f} plays "${cue}", which has no recording`); }
  assert(n > 25, 'the calls were found'); console.log('ok every sound the screens ask for has a recording'); }
console.log('catacombs sounds: all ok');
