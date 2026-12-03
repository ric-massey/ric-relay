"""Build the game's recorded sound from the local, licensed downloads. Offline only.

python projects/catacombs/tools/build-sounds.py --ffmpeg /path/to/ffmpeg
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

ROOT = Path(__file__).resolve().parent.parent
# Explicit source-time cuts, in seconds. Keep these with the credit record so a
# replacement original can be cut again. Player footsteps are contact-only cuts:
# Ric (2026-12-01) rejected the squeak, gravel "breaking a box" and extra "air".
# S045's fine dirty-ground contacts replace coarse gravel; S133's controlled shoe
# splashes replace the outdoor water take. The game supplies the pace, not a loop.
CUTS = {
    # Ric chose spookymodem's OpenGameArt Footsteps on 2026-12-02. Ordinary
    # contacts and the final crunch are cut separately; sounds.js makes the last rare.
    # Ric (2026-12-02): S170 on stone "doesnt sound like footsteps at all". Stone is now
    # single boot heel-strikes on concrete, each chosen for silence before and a short tail.
    "stone-walk": ("S036", [(2.50, .30), (12.105, .30), (13.625, .30), (18.62, .30), (23.525, .30), (26.36, .30)]),
    "stone-run": ("S037", [(12.295, .22), (15.07, .22), (15.875, .22), (27.015, .22), (27.42, .22), (7.135, .22)]),
    "dust-walk": ("S170", [(.465, .40), (1.30, .40), (3.235, .35)]),
    "dust-run": ("S170", [(.475, .28)]),
    "mud-walk": ("S088", [(1.015, .40), (2.095, .40), (3.195, .40), (4.205, .40)]),
    "mud-run": ("S088", [(5.825, .31), (6.835, .31), (7.695, .31), (8.625, .31)]),
    "water-walk": ("S133", [(35.79, .42), (36.62, .42), (41.33, .42), (45.28, .42)]),
    "water-run": ("S133", [(35.81, .30), (36.64, .30), (41.35, .30), (45.30, .30)]),
    "rung": ("S077", [(9.485, .5), (10.64, .5), (19.41, .5)]),
    "light-switch": ("S056", [(0, .23)]),
    "match-strike": ("S083", [(2.219, 1.6)]),
    "flame-out": ("S119", [(0, .20)]),
    "battery-open": ("S010", [(.142, .7)]),
    "battery-close": ("S010", [(2.365, .6)]),
    "bottle-smash": ("S058", [(.5, 1.8)]),
    "tin-land": ("S022", [(3.68, 1.6), (7.775, 1.8)]),
    "bone-land": ("S015", [(.731, 2.1)]),
    "pack-open": ("S171", [(0, .79)]),
    "pack-close": ("S171", [(0, .79)]),
    "cloth": ("S172", [(.08, .42), (.015, .35), (0, .65), (0, 1.05)]),
}

# The second pass: performed voices and material recordings, never generated
# dialogue. These are provisional casting/arrangement choices, not new mechanics.
CUTS.update({
    "thing-step": ("S042", [(64.76, .45), (88.685, .44), (89.145, .43)]),
    "thing-breath": ("S163", [(3, 5)]),
    "thing-attack": ("S162", [(.765, 1.9)]),
    "grit": ("S061", [(0, 2.5)]),
    "stone-grind": ("S108", [(4.96, 3)]),
    "buried-emerge": ("S122", [(0, 2)]),
    "buried-step": ("S109", [(8.265, .3), (9.09, .3), (10.23, .3)]),
    "buried-attack": ("S064", [(0, .3)]),
    "swallower-open": ("S087", [(8.299, 2)]),
    "swallower-shut": ("S183", [(2.4, 1.25), (7.8, 1.25)]),
    "wax-music-box": ("S089", [(10, 16)]),
    "wax-step": ("S136", [(18.69, .3), (19.045, .3), (50.665, .3)]),
    "wax-melt": ("S137", [(10, 3)]),
    "seven-legs": ("S053", [(5.31, .17), (5.605, .15), (6.2, .18), (7.325, .14)]),
    "bones-rattle": ("S016", [(1.118, 1.2), (11.623, 1.2), (16.823, 1.2)]),
    "bone-step": ("S016", [(1.118, .3), (7.8, .3), (12.139, .25)]),
    "reader-whisper": ("S169", [(4, 8)]),
    "mare-step": ("S109", [(11.385, .3), (12.56, .3), (7.125, .3)]),
    "acolyte-step": ("S007", [(2.09, .6), (7.398, .6), (22.135, .6), (24.83, .6)]),
    "acolyte-scream": ("S116", [(1, 2)]),
    "cataphile-shout": ("S189", [(0, 1.0), (0, 1.0)]),
    "hooded-step": ("S036", [(2.497, .36), (3.27, .38), (5.496, .32), (15.095, .36)]),
    "hooded-callout": ("S190", [(0, .95)]),
    "hooded-chant": ("S030", [(1, 16)]),
    "gunshot": ("S118", [(1.64, .65)]),   # one round, the last, the only one that rings out alone (Ric, 2026-12-02: "single fire weapons")
    "priest-bell": ("S011", [(20.655, 3.05)]),
    "priest-song": ("S144", [(20, 24)]),
    "priest-reversed": ("S144", [(20, 24)]),
    "demon-rise": ("S108", [(0, 2.8)]),
    "demon-step": ("S042", [(18.14, .9), (28.3, .9), (96.78, .9)]),
    "demon-attack": ("S162", [(.62, 2.60)]),
    "washer-swim": ("S126", [(0, 1.8)]),
    "washer-grab": ("S120", [(0, 1.7)]),
    "cart-creak": ("S138", [(0, 8)]),
    "ankou-fiddle": ("S131", [(5, 8)]),
    "ankou-step": ("S082", [(3.3, .4), (3.93, .4), (5.085, .4), (5.695, .4)]),
    "scythe": ("S121", [(0, .3)]),
    "wisp-step": ("S110", [(6.495, .45), (7.45, .45), (8.36, .45)]),
    "borrowed-whisper": ("S139", [(2, 6)]),
    "red-step": ("S008", [(1.64, .25), (2.54, .3), (3.905, .4), (8.17, .3)]),
    "voisin-music": ("S166", [(8, 16)]),
    "lady-hum": ("S068", [(2, 6)]),
    "choir-song": ("S145", [(24, 32)]),
    "choir-door": ("S047", [(0, 2.5), (12.38, 1), (13.66, 1)]),
    "door-open": ("S046", [(4.22, 2.2), (7.294, 2.2)]),
    "cross-turn": ("S013", [(1.795, 1.2)]),
    "choir-laugh": ("S080", [(0, 3)]),
    "choir-scream": ("S189", [(0, 2.4)]),
    "hum-1": ("S069", [(1.3, .9)]),
    "hum-2": ("S069", [(1.3, .9)]),
    "hum-3": ("S069", [(1.3, .9)]),
    "phone-ring": ("S099", [(0, 5)]),
    "phone-pickup": ("S100", [(1.415, .6)]),
    "phone-hangup": ("S100", [(17.67, .6)]),
    "phone-crank": ("S041", [(0, 2)]),
    "phone-connect": ("S021", [(1.285, .18), (2.28, .18), (3.68, .18)]),
    "phone-nobody": ("S067", [(1, 3)]),
    "operator-breathing": ("S018", [(.49, 5)]),
    "operator-hum": ("S067", [(4, 8)]),
    "switchboard": ("S033", [(0, 8)]),
    "operator-steps": ("S036", [(9.955, .32), (10.66, .36), (18.615, .3), (20.745, .38)]),
    "operator-run": ("S037", [(.532, .3), (8.39, .3), (9.984, .3), (12.796, .3)]),
    "wire-drag": ("S112", [(0, 1.4)]),
    "wire-taut": ("S038", [(.47, 1.3)]),
    "wire-leg": ("S102", [(0, .3)]),
    "dragged": ("S159", [(2, 2)]),
    "room-tone": ("S111", [(8, 12)]),
    # Ric (2026-12-02): use the last Ambient Water Drips file. The scene retains
    # sparse one-shot timing rather than looping this short recording.
    "water-drips": ("S180", [(0, 1.34)]),
    "shaft-air": ("S141", [(20, 8)]),
    "hall-bell": ("S187", [(0, 3.48)]),
    "hurt": ("S064", [(0, .3)]),
    "body-fall": ("S014", [(1.12, 1.4)]),
    "gasp": ("S057", [(.317, .75)]),
    "punch": ("S106", [(.148, .6)]),
    "swing": ("S127", [(0, .6), (1, .6)]),
    "bandage": ("S005", [(2, 2)]),
    "chalk-draw": ("S181", [(0, .58), (0, .69)]),
    "search-cloth": ("S185", [(0, .65), (0, 1.05)]),
    "search-wood": ("S031", [(.595, 2.7)]),
    "search-metal": ("S157", [(3.1, 2)]),
    "search-bones": ("S016", [(6.11, 2)]),
    "search-trash": ("S129", [(1.482, 2.6)]),
    "item-metal": ("S185", [(0, .46), (0, .24)]),
    "item-glass": ("S160", [(3.825, .45), (5.98, .45)]),
    "drink": ("S049", [(0, .55)]),
    "oil-pour": ("S091", [(3.59, 2.2)]),
    "lantern-handle": ("S078", [(1, .8)]),
    "paper-fold": ("S184", [(0, .24), (0, .28), (0, .22), (0, .34)]),
    "book-open": ("S184", [(0, .34), (0, .28), (0, .22)]),
    "book-close": ("S184", [(0, .26)]),
    "page-turn": ("S184", [(0, .34), (0, .55), (0, .55), (0, .40), (0, .18), (0, .61), (0, .28), (0, .22)]),
    "paper-tear": ("S096", [(11.355, 1)]),
    "pencil": ("S098", [(9.744, .6), (17.593, .6)]),
    "crawl-drag": ("S156", [(3.775, 2.4)]),
})
# Breath-only excerpts were rejected. These start in active spoken passages.
for i, (sid, start, duration) in enumerate([("S105", 1.05, 5.2), ("S103", 246, 6),
        ("S105", 6.3, 5.2), ("S030", 11, 5.2), ("S103", 218.9, 6),
        ("S105", 13.2, 5.2), ("S030", 21.3, 4.4)], 1):
    CUTS[f"choir-prayer-{i}"] = (sid, [(start, duration)])
RATES = {"hum-2": 2 ** (2 / 12), "hum-3": 2 ** (-3 / 12), "choir-scream": .72, "demon-attack": .8}
RATES.update({f"choir-prayer-{i}": r for i, r in enumerate([.98, .92, 1.03, .88, 1.07, .95, 1.12], 1)})
# The ZIP names describe cloth accurately; the numbered door/key files remain
# audition candidates until Ric identifies the chest sound he wants.
MEMBERS = {
    "cloth": ["Cloth/Cloth_04.wav", "Cloth/Cloth_05.wav", "inventory_sound_effects/cloth-inventory.wav", "inventory_sound_effects/leather_inventory.wav"],
    "search-cloth": ["inventory_sound_effects/cloth-inventory.wav", "inventory_sound_effects/leather_inventory.wav"],
    "item-metal": ["inventory_sound_effects/metal-clash.wav", "inventory_sound_effects/ring_inventory.wav"],
    "cataphile-shout": ["yelling sounds/1yell1.wav", "yelling sounds/1yell2.wav"],
    "choir-scream": ["yelling sounds/1yell3.wav"],
    "page-turn": [f"Page Flips/page_flip_{i:02}.ogg" for i in range(1, 9)],
    "paper-fold": ["Page Flips/page_flip_05.ogg", "Page Flips/page_flip_07.ogg", "Page Flips/page_flip_08.ogg", "Page Flips/page_flip_01.ogg"],
    "book-open": ["Page Flips/page_flip_01.ogg", "Page Flips/page_flip_07.ogg", "Page Flips/page_flip_08.ogg"],
    "book-close": ["Page Flips/close_book_01.ogg"],
}
SOURCE_VARIANTS = {"chalk-draw": ["S181", "S182"], "cloth": ["S172", "S172", "S185", "S185"], "choir-door": ["S047", "S046", "S046"]}
FILTERS = {f"choir-prayer-{i}": "atempo=1.4,highpass=f=110,lowpass=f=6500" for i in range(1, 8)}
FILTERS.update({"hooded-callout": "highpass=f=85", "choir-scream": "highpass=f=65,aecho=0.7:0.5:37|73:0.25|0.17", "demon-attack": "highpass=f=60"})
# Floor numbers here are zero-based, like the world. Track choice never uses an area or position.
TRACKS = {
    "music-title": ("S186", []),
    "music-horror-atmosphere": ("S173", [1, 3]),
    "music-scary-wind": ("S174", [2, 3]),
    "music-dark-cavern-1": ("S175", [0, 1]),
    "music-dark-cavern-2": ("S176", [0, 1]),
    "music-braindead": ("S177", [3]),
    "music-ancient-caverns": ("S178", [1, 2]),
    "music-crypt": ("S179", [0, 3]),
}
# Floor music is evened out to about -18 LUFS (EBU R128), so no song is twice as loud
# as the next at the one playback gain. Gains were measured from each source with
# ffmpeg's ebur128 (2026-12-02): Horror Atmosphere ran 20 LU from quiet to loud and
# is gently compressed first, or its quiet half vanished at the game's quiet level;
# both Dark Cavern originals peak 2.5 dB over full scale, so every floor song ends in
# a limiter 1.5 dB under full scale. The title keeps its .65 and loses the 2.3 s of
# silence the file ends on, which was a gap every time the menu music looped.
MUSIC_FILTERS = {
    "music-title": "atrim=end=285.45,volume=0.65",
    "music-horror-atmosphere": "acompressor=threshold=-34dB:ratio=2.5:attack=80:release=1000,volume=12.2dB",
    "music-scary-wind": "volume=1.9dB",
    "music-dark-cavern-1": "volume=-0.7dB",
    "music-dark-cavern-2": "volume=-0.6dB",
    "music-braindead": "volume=-2.9dB",
    "music-ancient-caverns": "volume=-4.4dB",
    "music-crypt": "volume=-2.3dB",
}
MUSIC_LIMIT = "alimiter=limit=0.84:level=disabled"
REVERSE = {"priest-reversed"}
LOOPS = {"room-tone", "shaft-air", "priest-song", "priest-reversed",
    "choir-song", "choir-laugh", "reader-whisper", "borrowed-whisper", "wax-music-box",
    "ankou-fiddle", "voisin-music", "lady-hum", "cart-creak", "operator-hum", "switchboard",
    "wire-drag", "dragged", "thing-breath", "washer-swim", "stone-grind", "crawl-drag"}
# Re-cut 2026-12-02 (Ric: the clips he had not picked "feel off"). The earlier cuts were
# round-number source times, so some were near-silence boosted twelve times, some began
# a quarter to three seconds before the sound, and some stopped mid-sound. Each cut above
# now starts about 10 ms before a detected onset and ends in its decay; these fade the
# rest out over a natural length rather than a 25 ms chop.
FADE_OUT = {cue: .12 for cue in ("rung", "thing-step", "buried-step", "wax-step", "bone-step", "mare-step",
    "acolyte-step", "hooded-step", "demon-step", "ankou-step", "wisp-step", "red-step", "operator-steps",
    "operator-run", "battery-open", "battery-close", "phone-pickup", "phone-hangup", "punch", "item-glass", "pencil")}
FADE_OUT.update({"seven-legs": .04, "hum-1": .25, "hum-2": .25, "hum-3": .25, "gasp": .2, "body-fall": .4,
    "bones-rattle": .4, "bone-land": .5, "bottle-smash": .5, "tin-land": .5, "match-strike": .5,
    "thing-attack": .6, "priest-bell": 1.2, "demon-rise": .6, "door-open": .5, "cross-turn": .4,
    "swallower-open": .5, "phone-crank": .4, "operator-breathing": .6, "wire-taut": .4,
    "search-wood": .5, "search-metal": .5, "search-bones": .4, "search-trash": .5, "oil-pour": .5, "paper-tear": .3})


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
    # Decode each actual source/member once; a cue may draw from multiple packs.
    cache, verified = {}, set()
    def decode(sid, member=None):
        key = (sid, member)
        if key not in cache:
            source = sources[sid]
            path = ROOT / "sound-sources" / source["file"]["path"]
            if sid not in verified:
                if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
                    raise ValueError(f"Source checksum changed: {sid}")
                verified.add(sid)
            original = None
            if member:
                with zipfile.ZipFile(path) as archive:
                    original = archive.read(member)
            pcm = subprocess.check_output([args.ffmpeg, "-v", "error", "-i", "pipe:0" if member else str(path),
                "-ac", "1", "-ar", "22050", "-f", "f32le", "-"], input=original)
            cache[key] = array.array("f", pcm)
        return cache[key]
    for cue, (base_sid, cuts) in CUTS.items():
        if cue not in selected:
            continue
        for index, (start, duration) in enumerate(cuts):
            sid = SOURCE_VARIANTS[cue][index] if cue in SOURCE_VARIANTS else base_sid
            member = MEMBERS[cue][index] if cue in MEMBERS else None
            decoded = decode(sid, member)
            name = f"{cue}-{index + 1}.wav"
            samples = decoded[round(start * 22050):round((start + duration) * 22050)]
            rate = RATES.get(cue, 1)
            if rate != 1:
                samples = array.array("f", (samples[min(len(samples) - 1, int(i * rate))]
                    for i in range(int(len(samples) / rate))))
            if cue in REVERSE:
                samples.reverse()
            if cue in FILTERS:
                processed = subprocess.check_output([args.ffmpeg, "-v", "error", "-f", "f32le", "-ar", "22050", "-ac", "1", "-i", "pipe:0",
                    "-af", FILTERS[cue], "-f", "f32le", "-ar", "22050", "-"], input=samples.tobytes())
                samples = array.array("f", processed)
            peak = max(map(abs, samples), default=0)
            if peak < .001:
                raise ValueError(f"Silent cut: {name}")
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
                fade = min(1, i / 110, (n - 1 - i) / round(FADE_OUT.get(cue, .025) * 22050)) if cue not in LOOPS else 1
                return max(-32767, min(32767, round(value * gain * fade * 32767)))
            output = dest / name
            with wave.open(str(output), "wb") as out:
                out.setparams((1, 2, 22050, 0, "NONE", "not compressed"))
                out.writeframes(array.array("h", (level(i, v) for i, v in enumerate(samples))).tobytes())
            # Closing the zip is the literal reversed rendered opening, including its fades.
            if cue == "pack-close":
                with wave.open(str(dest / "pack-open-1.wav")) as opening:
                    reverse = array.array("h", opening.readframes(opening.getnframes()))
                reverse.reverse()
                with wave.open(str(output), "wb") as out:
                    out.setparams((1, 2, 22050, 0, "NONE", "not compressed")); out.writeframes(reverse.tobytes())
            records.append({"file": name, "cue": cue, "source": sid,
                            "start": start, "duration": duration, "gain": round(gain, 6),
                            "rate": rate, "reversed": cue in REVERSE or cue == "pack-close", "loop_seam": cue in LOOPS,
                            **({"fade_out": FADE_OUT[cue]} if cue in FADE_OUT and cue not in LOOPS else {}),
                            "output_duration": n / 22050,
                            "sha256": hashlib.sha256(output.read_bytes()).hexdigest()})
            if member:
                records[-1]["member"] = member
            if cue in FILTERS:
                records[-1]["processing"] = FILTERS[cue]
            if cue == "pack-close":
                records[-1]["derived_from"] = "pack-open-1.wav"
    records.sort(key=lambda r: r["file"])
    for cue, (sid, floors) in TRACKS.items():
        if cue not in selected:
            continue
        source = sources[sid]
        path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError("Source checksum changed: " + sid)
        name = cue + "-1.mp3"
        music_gain = .65 if cue == "music-title" else 1
        chain = MUSIC_FILTERS[cue] + ("" if cue == "music-title" else "," + MUSIC_LIMIT)
        subprocess.run([args.ffmpeg, "-v", "error", "-y", "-i", str(path), "-ac", "2", "-ar", "44100", "-af", chain,
            "-c:a", "libmp3lame", "-b:a", "128k", "-map_metadata", "-1", str(dest / name)], check=True)
        pcm = subprocess.check_output([args.ffmpeg, "-v", "error", "-i", str(dest / name),
            "-ac", "1", "-ar", "8000", "-f", "f32le", "-"])
        records.append({"file": name, "cue": cue, "source": sid, "start": 0, "duration": len(pcm) / 32000,
            "gain": music_gain, "processing": chain, "rate": 1, "reversed": False, "loop_seam": False, "role": "floor-music" if floors else "title-music", "floors": floors,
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
    if "item-metal" in selected or not any(p["source"] == "S185" for p in previews):
        previews = [p for p in previews if p["source"] != "S185"]
        source = sources["S185"]; path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError("Source checksum changed: S185")
        with zipfile.ZipFile(path) as archive:
            for member in archive.namelist():
                if not member.endswith(".wav"):
                    continue
                label = Path(member).stem.replace(":", "-").replace("_", "-")
                name = "inventory-" + label + ".wav"
                subprocess.run([args.ffmpeg, "-v", "error", "-y", "-i", "pipe:0", "-ac", "1", "-ar", "22050",
                    "-map_metadata", "-1", str(candidates / name)], input=archive.read(member), check=True)
                previews.append({"file": "candidates/" + name, "source": "S185", "member": member,
                    "group": "inventory", "label": label.replace("-", " "), "sha256": hashlib.sha256((candidates / name).read_bytes()).hexdigest()})
    # A rough cataphile whimpers as he runs off after being hit (Ric, 2026-12-02: "Screaming if attacking
    # wimpering if hiding"). Three whole recordings to choose from; none plays in the game until Ric picks one.
    if "cataphile-shout" in selected or not any(p["group"] == "whimper" for p in previews):
        previews = [p for p in previews if p["group"] != "whimper"]
        for number, sid in enumerate(("S191", "S192", "S193"), 1):
            source = sources[sid]; path = ROOT / "sound-sources" / source["file"]["path"]
            if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
                raise ValueError("Source checksum changed: " + sid)
            name = f"whimper-{number:02d}.wav"
            subprocess.run([args.ffmpeg, "-v", "error", "-y", "-i", str(path), "-ac", "1", "-ar", "22050",
                "-map_metadata", "-1", str(candidates / name)], check=True)
            previews.append({"file": "candidates/" + name, "source": sid, "member": source["title"],
                "group": "whimper", "sha256": hashlib.sha256((candidates / name).read_bytes()).hexdigest()})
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
        "Licenses are recorded per source: CC0, performer-dedicated public domain, CC-BY 3.0, CC-BY-SA 3.0/4.0 and, for the performed Stop warning, CC-BY-NC 4.0. This personal game is noncommercial; preserve the Stop recording's NC restriction and credit. Selected music is credited below. The game generates no audio; the music may use electronic/composed instrumentation.",
        "Player-footstep cleanup, 2026-12-01: Ric rejected a squeak, gravel sounding like ‘breaking a box’, and extra ‘air’. Dust initially used fine dirty-ground contacts (S045), superseded by the selected S170 footsteps below, water uses selected shoe splashes (S133), and all player cuts are short single contacts without rate changes. Sprint cadence comes from movement, including where walk-recorded contacts are reused. The half-gain player sprint mix and proximity remain unchanged.",
        "Careful steps use quieter walking cuts. The Choir recording is a mixed ensemble; its seven prayer layers use offset excerpts of three performances, not seven separately cast female voices.",
        "Initial water-drop cleanup, 2026-12-02 (superseded by S180 below): one small S050 contact replaced the dense repeating sequence and its louder wet tail. The scene plays isolated drops 25–35 seconds apart on wet ground and 60–90 seconds apart on dry ground, never as a loop.",
        "Ric selected [Footsteps](https://opengameart.org/content/footsteps) by **spookymodem**, licensed [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/), on 2026-12-02. Changes: separated contacts, mono/22.05 kHz conversion, level adjustment and fades; no pitch change. These replace dust walking and running; stone left them for boot steps on concrete (S036/S037) on 2026-12-02, when Ric said they did not sound like footsteps on stone. The initial two-take alternation and once-per-twelve final crunch were superseded by the randomized revision below. The reduced player mix and proximity remain.",
        "Ric also selected AntumDeluge's CC0 Zipper (S171) for backpack opening/closing and OwlishMedia's CC0 202 More Sound Effects (S172) for cloth/chest audition on 2026-12-02. Cloth uses members 04/05. The booth's 58 numbered door/key and cloth candidates are mono/22.05 kHz conversions, not extra gameplay cues; their archive member names and checksums are in candidates/edits.json.",
        "Floor music, 2026-12-02: Ric supplied six OpenGameArt pages (including both Dark Cavern variants) and asked for songs sometimes at random, with silence allowed, assigned only by floor. Full tracks are converted to stereo 44.1 kHz/128 kbps MP3 with metadata removed; no pitch, tempo or composition changes. Each is levelled to about -18 LUFS with a fixed gain and a limiter 1.5 dB under full scale (2026-12-02); Horror Atmosphere is also gently compressed (2.5:1 under -34 dB) to narrow its 20 LU range. Exact chains are in edits.json. Playback supplies quiet gain and fades. Braindead by Kim Lightyear (KLY), and this converted version, are licensed CC-BY-SA 3.0. Scary Ambient Wind by Alexandr Zhelanov: https://soundcloud.com/alexandr-zhelanov . Other creator/license/source links follow in the table.",
        "Listening revisions, 2026-12-02: Ric rejected fixed footstep order, weak/airy voices and mismatched handling. Dust running now uses one contact; stone/mud, doors, cloth, pages and pickups use audio-local random variation with repeat control. Dust walking's final crunch stays uncommon; stone is six even boot steps on concrete since 2026-12-02. Crawling and squeezing share the same movement bed. Backpack closing is the literal reversal of the rendered zipper opening. The hall bell is one cleaned isolated strike by RP1312; water is Blender Foundation's amb_waterdrip_4.flac, the last file Ric chose. Chalk uses sinny's recordings on stone. The Messy Feast by Eldritch Grim supplies the swallower's mouth closing.",
        "Page Flips by Wandering Door Games is licensed under [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): https://wanderingdoorgames.obviousgain.ca/ . Its trimmed, mono, faded edits remain under that license. Flips/folds follow paper animation beats; the six Inventory Sound Effects by artisticdude are CC-BY 3.0 and are also available as audition clips.",
        "HaelDB's recorded human yells replace the cataphile moan and supply a lowered, echoed dark Choir scream. The demon attack uses a longer lowered AlienGrowl performance. Seven prayer cuts start in active speech, run faster, and overlap simultaneously; breath-only baptizing excerpts are retired. These are recorded performances, with exact rate/filter changes in edits.json. Robinhood76's real male Stop replaces the electronic voice, at recorded pitch with only low-cut EQ; exact whisper-yell casting remains provisional. Its source and shipped edit are CC-BY-NC 4.0, for noncommercial use with attribution.",
        "Insydnis's Spelunker's Anthem (Cave Theme), CC-BY 3.0, is the title/menu music, converted with 0.65 gain to leave headroom for the source's hot peaks, and ends at 285.45 s, cutting the 2.3 s of trailing silence so the menu loop has no gap (2026-12-02). It starts only after a sound-enabled interaction, stops on entering play, and streams rather than decoding into a long-lived PCM buffer.",
        "The three-note motif changes the rate of one recorded closed-mouth hum. Creature material layers, music excerpts and the mix remain reviewable first arrangements. Exit music is unchosen and unassigned.", "",
        "[edits.json](edits.json) records every source-time cut, level and output checksum.",
        "The source [manifest](../sound-sources/manifest.json) keeps the downloaded version and checksum.",
        "Rebuild offline with `python projects/catacombs/tools/build-sounds.py --ffmpeg /path/to/ffmpeg`.", "",
        "| Source | Recording / creator | License |", "|---|---|---|"]
    for sid in used:
        source = sources[sid]
        lines.append(f"| {sid} | [{source['title']}]({source['source_url']}) — {source['creator']} | [{source['license']}]({source['license_url']}) |")
    (dest / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Built {len(records)} clips ({sum((dest / name).stat().st_size for name in expected) / 1024:.0f} KiB).")


if __name__ == "__main__":
    main()
