"""
Cuts long narration recordings into one small MP3 per spoken line.

    uv run --with numpy python scripts/cut-voice.py <folder with 1.mp3 to 6.mp3>

Each recording holds the lines below in order, about 1.5 seconds apart (ask the
voice tool for a pause between lines). Names said to the voice: "Neev" for Neave
and "Tie-dee" for Tidey. A clip's file name is its line in lower case with
dashes, which is what clipId() in src/audio/phrases.ts looks for.
"""
import os
import re
import subprocess
import sys
import numpy as np

COLOURS = ["red", "orange", "yellow", "green", "blue", "purple"]
FRIENDS = ["turtle", "parrot", "dolphin", "whale", "crab", "piglet"]
NUMBERS = ["One", "Two", "Three", "Four", "Five"]
SCRIPT = {
    1: ["Hello Neave!", "Let's go sailing!", "Pick an island!", "Tidey says hello!", "Well done!", "Shells and colours!", "Ocean shapes!",
        "Animal friends!", "Rhythm of the reef!", "Match the shapes!", "Say hello, friends!"],
    2: [c.title() for c in COLOURS] + NUMBERS,
    3: ["Circle", "Star", "Triangle", "Heart", "Square"] + [f.title() for f in FRIENDS],
    4: [f"Find the {c} {t}!" for t in ("shell", "starfish") for c in COLOURS],
    5: [f"Find the {c} flower!" for c in COLOURS] + [f"Where is the {f}?" for f in FRIENDS],
    6: ["Load the coconuts!", "Load the pearls!"] + [f"{n} {t}{'' if n == 'One' else 's'}!" for t in ("coconut", "pearl") for n in NUMBERS],
}
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "audio", "voice")


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower().replace("'", "")).strip("-")


os.makedirs(OUT, exist_ok=True)
for n, lines in SCRIPT.items():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{sys.argv[1]}/{n}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, "<f4")
    hop = SR // 100
    rms = np.sqrt(np.mean(x[: len(x) // hop * hop].reshape(-1, hop) ** 2, axis=1))
    on = np.flatnonzero(rms > 0.00025)  # -72 dB: keeps soft "f" and "s" sounds, the pauses are at -91
    parts = np.split(on, np.flatnonzero(np.diff(on) > 70) + 1)  # a gap over 0.7 s ends a line
    parts = [p for p in parts if len(p) > 8]
    if len(parts) != len(lines):
        sys.exit(f"recording {n}: found {len(parts)} lines, wanted {len(lines)}")
    for line, p in zip(lines, parts):
        clip = x[max(0, (p[0] - 3) * hop) : (p[-1] + 8) * hop].copy()
        loud = np.sqrt(np.mean(clip[np.abs(clip) > 0.01] ** 2))
        clip = np.tanh(clip * (0.16 / loud))  # same loudness for every line, soft top
        clip[: hop // 2] *= np.linspace(0, 1, hop // 2)
        clip[-4 * hop :] *= np.linspace(1, 0, 4 * hop)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", f"{OUT}/{slug(line)}.mp3"], input=clip.astype("<f4").tobytes(), check=True)
print(len(os.listdir(OUT)), "clips")
