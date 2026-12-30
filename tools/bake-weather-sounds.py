# Rain on the street, rain on a roof over you, thunder a long way off. Worked out from scratch; the loops close without a seam.
#   python3 tools/bake-weather-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(61); N = int(6 * SR); F = np.fft.rfftfreq(N, 1 / SR)
def hiss(shape): return np.fft.irfft(shape(np.maximum(F, 1)) * np.exp(2j * np.pi * R.random(len(F))), N)
def bell(f, w): return lambda x: np.exp(-(np.log2(x / f) / w) ** 2 / 2)
def norm(x, p): return x / np.sqrt((x ** 2).mean()) * p
def slow(k): return 1 + k * norm(hiss(lambda x: (x < 1.4) / x), 1)
def drops(n, f0, f1, d0, d1, pw):                                      # one little blow for every drop, louder ones are rare
    y = np.zeros(N)
    for _ in range(n):
        f = np.exp(R.uniform(np.log(f0), np.log(f1))); d = R.uniform(d0, d1); m = int(d * 6 * SR); t = np.arange(m) / SR; g = R.random() ** pw
        s = (np.sin(2 * np.pi * f * t * (1 + .6 * t / d / 6) + R.uniform(0, 6)) * .7 + R.normal(size=m) * .5) * np.exp(-t / d) * np.clip(t / .0006, 0, 1); i = (R.integers(N) + np.arange(m)) % N; y[i] += s * g
    return y
def street(): return norm(norm(hiss(bell(3600, 1.25)), 1) * slow(.1) + .55 * norm(hiss(bell(900, 1.1)), 1) + 1.1 * norm(drops(3500, 1500, 7500, .0008, .003, 5), 1) + .35 * norm(drops(280, 500, 1600, .004, .012, 4), 1), .13)
def roof(): return norm(norm(hiss(bell(420, 1.05)), 1) * slow(.12) + .28 * norm(hiss(bell(1700, .9)), 1) + .9 * norm(drops(1750, 220, 900, .003, .011, 4), 1), .13)
def thunder():
    n = int(8.5 * SR); t = np.arange(n) / SR; e = np.zeros(n)
    for a, at, up, d in [(1, .1, .25, .8), (.7, 1.1, .5, 1.1), (.85, 2.3, .4, .9), (.4, 3.9, .7, 1.5)]: u = t - at; e += a * np.clip(u / up, 0, 1) * np.exp(-np.maximum(u - up, 0) / d)
    y = sosfilt(butter(2, [28, 150], 'bandpass', fs=SR, output='sos'), R.normal(size=n)); y /= np.abs(y).max(); z = sosfilt(butter(2, [150, 480], 'bandpass', fs=SR, output='sos'), R.normal(size=n)); z /= np.abs(z).max(); w = np.repeat(R.uniform(.35, 1, n // 5200 + 2), 5200)[:n]; w = sosfilt(butter(1, 7, fs=SR, output='sos'), w)
    y = (y + z * .32) * e * w * np.clip((8.5 - t) / 2, 0, 1); return np.tanh(y / np.abs(y).max() * 1.7) * .8
L = {}
for k, X in {'rain': [street()], 'rain-roof': [roof()], 'thunder': [thunder(), thunder()]}.items():
    L[k] = []
    for i, x in enumerate(X):
        f = f'{k}-{i + 1}.' + ('wav' if 'rain' in k else 'mp3'); L[k].append(f); x = np.clip(x, -.98, .98); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', *(['-ar', '24000', '-c:a', 'pcm_s16le'] if 'rain' in k else ['-b:a', '80k']), os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True); print(k, len(x) / SR, 's, rms', round(float(np.sqrt((x ** 2).mean())), 3), 'peak', round(float(np.abs(x).max()), 2))
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
