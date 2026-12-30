#!/usr/bin/env python3
"""Original Explainer Pro music + SFX synth.

Deterministic, dependency-free (stdlib only). It does not copy any reference
track: the shared standards are tempo, density, sync and loudness only.
Outputs music.wav, sfx.wav and mix.wav as 48 kHz stereo WAV files.
"""

from __future__ import annotations

import argparse
import json
import math
import random
import struct
import wave
from pathlib import Path

SR = 48000


def midi_hz(note: int) -> float:
    return 440.0 * 2 ** ((note - 69) / 12)


class Track:
    def __init__(self, seconds: float):
        self.n = int(seconds * SR)
        self.left = [0.0] * self.n
        self.right = [0.0] * self.n

    def add(self, start: float, samples: list[float], gain: float = 1.0, pan: float = 0.0):
        i0 = int(start * SR)
        lg = gain * math.sqrt((1 - pan) / 2) * math.sqrt(2)
        rg = gain * math.sqrt((1 + pan) / 2) * math.sqrt(2)
        for i, s in enumerate(samples):
            j = i0 + i
            if 0 <= j < self.n:
                self.left[j] += s * lg
                self.right[j] += s * rg

    def write(self, path: Path, target_rms_db: float | None = None, fade_out: float = 0.0):
        # Mastering pass: gentle soft clipping for density, then a measured
        # gain stage that respects both the RMS target and a -1.5 dBFS ceiling.
        drive = 2.0
        norm = math.tanh(drive)
        left = [math.tanh(x * drive) / norm for x in self.left]
        right = [math.tanh(x * drive) / norm for x in self.right]
        if fade_out > 0:
            fade_n = int(fade_out * SR)
            for i in range(fade_n):
                g = 1 - (i / fade_n) ** 2 * 0.85
                left[self.n - fade_n + i] *= g
                right[self.n - fade_n + i] *= g
        peak = max(1e-9, max(max(abs(x) for x in left), max(abs(x) for x in right)))
        rms = math.sqrt((sum(x * x for x in left) + sum(x * x for x in right)) / (2 * self.n))
        gain = (10 ** (-1.5 / 20)) / peak
        if target_rms_db is not None:
            gain = min(gain, (10 ** (target_rms_db / 20)) / max(rms, 1e-9))
        path.parent.mkdir(parents=True, exist_ok=True)
        with wave.open(str(path), "wb") as out:
            out.setnchannels(2)
            out.setsampwidth(2)
            out.setframerate(SR)
            frames = bytearray()
            for l, r in zip(left, right):
                frames += struct.pack(
                    "<hh",
                    max(-32767, min(32767, int(l * gain * 32767))),
                    max(-32767, min(32767, int(r * gain * 32767))),
                )
            out.writeframes(bytes(frames))
        print(f"{path}: RMS {20*math.log10(max(rms*gain,1e-9)):.1f} dB, peak {20*math.log10(peak*gain):.1f} dB")


def tone(seconds: float, freq: float, kind: str = "square", attack=0.004, decay=4.0):
    n = int(seconds * SR)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        phase += freq / SR
        p = phase % 1.0
        if kind == "square":
            v = 1.0 if p < 0.5 else -1.0
            v *= 0.55
        elif kind == "triangle":
            v = 1 - 4 * abs(round(p - 0.25) - (p - 0.25))
        elif kind == "saw":
            v = 2 * p - 1
        else:
            v = math.sin(2 * math.pi * p)
        env = min(1.0, t / attack) * math.exp(-decay * t)
        out.append(v * env)
    return out


def noise_burst(seconds: float, seed: int, decay=10.0, bright=0.5):
    rng = random.Random(seed)
    out = []
    low = 0.0
    for i in range(int(seconds * SR)):
        t = i / SR
        white = rng.uniform(-1, 1)
        low += 0.18 * (white - low)
        v = low * (1 - bright) + white * bright
        out.append(v * math.exp(-decay * t) * min(1.0, t / 0.002))
    return out


def kick():
    out = []
    phase = 0.0
    for i in range(int(0.24 * SR)):
        t = i / SR
        freq = 48 + 105 * math.exp(-28 * t)
        phase += freq / SR
        out.append(math.sin(2 * math.pi * phase) * math.exp(-11 * t))
    return out


def whoosh(seconds=0.42, seed=7, rising=True):
    rng = random.Random(seed)
    out = []
    low = 0.0
    prev = 0.0
    for i in range(int(seconds * SR)):
        t = i / SR
        u = t / seconds
        white = rng.uniform(-1, 1)
        coeff = 0.04 + (0.55 * u if rising else 0.55 * (1 - u))
        low += coeff * (white - low)
        hp = low - prev
        prev = low
        env = math.sin(math.pi * u) ** 1.5
        out.append(hp * env * 2.4)
    return out


def glide(seconds: float, f0: float, f1: float, gain=0.16, harmonics=3):
    out = []
    phase = 0.0
    for i in range(int(seconds * SR)):
        t = i / SR
        u = t / seconds
        freq = f0 * (f1 / f0) ** u
        phase += freq / SR
        v = 0.0
        for h in range(1, harmonics + 1):
            v += math.sin(2 * math.pi * phase * h) / h
        env = min(1.0, t / 0.03, max(0.0, (seconds - t) / 0.05))
        # Mechanical amplitude ripple.
        env *= 0.82 + 0.18 * math.sin(2 * math.pi * 30 * t)
        out.append(v * gain * env)
    return out


