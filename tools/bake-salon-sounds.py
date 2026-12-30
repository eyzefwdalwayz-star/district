# A barber: clippers that hum and change their note in thick hair, scissors, a squirt of water. Worked out from scratch.
#   python3 tools/bake-salon-sounds.py
import json, os, subprocess, wave, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(64)
def band(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def put(y, x, at, g=1): i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
def clippers():
    n = 3 * SR; t = np.arange(n) / SR; w = 2 * np.pi / 3                         # everything turns a whole number of times in 3 s, so it loops without a click
    ph = 2 * np.pi * 120 * t + .5 * np.sin(w * 2 * t) + .22 * np.sin(w * 7 * t); y = sum(a * np.sin(k * ph + p) for k, a, p in [(1, .5, 0), (2, .8, .4), (3, .35, 1), (4, .5, 2), (6, .34, .3), (8, .2, 1), (11, .16, 2), (15, .1, 0), (22, .05, 1)])
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)) * (1 / (1 + (2600 / np.maximum(f, 1)) ** 4) / (1 + (f / 7500) ** 4)); hiss = level(np.fft.irfft(s, n), 1) * np.abs(np.sin(ph)) ** 3
    hair = np.fft.rfft(R.normal(size=n)) * (1 / (1 + (900 / np.maximum(f, 1)) ** 4) / (1 + (f / 3800) ** 4)); cut = level(np.fft.irfft(hair, n), 1) * np.clip(np.sin(w * 4 * t) * .7 + .3 * np.sin(w * 9 * t), 0, 1)
    return level(np.tanh(level(y, 1) * 1.2) * .7 + hiss * .3 + cut * .28, .5)
def snip(sharp):
    n = int(.17 * SR); t = np.arange(n) / SR; y = np.zeros(n); m = int(.055 * SR); u = np.arange(m) / m; f = np.linspace(3200, 6800, m) * sharp
    put(y, level(band(R.normal(size=m), 2600, 11000) * u ** 1.6 + .35 * np.sin(2 * np.pi * np.cumsum(f) / SR) * u ** 2, 1), .012, .5)   # the blades slide along each other
    k = int(.09 * SR); v = np.arange(k) / SR; put(y, level(sum(a * np.sin(2 * np.pi * g * sharp * v) * np.exp(-v / d) for g, a, d in [(3900, 1, .012), (6100, .7, .016), (8700, .4, .009), (1500, .5, .006)]) + .7 * band(R.normal(size=k), 1500, 9000) * np.exp(-v / .004), 1), .066, .9); return level(y, .62)
def spray():
    n = int(.42 * SR); t = np.arange(n) / SR; e = np.clip(t / .02, 0, 1) * np.exp(-np.clip(t - .13, 0, 9) / .05); y = level(band(R.normal(size=n), 2200, 12000) * e, .8); m = int(.03 * SR); u = np.arange(m) / SR; put(y, level(np.sin(2 * np.pi * 240 * u) * np.exp(-u / .008) + .5 * band(R.normal(size=m), 400, 2400) * np.exp(-u / .005), 1), .0, .35); return level(y, .5)
L = {}; x = clippers(); f = 'clippers-1.wav'; L['clippers'] = [f]
with wave.open(os.path.join(OUT, f), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR // 2); w.writeframes((x.reshape(-1, 2).mean(1) * 32767).astype('<i2').tobytes())
for k, xs in {'snip': [snip(1), snip(1.07), snip(.94)], 'mist': [spray()]}.items():
    L[k] = []
    for i, x in enumerate(xs): x[-300:] *= np.linspace(1, 0, 300); f = f'{k}-{i + 1}.mp3'; L[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', os.path.join(OUT, f)], input=x.astype('<f4').tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
