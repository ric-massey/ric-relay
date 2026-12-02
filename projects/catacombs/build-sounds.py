"""Build the first sound pass from the local, licensed downloads. Offline only.

python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg
No Python packages needed. The game plays the committed WAVs directly.
"""
import argparse
import array
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent
# Explicit source-time cuts, in seconds. Keep these with the credit record so a
# replacement original can be cut again. Gravel is a provisional dust surface.
CUTS = {
    "stone-walk": ("S110", [(1.68, .66), (2.61, .66), (3.57, .66), (4.54, .66)]),
    "stone-run": ("S109", [(2.11, .32), (2.49, .32), (4.34, .32), (5.10, .32)]),
    "dust-walk": ("S060", [(1.43, .65), (2.48, .65), (3.60, .65), (4.61, .65)]),
    "dust-run": ("S060", [(13.72, .40), (14.57, .40), (15.29, .40), (16.22, .40)]),
    "mud-walk": ("S088", [(.89, .78), (1.97, .78), (3.07, .78), (4.08, .78)]),
    "mud-run": ("S088", [(5.71, .52), (6.72, .52), (7.58, .52), (8.51, .52)]),
    "water-walk": ("S135", [(2.13, .64), (2.88, .64), (3.84, .64), (4.40, .64)]),
    "water-run": ("S135", [(30.00, .45), (30.44, .45), (31.00, .45), (31.67, .45)]),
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "sound-sources/manifest.json").read_text(encoding="utf-8"))
    sources = {s["id"]: s for s in manifest["sources"]}
    dest = ROOT / "sounds"
    dest.mkdir(exist_ok=True)
    records = []
    for cue, (sid, cuts) in CUTS.items():
        source = sources[sid]
        path = ROOT / "sound-sources" / source["file"]["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != source["file"]["sha256"]:
            raise ValueError(f"Source checksum changed: {sid}")
        for index, (start, duration) in enumerate(cuts):
            name = f"{cue}-{index + 1}.wav"
            # Decode before trimming: MP3 previews may lack a reliable VBR seek
            # table. Reset timestamps before fading, so each fade is clip-local.
            command = [args.ffmpeg, "-v", "error", "-i", str(path), "-ac", "1", "-ar", "22050"]
            trim = f"atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS"
            pcm = subprocess.check_output(command + ["-af", trim, "-f", "f32le", "-"])
            samples = array.array("f", pcm)
            peak = max(map(abs, samples), default=0)
            if peak < .001:
                raise ValueError(f"Silent cut: {name}")
            # Peak ceiling and tiny edge fades, not a synthetic sound or reverb.
            gain = min(12, .70 / peak)
            fade = f"{trim},volume={gain},afade=t=in:d=0.005,afade=t=out:st={duration - .025}:d=0.025"
            output = dest / name
            subprocess.run(command + ["-af", fade, "-map_metadata", "-1", "-c:a", "pcm_s16le", "-y", str(output)], check=True)
            records.append({"file": name, "cue": cue, "source": sid,
                            "start": start, "duration": duration, "gain": round(gain, 6),
                            "sha256": hashlib.sha256(output.read_bytes()).hexdigest()})
    (dest / "edits.json").write_text(json.dumps({"format": "mono PCM WAV, 22050 Hz, 16 bit",
        "edits": "Source-time trims, peak level adjustment, 5 ms in / 25 ms out fades; metadata removed.",
        "clips": records}, indent=2) + "\n", encoding="utf-8")
    used = sorted({sid for sid, _ in CUTS.values()})
    lines = ["# Catacombs sound credits", "", "First implementation, 2026-12-01 (Ric: \"Start implementing the sound please in catacombs\").",
        "", "These are edits of the downloaded public HQ MP3 previews, not the original WAV/FLAC uploads.",
        "All selected recordings are CC0. Playback is a first pass; dust uses gravel and careful steps use quieter walking cuts.",
        "No creature voices, music, synthetic sounds or artificial room echo are in this pass.", "",
        "[edits.json](edits.json) records every source-time cut, level and output checksum.",
        "The source [manifest](../sound-sources/manifest.json) keeps the downloaded version and checksum.",
        "Rebuild offline with `python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg`.", "",
        "| Source | Recording / creator | License |", "|---|---|---|"]
    for sid in used:
        source = sources[sid]
        lines.append(f"| {sid} | [{source['title']}]({source['source_url']}) — {source['creator']} | [CC0]({source['license_url']}) |")
    (dest / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Built {len(records)} clips ({sum(p.stat().st_size for p in dest.glob('*.wav')) / 1024:.0f} KiB).")


if __name__ == "__main__":
    main()
