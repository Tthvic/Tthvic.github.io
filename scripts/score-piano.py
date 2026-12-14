"""Measure key attacks and their dynamics directly in the audio served on the page.

From the repo root run python scripts/score-piano.py with numpy, scipy and
soundfile installed. The result is visual cues for one piano, not a MIDI score.
"""
import hashlib
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import fft, ndimage, signal

path = Path("assets/qing-tian.mp3")
audio, sr = sf.read(path, dtype="float32", always_2d=True)
duration = len(audio) / sr
samples = signal.resample_poly(audio.mean(axis=1), 1, 4)
rate = sr / 4
step = 88
hop = step / rate
window = 768
bins = 1024
frames = np.lib.stride_tricks.sliding_window_view(np.pad(samples, window // 2), window)[::step]
taper = np.hanning(window).astype("float32")
# Positive changes in a compressed spectrum discount notes still ringing
# under the pedal. Compare against a small frequency neighbourhood.
spectrum = np.empty((len(frames), bins // 2 + 1), dtype="float32")
for start in range(0, len(frames), 512):
    chunk = frames[start:start + 512] * taper
    spectrum[start:start + len(chunk)] = np.abs(fft.rfft(chunk, n=bins))
spectrum = np.log1p(7 * spectrum)
prev = ndimage.maximum_filter1d(spectrum, 3, axis=1)
change = np.maximum(0, spectrum[3:] - prev[:-3])
delta = np.pad(change.sum(axis=1), (3, 0))
delta = ndimage.gaussian_filter1d(delta, .8)
floor = ndimage.median_filter(delta, size=23)
contrast = np.maximum(0, delta - 1.3 * floor)
peaks = signal.find_peaks(contrast, distance=round(.084 / hop),
                          prominence=np.percentile(contrast, 93) * .14)[0]
del spectrum, change, prev

# Compare longer windows just before and after each attack for its register.
# Resolve near-semitone peaks using log-parabolic spectral interpolation.
win = 1664
nfft = 8192
taper = np.hanning(win)
padding = win * 2
padded = np.pad(samples, padding)
def spectrum_at(center):
    start = padding + center - win // 2
    return np.abs(fft.rfft(padded[start:start+win] * taper, nfft))

def pitches(at):
    pos = round(at * rate)
    before = spectrum_at(pos - round(rate * .060))
    after = spectrum_at(pos + round(rate * .079))
    rise = np.maximum(after - before * .96, 0)
    rise[:round(nfft * 46 / rate)] = 0
    rise[round(nfft * 1580 / rate):] = 0
    candidates = signal.find_peaks(rise, height=max(.017, rise.max() * .09), distance=7)[0]
    # Suppress harmonics of lower notes, especially strong piano octaves.
    kept = []
    for k in candidates:
        log = np.log(after[k - 1:k + 2] + 1e-7)
        div = log[0] + log[2] - 2 * log[1]
        offset = np.clip(.5 * (log[0] - log[2]) / div, -.5, .5) if div < 0 else 0
        freq = (k + offset) * rate / nfft
        midi = 69 + 12 * np.log2(freq / 440)
        if abs(midi - round(midi)) > .45 or not 29 <= midi <= 90:
            continue
        energy = rise[k]
        for f, _, strength in kept:
            ratio = freq / f
            if 2 <= round(ratio) <= 6 and abs(ratio - round(ratio)) < .025 * ratio:
                energy -= strength * (.44 if round(ratio) == 2 else .28)
        if energy > .07 * rise.max():
            kept.append((freq, round(midi), float(energy)))
    return sorted(kept, key=lambda p: -p[2])[:5]

raw = []
for i in peaks:
    when = round(max(0, i * hop - .007), 3)
    notes = pitches(when)
    if notes:
        raw.append((when, float(contrast[i]), notes))
attack_ref = np.percentile([v for _, v, _ in raw], 96)
power_ref = np.percentile([p[0][2] for _, _, p in raw], 93)
tracks = {part: [] for part in ("keys", "bass", "accents", "melody")}
def cue(part, at, level, pitch):
    tracks[part].append([at, round(float(np.clip(level, .01, 1)), 3), pitch])

for at, flux, notes in raw:
    gain = min(1., (flux / attack_ref) ** .60)
    body = min(1., (notes[0][2] / power_ref) ** .55)
    level = .50 * gain + .50 * body
    if level < .13 or gain < .14:
        continue
    # Simultaneous attacks light several keys, but only one body impulse.
    strongest = notes[0][2]
    chord = [n for n in notes if n[2] >= .28 * strongest][:3]
    for _, pitch, strength in chord:
        cue("keys", at, level * (strength / strongest) ** .4, pitch)
    low = [n for n in notes if n[1] <= 54 and n[2] > .18 * strongest]
    high = [n for n in notes if n[1] >= 57 and n[2] > .25 * strongest]
    if low:
        cue("bass", at, level * (low[0][2] / strongest) ** .3, low[0][1])
    if high:
        cue("melody", at, level * (high[0][2] / strongest) ** .3, high[0][1])
    if gain >= .47 or level >= .56:
        cue("accents", at, .74 * gain + .26 * level, notes[0][1])

result = dict(duration=round(duration, 3), sha256=hashlib.sha256(path.read_bytes()).hexdigest(), tracks=tracks)
Path("src/score.json").write_text(json.dumps(result, separators=(",", ":")) + "\n", encoding="utf-8")
for name, cues in tracks.items():
    print(name, len(cues), cues[:4], cues[-1])
