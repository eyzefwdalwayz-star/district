# A pressure hose: the hiss at the nozzle, water breaking up on metal, a pump somewhere behind the wall. Worked out from scratch.
#   python3 tools/bake-suds-sounds.py
import json, os, wave, numpy as np
SR, OUT, T = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'), 5; R = np.random.default_rng(66); n = T * SR; t = np.arange(n) / SR; w = 2 * np.pi / T
def noise(lo, hi, p=2): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); y = np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** (2 * p)) / (1 + (f / hi) ** (2 * p)), n); return y / y.std()
slow = lambda f, a: 1 + a * sum(np.sin(w * k * t + R.uniform(0, 6)) / len(f) for k in f)
y = .5 * noise(1700, 7200) * slow([3, 7, 11], .2) + .55 * noise(500, 1900) * slow([5, 13, 17], .35) + .28 * noise(110, 420) * slow([4, 9], .3)
fine = np.zeros(n)                                               # drops on sheet metal, a great many of them
for _ in range(1500): m = int(R.uniform(.004, .016) * SR); u = np.arange(m) / SR; i = (R.integers(n) + np.arange(m)) % n; fine[i] += np.sin(2 * np.pi * R.uniform(900, 4200) * u) * np.exp(-u / R.uniform(.0015, .005)) * R.uniform(.2, 1)
y = y + 1.1 * fine + .22 * (np.sin(2 * np.pi * 58 * t) + .6 * np.sin(2 * np.pi * 116 * t + 1) + .25 * np.sin(2 * np.pi * 174 * t)) ; y = np.tanh(y / np.abs(y).max() * 2.2); y = y / np.abs(y).max() * .5; f = 'hose-1.wav'
with wave.open(os.path.join(OUT, f), 'wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR // 2); o.writeframes((y.reshape(-1, 2).mean(1) * 32767).astype('<i2').tobytes())
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), 'hose': [f]}, open(p, 'w'))
