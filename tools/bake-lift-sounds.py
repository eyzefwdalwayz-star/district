# The elevator and the doors of the apartment block: a chime, sliding doors, the motor, the brake, an electric lock. Worked out from scratch.
#   python3 tools/bake-lift-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(31)
T = lambda s: np.arange(int(SR * s)) / SR
def band(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def slow(n, hz):      # a wandering line between -1 and 1
    k = max(4, int(n / SR * hz) + 3); return np.interp(np.linspace(0, k - 1, n), np.arange(k), R.uniform(-1, 1, k))
def put(y, x, at, g=1): i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g
def bell(f, s, g=1):   # a struck bar: its overtones are not in tune with each other and the high ones die first
    t = T(s); y = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t / d) for r, a, d, p in [(1, 1, .5, 0), (1.003, .5, .42, 1), (2.76, .34, .16, 2), (5.4, .16, .06, .5), (8.93, .07, .025, 0)])
    y[:220] += R.normal(size=220) * np.linspace(.35, 0, 220); return y * g
def thunk(f, s, dull=900):
    t = T(s); y = np.sin(2 * np.pi * (f * t + f * .02 * (1 - np.exp(-t / .02)))) * np.exp(-t / (s * .22)) + band(R.normal(size=len(t)), 90, dull) * np.exp(-t / (s * .09)) * 1.6
    return level(y, 1)
def chime(two):
    y = np.zeros(int(SR * 1.7)); put(y, bell(1174.7 if two else 987.8, 1.5), 0); 
    if two: put(y, bell(932.3, 1.3, .9), .26)
    return level(y, .62)
def doors(shut):       # rollers in a track, a motor behind the panel, rubber edges meeting
    n = int(SR * 1.05); t = np.arange(n) / SR; v = np.clip(t / .16, 0, 1) * np.clip((.98 - t) / .2, 0, 1); roll = band(R.normal(size=n), 160, 1500) * (.55 + .45 * slow(n, 38)) + band(R.normal(size=n), 2600, 6800) * .16 * (.5 + .5 * slow(n, 60))
    f = 62 + 58 * v; ph = np.cumsum(f) / SR * 2 * np.pi; hum = np.sin(ph) + .5 * np.sin(2 * ph + 1) + .28 * np.sin(5 * ph) + .12 * np.sin(9 * ph); y = (roll * .8 + hum * .2) * v
    put(y, thunk(88, .16, 1500), .0, .3); put(y, thunk(66 if shut else 80, .22, 700 if shut else 1300), .84, .75 if shut else .4); return level(y, .6)
def run():             # the car under way: motor far above, cable, air, guide shoes ticking over the joints
    n = int(SR * 6.5); t = np.arange(n) / SR; ph = 2 * np.pi * (57 * t + .12 * np.cumsum(slow(n, .8)) / SR); y = np.sin(ph) + .6 * np.sin(2 * ph + .7) + .22 * np.sin(4 * ph) + .1 * np.sin(7 * ph + 2)
    y = y * .3 + band(R.normal(size=n), 45, 260) * 1.1 * (.8 + .2 * slow(n, 3)) + band(R.normal(size=n), 400, 1400) * .12
    for i in range(12): put(y, thunk(120, .08, 1100), .2 + i * .48, .16)
    k = int(.5 * SR); u = np.linspace(0, np.pi / 2, k); y[:k] = y[:k] * np.sin(u) + y[-k:] * np.cos(u); return level(y[:-k], .55)
def brake(): y = np.zeros(int(SR * .5)); put(y, thunk(54, .4, 420), 0, 1); put(y, thunk(140, .09, 2400), .035, .35); return level(y, .7)
def strike():          # an electric strike: a buzz, then the bolt
    n = int(SR * .75); t = np.arange(n) / SR; b = np.sign(np.sin(2 * np.pi * 120 * t)) * .5 + np.sin(2 * np.pi * 240 * t); y = band(b + R.normal(size=n) * .1, 110, 2600) * np.clip(t / .012, 0, 1) * (t < .42); y = level(y, .32); put(y, thunk(190, .1, 4200), .43, .75); put(y, thunk(130, .16, 2000), .475, .6); return level(y, .62)
S = {'lift-ding': [chime(True)], 'lift-call': [chime(False)], 'lift-open': [doors(False)], 'lift-shut': [doors(True)], 'lift-run': [run()], 'lift-stop': [brake()], 'strike': [strike()]}
L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs):
        x[-900:] *= np.linspace(1, 0, 900) if k != 'lift-run' else 1; f = f'{k}-{i + 1}.mp3'; L[k].append(f)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
    x = xs[0]; F = np.abs(np.fft.rfft(x)); q = np.fft.rfftfreq(len(x), 1 / SR); print(k, round(len(x) / SR, 2), 's, centre', round((F * q).sum() / F.sum()), 'Hz, rms', round(float(np.sqrt((x ** 2).mean())), 3))
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
