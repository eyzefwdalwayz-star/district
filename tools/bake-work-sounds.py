# Work and clothes: a broom on a wooden floor, cloth being pulled on, a cardboard box lifted and set down. Built up from hundreds of tiny scrapes, the way the real things make their sound.
#   python3 tools/bake-work-sounds.py
import json, os, subprocess, numpy as np
from scipy.signal import butter, sosfilt
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(12)

def band(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x)
def pink(n):
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); s[1:] /= np.sqrt(f[1:]); s[0] = 0
    x = np.fft.irfft(s, n); return x / np.abs(x).max()
def grains(n, k, env, lo, hi, d0, d1, heavy=1.6):
    """k little scrapes, thrown over n samples as env says; each rings at its own pitch and dies in d0..d1 seconds"""
    y = np.zeros(n + 4000)
    for a in R.choice(n, k, p=env / env.sum()):
        m = max(64, int(R.uniform(d0, d1) * SR)); t = np.arange(m) / SR; f = np.exp(R.uniform(np.log(lo), np.log(hi)))
        g = R.normal(size=m) * .6 + np.sin(2 * np.pi * f * t + R.uniform(0, 6.28))
        y[a:a + m] += band(g, max(60, f * .6), min(20000, f * 1.6)) * np.exp(-t / (m / SR * .3)) * R.pareto(heavy + 1) * .5
    return np.tanh(y[:n] * .6)
def shape(n, up, hold):
    t = np.linspace(0, 1, n); return np.clip(t / up, 0, 1) ** 1.3 * np.clip((1 - t) / (1 - hold), 0, 1) ** 1.6
def level(x, peak): return x / np.abs(x).max() * peak

def sweep(sec, tone):
    n = int(sec * SR); e = shape(n, R.uniform(.16, .28), R.uniform(.45, .6)); t = np.arange(n) / SR
    wob = 1 + .3 * np.sin(2 * np.pi * R.uniform(9, 15) * t + R.uniform(0, 6))
    straw = grains(n, int(1500 * sec), e * wob, 1700 * tone, 7800 * tone, .0025, .009)
    hiss = band(R.normal(size=n), 2200 * tone, 9000) * e * wob; low = band(pink(n), 180, 900) * e ** 1.5
    return level(straw * .85 + hiss / np.abs(hiss).max() * .42 + low / np.abs(low).max() * .3, .72)
def cloth(sec):
    n = int(sec * SR); y = np.zeros(n)
    for a, w, g in [(0, .42, 1), (R.uniform(.3, .4), .36, .8), (R.uniform(.62, .7), .3, .55)]:
        i = int(a * n); m = min(n - i, int(w * n)); e = shape(m, .3, .4); s = band(pink(m), 350, 3800) * e
        y[i:i + m] += g * (s / np.abs(s).max() * .8 + grains(m, int(240 * m / SR), e, 500, 3200, .006, .022) * .5)
    return level(y, .6)
def box(sec, down):
    n = int(sec * SR); t = np.arange(n) / SR; e = np.exp(-t / .05) if down else shape(n, .25, .4)
    y = grains(n, int(130 * sec) if down else int(240 * sec), e + (.1 * np.exp(-t / .12) if down else 0), 380, 2600, .005, .02) * .55
    s = band(pink(n), 260, 2400) * e; y += s / np.abs(s).max() * (.3 if down else .5)
    if down:
        f0 = R.uniform(88, 104)
        y += 1.1 * np.sin(2 * np.pi * f0 * t) * np.exp(-t / .055) + .55 * np.sin(2 * np.pi * f0 * 2.37 * t) * np.exp(-t / .032) + .35 * band(R.normal(size=n), 150, 700) * np.exp(-t / .028)
        y *= np.clip(t / .0015, 0, 1)
    return level(y, .8 if down else .5)

S = {'sweep': [sweep(R.uniform(.42, .54), q) for q in (.9, 1, 1.08, .95, 1.03, .87)], 'cloth': [cloth(.85), cloth(.95), cloth(.8)],
     'box-up': [box(.34, False), box(.3, False), box(.38, False)], 'box-down': [box(.36, True), box(.34, True), box(.38, True)]}
L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs):
        x[-600:] *= np.linspace(1, 0, 600); f = f'{k}-{i + 1}.mp3'; L[k].append(f)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
    x = xs[0]; F = np.abs(np.fft.rfft(x)); q = np.fft.rfftfreq(len(x), 1 / SR)
    print(k, len(xs), 'centre', round((F * q).sum() / F.sum()), 'Hz, rms', round(float(np.sqrt((x ** 2).mean())), 3))
p = os.path.join(OUT, 'list.json')
json.dump({**json.load(open(p)), **L}, open(p, 'w'))
