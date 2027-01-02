#!/usr/bin/env python3
"""A7.2: bring free (CC0) sound packs into the game under the game's own sound names.

  python3 rebuild/tools/sfx-import.py <folder holding the unpacked packs>

Each pack is a folder named x-<pack> (as unzipped from kenney.nl). Every clip is made mono, has the silence trimmed
from both ends, is brought to the same peak (-3 dB) and saved as .ogg in rebuild/src/sfx/ under the name the game looks
for (docs/rebuild/sound-list.md). SOURCES.md there records where each came from. Re-running replaces what it made."""
import glob, os, re, subprocess, sys

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "sfx")
# the game's name: (pack, file pattern, how many takes at most)
MAP = {
    "step.concrete": ("impact-sounds", "footstep_concrete_00[0-2]", 3), "step.asphalt": ("impact-sounds", "footstep_concrete_00[3-4]", 2),
    "step.grass": ("impact-sounds", "footstep_grass_*", 5), "step.timber": ("impact-sounds", "footstep_wood_*", 5),
    "step.carpet": ("impact-sounds", "footstep_carpet_*", 5), "step.gravel": ("impact-sounds", "footstep_snow_*", 5),
    "step.dirt": ("rpg-audio", "footstep0[0-4]", 5), "step.tiles": ("rpg-audio", "footstep0[5-9]", 5),
    "step.metal": ("impact-sounds", "impactMetal_light_*", 4), "step.cardboard": ("impact-sounds", "impactSoft_medium_00[0-2]", 3),
    "belly": ("impact-sounds", "impactSoft_heavy_*", 4), "punchPlayer": ("impact-sounds", "impactPunch_medium_*", 5), "punchHit": ("impact-sounds", "impactPunch_heavy_*", 4),
    "impact.wood": ("impact-sounds", "impactWood_medium_*", 5), "impact.metal": ("impact-sounds", "impactMetal_medium_*", 5),
    "impact.glass": ("impact-sounds", "impactGlass_light_*", 5), "impact.heavy": ("impact-sounds", "impactPlate_heavy_*", 4),
    "impact.plastic": ("impact-sounds", "impactPlate_light_*", 4), "impact.cardboard": ("impact-sounds", "impactSoft_medium_00[3-4]", 2),
    "impact.trash": ("impact-sounds", "impactTin_medium_*", 4),
    "knock": ("impact-sounds", "impactWood_light_00[0-2]", 3), "land": ("impact-sounds", "impactSoft_medium_00[0-1]", 2), "heavyLand": ("impact-sounds", "impactSoft_heavy_004", 1),
    "grab": ("rpg-audio", "cloth[1-4]", 4), "pocket": ("rpg-audio", "handleSmallLeather*", 2), "drop": ("rpg-audio", "dropLeather", 1),
    "cuffs": ("rpg-audio", "metalClick", 1), "cellDoor": ("rpg-audio", "doorClose_[1-2]", 2),
    "paper": ("rpg-audio", "bookFlip[1-3]", 3), "card": ("rpg-audio", "bookPlace[1-3]", 3),
}
os.makedirs(OUT, exist_ok=True)
# (only what this script made: the sounds Blake picked by ear, listed under PICKED in SOURCES.md, are left alone)
for old in glob.glob(os.path.join(OUT, "*.ogg")):
    if re.sub(r"(_\d+)?\.ogg$", "", os.path.basename(old)) in MAP: os.replace(old, old + ".old")
was = open(os.path.join(OUT, "SOURCES.md")).read(); at = was.find("\n## PICKED"); PICKED = was[at:] if at >= 0 else ""
rows, made = [], 0
for key, (pack, pat, most) in sorted(MAP.items()):
    files = sorted(glob.glob(os.path.join(SRC, "x-" + pack, "**", pat + ".ogg"), recursive=True))[:most]
    if not files: print("NOTHING for", key, pat); continue
    for n, f in enumerate(files, 1):
        trim = "silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse"
        peak = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-ac", "1", "-af", trim + ",volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
        m = re.search(r"max_volume: (-?[\d.]+) dB", peak); gain = -3 - float(m.group(1)) if m else 0
        dest = os.path.join(OUT, f"{key}_{n}.ogg" if len(files) > 1 else f"{key}.ogg")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f, "-ac", "1", "-ar", "44100", "-af", f"{trim},volume={gain:.1f}dB,afade=t=in:d=0.003", "-c:a", "libvorbis", "-q:a", "4", dest], check=True)
        made += 1
    rows.append(f"| `{key}` | {len(files)} | Kenney, {pack.replace('-', ' ').title()} | `{pat}` | CC0 |")
for old in glob.glob(os.path.join(OUT, "*.ogg.old")): os.replace(old, os.path.join(SRC, os.path.basename(old)))
open(os.path.join(OUT, "SOURCES.md"), "w").write("# Where each recorded sound came from\n\nAll from kenney.nl asset packs, licensed Creative Commons Zero (CC0: public domain, no credit required), downloaded\n2026-12-19 and converted by `rebuild/tools/sfx-import.py` (mono, trimmed, one level). Kenney is credited in the game's\nCREDITS anyway.\n\n| Game sound | Takes | Pack | Files | Licence |\n|---|---|---|---|---|\n" + "\n".join(rows) + "\n" + PICKED)
print(made, "clips for", len(rows), "sounds")
