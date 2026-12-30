# The camera of the phone: a small shutter, open and shut.
#   python3 tools/bake-camera-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(60)
def band(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)
def level(x, p): return x / np.abs(x).max() * p
def put(y, x, at, g=1): i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
def click(f, d, g): n = int(.06 * SR); t = np.arange(n) / SR; return level(sum(a * np.sin(2 * np.pi * f * k * t + k) * np.exp(-t / (d / k ** .5)) for k, a in [(1, .5), (2.32, .5), (4.1, .35)]) + g * band(R.normal(size=n), 1800, 9000) * np.exp(-t / .0035), 1)
def shutter():
    n = int(.3 * SR); y = np.zeros(n); put(y, click(620, .009, .9), .004, .75); put(y, click(980, .005, 1.1), .016, .5); m = int(.07 * SR); u = np.arange(m) / m; put(y, level(band(R.normal(size=m), 1200, 5200) * np.sin(np.pi * u) ** 2, 1), .03, .1); put(y, click(520, .012, .8), .094, .9); put(y, click(1350, .004, 1), .108, .35); return level(np.tanh(y * 1.2), .8)
L = {}
for k, x in {'camera-click': shutter()}.items():
    x[-400:] *= np.linspace(1, 0, 400); f = k + '-1.mp3'; L[k] = [f]; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True); print(k, len(x) / SR, 's, rms', round(float(np.sqrt((x ** 2).mean())), 3))
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
