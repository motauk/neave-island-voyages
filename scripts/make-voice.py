"""
Turns one recording per spoken line into the small, even MP3s the app plays.

    uv run --with numpy python scripts/make-voice.py <folder> [output folder]

The folder holds one audio file per line, named by clipId() in
src/audio/phrases.ts, for example find-the-red-shell.mp3. Each line is recorded
on its own: reading many lines in one go and cutting them apart gave a flat,
list reading sound.

Voice: "Beth - gentle and nurturing" in the ElevenLabs voice library, voice ID
8N2ng9i2uiUWqstgmWlH, model eleven_v4, default settings. Each line starts with
a delivery tag that is not spoken: [warmly], or [curious] for "Where is the...?"
and [happy] for "Let's go sailing!". Names are given as "Neev" and "Tie dee".
"""
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

SR = 44100
HOP = SR // 100
LEVEL = 0.14  # loudness of the spoken part, sits just above the island tune
CEILING = 0.85  # leaves room for MP3 overshoot, so nothing clips
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "public", "audio", "voice")


def loudness(x):
    """Level of the voiced frames only, so a long soft ending does not count as quiet."""
    e = np.sqrt(np.mean(x[: len(x) // HOP * HOP].reshape(-1, HOP) ** 2, axis=1))
    return np.sqrt(np.mean(e[e > e.max() * 0.1] ** 2)), e


def limit(x):
    """Bends only the few samples above the knee. Everything below it is untouched."""
    knee = 0.6 * CEILING
    a = np.abs(x)
    over = knee + (CEILING - knee) * np.tanh((a - knee) / (CEILING - knee))
    return np.where(a > knee, np.sign(x) * over, x)


def make(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(SRC, name), "-af", "highpass=f=70", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, "<f4")
    _, e = loudness(x)
    on = np.flatnonzero(e > e.max() * 0.008)  # low enough to keep soft "f", "s" and "h"
    x = x[max(0, on[0] - 3) * HOP : (on[-1] + 10) * HOP].copy()
    x = limit(x * (LEVEL / loudness(x)[0]))
    x[: 2 * HOP] *= np.linspace(0, 1, 2 * HOP)
    x[-6 * HOP :] *= np.linspace(1, 0, 6 * HOP)
    out = os.path.join(OUT, os.path.splitext(name)[0] + ".mp3")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "64k", "-map_metadata", "-1", out], input=x.astype("<f4").tobytes(), check=True)


os.makedirs(OUT, exist_ok=True)
names = sorted(f for f in os.listdir(SRC) if f.endswith((".mp3", ".wav")))
with ThreadPoolExecutor(4) as pool:
    list(pool.map(make, names))
print(len(names), "clips")
