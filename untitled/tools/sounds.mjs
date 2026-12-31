/* Makes the game's sounds with ElevenLabs (Ric, 2026-12-30: "Sounds get from eleven labs"). Needs nothing installed.

     node untitled/tools/sounds.mjs                what there is to make, and what it costs. Asks nobody anything
     node untitled/tools/sounds.mjs credits        what is left on the account
     node untitled/tools/sounds.mjs make           everything not made yet. Or names after it, to make those again: make chute-open rush

   The key comes from ELEVENLABS_API_KEY, which Ric sets for himself. It is never written down, printed or kept in the repo. Only the sound effects are asked for.
   It writes sounds/<name>-<n>.mp3, sounds/made.js (what sound.js plays) and sounds/CREDITS.md. Bump index.html's ?v= after. No words in any of them, and one of each before any second go, as in Catacombs. */
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const HERE = new URL("../sounds/", import.meta.url), API = "https://api.elevenlabs.io/v1", MODEL = "eleven_text_to_sound_v3", EACH = 40;      // credits a second, on their page 2026-12-30. v2 goes away on 2027-03-01
const DRY = " Dry close recording outdoors, no echo, no music, no voice.";
/** name: [how many takes, seconds, how loud in the game, what to ask for]. A loop runs round without a join. */
export const LIST = {
  "chute-throw": [1, 1, 1, "A skydiver throws a small nylon pilot chute into a hard wind: a quick cloth snap, then a thin strap paying out fast with a rising zip that ends in a tight pluck." + DRY],
  "chute-open": [2, 2.5, 1, "A BASE parachute opens violently, heard by the jumper under it: fast rustle of folded nylon leaving the pack, lines ripping out of rubber bands, then one huge deep canvas crack as the wing fills, webbing straps groaning under the load, and heavy cloth flutter settling." + DRY],
  "chute-caught": [1, 1.5, 1, "A thin nylon strap whips round a boot in roaring wind and jerks tight: a fast flicking whirr, a hard leather and webbing snap, then cloth buzzing." + DRY],
  "chute-tug": [1, 1.2, 1, "A gloved hand grabs a taut nylon webbing strap and yanks it twice, hard: gripping scuff, creak of the strap, fabric pack jolting." + DRY],
  "chute-cut": [1, 2, 1, "A small hooked blade saws through a tight thin braided cord: several quick fibrous rasps, then the cord parts with a sharp twang and whips away." + DRY],
  "chute-clear": [2, 1.5, 1, "A collapsed part of a nylon parachute fills with air again: loose flapping, then one firm deep canvas whump as the cloth goes tight." + DRY],
  "chute-fold": [2, 1.5, 1, "One side of a nylon paraglider wing folds in rough air: a sudden sharp rustle, slack cloth crackling and flogging, thin lines going loose." + DRY],
  "chute-flare": [1, 1.8, 1, "A parachute wing slows for landing: a smooth rush of air that swells and drops in pitch, taut nylon humming, thin brake lines creaking." + DRY],
  "chute-fly": [3, 4, 1, "Under an open nylon parachute in steady flight: soft continuous ripple of the trailing edge, thin lines whistling faintly, light cloth flutter. Fades in slowly and fades out slowly." + DRY],
  "chute-drag": [2, 3.5, 1, "A small round nylon pilot chute dragging on a tight strap in a very fast fall: rapid hard cloth buzz and strap hum, shaking irregularly. Fades in quickly and fades out slowly." + DRY],
  "chute-twist": [2, 1.5, 1, "Many thin braided cords wound tightly round each other under a heavy load: slow strained creaking and small ticks, like a rope being wrung." + DRY],
  "chute-land": [1, 3, 1, "A big nylon parachute collapses onto dry desert ground behind someone: a long soft sigh of cloth, folds rustling and settling over gravel, thin lines dropping." + DRY],
  dirt: [6, 0.6, 0.8, "One single footstep of a trail shoe on dry desert grit and small gravel: soft thump, short crunch, a few grains scattering. Only one step." + DRY],
  rock: [6, 0.5, 0.8, "One single footstep of a rubber soled shoe on bare sandstone: a dull short tap with a trace of sand under it. Only one step." + DRY],
  thud: [4, 0.9, 1, "A person's whole body hits hard dry ground once: a heavy dull thump, clothing and a canvas pack slapping, a little gravel skittering. No voice." + DRY],
  breeze: [1, 15, 0.8, "Steady light desert wind over an open canyon rim, soft and low, gentle slow gusts, no whistling, no birds, no insects." + DRY, true],
  rush: [1, 15, 0.4, "The roar of air in a skydiver's ears at full freefall speed: loud, deep, constant buffeting wind with a little clothing flutter, steady all the way through." + DRY, true],
  scuff: [1, 6, 0.8, "A body and canvas pack sliding steadily down a slope of loose gravel and dust: continuous scraping and small stones rolling, even all the way through." + DRY, true],
};
const made = () => readdirSync(HERE).filter((f) => f.endsWith(".mp3")), left = () => Object.entries(LIST).flatMap(([n, [k]]) => Array.from({ length: k }, (_, i) => `${n}-${i + 1}.mp3`)).filter((f) => !existsSync(new URL(f, HERE)));
const nameOf = (f) => f.replace(/-\d+\.mp3$/, ""), costs = (fs) => Math.ceil(fs.reduce((s, f) => s + LIST[nameOf(f)][1] * EACH, 0));
function write() {
  const all = made(), rows = Object.entries(LIST).map(([n, v]) => [n, v, all.filter((f) => nameOf(f) === n).sort()]).filter((r) => r[2].length);
  writeFileSync(new URL("made.js", HERE), `"use strict";\n/* Written by tools/sounds.mjs: the ElevenLabs recordings there are. */\nObject.assign(Sound.FILES, ${JSON.stringify(Object.fromEntries(rows.map(([n, v, files]) => [n, { files, loud: v[2] }])), null, 1)});\n`);
  writeFileSync(new URL("CREDITS.md", HERE), `# Sounds\n\nMade with ElevenLabs (${MODEL}) from these words, by \`tools/sounds.mjs\`.\n\n${rows.map(([n, v, files]) => `- **${n}** (${files.join(", ")}): ${v[3]}`).join("\n")}\n`);
}
async function ask(path, body) {
  const key = process.env.ELEVENLABS_API_KEY; if (!key) throw new Error("ELEVENLABS_API_KEY is not set");
  const r = await fetch(API + path, { method: body ? "POST" : "GET", headers: { "xi-api-key": key, ...(body && { "Content-Type": "application/json" }) }, body: body && JSON.stringify(body) }); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); return r;
}
const credits = async () => { const s = await (await ask("/user/subscription")).json(); return s.character_limit - s.character_count; };
async function main([what, ...names]) {
  const bad = names.filter((n) => !LIST[n]); if (bad.length) throw new Error("No such sound: " + bad.join(", ")); const todo = names.length ? names.flatMap((n) => Array.from({ length: LIST[n][0] }, (_, i) => `${n}-${i + 1}.mp3`)) : left();
  if (what === "credits") return console.log(await credits(), "credits left"); if (what !== "make") return console.log(`${todo.length} to make, about ${costs(todo)} credits:\n` + todo.join("\n"));
  const have = await credits(); console.log(`${todo.length} to make, about ${costs(todo)} credits; ${have} left on the account`); if (costs(todo) > have) throw new Error("Not enough credits. Nothing was made. Name a few to make only those");
  for (const f of todo) { const [, secs, , text, loop = false] = LIST[nameOf(f)]; const r = await ask("/sound-generation?output_format=mp3_44100_128", { text, duration_seconds: secs, prompt_influence: 0.5, loop, model_id: MODEL }); writeFileSync(new URL(f, HERE), Buffer.from(await r.arrayBuffer())); write(); console.log("made", f); }
  console.log(await credits(), "credits left");
}
if (process.argv[1] && import.meta.url.toLowerCase().endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop().toLowerCase())) main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
export const names = createRequire(import.meta.url)("../cues.js").NAMES;
