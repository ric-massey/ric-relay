"""Build the game's recorded sound from the local, licensed downloads. Offline only.

python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg
No Python packages needed. The game plays the committed WAVs directly.
"""
import argparse
import array
import hashlib
import json
from pathlib import Path
import subprocess
import wave

ROOT = Path(__file__).resolve().parent
# Explicit source-time cuts, in seconds. Keep these with the credit record so a
# replacement original can be cut again. Player footsteps are contact-only cuts:
# Ric (2026-12-01) rejected the squeak, gravel "breaking a box" and extra "air".
# S045's fine dirty-ground contacts replace coarse gravel; S133's controlled shoe
# splashes replace the outdoor water take. The game supplies the pace, not a loop.
CUTS = {
    "stone-walk": ("S110", [(1.845, .36), (2.775, .36), (3.725, .36), (4.695, .36)]),
    "stone-run": ("S109", [(2.20, .23), (2.58, .23), (4.43, .23), (5.27, .23)]),
    "dust-walk": ("S045", [(.98, .32), (1.97, .32), (2.99, .32), (0, .32)]),
    "dust-run": ("S045", [(1, .23), (1.99, .23), (3, .23), (0, .23)]),
    "mud-walk": ("S088", [(1.015, .40), (2.095, .40), (3.195, .40), (4.205, .40)]),
    "mud-run": ("S088", [(5.825, .31), (6.835, .31), (7.695, .31), (8.625, .31)]),
    "water-walk": ("S133", [(35.79, .42), (36.62, .42), (41.33, .42), (45.28, .42)]),
    "water-run": ("S133", [(35.81, .30), (36.64, .30), (41.35, .30), (45.30, .30)]),
    "rung": ("S077", [(8.12, .65), (9.28, .65), (10.43, .65)]),
    "light-switch": ("S056", [(0, .23)]),
    "match-strike": ("S083", [(0, 1.2)]),
    "flame-out": ("S119", [(0, .20)]),
    "battery-open": ("S010", [(.05, .8)]),
    "battery-close": ("S010", [(1.7, .8)]),
    "bottle-smash": ("S058", [(0, 2.3)]),
    "tin-land": ("S022", [(3.5, 1.8), (7.6, 1.8)]),
    "bone-land": ("S015", [(0, 2.8)]),
    "pack-open": ("S003", [(2.3, 1.1)]),
    "pack-close": ("S003", [(4.7, .8)]),
    "cloth": ("S070", [(1.5, .8), (3.5, .8)]),
}

