# A city bus: a big slow diesel standing and pulling, doors worked by air, brakes that sigh, a bell, a horn. Worked out from scratch.
#   python3 tools/bake-bus-sounds.py
import json, os, subprocess, wave, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(67)
def level(x, p): return x / np.abs(x).max() * p
def noise(n, lo, hi): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); return level(np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), n), 1)
def diesel(T, fire, rough, whine):
    # six cylinders, each a little different; a firing is a knock with a boom under it
    n = int(T * SR); y = np.zeros(n); k = round(T * fire); g = R.uniform(.75, 1.1, 6); d = R.uniform(-.03, .03, 6)
    for i in range(k):
        m = int(.09 * SR); u = np.arange(m) / SR; c = i % 6; a = g[c] * R.uniform(.93, 1.07); s = np.sin(2 * np.pi * 62 * u) * np.exp(-u / .022) + .55 * np.sin(2 * np.pi * 118 * u + .5) * np.exp(-u / .014) + rough * R.normal(size=m) * np.exp(-u / .0035) * .5 + .16 * np.sin(2 * np.pi * (640 + 60 * c) * u) * np.exp(-u / .005); j = (int((i + d[c]) * n / k) + np.arange(m)) % n; y[j] += s * a
    t = np.arange(n) / SR; w = lambda f: round(f * T) / T; y = level(y, 1) + .14 * noise(n, 160, 1100) + whine * (np.sin(2 * np.pi * w(fire * 9.02) * t) + .4 * np.sin(2 * np.pi * w(fire * 13) * t)) + .05 * noise(n, 1500, 5200); return level(np.tanh(y * 1.5), .5)
def air(T, up, tail):
    n = int(T * SR); t = np.arange(n) / SR; return noise(n, 900, 6500) * np.clip(t / up, 0, 1) * np.exp(-np.maximum(0, t - up) / tail) + .35 * noise(n, 250, 900) * np.exp(-t / (tail * .6))
def thud(n, at, f, a): t = np.arange(n) / SR - at; u = np.maximum(t, 0); return (t > 0) * a * (np.sin(2 * np.pi * f * u) * np.exp(-u / .05) + .5 * np.sin(2 * np.pi * f * 2.7 * u) * np.exp(-u / .02) + .3 * R.normal(size=n) * np.exp(-u / .006))
def door(shut):
    y = level(air(1.25, .02, .26), .55); n = len(y); t = np.arange(n) / SR; y += .1 * noise(n, 300, 1500) * np.exp(-((t - .4) / .25) ** 2); return level(y + thud(n, .82 if shut else .7, 88 if shut else 120, .75 if shut else .35) + (thud(n, .9, 140, .3) if shut else 0), .8)
def bell():
    n = int(1.3 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for at, f in [(0, 1175), (.24, 932)]: u = np.maximum(t - at, 0); y += (t >= at) * (1 - np.exp(-u / .0012)) * sum(a * np.sin(2 * np.pi * f * k * u) * np.exp(-u / d) for k, a, d in [(1, 1, .3), (2.01, .3, .16), (3.98, .16, .07), (5.4, .07, .03)])
    return level(y, .6)
def horn():
    n = int(.95 * SR); t = np.arange(n) / SR; y = sum(np.sign(np.sin(2 * np.pi * f * t)) * .25 + sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 9)) for f in (311, 392)); s = np.fft.rfft(y); q = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(s * np.exp(-((q - 700) / 1500) ** 2), n); return level(np.tanh(level(y, 1.6)) * np.clip(t / .025, 0, 1) * np.clip((.95 - t) / .09, 0, 1), .75)
L = {}
for name, x in {'bus-idle': diesel(6, 27, .22, .012), 'bus-run': diesel(5, 62, .3, .035)}.items():
    f = name + '-1.wav'; L[name] = [f]
    with wave.open(os.path.join(OUT, f), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR // 2); w.writeframes((x.reshape(-1, 2).mean(1) * 32767).astype('<i2').tobytes())
for name, x in {'bus-open': door(False), 'bus-shut': door(True), 'bus-air': level(air(1.1, .03, .3), .6), 'bus-bell': bell(), 'bus-horn': horn()}.items(): x = x.copy(); x[-500:] *= np.linspace(1, 0, 500); f = name + '-1.mp3'; L[name] = [f]; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '112k', os.path.join(OUT, f)], input=x.astype('<f4').tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
