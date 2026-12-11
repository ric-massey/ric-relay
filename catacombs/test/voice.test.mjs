// Proximity voice (sounds/voice.js, 2026-12-06), without a network, a microphone or speakers: three people in a server
// (the host, 0, and two guests) over a pretend wire, each with a pretend WebRTC and a pretend AudioContext. Holds who
// is heard how loud (distance, floors, stone, the dead, the surface), that of each pair only the lower number offers,
// that voice off is respected until it comes back on, that a player who is not there is not offered again and again,
// that the microphone is asked for only when you talk (or choose Always on) and let go when you leave, and that the
// voices never write a thing to the world.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../sounds/voice.js', import.meta.url), 'utf8');
const tickle = () => new Promise(r => setImmediate(r));
let clock = 0;

/* ---- the pretend browser ---- */
const pcs = [];
class FakePC {
  constructor(cfg) { this.cfg = cfg; this.tx = []; this.connectionState = 'new'; this.remoteDescription = null; this.localDescription = null; pcs.push(this); }
  addTransceiver(kind, o) { const t = { direction: o.direction, sender: { track: null, replaceTrack(tr) { this.track = tr; return Promise.resolve(); } }, receiver: { track: { kind } } }; this.tx.push(t); return t; }
  getTransceivers() { return this.tx; }
  async createOffer() { return { type: 'offer', sdp: 'v=0 offer' }; }
  async createAnswer() { return { type: 'answer', sdp: 'v=0 answer' }; }
  async setLocalDescription(d) { this.localDescription = d; if (this.onicecandidate) this.onicecandidate({ candidate: { toJSON: () => ({ candidate: 'candidate:1 1 udp 1 10.0.0.1 9 typ host', sdpMid: '0' }) } }); }
  async setRemoteDescription(d) {
    this.remoteDescription = d;
    if (d.type === 'offer') { this.addTransceiver('audio', { direction: 'recvonly' }); this.up(); }
    else this.up();
  }
  up() { if (this.closed) return; this.connectionState = 'connected'; this.ontrack && this.ontrack({ streams: [{ fake: true }], track: {} }); this.onconnectionstatechange && this.onconnectionstatechange(); }
  addIceCandidate() { this.cands = (this.cands || 0) + 1; return Promise.resolve(); }
  close() { this.closed = true; this.connectionState = 'closed'; }
}
let loud = 0;   // what every incoming voice's meter reads
const param = v => ({ value: v, setTargetAtTime(x) { this.value = x; } });
const node = () => ({ connect() {}, disconnect() {}, gain: param(1), pan: param(0), frequency: param(0), type: '' });
class FakeAC { constructor() { this.state = 'running'; this.currentTime = 0; this.destination = node(); } createGain() { return node(); } createBiquadFilter() { return node(); } createStereoPanner() { return node(); } createMediaStreamSource() { return node(); }
  createAnalyser() { return { ...node(), fftSize: 0, getFloatTimeDomainData(b) { b.fill(loud); } }; } resume() { return Promise.resolve(); } }

