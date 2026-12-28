"""
Renders public/audio/music/tropical-loop.mp3: a slow, warm island loop.

    uv run --with numpy python scripts/make-music.py

Soft marimba tune, steel pan chords, a round low note, a quiet shaker and a sea
breeze. Everything sits in C major pentatonic, the same five notes the reef
shells play, so whatever Neave taps always fits the music.

Seamless on every decoder: the music wraps round a circular buffer, so note
tails run over the join, and the file holds PAD seconds more than one full turn.
The app loops from LEAD to LEAD + LOOP inside the file, so the silence an MP3
encoder adds at either end is never heard. Keep src/audio/music.ts in step.
"""
import os
import subprocess
import sys
import numpy as np

SR = 44100
BPM = 80
BEAT = 60 / BPM
BARS = 16
LOOP = BARS * 4 * BEAT  # 48 seconds
PAD = 1.0
N = int(round(LOOP * SR))
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "audio", "music", "tropical-loop.mp3")
rng = np.random.default_rng(7)
mix = np.zeros(N)

NOTES = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def hz(name):
    return 440 * 2 ** ((NOTES[name[0]] + (int(name[1]) + 1) * 12 - 69) / 12)


def add(sig, at):
    """Adds a sound at a time in seconds, wrapping past the end back to the start."""
    np.add.at(mix, (int(round(at * SR)) + np.arange(len(sig))) % N, sig)


def tone(freq, length, partials, decay, attack=0.004):
    t = np.arange(int(length * SR)) / SR
    out = np.zeros_like(t)
    for mult, level, speed in partials:
        out += level * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t * decay * speed)
    out *= np.minimum(1, t / attack)
    out[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
    return out


def marimba(f, v):
    return v * tone(f, 1.6, [(1, 1, 1), (3.93, 0.2, 4), (9.2, 0.04, 9)], 3.6)


def pan(f, v):
    return v * tone(f, 2.6, [(1, 1, 1), (2.003, 0.38, 1.5), (2.997, 0.14, 2.4)], 1.7, 0.012)


def low(f, v):
    return v * tone(f, 1.9, [(1, 1, 1), (2, 0.5, 1.4), (3, 0.16, 2)], 1.9, 0.015)


# One chord a bar. Low note, then three pan notes.
C, Am, F, G = ("C3", "E4 G4 C5"), ("A2", "E4 A4 C5"), ("F2", "F4 A4 C5"), ("G2", "D4 G4 B4")
CHORDS = [C, Am, F, G, C, Am, F, C, F, C, Am, G, F, C, G, C]

# The tune: (beat in the bar, note). Room to breathe, a rest at each phrase end.
TUNE = [
    [(0, "E5"), (1.5, "G5"), (2.5, "E5")], [(0, "C5"), (1.5, "D5"), (2.5, "E5")],
    [(0, "A4"), (1.5, "C5"), (2.5, "D5")], [(0, "D5"), (2, "G4")],
    [(0, "E5"), (1.5, "G5"), (2.5, "A5")], [(0, "G5"), (1.5, "E5"), (2.5, "C5")],
    [(0, "D5"), (1.5, "C5"), (2.5, "A4")], [(0, "C5")],
    [(0, "A5"), (1, "G5"), (2.5, "E5")], [(0, "G5"), (1.5, "E5"), (2.5, "D5")],
    [(0, "C5"), (1.5, "E5"), (2.5, "A5")], [(0, "G5"), (2, "D5")],
    [(0, "A4"), (1, "C5"), (2.5, "D5")], [(0, "E5"), (1.5, "D5"), (2.5, "C5")],
    [(0, "D5"), (1.5, "G4"), (2.5, "D5")], [(0, "C5")],
]

for bar in range(BARS):
    t0 = bar * 4 * BEAT
    root, notes = CHORDS[bar]
    add(low(hz(root), 0.30), t0)
    add(low(hz(root), 0.17), t0 + 2.5 * BEAT)
    for beat, lift in ((0.5, 1.0), (2.0, 0.8), (3.5, 0.65)):  # an easy off beat sway
        for k, n in enumerate(notes.split()):
            add(pan(hz(n), 0.10 * lift), t0 + beat * BEAT + k * 0.016)
    for beat, n in TUNE[bar]:
        add(marimba(hz(n), 0.34 * rng.uniform(0.88, 1.0)), t0 + beat * BEAT + rng.uniform(0, 0.008))
    for eighth in range(8):  # shaker
        length = int(0.07 * SR)
        hiss = np.diff(rng.normal(size=length + 1)) * np.hanning(length)
        add(hiss * (0.011 if eighth % 2 else 0.005), t0 + eighth * BEAT / 2)

# Sea breeze, shaped in the frequency domain so that it wraps perfectly too.
spec = np.fft.rfft(rng.normal(size=N))
f = np.fft.rfftfreq(N, 1 / SR)
sea = np.fft.irfft(spec * np.exp(-((np.log(np.maximum(f, 1)) - np.log(650)) ** 2) / 0.7), N)
t = np.arange(N) / SR
mix += 0.022 * sea / sea.std() * (0.55 + 0.45 * np.sin(2 * np.pi * 4 * t / LOOP))

# A little warmth: two soft wrapped echoes.
for delay, level in ((0.19, 0.16), (0.31, 0.10)):
    mix = mix + level * np.roll(mix, int(delay * SR))
mix *= 0.7 / np.abs(mix).max()

full = np.concatenate([mix, mix[: int(PAD * SR)]])
os.makedirs(os.path.dirname(OUT), exist_ok=True)
cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "80k", "-map_metadata", "-1", OUT]
subprocess.run(cmd, input=full.astype("<f4").tobytes(), check=True)
print(f"loop {LOOP:.3f}s, file {len(full) / SR:.3f}s, {os.path.getsize(OUT) / 1024:.0f} KB", file=sys.stderr)