# The second pass: performed voices and material recordings, never generated
# dialogue. These are provisional casting/arrangement choices, not new mechanics.
CUTS.update({
    "thing-step": ("S042", [(4, .48), (6, .48), (8, .48)]),
    "thing-breath": ("S163", [(3, 5)]),
    "thing-attack": ("S162", [(0, 1.5)]),
    "grit": ("S061", [(0, 2.5)]),
    "stone-grind": ("S108", [(2, 3)]),
    "buried-emerge": ("S122", [(0, 2)]),
    "buried-step": ("S109", [(7.74, .32), (8.11, .32), (8.5, .32)]),
    "buried-attack": ("S064", [(0, .3)]),
    "swallower-open": ("S087", [(5, 2.7)]),
    "swallower-shut": ("S137", [(4, 1.2)]),
    "wax-music-box": ("S089", [(10, 16)]),
    "wax-step": ("S136", [(2, .5), (4, .5)]),
    "wax-melt": ("S137", [(10, 3)]),
    "seven-legs": ("S053", [(4, .14), (6, .14), (8, .14)]),
    "bones-rattle": ("S016", [(1, 1), (4, 1)]),
    "bone-step": ("S015", [(.2, .35), (.7, .35)]),
    "reader-whisper": ("S169", [(4, 8)]),
    "mare-step": ("S109", [(11.68, .3), (12.05, .3)]),
    "acolyte-step": ("S007", [(2, .5), (4, .5)]),
    "acolyte-scream": ("S116", [(1, 2)]),
    "cataphile-shout": ("S116", [(6, 1.5)]),
    "hooded-step": ("S036", [(2, .6), (4, .6)]),
    "hooded-callout": ("S149", [(0, .8)]),
    "hooded-chant": ("S030", [(1, 16)]),
    "gunshot": ("S118", [(0, 2.2)]),
    "priest-bell": ("S011", [(2, 5)]),
    "priest-song": ("S144", [(20, 24)]),
    "priest-reversed": ("S144", [(20, 24)]),
    "demon-rise": ("S108", [(8, 2.5)]),
    "demon-step": ("S042", [(12, .6), (14, .6)]),
    "demon-attack": ("S062", [(0, 1.4)]),
    "washer-swim": ("S126", [(0, 1.8)]),
    "washer-grab": ("S120", [(0, 1.7)]),
    "cart-creak": ("S138", [(0, 8)]),
    "ankou-fiddle": ("S131", [(5, 8)]),
    "ankou-step": ("S082", [(1, .5), (2, .5)]),
    "scythe": ("S121", [(0, .3)]),
    "wisp-step": ("S110", [(6.32, .5), (7.27, .5)]),
    "borrowed-whisper": ("S139", [(2, 6)]),
    "red-step": ("S008", [(3, .3), (5, .3)]),
    "voisin-music": ("S166", [(8, 16)]),
    "lady-hum": ("S068", [(2, 6)]),
    "choir-song": ("S145", [(24, 32)]),
    "choir-door": ("S047", [(0, 3)]),
    "door-open": ("S046", [(1, 2)]),
    "cross-turn": ("S013", [(2, 1.4)]),
    "choir-laugh": ("S080", [(0, 3)]),
    "choir-scream": ("S115", [(0, 2)]),
    "hum-1": ("S069", [(.3, .7)]),
    "hum-2": ("S069", [(.3, .7)]),
    "hum-3": ("S069", [(.3, .7)]),
    "phone-ring": ("S099", [(0, 5)]),
    "phone-pickup": ("S100", [(1, .7)]),
    "phone-hangup": ("S100", [(17.4, .9)]),
    "phone-crank": ("S041", [(2, 2)]),
    "phone-connect": ("S021", [(1, .3)]),
    "phone-nobody": ("S067", [(1, 3)]),
    "operator-breathing": ("S018", [(0, 5)]),
    "operator-hum": ("S067", [(4, 8)]),
    "switchboard": ("S033", [(0, 8)]),
    "operator-steps": ("S036", [(7, .6), (9, .6)]),
    "operator-run": ("S037", [(3, .35), (4, .35)]),
    "wire-drag": ("S112", [(0, 1.4)]),
    "wire-taut": ("S038", [(0, 1.8)]),
    "wire-leg": ("S102", [(0, .3)]),
    "dragged": ("S159", [(2, 2)]),
    "room-tone": ("S111", [(8, 12)]),
    "water-drips": ("S050", [(2, 12)]),
    "shaft-air": ("S141", [(20, 8)]),
    "hall-bell": ("S168", [(0, 4.4)]),
    "hurt": ("S064", [(0, .3)]),
    "body-fall": ("S014", [(1, 1.5)]),
    "gasp": ("S057", [(0, 1)]),
    "punch": ("S106", [(0, .9)]),
    "swing": ("S127", [(0, .6), (1, .6)]),
    "bandage": ("S005", [(2, 2)]),
    "chalk-draw": ("S029", [(2, .8)]),
    "search-cloth": ("S004", [(3, 2)]),
    "search-wood": ("S031", [(0, 3)]),
    "search-metal": ("S157", [(2, 2)]),
    "search-bones": ("S016", [(8, 2)]),
    "search-trash": ("S129", [(1, 2)]),
    "item-metal": ("S020", [(4, .6)]),
    "item-glass": ("S160", [(3, .7)]),
    "drink": ("S049", [(0, .55)]),
    "oil-pour": ("S091", [(3, 2)]),
    "lantern-handle": ("S078", [(1, .8)]),
    "paper-fold": ("S095", [(2, 1.2)]),
    "page-turn": ("S094", [(0, 1)]),
    "paper-tear": ("S096", [(2, 1)]),
    "pencil": ("S098", [(2, .5), (4, .5)]),
    "crawl-drag": ("S156", [(3, 1.6)]),
})
for i, (sid, start) in enumerate([("S103", 30), ("S105", 2), ("S104", 2),
        ("S103", 65), ("S105", 9), ("S104", 12), ("S103", 95)], 1):
    CUTS[f"choir-prayer-{i}"] = (sid, [(start, 4)])
