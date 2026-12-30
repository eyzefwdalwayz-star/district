# The kitchen: fat on hot steel, the fryer, an egg, the turner, plates. Worked out from scratch.
#   python3 tools/bake-cook-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(31)
T = lambda s: np.arange(int(SR * s)) / SR
def band(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def put(y, x, at, g=1): i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g
def pops(n, rate, lo, hi, tau, wrap=True):   # little bursts of steam, each its own pitch and strength
    y = np.zeros(n)
    for _ in range(int(rate * n / SR)):
        f, d, i = R.uniform(lo, hi), R.uniform(*tau), R.integers(n); m = int(d * 6 * SR); t = np.arange(m) / SR; x = (band(R.normal(size=m + 60), f * .7, min(20000, f * 1.4))[60:] + .7 * np.sin(2 * np.pi * f * t + R.uniform(0, 6))) * np.exp(-t / d) * R.pareto(2.6)
        k = (i + np.arange(m)) % n if wrap else None; np.add.at(y, k, x)
    return y
def seam(x, n):      # the end runs into the start
    k = len(x) - n; f = np.sin(np.linspace(0, np.pi / 2, k)); y = x[:n].copy(); y[:k] = x[:k] * f + x[n:] * f[::-1]; return y
def sizzle():
    n, m = int(SR * 5), int(SR * 5.6); t = np.arange(m) / SR; h = band(R.normal(size=m), 2600, 11500); w = 1 + .28 * band(R.normal(size=m), 1.2, 7) / .01 * .006; bed = seam(h * np.clip(w, .5, 1.7), n) + .5 * seam(band(R.normal(size=m), 700, 2400), n)
    return level(np.tanh(level(bed, .5) * .8 + level(pops(n, 210, 1800, 8500, (.0008, .004)), 1) * 1.7), .55)
def fry():           # deeper: thousands of bubbles
    n, m = int(SR * 5), int(SR * 5.6); return level(np.tanh(level(seam(band(R.normal(size=m), 900, 6500), n), .42) + level(pops(n, 330, 420, 2600, (.002, .008)), 1) * 1.7), .55)
def hiss(i):         # cold meat meets hot steel
    n = int(SR * 1.3); t = np.arange(n) / SR; x = band(R.normal(size=n), 1900, 12000) * (np.exp(-t / .3) + .16) * np.minimum(1, t / .012); return level(np.tanh(level(x, .9) + level(pops(n, 260, 1600, 8000, (.0008, .004)), .7) * np.exp(-t / .5)), .65)
def egg(i):          # a shell on an edge, then it gives, then it is wet
    y = np.zeros(int(SR * .6))
    for k, at in enumerate([0, .008, .1, .112, .121, .133, .15]): t = T(.03); put(y, band(R.normal(size=len(t)), 1700, 7800) * np.exp(-t / R.uniform(.0015, .004)), at, [1, .6, .8, .9, .6, .5, .35][k])
    t = T(.2); f = 260 + 380 * np.exp(-t / .04); put(y, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .045) + .3 * band(R.normal(size=len(t)), 300, 1500) * np.exp(-t / .05), .19, .22); return level(y, .6)
def modes(t, L): return sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / d) for f, a, d, p in L)
def turner(i):       # a thin blade scrapes along the steel
    n = int(SR * .34); t = np.arange(n) / SR; e = np.sin(np.pi * np.minimum(1, t / .3)) ** .7; x = band(R.normal(size=n), 2100 + 300 * i, 6200) * e * (1 + .5 * np.sin(2 * np.pi * (70 + 9 * i) * t)); y = level(x, .5); b = T(.2); put(y, modes(b, [(R.uniform(1500, 1700), .5, .03, 0), (R.uniform(3100, 3500), .4, .022, 1), (5400, .2, .012, 2)]), .012, .32); return level(y, .5)
def plate(i):        # thick china on steel
    y = np.zeros(int(SR * .5)); f = R.uniform(1150, 1330)
    for at, g in [(0, 1), (.052 + .01 * i, .34), (.085 + .012 * i, .16)]: t = T(.3); put(y, modes(t, [(f, 1, .05, 0), (f * 2.13, .6, .03, 1), (f * 3.4, .35, .016, 2), (f * 5.1, .22, .008, 0), (330, .5, .012, 0)]) + level(band(R.normal(size=len(t)), 600, 6000), .5) * np.exp(-t / .004), at, g)
    return level(y, .55)
def pan(i):          # cast iron on a grate
    y = np.zeros(int(SR * .6)); 
    for at, g in [(0, 1), (.06 + .012 * i, .4)]: t = T(.45); put(y, modes(t, [(R.uniform(385, 420), 1, .06, 0), (930, .7, .045, 1), (1710, .5, .03, 2), (2890, .3, .018, 0), (150, .8, .02, 0)]) + level(band(R.normal(size=len(t)), 300, 4500), .7) * np.exp(-t / .006), at, g)
    return level(np.tanh(y), .65)
def rattle(i):       # a wire basket knocks on the rim
    y = np.zeros(int(SR * .45))
    for k in range(6): t = T(.14); f = R.uniform(1700, 4300); put(y, modes(t, [(f, 1, .02, 0), (f * 1.7, .5, .012, 1)]) + band(R.normal(size=len(t)), 1500, 7000) * np.exp(-t / .003), .021 * k + R.uniform(0, .02), np.exp(-k * .4))
    return level(y, .5)
def gas():           # tick, tick, and it catches
    y = np.zeros(int(SR * .95))
    for at in (0, .13, .26): t = T(.02); put(y, band(R.normal(size=len(t)), 2200, 9000) * np.exp(-t / .0018), at, .55 / 1.0)
    y = level(y, .5); t = T(.6); w = level(band(R.normal(size=len(t)), 90, 700), .8) * np.minimum(1, t / .03) * np.exp(-t / .16) + level(band(R.normal(size=len(t)), 500, 2600), .12) * np.minimum(1, t / .05) * np.exp(-t / .3); put(y, w, .3); return level(y, .6)
def soft(i): t = T(.2); return level(band(R.normal(size=len(t)), 130, 1100) * np.exp(-t / .022) + .5 * np.sin(2 * np.pi * (130 - 10 * i) * t) * np.exp(-t / .03), .5)
def bell():          # a brass bell on the pass, one tap
    t = T(1.3); return level(modes(t, [(2090, 1, .42, 0), (2098, .6, .36, 1), (4190, .35, .16, 0), (5720, .22, .09, 2), (8300, .1, .03, 0)]) + level(band(R.normal(size=len(t)), 3000, 9000), .25) * np.exp(-t / .002), .5)
S = {'sizzle': [sizzle()], 'fryer': [fry()], 'sear': [hiss(i) for i in range(3)], 'egg-crack': [egg(i) for i in range(3)], 'turner': [turner(i) for i in range(3)], 'plate': [plate(i) for i in range(3)], 'pan-down': [pan(i) for i in range(2)], 'basket': [rattle(i) for i in range(3)], 'gas-on': [gas()], 'food-down': [soft(i) for i in range(3)], 'pass-bell': [bell()]}
L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs):
        loop = k in ('sizzle', 'fryer')
        if not loop: x[-2000:] *= np.linspace(1, 0, 2000) ** 2
        f = f'{k}-{i + 1}.mp3'; L[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
