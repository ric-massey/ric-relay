"""Build the game's recorded sound from the local, licensed downloads. Offline only.

python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg
No Python packages needed. The game plays the committed WAV/MP3 files directly.
"""
import argparse
import array
import hashlib
import json
from pathlib import Path
import subprocess
import wave
import zipfile

ROOT = Path(__file__).resolve().parent
# Explicit source-time cuts, in seconds. Keep these with the credit record so a
# replacement original can be cut again. Player footsteps are contact-only cuts:
# Ric (2026-12-01) rejected the squeak, gravel "breaking a box" and extra "air".
# S045's fine dirty-ground contacts replace coarse gravel; S133's controlled shoe
# splashes replace the outdoor water take. The game supplies the pace, not a loop.
CUTS = {
    # Ric chose spookymodem's OpenGameArt Footsteps on 2026-12-02. Two main
    # contacts and the final crunch are cut separately; sounds.js makes the last rare.
    "stone-walk": ("S170", [(.465, .40), (1.30, .40), (3.235, .35)]),
    "stone-run": ("S170", [(.475, .28), (1.31, .30), (3.245, .29)]),
    "dust-walk": ("S170", [(.465, .40), (1.30, .40), (3.235, .35)]),
    "dust-run": ("S170", [(.475, .28), (1.31, .30), (3.245, .29)]),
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
    "pack-open": ("S171", [(0, .79)]),
    "pack-close": ("S171", [(0, .79)]),
    "cloth": ("S172", [(.08, .42), (.015, .35)]),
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
    "gunshot": ("S118", [(1.64, .65)]),   # one round, the last, the only one that rings out alone (Ric, 2026-12-02: "single fire weapons")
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
    # Ric (2026-12-02): the sequence was too fast/gummy. Keep one small contact,
    # excluding the dense taps and the much louder wet transients at its end.
    "water-drips": ("S050", [(2.42, .30)]),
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
# The ZIP names describe cloth accurately; the numbered door/key files remain
# audition candidates until Ric identifies the chest sound he wants.
MEMBERS = {"cloth": ["Cloth/Cloth_04.wav", "Cloth/Cloth_05.wav"]}
# Floor numbers here are zero-based, like the world. Track choice never uses an area or position.
TRACKS = {
    "music-horror-atmosphere": ("S173", [1, 3]),
    "music-scary-wind": ("S174", [2, 3]),
    "music-dark-cavern-1": ("S175", [0, 1]),
    "music-dark-cavern-2": ("S176", [0, 1]),
    "music-braindead": ("S177", [3]),
    "music-ancient-caverns": ("S178", [1, 2]),
    "music-crypt": ("S179", [0, 3]),
}
REVERSE = {"priest-reversed"}
LOOPS = {"room-tone", "shaft-air", "priest-song", "priest-reversed",
    "choir-song", "choir-laugh", "reader-whisper", "borrowed-whisper", "wax-music-box",
    "ankou-fiddle", "voisin-music", "lady-hum", "cart-creak", "operator-hum", "switchboard",
    "wire-drag", "dragged", "thing-breath", "washer-swim"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--only", nargs="+", metavar="CUE", help="Rebuild selected cues, keeping the other verified clips")
    args = parser.parse_args()
    known = CUTS.keys() | TRACKS.keys()
    selected = set(args.only or known)
    if selected - known:
        parser.error("Unknown cues: " + ", ".join(sorted(selected - known)))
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
        cache = {}
        def decode(member=None):
            if member not in cache:
                original = None
                if member:
                    with zipfile.ZipFile(path) as archive:
                        original = archive.read(member)
                pcm = subprocess.check_output([args.ffmpeg, "-v", "error", "-i", "pipe:0" if member else str(path),
                    "-ac", "1", "-ar", "22050", "-f", "f32le", "-"], input=original)
                cache[member] = array.array("f", pcm)
            return cache[member]
        for cue, (_, cuts) in ((c, spec) for c, spec in CUTS.items() if c in selected and spec[0] == sid):
          for index, (start, duration) in enumerate(cuts):
            member = MEMBERS[cue][index] if cue in MEMBERS else None
            decoded = decode(member)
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
            if member:
                records[-1]["member"] = member
    records.sort(key=lambda r: r["file"])
    for cue, (sid, floors) in TRACKS.items():
        if cue not in selected:
            continue
        source = sources[sid]
        path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError("Source checksum changed: " + sid)
        name = cue + "-1.mp3"
        subprocess.run([args.ffmpeg, "-v", "error", "-y", "-i", str(path), "-ac", "2", "-ar", "44100",
            "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", str(dest / name)], check=True)
        pcm = subprocess.check_output([args.ffmpeg, "-v", "error", "-i", str(dest / name),
            "-ac", "1", "-ar", "8000", "-f", "f32le", "-"])
        records.append({"file": name, "cue": cue, "source": sid, "start": 0, "duration": len(pcm) / 32000,
            "gain": 1, "rate": 1, "reversed": False, "loop_seam": False, "role": "floor-music", "floors": floors,
            "sha256": hashlib.sha256((dest / name).read_bytes()).hexdigest()})
    records.sort(key=lambda r: r["file"])
    expected = {f"{cue}-{i + 1}.wav" for cue, (_, cuts) in CUTS.items() for i in range(len(cuts))} | {cue + "-1.mp3" for cue in TRACKS}
    if {r["file"] for r in records} != expected:
        raise ValueError("The edit record is incomplete; rebuild without --only first")
    # A selected recipe may lose variants. Remove only obsolete generated clips
    # belonging to that cue; never leave the previous fourth contact shipping.
    for cue in selected:
        for old in dest.glob(cue + "-*.wav"):
            if old.name not in expected:
                old.unlink()
    catalogue = {}
    for r in records:
        catalogue.setdefault(r["cue"], []).append(r["file"])
    (dest / "catalogue.js").write_text("/* Generated by build-sounds.py; do not edit. */\n" +
        "self.CatacombsSoundFiles = " + json.dumps(catalogue) + ";\n" +
        "self.CatacombsFloorMusic = " + json.dumps([{k: r[k] for k in ("cue", "floors", "duration")} for r in records if r.get("role") == "floor-music"]) + ";\n", encoding="utf-8")
    (dest / "edits.json").write_text(json.dumps({"format": "effects: mono PCM WAV, 22050 Hz, 16 bit; floor music: stereo MP3, 44100 Hz, 128 kbps",
        "edits": "Decoded sample trims, peak adjustment, edge fades or 100 ms loop seam, optional recorded-voice rate change/reversal; metadata removed.",
        "clips": records}, indent=2) + "\n", encoding="utf-8")
    # The booth lists the same files and provenance as the game, without fetches
    # so it also works from file://. Candidate clips stay outside the game catalogue.
    candidates = dest / "candidates"
    candidates.mkdir(exist_ok=True)
    candidate_index = candidates / "edits.json"
    previews = json.loads(candidate_index.read_text(encoding="utf-8")) if candidate_index.exists() else []
    if "cloth" in selected or not candidate_index.exists():
        previews = []
        source = sources["S172"]
        path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError("Source checksum changed: S172")
        with zipfile.ZipFile(path) as archive:
            for member in archive.namelist():
                if not member.endswith(".wav") or not member.startswith(("Cloth/", "Keys, Locks, Door/")):
                    continue
                group = "cloth" if member.startswith("Cloth/") else "door"
                number = member.rsplit("_", 1)[1].split(".")[0]
                name = f"{group}-{number}.wav"
                subprocess.run([args.ffmpeg, "-v", "error", "-y", "-i", "pipe:0", "-ac", "1", "-ar", "22050",
                    "-map_metadata", "-1", str(candidates / name)], input=archive.read(member), check=True)
                previews.append({"file": "candidates/" + name, "source": "S172", "member": member,
                    "group": group, "sha256": hashlib.sha256((candidates / name).read_bytes()).hexdigest()})
        candidate_index.write_text(json.dumps(previews, indent=2) + "\n", encoding="utf-8")
    library = {"clips": records, "candidates": previews,
        "sources": {sid: {k: sources[sid][k] for k in ("title", "creator", "source_url", "license", "license_url", "attribution_notice") if k in sources[sid]}
            for sid in sorted({r["source"] for r in records + previews})}}
    (dest / "library.js").write_text("/* Generated by build-sounds.py; do not edit. */\nself.CatacombsSoundLibrary = " +
        json.dumps(library, ensure_ascii=False) + ";\n", encoding="utf-8")
    used = sorted({r["source"] for r in records})
    lines = ["# Catacombs sound credits", "", "First implementation, 2026-12-01 (Ric: \"Start implementing the sound please in catacombs\").",
        "", "Most sources are downloaded public MP3 previews/player copies, not original WAV/FLAC uploads. S133 is the BigSoundBank player MP3; S170 is the original OpenGameArt WAV. The source manifest distinguishes every version.",
        "Second implementation authorized 2026-12-01: Ric, ‘go for it’ to the remaining playable sound categories.",
        "Effects are CC0 except S144 (performer-dedicated public domain) and S170 (CC-BY 3.0). Selected floor music also includes CC-BY 3.0 and CC-BY-SA 3.0 works, credited below. The game generates no audio; the music may use electronic/composed instrumentation.",
        "Player-footstep cleanup, 2026-12-01: Ric rejected a squeak, gravel sounding like ‘breaking a box’, and extra ‘air’. Dust now uses fine dirty-ground contacts (S045), water uses selected shoe splashes (S133), and all player cuts are short single contacts without rate changes. Sprint cadence comes from movement, including where walk-recorded contacts are reused. The half-gain player sprint mix and proximity remain unchanged.",
        "Careful steps use quieter walking cuts. The Choir recording is a mixed ensemble; its seven prayer layers use offset excerpts of three performances, not seven separately cast female voices.",
        "Water-drop cleanup, 2026-12-02: one small S050 contact replaces the dense repeating sequence and its louder wet tail. The scene plays isolated drops 25–35 seconds apart on wet ground and 60–90 seconds apart on dry ground, never as a loop.",
        "Ric selected [Footsteps](https://opengameart.org/content/footsteps) by **spookymodem**, licensed [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/), on 2026-12-02. Changes: separated contacts, mono/22.05 kHz conversion, level adjustment and fades; no pitch change. These replace stone/dust walking and running. The first two alternate; the final crunch occurs once per twelve contacts. The reduced player mix and proximity remain.",
        "Ric also selected AntumDeluge's CC0 Zipper (S171) for backpack opening/closing and OwlishMedia's CC0 202 More Sound Effects (S172) for cloth/chest audition on 2026-12-02. Cloth uses members 04/05. The booth's 58 numbered door/key and cloth candidates are mono/22.05 kHz conversions, not extra gameplay cues; their archive member names and checksums are in candidates/edits.json.",
        "Floor music, 2026-12-02: Ric supplied six OpenGameArt pages (including both Dark Cavern variants) and asked for songs sometimes at random, with silence allowed, assigned only by floor. Full tracks are converted to stereo 44.1 kHz/128 kbps MP3 with metadata removed; no pitch or composition changes. Playback supplies quiet gain and fades. Braindead by Kim Lightyear (KLY), and this converted version, are licensed CC-BY-SA 3.0. Scary Ambient Wind by Alexandr Zhelanov: https://soundcloud.com/alexandr-zhelanov . Other creator/license/source links follow in the table.",
        "The three-note motif changes the rate of one recorded closed-mouth hum. Creature material layers, music excerpts and the mix remain reviewable first arrangements. Exit music is unchosen and unassigned.", "",
        "[edits.json](edits.json) records every source-time cut, level and output checksum.",
        "The source [manifest](../sound-sources/manifest.json) keeps the downloaded version and checksum.",
        "Rebuild offline with `python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg`.", "",
        "| Source | Recording / creator | License |", "|---|---|---|"]
    for sid in used:
        source = sources[sid]
        lines.append(f"| {sid} | [{source['title']}]({source['source_url']}) — {source['creator']} | [{source['license']}]({source['license_url']}) |")
    (dest / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Built {len(records)} clips ({sum((dest / name).stat().st_size for name in expected) / 1024:.0f} KiB).")


if __name__ == "__main__":
    main()
