# A car key: locks that snap shut and open with a short tone from under the hood, a trunk lid that comes up and falls to, keys in the hand. Worked out from scratch: struck metal is a handful of tones that die at different speeds.
#   python3 tools/bake-key-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(31)
def band(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def hit(n, modes, die, noise=.5, lo=300, hi=5000, nd=.012):
    t = np.arange(n) / SR; y = sum(a * np.sin(2 * np.pi * f * t + R.uniform(0, 6)) * np.exp(-t / (die * d)) for f, a, d in modes)
    return (y + noise * level(band(R.normal(size=n), lo, hi), 1) * np.exp(-t / nd)) * np.clip(t / .0006, 0, 1)
def put(y, x, at, g=1): i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
def clunk(f=1.0): n = int(.12 * SR); return level(hit(n, [(118 * f, 1, 1), (263 * f, .6, .7), (610 * f, .32, .4), (1480 * f, .16, .22), (2900 * f, .08, .14)], .034, .6, 350, 4200, .009), 1)
def tone(sec, f):
    n = int(sec * SR); t = np.arange(n) / SR; y = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in [(1, 1), (2, .28), (3, .34), (5, .1)])
    return band(y * np.clip(t / .004, 0, 1) * np.clip((sec - t) / .012, 0, 1), 700, 6000)
def air(y, k=.16):
    """a little of the street coming back"""
    n = int(.35 * SR); h = band(R.normal(size=n), 300, 4500) * np.exp(-np.arange(n) / SR / .07); w = np.convolve(y, h)[:len(y)]; return y + level(w, 1) * k * np.abs(y).max()
def lock():
    y = np.zeros(int(.62 * SR)); put(y, clunk(1.05), 0, .75); put(y, clunk(.98), .021, .85); put(y, level(tone(.085, 1720), 1), .1, .3); return level(air(y), .8)
def unlock():
    y = np.zeros(int(.7 * SR)); put(y, clunk(1.2), 0, .7); put(y, clunk(1.13), .026, .7); 
    for a in (.09, .23): put(y, level(tone(.07, 1720), 1), a, .28)
    return level(air(y), .8)
def up():
    y = np.zeros(int(.95 * SR)); put(y, clunk(1.35), 0, .9); n = int(.6 * SR); t = np.arange(n) / SR; e = np.sin(np.pi * np.clip(t / .6, 0, 1)) ** 1.4
    put(y, level(band(R.normal(size=n), 500, 2400) * e, 1), .05, .13); f = 420 + 160 * t / .6; put(y, level(np.sin(2 * np.pi * np.cumsum(f) / SR) * (R.normal(size=n) * .5 + .5) * e ** 2, 1), .06, .05)
    put(y, level(hit(int(.2 * SR), [(92, 1, 1), (171, .5, .8), (390, .2, .4)], .05, .25, 200, 1500), 1), .58, .34); return level(air(y, .12), .7)
def down():
    n = int(.7 * SR); y = np.zeros(n); m = int(.45 * SR); put(y, level(hit(m, [(63, 1, 1), (97, .8, .8), (152, .6, .7), (236, .4, .5), (415, .22, .35), (880, .1, .2)], .085, .7, 120, 2200, .03), 1), .004, 1); put(y, clunk(1.1), .016, .5); put(y, clunk(1.5), .05, .22); return level(air(np.tanh(y * 1.2), .14), .92)
def keys():
    n = int(.75 * SR); y = np.zeros(n)
    for _ in range(26):
        a = min(.6, R.gamma(2.2, .085)); f = R.uniform(2600, 5200); put(y, hit(int(.12 * SR), [(f, 1, 1), (f * 1.47, .7, .8), (f * 2.09, .5, .5), (f * 2.76, .25, .3)], R.uniform(.012, .034), .3, 3000, 12000, .002), a, R.pareto(2.6) * .5 + .15)
    return level(np.tanh(y * .8), .55)
S = {'car-lock': [lock()], 'car-unlock': [unlock()], 'trunk-open': [up()], 'trunk-shut': [down()], 'car-keys': [keys(), keys()]}; L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs):
        x[-600:] *= np.linspace(1, 0, 600); f = f'{k}-{i + 1}.mp3'; L[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
    x = xs[0]; F = np.abs(np.fft.rfft(x)); q = np.fft.rfftfreq(len(x), 1 / SR); print(k, 'centre', round((F * q).sum() / F.sum()), 'Hz, rms', round(float(np.sqrt((x ** 2).mean())), 3), 'peak', round(float(np.abs(x).max()), 2))
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
