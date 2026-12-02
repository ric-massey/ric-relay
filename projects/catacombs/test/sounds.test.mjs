// Real shipped clips plus playback lifecycle. No speakers, network or audio packages needed.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), C = require('../core.js'), map = require('../map-data.js');
const at = f => new URL('../' + f, import.meta.url), src = readFileSync(at('sounds.js'), 'utf8');
function setup(web = false) {
  const audios = [], started = [], pending = [], loads = [];
  class Audio {
    constructor(url) { this.url = url; audios.push(this); }
    play() { this.played = true; return Promise.resolve(); }
    pause() { this.paused = true; }
    removeAttribute() {} load() {}
  }
  const parameter = () => ({ value: 0, setTargetAtTime(v) { this.value = v; } });
  const node = () => ({ connect() {}, disconnect() {}, gain: parameter(), pan: parameter() });
  class AC {
    constructor() { this.destination = node(); this.state = 'running'; this.currentTime = 0; }
    createGain() { return node(); } createStereoPanner() { return node(); }
    createBufferSource() { return { ...node(), start() { started.push(this); }, stop() { this.stopped = true; } }; }
    decodeAudioData() { return new Promise(resolve => pending.push(resolve)); }
  }
  const self = { Audio, ...(web ? { AudioContext: AC } : {}) };
  vm.runInNewContext(src, { self, fetch: url => { loads.push(url); return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }); }, Date });
  const p = { id: 0, x: 0, y: 0, level: 0, out: false, dead: 0 };
  const s = self.CatacombsSounds.create({ listener: () => p, native: !web });
  const world = { me: p, players: [p, { ...p, id: 1 }], levels: [{}], floorAt: () => 'mud' };
  return { s, p, world, S: self.CatacombsSounds, audios, started, pending, loads };
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
{
  const { S } = setup(), edits = JSON.parse(readFileSync(at('sounds/edits.json')));
  const files = Object.values(S.FILES).flat();
  assert.equal(files.length, 48);
  assert.deepEqual([...files].sort(), edits.clips.map(c => c.file).sort());
  assert.deepEqual([...files].sort(), readdirSync(at('sounds/')).filter(f => f.endsWith('.wav')).sort());
  for (const clip of edits.clips) {
    const b = readFileSync(at('sounds/' + clip.file));
    assert.equal(createHash('sha256').update(b).digest('hex'), clip.sha256);
    assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 8, 12), 'WAVE');
    let offset = 12, peak = 0;
    while (offset + 8 <= b.length) {
      const size = b.readUInt32LE(offset + 4);
      if (b.toString('ascii', offset, offset + 4) === 'data') {
        for (let i = offset + 8; i + 1 < offset + 8 + size; i += 2) peak = Math.max(peak, Math.abs(b.readInt16LE(i)));
        break;
      }
      offset += 8 + size + (size % 2);
    }
    assert(peak > 100 && peak < 25000, clip.file + ' contains audible PCM with headroom');
  }
  console.log('ok all 48 shipped recordings match the cue list, edit record and checksums');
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
  const { s, pending, started, loads } = setup(true); s.unlock(); await flush();
  assert.equal(loads.length, 48, 'gesture warms each decoded clip once');
  s.play('light-switch'); s.stop(); pending.forEach(resolve => resolve({})); await flush();
  assert.equal(started.length, 0, 'a decode completing after leaving cannot play');
  s.play('light-switch'); await flush(); assert.equal(started.length, 1);
  s.setVolume(0); assert(started[0].stopped); s.unlock(); assert.equal(loads.length, 48);
  console.log('ok real Web Audio path: cached loads, canceled pending playback and immediate mute');
}
{
  const w = C.create(map, { above: true, game: 1 }), p = w.me;
  w.goDown(p, w.entrances[0].id); p.climb = 0; w.take();
  w.toggle(p); assert(w.take().some(e => e.type === 'switched'));
  p.charge = 0; w.toggle(p); assert(!w.take().some(e => e.type === 'switched'), 'failed switch makes no click');
  p.charge = .1; assert.equal(w.change(p), true); assert(w.take().some(e => e.type === 'changing'));
  for (let i = 0; i < 330; i++) w.tick(1 / 120, {});
  assert(w.take().some(e => e.type === 'fresh'), 'battery completion is distinct from opening');
  console.log('ok successful actions emit their cues; failed actions do not');
}
console.log('catacombs sounds: all ok');
