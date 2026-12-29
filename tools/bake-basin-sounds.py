# The river district: crates breaking, a ball, a ring and a net, the body shop, a fire in a barrel, water against a wall. CC0 recordings layered and levelled; ball, net, spray and river are worked out from scratch.
#   python3 tools/bake-basin-sounds.py <folder with game-sound-effects and @fastmotion/sfx from npm>
import json, os, subprocess, sys, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SRC = sys.argv[1]; G = SRC + '/game-sound-effects/public/sounds/'; K = G + 'impact-sounds/'; F = SRC + '/@fastmotion/sfx/sounds/'; R = np.random.default_rng(23)
def read(p, rate=1.0): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(int(SR / rate)), '-'], capture_output=True, check=True).stdout, np.float32).astype(float); m = np.abs(x).max(); on = np.nonzero(np.abs(x) > m * .03)[0]; return x[max(0, on[0] - 120):on[-1] + 1200] / m
def flt(x, lo=0, hi=1e9): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X, len(x))
def mix(n, *P):
    y = np.zeros(int(n * SR))
    for at, k, x in P: i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += k * x[:m]
    return y
def done(x, peak=.8, fade=.03): n = min(len(x), int(fade * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * peak
def modes(sec, P): t = np.arange(int(sec * SR)) / SR; return sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / d) for f, a, d, p in P)
def noise(n, lo, hi): x = flt(R.normal(size=int(n)), lo, hi); return x / x.std()
def env(n, up, down): t = np.arange(int(n)) / SR; return np.clip(t / up, 0, 1) * np.exp(-np.maximum(0, t - up) / down)
def loop(x, over=.6):  # the end runs into the beginning
    n = int(over * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = y[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return y
heavy = [read(K + f'impactWood_heavy_00{i}.mp3', .86) for i in range(5)]; pl = [read(K + f'impactPlank_medium_00{i}.mp3') for i in range(5)]; light = [read(K + f'impactWood_light_00{i}.mp3') for i in range(5)]; chop = read(G + 'rpg-audio/chop.mp3', .9); plate = [read(K + f'impactPlate_{k}.mp3') for k in ('heavy_000', 'heavy_002', 'medium_001', 'medium_003')]; metal = [read(K + f'impactMetal_{k}.mp3') for k in ('medium_000', 'medium_002', 'light_001')]; ham = [read(G + f'opengameart/hammer-{i}.mp3') for i in (1, 2, 3)]; rat = read(F + 'mechanical/mechanical-ratchet-heavy.flac'); soft = [read(K + f'impactSoft_medium_00{i}.mp3') for i in range(3)]
def crate(i):
    # nails let go, boards split, then everything comes down
    parts = [(0, 1, heavy[i]), (.004, .8, chop), (.018, .75, pl[i]), (.05, .5, pl[(i + 2) % 5]), (0, .55, flt(heavy[(i + 1) % 5], 0, 260))]
    for k in range(9): a = .12 + .7 * R.random() ** 1.3; parts.append((a, R.uniform(.12, .34) * (1.1 - a), (light if k % 2 else pl)[R.integers(5)]))
    for k in range(6): n = int(R.uniform(200, 900)); parts.append((R.uniform(.002, .16), R.uniform(.06, .16), noise(n, 1400, 8500) * np.exp(-np.arange(n) / (n * .22))))
    return mix(1.25, *parts)
def ball(p):
    n = int(.26 * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(118 * p + 95 * np.exp(-t / .012)) / SR; x = np.sin(ph) * np.exp(-t / .05) + .42 * np.sin(2.02 * ph + .4) * np.exp(-t / .03); x += modes(.26, [(705 * p, .1, .03, 0), (1130 * p, .085, .036, 1), (1720 * p, .04, .02, 2)]) + .3 * noise(n, 700, 5200) * np.exp(-t / .0045) * .5; return mix(.26, (0, 1, np.tanh(1.5 * x)), (0, .28, soft[0]))
def rim(i): return mix(.75, (0, .55, flt(metal[i], 250, 6000)), (0, .5, modes(.7, [(318, .7, .1, 0), (611, .8, .16, 1), (1024, .55, .2, 2), (1587, .4, .13, .5), (2461, .2, .08, 1.4)])), (0, .35, ball(1)[:int(.06 * SR)]), (.03, .16, flt(metal[2], 900, 8000)))
def net(i): n = int(.42 * SR); t = np.arange(n) / SR; x = noise(n, 1500, 6200) * env(n, .035, .075) + .55 * noise(n, 500, 1900) * env(n, .02, .05); flick = noise(n, 2600, 9000) * np.exp(-((t - .13 - i * .015) / .016) ** 2) * .7; return x + flick + .25 * noise(n, 2600, 9000) * np.exp(-((t - .22) / .02) ** 2)
def spray():
    n = int(3 * SR); t = np.arange(n) / SR; x = noise(n, 2300, 9500) + .4 * noise(n, 900, 2600) + .28 * noise(n, 110, 420); return loop(x * (1 + .07 * np.sin(2 * np.pi * 11 * t) + .1 * np.sin(2 * np.pi * .8 * t)), .4)
def panel(i): return mix(.7, (0, .9, flt(plate[i], 90, 7500)), (.0, .6, ham[i % 3]), (.0, .3, modes(.6, [(233 + 21 * i, .6, .12, 0), (467 + 33 * i, .5, .16, 1), (893, .35, .1, 2), (1410 + 60 * i, .25, .09, 0)])))
def fire(): x = read(G + 'opengameart/campfire-1.mp3')[int(2 * SR):int(10 * SR)]; x = x - flt(x, 0, 35); m = np.abs(x).max(); return np.tanh(loop(x, .8) / m * 2.4) + .05 * noise(len(x) - int(.8 * SR), 60, 300)
def river():
    n = int(11 * SR); t = np.arange(n) / SR; x = .5 * noise(n, 90, 520) + .1 * noise(n, 1500, 5000)
    for _ in range(30): m = int(R.uniform(.25, .8) * SR); a = R.integers(n - m); f = R.uniform(320, 900); u = np.arange(m) / m; x[a:a + m] += flt(R.normal(size=m), f * .6, f * 1.9) * np.sin(np.pi * u) ** 2 * R.uniform(.8, 2.4)
    for _ in range(26): m = int(.06 * SR); a = R.integers(n - m); f0 = R.uniform(420, 1100); s = np.arange(m) / SR; x[a:a + m] += np.sin(2 * np.pi * np.cumsum(f0 * (1 + 7 * s)) / SR) * np.exp(-s / .014) * R.uniform(.2, .8)
    return loop(x, 1)
S = {'crate-break': [(crate(i), .95, .25) for i in (0, 1, 3)], 'ball': [(ball(p), .8, .04) for p in (.97, 1, 1.04)], 'rim': [(rim(i), .75, .2) for i in (0, 1)], 'net': [(net(i), .55, .06) for i in (0, 1)], 'spray': [(spray(), .3, None)], 'panel': [(panel(i), .85, .15) for i in range(4)], 'ratchet': [(mix(.8, (0, .9, rat)), .55, .08)], 'barrel': [(fire(), .5, None)], 'river': [(river(), .4, None)]}
O = {}
for k, xs in S.items():
    O[k] = []
    for i, (x, peak, fade) in enumerate(xs): f = f'{k}-{i + 1}.mp3'; x = x / np.abs(x).max() * peak if fade is None else done(x, peak, fade); O[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True); r = np.sqrt((x ** 2).mean()); X = np.abs(np.fft.rfft(x)); fr = np.fft.rfftfreq(len(x), 1 / SR); print(f, f'{len(x) / SR:.2f}s rms {r:.3f} centre {(X * fr).sum() / X.sum():.0f} Hz')
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **O}, open(p, 'w'))
