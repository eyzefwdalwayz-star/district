# Out of town: wind in dry leaves, crickets near and far, now and then a crow. Everything is made here.
import numpy as np, json, os, subprocess
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(83); S = 14; N = S * SR; F = np.fft.rfftfreq(N, 1 / SR); T = np.arange(N) / SR
def hiss(shape): return np.fft.irfft(shape(np.maximum(F, 1)) * np.exp(2j * np.pi * R.random(len(F))), N)
def bell(f, w): return lambda x: np.exp(-(np.log2(x / f) / w) ** 2 / 2)
def norm(x, p): return x / np.sqrt((x ** 2).mean()) * p
def gust(k): g = norm(hiss(lambda x: ((F > .05) & (F < .5)) / x), 1); return np.exp(k * g)
def cricket(f, rate, n, on, g):                                         # n short pulses, a pause, and again; it loops without a seam
    m = max(1, round(S * rate)); p = N / m; y = np.zeros(N)
    for i in range(m):
        if R.random() > on: continue
        for j in range(n):
            a = int(i * p + j * .021 * SR + R.normal() * 30); L = int(.0155 * SR); t = np.arange(L) / SR; y[(a + np.arange(L)) % N] += np.sin(2 * np.pi * (f + 60 * j / n) * t) * np.sin(np.pi * t / t[-1]) ** 2 * (.6 + .4 * j / n)
    return y * g
def far(x, d): X = np.fft.rfft(x); return np.fft.irfft(X * np.exp(-(F / 5200) ** 2 * d) , N)
def smear(x): X = np.fft.rfft(x); h = R.normal(size=int(.5 * SR)) * np.exp(-np.arange(int(.5 * SR)) / SR / .11); h[0] = 9; return np.fft.irfft(X * np.fft.rfft(h, N), N)
def crow(at, f0, g):
    y = np.zeros(N)
    for k in range(3):
        L = int(.3 * SR); t = np.arange(L) / SR; f = f0 * (1 + .12 * np.sin(np.pi * t / .3) - .25 * t); ph = 2 * np.pi * np.cumsum(f * (1 + .03 * R.normal(size=L).cumsum() / 60)) / SR; s = sum(np.sin(ph * h) * a for h, a in [(1, .5), (2, 1), (3, .9), (4, .6), (5, .35), (6, .2)]) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 74 * t))) * np.sin(np.pi * np.clip(t / .3, 0, 1)) ** .6; a = int((at + k * .52) * SR); y[(a + np.arange(L)) % N] += s * g
    return y
leaves = norm(hiss(bell(2600, .95)), 1) * gust(.55); low = norm(hiss(bell(210, .8)), 1) * gust(.4); bugs = smear(cricket(4350, 1.5, 3, .92, .5) + far(cricket(4080, 1.86, 4, .8, .32), .5) + far(cricket(4700, 1.21, 3, .7, .28), 1)); birds = far(smear(crow(4.1, 520, .5) + crow(10.6, 470, .26)), 1.6)
x = norm(leaves, .05) + norm(low, .045) + bugs / np.abs(bugs).max() * .13 + birds / np.abs(birds).max() * .13; f = 'country-air-1.wav'; x = np.clip(x, -.98, .98)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'pcm_s16le', os.path.join(OUT, f)], input=x.astype('<f4').tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), 'country-air': [f]}, open(p, 'w'))