def build(seconds: float, bpm: float):
    music = Track(seconds)
    sfx = Track(seconds)
    beat = 60.0 / bpm
    beats = int(round(seconds / beat))
    # Original Am - F - C - G loop, one chord per two beats at 120 BPM.
    roots = [45, 41, 48, 43]  # A2 F2 C3 G2
    chords = [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]]
    arp_steps = [0, 1, 2, 1, 0, 2, 1, 2]

    for b in range(beats):
        t = b * beat
        chord_i = (b // 2) % 4
        music.add(t, kick(), 0.92)
        if b % 2 == 1:
            music.add(t, noise_burst(0.16, 100 + b, decay=18, bright=0.72), 0.34)
            music.add(t, tone(0.12, 190, "triangle", decay=22), 0.16)
        for eighth in range(2):
            et = t + eighth * beat / 2
            music.add(et, noise_burst(0.045, 200 + b * 2 + eighth, decay=55, bright=0.9),
                      0.10 if eighth == 0 else 0.15, pan=0.25 if eighth else -0.2)
            root = roots[chord_i] + (12 if eighth else 0)
            music.add(et, tone(beat / 2, midi_hz(root), "triangle", decay=3.2), 0.5)
            music.add(et, tone(beat / 2, midi_hz(root - 12), "sine", decay=2.4), 0.34)
        for sixteenth in range(4):
            st = t + sixteenth * beat / 4
            note = chords[chord_i][arp_steps[(b * 4 + sixteenth) % len(arp_steps)]] + 12
            music.add(st, tone(beat / 4, midi_hz(note), "square", decay=9), 0.075 + 0.012 * b,
                      pan=-0.35 if sixteenth % 2 == 0 else 0.35)
        if b % 2 == 0:
            for note in chords[chord_i]:
                music.add(t, tone(beat * 2, midi_hz(note), "saw", attack=0.03, decay=0.75), 0.045)

    # Chapter-test SFX schedule, aligned to the 0.5 s visual beats.
    sfx.add(0.00, glide(1.0, 980, 360, 0.13), 1.0, pan=-0.15)       # motor slows
    sfx.add(0.50, whoosh(0.42, 11, True), 0.5, pan=-0.2)            # camera dive
    for i, t in enumerate([1.0, 1.5, 2.0]):                          # label pops
        sfx.add(t, tone(0.09, 740 + i * 180, "sine", decay=24), 0.28, pan=0.3)
        sfx.add(t, noise_burst(0.035, 300 + i, decay=60, bright=0.8), 0.12)
    for i in range(8):                                               # gear clicks
        sfx.add(1.0 + i * 0.25, noise_burst(0.025, 400 + i, decay=80, bright=0.65),
                0.16, pan=-0.3 if i % 2 else 0.3)
    sfx.add(2.0, whoosh(0.38, 12, False), 0.42, pan=0.2)            # ring slides in
    for i in range(10):                                              # torque ratchet
        sfx.add(2.5 + i * 0.05, noise_burst(0.03, 500 + i, decay=70, bright=0.75),
                0.2, pan=0.15)
    sfx.add(3.0, glide(0.72, 340, 1180, 0.15), 1.0, pan=0.1)        # speed returns
    sfx.add(3.25, noise_burst(0.28, 601, decay=7, bright=0.95), 0.24, pan=0.35)  # sparks
    sfx.add(3.5, kick(), 0.65)                                       # finale impact
    sfx.add(3.5, tone(0.34, midi_hz(81), "square", decay=5), 0.12, pan=-0.2)
    sfx.add(3.5, tone(0.34, midi_hz(88), "square", decay=5), 0.1, pan=0.2)

    # Satisfying ending: final chord rings into the loop seam, not a cut.
    for note in [57, 64, 69, 76]:
        music.add(3.5, tone(0.5, midi_hz(note), "triangle", attack=0.01, decay=3.0), 0.09)
    mix = Track(seconds)
    for i in range(mix.n):
        mix.left[i] = music.left[i] * 0.92 + sfx.left[i]
        mix.right[i] = music.right[i] * 0.92 + sfx.right[i]
    return music, sfx, mix


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    parser.add_argument("--seconds", type=float, default=4.0)
    parser.add_argument("--bpm", type=float, default=120.0)
    args = parser.parse_args()
    out = Path(args.out)
    music, sfx, mix = build(args.seconds, args.bpm)
    music.write(out / "music.wav", target_rms_db=-17.0)
    sfx.write(out / "sfx.wav", target_rms_db=-19.0)
    # RMS target chosen so the dense 120 BPM mix lands near -14 LUFS after
    # AAC encoding; verify with ffmpeg loudnorm in QC and adjust if needed.
    mix.write(out / "mix.wav", target_rms_db=-15.55, fade_out=0.12)
    events = [
        {"frame": 0, "time": 0.0, "kind": "chapter"},
        {"frame": 15, "time": 0.5, "kind": "whoosh"},
        {"frame": 30, "time": 1.0, "kind": "label"},
        {"frame": 45, "time": 1.5, "kind": "label"},
        {"frame": 60, "time": 2.0, "kind": "label"},
        {"frame": 75, "time": 2.5, "kind": "ratchet"},
        {"frame": 90, "time": 3.0, "kind": "assemble"},
        {"frame": 97, "time": 3.23, "kind": "spark"},
        {"frame": 105, "time": 3.5, "kind": "finale"},
    ]
    (out / "events.json").write_text(json.dumps(events, indent=2) + "\n")


if __name__ == "__main__":
    main()