RATES = {"hum-2": 2 ** (2 / 12), "hum-3": 2 ** (-3 / 12)}
REVERSE = {"priest-reversed"}
LOOPS = {"room-tone", "water-drips", "shaft-air", "priest-song", "priest-reversed",
    "choir-song", "choir-laugh", "reader-whisper", "borrowed-whisper", "wax-music-box",
    "ankou-fiddle", "voisin-music", "lady-hum", "cart-creak", "operator-hum", "switchboard",
    "wire-drag", "dragged", "thing-breath", "washer-swim"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--only", nargs="+", metavar="CUE", help="Rebuild selected cues, keeping the other verified clips")
    args = parser.parse_args()
    selected = set(args.only or CUTS)
    if selected - CUTS.keys():
        parser.error("Unknown cues: " + ", ".join(sorted(selected - CUTS.keys())))
    manifest = json.loads((ROOT / "sound-sources/manifest.json").read_text(encoding="utf-8"))
    sources = {s["id"]: s for s in manifest["sources"]}
    dest = ROOT / "sounds"
    dest.mkdir(exist_ok=True)
    records = [] if not args.only else [r for r in json.loads((dest / "edits.json").read_text(encoding="utf-8"))["clips"] if r["cue"] not in selected]
    # Decode each source once. Public VBR previews may have unreliable seek tables;
    # cutting decoded samples also keeps fades local to each excerpt.
    for sid in sorted({sid for cue, (sid, _) in CUTS.items() if cue in selected}):
        source = sources[sid]
        path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError(f"Source checksum changed: {sid}")
        pcm = subprocess.check_output([args.ffmpeg, "-v", "error", "-i", str(path),
            "-ac", "1", "-ar", "22050", "-f", "f32le", "-"])
        decoded = array.array("f", pcm)
        for cue, (_, cuts) in ((c, spec) for c, spec in CUTS.items() if c in selected and spec[0] == sid):
          for index, (start, duration) in enumerate(cuts):
            name = f"{cue}-{index + 1}.wav"
            samples = decoded[round(start * 22050):round((start + duration) * 22050)]
            peak = max(map(abs, samples), default=0)
            if peak < .001:
                raise ValueError(f"Silent cut: {name}")
            rate = RATES.get(cue, 1)
            if rate != 1:
                samples = array.array("f", (samples[min(len(samples) - 1, int(i * rate))]
                    for i in range(int(len(samples) / rate))))
            if cue in REVERSE:
                samples.reverse()
            gain = min(12, .70 / peak)
            n = len(samples)
            if cue in LOOPS:
                seam = min(2205, n // 8)
                for i in range(seam):
                    t = i / seam
                    samples[n - seam + i] = samples[n - seam + i] * (1 - t) + samples[i] * t
                samples = samples[seam:]
                n = len(samples)
            def level(i, value):
                fade = min(1, i / 110, (n - 1 - i) / 551) if cue not in LOOPS else 1
                return max(-32767, min(32767, round(value * gain * fade * 32767)))
            output = dest / name
            with wave.open(str(output), "wb") as out:
                out.setparams((1, 2, 22050, 0, "NONE", "not compressed"))
                out.writeframes(array.array("h", (level(i, v) for i, v in enumerate(samples))).tobytes())
            records.append({"file": name, "cue": cue, "source": sid,
                            "start": start, "duration": duration, "gain": round(gain, 6),
                            "rate": rate, "reversed": cue in REVERSE, "loop_seam": cue in LOOPS,
                            "sha256": hashlib.sha256(output.read_bytes()).hexdigest()})
    records.sort(key=lambda r: r["file"])
    expected = {f"{cue}-{i + 1}.wav" for cue, (_, cuts) in CUTS.items() for i in range(len(cuts))}
    if {r["file"] for r in records} != expected:
        raise ValueError("The edit record is incomplete; rebuild without --only first")
    catalogue = {}
    for r in records:
        catalogue.setdefault(r["cue"], []).append(r["file"])
    (dest / "catalogue.js").write_text("/* Generated by build-sounds.py; do not edit. */\n" +
        "self.CatacombsSoundFiles = " + json.dumps(catalogue) + ";\n", encoding="utf-8")
    (dest / "edits.json").write_text(json.dumps({"format": "mono PCM WAV, 22050 Hz, 16 bit",
        "edits": "Decoded sample trims, peak adjustment, edge fades or 100 ms loop seam, optional recorded-voice rate change/reversal; metadata removed.",
        "clips": records}, indent=2) + "\n", encoding="utf-8")
    used = sorted({sid for sid, _ in CUTS.values()})
    lines = ["# Catacombs sound credits", "", "First implementation, 2026-12-01 (Ric: \"Start implementing the sound please in catacombs\").",
        "", "These are edits of the downloaded public MP3 previews/player copies, not the original WAV/FLAC uploads. S133 is the BigSoundBank player MP3; the source manifest distinguishes each version.",
        "Second implementation authorized 2026-12-01: Ric, ‘go for it’ to the remaining playable sound categories.",
        "All selected recordings are CC0 except S144, performer-dedicated public domain. No synthesized audio.",
        "Player-footstep cleanup, 2026-12-01: Ric rejected a squeak, gravel sounding like ‘breaking a box’, and extra ‘air’. Dust now uses fine dirty-ground contacts (S045), water uses selected shoe splashes (S133), and all player cuts are short single contacts without rate changes. Sprint cadence comes from movement, including where walk-recorded contacts are reused. The half-gain player sprint mix and proximity remain unchanged.",
        "Careful steps use quieter walking cuts. The Choir recording is a mixed ensemble; its seven prayer layers use offset excerpts of three performances, not seven separately cast female voices.",
        "The three-note motif changes the rate of one recorded closed-mouth hum. Creature material layers, music excerpts and the mix remain reviewable first arrangements. Exit music is unchosen and unassigned.", "",
        "[edits.json](edits.json) records every source-time cut, level and output checksum.",
        "The source [manifest](../sound-sources/manifest.json) keeps the downloaded version and checksum.",
        "Rebuild offline with `python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg`.", "",
        "| Source | Recording / creator | License |", "|---|---|---|"]
    for sid in used:
        source = sources[sid]
        lines.append(f"| {sid} | [{source['title']}]({source['source_url']}) — {source['creator']} | [{source['license']}]({source['license_url']}) |")
    (dest / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Built {len(records)} clips ({sum(p.stat().st_size for p in dest.glob('*.wav')) / 1024:.0f} KiB).")


if __name__ == "__main__":
    main()
