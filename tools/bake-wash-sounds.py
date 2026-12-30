# A laundromat: a washer that turns water and cloth over, a dryer with buttons ticking against the drum, the clunk of a round door. Worked out from scratch.
#   python3 tools/bake-wash-sounds.py
import json, os, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(65); T = 6
def level(x, p): return x / np.abs(x).max() * p
def noise(n, lo, hi): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); return level(np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), n), 1)
def wrap(y, x, at, g): i = (int(at * SR) + np.arange(len(x))) % len(y); y[i] += x * g      # what runs over the end comes in at the start
def washer():
    n = T * SR; t = np.arange(n) / SR; w = 2 * np.pi / T; y = .16 * sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(50, 1, 0), (100, .8, 1), (150, .3, 2), (200, .25, .4), (300, .1, 1)]) * (1 + .15 * np.sin(w * 5 * t)) + .035 * noise(n, 300, 1800)
    for k in range(5):                                                          # the heap falls into the water five times
        a = .3 + k * T / 5 + R.uniform(-.05, .05); m = int(.9 * SR); u = np.arange(m) / SR; s = noise(m, 220, 1500) * np.clip(u / .05, 0, 1) * np.exp(-u / .2) + .5 * noise(m, 60, 220) * np.exp(-u / .09); wrap(y, level(s, 1), a, .5)
        for j in range(26): q = int(.05 * SR); v = np.arange(q) / SR; f = R.uniform(420, 1500); wrap(y, np.sin(2 * np.pi * (f + 5200 * v) * v) * np.exp(-v / .011) * np.clip(v / .002, 0, 1), a + .1 + R.gamma(2, .14), R.uniform(.02, .1))
    return level(np.tanh(y * 1.3), .55)
def dryer():
    n = T * SR; t = np.arange(n) / SR; w = 2 * np.pi / T; y = .13 * sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in [(60, 1, 0), (120, .6, 1), (180, .3, 2)]) + .17 * noise(n, 120, 900) * (1 + .2 * np.sin(w * 7 * t)) + .04 * noise(n, 1500, 5000)
    for k in range(7): m = int(.4 * SR); u = np.arange(m) / SR; wrap(y, level(noise(m, 70, 420) * np.clip(u / .012, 0, 1) * np.exp(-u / .07), 1), k * T / 7 + R.uniform(-.03, .03), .42)
    for k in range(15): m = int(.12 * SR); u = np.arange(m) / SR; f = R.uniform(1700, 3300); wrap(y, (np.sin(2 * np.pi * f * u) + .5 * np.sin(2 * np.pi * f * 1.83 * u)) * np.exp(-u / .012), R.uniform(0, T), R.uniform(.03, .11))
    return level(np.tanh(y * 1.4), .5)
def hatch(r):
    n = int(.34 * SR); t = np.arange(n) / SR; b = lambda a, c: sosfilt(butter(2, [a, c], 'bandpass', fs=SR, output='sos'), R.normal(size=n)); y = level(b(120, 900) * np.exp(-t / .03), 1) + .7 * sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for f, a, d in [(92, 1, .07), (236, .6, .05), (610, .3, .03), (1480, .16, .02)]); k = int(.055 * SR); c = level(b(1800, 6500) * np.exp(-t / .006), .5); y[k:] += c[:-k]; return level(y, .8)
L = {}
for name, x in {'washer': washer(), 'dryer': dryer()}.items():
    f = name + '-1.wav'; L[name] = [f]
    with wave.open(os.path.join(OUT, f), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR // 2); w.writeframes((x.reshape(-1, 2).mean(1) * 32767).astype('<i2').tobytes())
L['hatch'] = []
for i, r in enumerate([1, 1.07]): x = hatch(r); x[-400:] *= np.linspace(1, 0, 400); f = f'hatch-{i + 1}.mp3'; L['hatch'].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', os.path.join(OUT, f)], input=x.astype('<f4').tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