/* ---- three people ---- */
const pages = new Map(), wire = [];
const deep = o => { if (o && typeof o === 'object') { Object.freeze(o); for (const v of Object.values(o)) deep(v); } return o; };
/* one world everybody stands in: the voices only read it. The ground's ray says there is stone between x 9 and x 11. */
const at = (id, x, y, level = 1, more = {}) => ({ id, x, y, level, out: false, dead: 0, ...more });
let world = deep({ players: [at(0, 0, 0), at(1, 4, 0), at(2, 20, 0)], levels: [0, 1, 2, 3].map(() => ({ ray: (x, y, a, d) => (x < 10 && x + Math.cos(a) * d > 10) || (x > 10 && x + Math.cos(a) * d < 10) ? Math.abs(10 - x) : d })) });
function page(pid) {
  const g = { performance: { now: () => clock }, RTCPeerConnection: FakePC, MediaStream: class {}, AudioContext: FakeAC, addEventListener() {},
    navigator: { mediaDevices: { getUserMedia: async () => { P.asked++; const t = { enabled: true, stop() { t.stopped = true; } }; P.tracks.push(t); return { getAudioTracks: () => [t], getTracks: () => [t] }; } } } };
  vm.runInNewContext(src, { self: g });
  const P = { pid, mode: 'push', live: true, asked: 0, tracks: [], offers: 0, told: [] };
  P.v = g.CatacombsVoice.create({
    send: (to, d) => { if (d.k === 'o') P.offers++; wire.push([pid, to, JSON.parse(JSON.stringify(d))]); },
    me: () => P.live ? pid : null, live: () => P.live, peers: () => world.players.map(q => q.id), ice: () => [{ urls: ['stun:example.invalid'] }],
    world: () => ({ ...world, me: world.players[pid] }), mode: () => P.mode, volume: () => 1, told: w => P.told.push(w)
  });
  P.lib = g.CatacombsVoice; pages.set(pid, P); return P;
}
/* the host passes each message on; one for nobody comes back as "gone" (rules/multi.js `voiceIn`) */
async function run(n = 6) {
  for (let i = 0; i < n; i++) {
    for (const P of pages.values()) P.v.tick();
    await tickle();
    for (const [from, to, d] of wire.splice(0)) { const T = pages.get(to); if (T && T.live) T.v.message(from, d); else if (pages.get(from)) pages.get(from).v.message(to, { k: 'gone' }); }
    await tickle(); clock += 100;
  }
}
const [A, B, C] = [page(0), page(1), page(2)];
const H = A.lib.hear;

/* ---- who hears whom, how loud ---- */
{
  const p = at(0, 0, 0);
  assert.equal(H(p, at(1, 1, 0)).gain, 1, 'beside you: all of it');
  const mid = H(p, at(1, 16, 0)).gain, far = H(p, at(1, 26, 0)).gain;
  assert(mid > far && far > 0 && mid < 1, 'quieter the farther off');
  assert.equal(H(p, at(1, 30, 0)).gain, 0, 'nothing from thirty metres');
  assert.equal(H(p, at(1, 1, 0, 2)).gain, 0, 'nobody on another floor');
  assert.equal(H(p, at(1, 1, 0, 1, { dead: 1 })).gain, 0, 'nor the dead');
  // 2026-12-10: the surface talks to everybody, so a team can plan before going in
  assert.equal(H(p, at(1, 1, 0, 1, { out: true })).gain, 1, 'somebody up top, choosing, is heard below, full');
  assert.equal(H(at(1, 1, 0, 1, { out: true }), at(2, 400, 0, 3)).gain, 1, 'and hears everybody below, on any floor');
  assert.equal(H(at(0, 0, 0, 0, { out: true }), at(1, 500, 0, 3, { out: true })).gain, 1, 'up top, everybody up top');
  const st = H(p, at(1, 1, 0), false);
  assert(st.through && Math.abs(st.gain - A.lib.THROUGH) < 1e-9, 'through stone: muffled, and quieter');
  assert(H(p, at(1, 3, 0)).pan > 0 && H(p, at(1, -3, 0)).pan < 0, 'from the side they are on');
  console.log('ok who hears whom: distance, floors, stone, the dead, the surface, left and right');
}

/* ---- everybody on: every pair linked, only the lower number offering ---- */
await run(8);
for (const P of [A, B, C]) assert.deepEqual([...P.v.linked].sort(), [0, 1, 2].filter(i => i !== P.pid), `player ${P.pid} has a link to each of the others`);
assert.equal(C.offers, 0, 'the highest number never offers');
assert.equal(A.offers, 2, 'the host offers once to each');
assert.equal(B.offers, 1, 'the middle offers once, upward');
assert.equal(A.asked + B.asked + C.asked, 0, 'nobody is asked for a microphone before they talk');
// the pretend browser hands out its candidate before the offer is sent, so each one overtakes its offer on the wire
assert(pcs.filter(pc => pc.remoteDescription && pc.remoteDescription.type === 'offer').every(pc => pc.cands > 0), 'a candidate that came before its offer is kept for it');
console.log('ok three people: three links, each offered once by the lower number, no microphone yet');

