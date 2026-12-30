# The boxing club: leather, chain, the little bag, and the bell between rounds. Worked out from scratch.
#   python3 tools/bake-gym-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(12)
T = lambda s: np.arange(int(SR * s)) / SR
def band(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def put(y, x, at, g=1): i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g
def link(f): t = T(.09); return sum(np.sin(2 * np.pi * f * r * t + r) * np.exp(-t / d) for r, d in [(1, .02), (2.31, .012), (3.87, .007)])
def bag(i):            # a glove-less fist on heavy leather: skin, then the weight behind it, then the chain takes it up
    y = np.zeros(int(SR * .75)); t = T(.5); f0 = R.uniform(74, 92); body = np.sin(2 * np.pi * (f0 * t + 34 * .028 * (1 - np.exp(-t / .028)))) * np.exp(-t / .062)
    stuff = band(R.normal(size=len(t)), 110, 620) * np.exp(-t / .034); skin = band(R.normal(size=len(t)), 900, 4200) * np.exp(-t / .0075) * (1 + .6 * np.sin(2 * np.pi * 310 * t)); put(y, level(body, 1), 0); put(y, level(stuff, .8), 0); put(y, level(skin, .62), 0)
    for k in range(7): put(y, link(R.uniform(1500, 2900)), .045 + .06 * k + R.uniform(0, .03), .055 * np.exp(-k * .33))
    return level(np.tanh(y * 1.25), .8)
def quick(i):          # the little bag against its board
    y = np.zeros(int(SR * .3)); t = T(.22); a = np.sin(2 * np.pi * R.uniform(176, 205) * t) * np.exp(-t / .03) + .5 * np.sin(2 * np.pi * R.uniform(395, 440) * t) * np.exp(-t / .018); put(y, level(a, .8), 0); put(y, level(band(R.normal(size=len(t)), 700, 3600) * np.exp(-t / .006), .6), 0); put(y, link(R.uniform(2100, 2600)), .012, .1); return level(y, .66)
def bell(n):           # a struck brass bell; its partials are not in tune and beat a little
    y = np.zeros(int(SR * (1.9 + .32 * (n - 1))))
    for i in range(n):
        t = T(1.85); f = 742; x = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t / d) for r, a, d, p in [(.5, .22, .62, 0), (1, 1, .6, .3), (1.004, .7, .5, 1.1), (1.51, .3, .3, 2), (2.02, .55, .26, .7), (2.74, .3, .15, 0), (4.1, .2, .07, 1), (5.9, .12, .03, 2)]); k = int(.004 * SR); x[:k] += band(R.normal(size=k), 900, 5200) * np.linspace(.5, 0, k); put(y, x, i * .32)
    return level(y, .6)
S = {'bag-hit': [bag(i) for i in range(5)], 'speed-hit': [quick(i) for i in range(4)], 'ring-bell': [bell(3)], 'ring-tick': [bell(1)[:int(SR * .9)]]}
L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs):
        x[-2600:] *= np.linspace(1, 0, 2600) ** 2; f = f'{k}-{i + 1}.mp3'; L[k].append(f)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
    x = xs[0]; F = np.abs(np.fft.rfft(x)); q = np.fft.rfftfreq(len(x), 1 / SR); print(k, len(xs), round(len(x) / SR, 2), 's, centre', round((F * q).sum() / F.sum()), 'Hz')
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
