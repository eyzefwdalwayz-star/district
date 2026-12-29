# The police: a siren that loops, the two-way radio, a phone being dialled, handcuffs. The siren, the radio and the dial tones are worked out from scratch; the cuffs are CC0 recordings of a ratchet and a latch.
#   python3 tools/bake-law-sounds.py <folder with @fastmotion/sfx from npm>
import json, os, subprocess, sys, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); F = sys.argv[1] + '/@fastmotion/sfx/sounds/mechanical/'; R = np.random.default_rng(5)
def read(p): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(float); m = np.abs(x).max(); on = np.nonzero(np.abs(x) > m * .03)[0]; return x[max(0, on[0] - 100):on[-1] + 900] / m
def flt(x, lo=0, hi=1e9, n=4): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (lo / np.maximum(f, 1)) ** n) / (1 + (f / hi) ** n); return np.fft.irfft(X, len(x))
def peak(x, f0, q, g): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 + g / (1 + (q * (f / f0 - f0 / np.maximum(f, 1))) ** 2); return np.fft.irfft(X, len(x))
def mix(n, *P):
    y = np.zeros(int(n * SR))
    for at, k, x in P: i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += k * x[:m]
    return y
def done(x, p, fade=.02): n = int(fade * SR); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * p
# --- the siren: one slow rise and fall in 4.4 s, whole cycles so that the end meets the beginning
T = 4.4; N = int(T * SR); t = np.arange(N) / N; up = .36; k = np.where(t < up, (1 - np.exp(-3.1 * t / up)) / (1 - np.exp(-3.1)), (np.exp(-2.3 * (t - up) / (1 - up)) - np.exp(-2.3)) / (1 - np.exp(-2.3))); f = 520 * (1310 / 520) ** k; f = np.real(np.fft.ifft(np.fft.fft(f) * np.exp(-(np.fft.fftfreq(N, 1 / N) / 60) ** 2))); c = np.cumsum(f) / SR; c *= round(c[-1]) / c[-1]; ph = 2 * np.pi * c
s = sum(np.sin(h * ph) / h ** .85 * a for h, a in zip(range(1, 13), (1, .55, .8, .35, .5, .22, .3, .14, .18, .1, .1, .06))); s = np.tanh(s * .9); s = peak(peak(flt(s, 480, 3900), 1150, 1.6, 1.3), 2500, 2.2, .9)
# the street answers: a few late, dull copies, wrapped round so the loop stays whole
for d, g, h in ((.083, .2, 2200), (.171, .15, 1500), (.29, .1, 1100)): s = s + g * np.roll(flt(s, 200, h), int(d * SR))
s *= .86 + .14 * k
# --- the radio: a squelch, somebody far away talking through a small speaker, a squelch
def talk(sec, seed):
    r = np.random.default_rng(seed); n = int(sec * SR); f0 = 118 + 14 * np.interp(np.arange(n), np.linspace(0, n, 9), r.normal(size=9)); saw = 2 * (np.cumsum(f0) / SR % 1) - 1; y = np.zeros(n); i = 0
    V = [(700, 1150), (450, 1900), (320, 2250), (520, 900), (600, 1650), (400, 1100)]
    while i < n: m = int(r.uniform(.09, .19) * SR); m = min(m, n - i); a, b = V[r.integers(6)]; w = np.hanning(m) ** .6 if m > 8 else np.ones(m); g = peak(peak(np.concatenate([saw[i:i + m], np.zeros(200)]), a, 5, 9), b, 6, 7)[:m]; y[i:i + m] += g * w * r.uniform(.5, 1); h = int(.03 * SR); j = i + m - h; y[max(0, j):max(0, j) + h] += flt(r.normal(size=h), 1800, 3400)[:len(y[max(0, j):max(0, j) + h])] * .9 * np.hanning(h)[:len(y[max(0, j):max(0, j) + h])]; i += m + (int(r.uniform(.05, .13) * SR) if r.random() < .3 else 0)
    return y / np.abs(y).max()
def sq(sec): n = int(sec * SR); return flt(R.normal(size=n), 700, 3000) * np.clip(np.arange(n) / 80, 0, 1) * np.clip((n - np.arange(n)) / 200, 0, 1) / 3
def radio(sec, seed): x = mix(sec + .32, (0, .9, sq(.07)), (.09, 1, talk(sec, seed)), (.09 + sec, 1, sq(.16))); x += .05 * flt(R.normal(size=len(x)), 500, 3000); return np.tanh(flt(x, 480, 2700, 6) * 2.4)
def tone(a, b, sec): t = np.arange(int(sec * SR)) / SR; return (np.sin(2 * np.pi * a * t) + np.sin(2 * np.pi * b * t)) * np.clip(t / .003, 0, 1) * np.clip((sec - t) / .006, 0, 1)
dial = flt(mix(1.5, (0, 1, tone(852, 1477, .13)), (.24, 1, tone(697, 1209, .13)), (.42, 1, tone(697, 1209, .13)), (.8, .5, tone(440, 480, .6))), 350, 3300)
rat = read(F + 'mechanical-ratchet-light.flac'); latch = read(F + 'mechanical-latch-light.flac'); lock = read(F + 'mechanical-lock-heavy.flac') ; ring = lambda f, d, k: k * sum(np.sin(2 * np.pi * f * m * np.arange(int(d * 5 * SR)) / SR) * np.exp(-np.arange(int(d * 5 * SR)) / SR / d) / m for m in (1, 1.51, 2.3))
click = [rat[int(i * .057 * SR):int((i * .057 + .05) * SR)] for i in (0, 2, 4, 6)]
def cuff(n, gap): return mix(n * gap + .5, *[(i * gap * (1 - .03 * i), .5 + .06 * i, click[i % 4]) for i in range(n)], (n * gap * .82, .9, latch), (n * gap * .82, .12, ring(2650, .05, 1)))
cuffs = mix(1.75, (0, .9, cuff(8, .038)), (.62, 1, cuff(9, .034)), (1.1, .55, flt(lock, 200, 8000)))
O, S = {}, {'siren': [(s, .6, None)], 'radio': [(radio(d, q), .5, .02) for d, q in ((1.1, 3), (1.5, 8), (.9, 21))], 'dial-tone': [(dial, .4, .02)], 'cuffs': [(cuffs, .8, .08)], 'cuff-open': [(mix(.45, (0, .7, latch), (.05, .1, ring(3100, .06, 1)), (.12, .5, click[1])), .55, .05)]}
for k, xs in S.items():
    O[k] = []
    for i, (x, p, fade) in enumerate(xs): f = f'{k}-{i + 1}.mp3'; x = x / np.abs(x).max() * p if fade is None else done(x, p, fade); O[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **O}, open(p, 'w')); print({k: len(v) for k, v in O.items()})