/* ---- loudness from where they stand: B beside A, C behind stone ---- */
{
  for (const P of [A, B, C]) P.v.wake();
  await run(2);
  assert(Math.abs(A.v.level(1) - H(world.players[0], world.players[1]).gain) < 1e-9, 'A hears B at B\'s distance');
  assert(A.v.level(2) > 0 && A.v.level(2) < H(world.players[0], world.players[2]).gain, 'A hears C, behind the stone between them, quieter');
  world = deep({ ...world, players: [world.players[0], world.players[1], at(2, 20, 0, 3)] });
  await run(2);
  assert.equal(A.v.level(2), 0, 'C down another floor: silent');
  console.log('ok voices placed: distance, through stone, and nothing from another floor');
}

/* ---- who is talking (2026-12-10): the page names them, up top ---- */
{
  assert.deepEqual([...A.v.talkers()], [], 'nobody talking: no names');
  loud = .2; await run(1);
  assert.deepEqual([...A.v.talkers()].sort(), [1, 2], 'a voice coming in names its player, even one too far to hear');
  loud = 0; await run(2);
  assert.deepEqual([...A.v.talkers()].sort(), [1, 2], 'a name stays up a moment between words');
  await run(4);
  assert.deepEqual([...A.v.talkers()], [], 'and goes once they stop');
  console.log('ok who is talking, held between words');
}

/* ---- the microphone ---- */
{
  B.v.talk(true); await run(2);
  assert.equal(B.asked, 1, 'talking asks for the microphone, once');
  const t = B.tracks[0];
  assert.equal(t.enabled, true, 'held: heard');
  const given = pcs.filter(pc => !pc.closed && pc.tx.some(x => x.sender.track === t)).length;
  assert.equal(given, 2, 'the microphone goes to both of B\'s links');
  B.v.talk(false); await run(1);
  assert.equal(t.enabled, false, 'let go: silence');
  B.v.talk(true); B.v.talk(false); await run(1);
  assert.equal(B.asked, 1, 'and is not asked for again');
  C.mode = 'open'; await run(2);
  assert(C.asked === 1 && C.tracks[0].enabled, 'Always on: asked for at once, and open');
  console.log('ok the microphone: asked for on the first word, held to talk, Always on open');
}

/* ---- voice off, and back on ---- */
{
  const before = A.offers + B.offers;
  B.mode = 'off'; await run(3);
  assert.equal(B.v.linked.length, 0, 'off: B has no links');
  assert(B.tracks[0].stopped, 'and the microphone is let go');
  assert(!A.v.linked.includes(1) && !C.v.linked.includes(1), 'nobody keeps a link to B');
  clock += 60000; await run(10);
  assert.equal(A.offers + B.offers, before, 'nobody offers to somebody with voice off, however long');
  B.mode = 'push'; await run(8);
  assert.deepEqual([...B.v.linked].sort(), [0, 2], 'back on: linked again');
  assert(A.v.linked.includes(1) && C.v.linked.includes(1), 'both ways');
  console.log('ok voice off is respected, and back on links again');
}

/* ---- somebody who is not there ---- */
{
  world = deep({ ...world, players: [...world.players, at(3, 2, 2)] });
  const before = A.offers; clock += 60000; await run(20);
  assert(A.offers - before <= 1, 'a player with nobody behind him is offered once, then left');
  world = deep({ ...world, players: world.players.slice(0, 3) });
  console.log('ok nobody there: one offer, "gone", and left');
}

/* ---- leaving the server ---- */
{
  C.live = false; await run(3);
  assert.equal(C.v.linked.length, 0, 'out of the server: no links');
  assert(C.tracks.every(t => t.stopped), 'and the microphone let go');
  assert(!C.v.sending, 'and nothing sent');
  console.log('ok leaving the server closes every link and the microphone');
}

/* the world was frozen all along: any write would have thrown */
console.log('ok the voices never wrote to the world');
