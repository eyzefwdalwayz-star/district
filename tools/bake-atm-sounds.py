# A cash machine: the beep of a key, and bills being counted by rollers and pushed out. Worked out from scratch.
#   python3 tools/bake-atm-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(58)
def band(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def put(y, x, at, g=1): i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
def key():
    n = int(.12 * SR); t = np.arange(n) / SR; e = np.clip(t / .003, 0, 1) * np.clip((.075 - t) / .02, 0, 1); y = (np.sin(2 * np.pi * 1180 * t) + .22 * np.sin(2 * np.pi * 2360 * t) + .1 * np.sin(2 * np.pi * 3540 * t)) * e; c = level(band(R.normal(size=n), 700, 4200) * np.exp(-t / .005), 1); return level(y * .5 + c * .6, .5)
def count():
    n = int(2.0 * SR); t = np.arange(n) / SR; run = np.clip(t / .12, 0, 1) * np.clip((1.42 - t) / .1, 0, 1); f = 96 * (.6 + .4 * np.clip(t / .16, 0, 1)); ph = 2 * np.pi * np.cumsum(f) / SR
    y = level((np.sin(ph) + .6 * np.sin(2 * ph + .4) + .45 * np.sin(5 * ph) + .3 * np.sin(11 * ph + 1)) * run, .16) + level(band(R.normal(size=n), 900, 3200) * run * (.7 + .3 * np.sin(ph)), .07)
    at = .2
    while at < 1.32:                                                              # one bill after another: a flick and a slap
        m = int(.05 * SR); u = np.arange(m) / SR; q = level(band(R.normal(size=m), 1500, 8500) * np.exp(-u / .008), 1); s = level(band(R.normal(size=m), 260, 1600) * np.exp(-u / .011), 1); put(y, q * .5 + s * .6, at, R.uniform(.6, 1)); at += R.uniform(.058, .068)
    m = int(.12 * SR); u = np.arange(m) / SR; c = level(sum(a * np.sin(2 * np.pi * g * u) * np.exp(-u / d) for g, a, d in [(168, 1, .03), (410, .6, .02), (1250, .3, .01)]) + .5 * band(R.normal(size=m), 400, 4000) * np.exp(-u / .008), 1); put(y, c, 1.47, .7)
    m = int(.34 * SR); u = np.arange(m) / m; put(y, level(band(R.normal(size=m), 1400, 7000) * np.sin(np.pi * u) ** 1.5, 1), 1.55, .22); return level(np.tanh(y * 1.1), .8)
L = {}
for k, x in {'atm-key': key(), 'atm-count': count()}.items():
    x[-400:] *= np.linspace(1, 0, 400); f = k + '-1.mp3'; L[k] = [f]; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True); print(k, len(x) / SR, 's, rms', round(float(np.sqrt((x ** 2).mean())), 3))
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
