# Break-ins and hold-ups: the alarm bell, the keypad, the register's drawer, bank notes, a crowbar in a door frame, a safe. CC0 recordings, layered and levelled; the bell and the beeps are worked out from scratch.
#   python3 tools/bake-rob-sounds.py <folder with game-sound-effects and @fastmotion/sfx from npm>
import json, os, subprocess, sys, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SRC = sys.argv[1]; G = SRC + '/game-sound-effects/public/sounds/'; F = SRC + '/@fastmotion/sfx/sounds/'; R = np.random.default_rng(11)
def read(p, rate=1.0): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(int(SR / rate)), '-'], capture_output=True, check=True).stdout, np.float32).astype(float); m = np.abs(x).max(); on = np.nonzero(np.abs(x) > m * .03)[0]; return x[max(0, on[0] - 120):on[-1] + 1200] / m
def flt(x, lo=0, hi=1e9): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4); return np.fft.irfft(X, len(x))
def mix(n, *P):
    y = np.zeros(int(n * SR)); 
    for at, k, x in P: i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += k * x[:m]
    return y
def done(x, peak=.8, fade=.03): n = min(len(x), int(fade * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * peak
def modes(sec, P): t = np.arange(int(sec * SR)) / SR; return sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / d) for f, a, d, p in P)
def piezo(f, sec, k=1.): t = np.arange(int(sec * SR)) / SR; x = np.sin(2 * np.pi * f * t) + .28 * np.sin(6 * np.pi * f * t) + .1 * np.sin(10 * np.pi * f * t); return k * x * np.clip(t / .0015, 0, 1) * np.clip((sec - t) / .004, 0, 1)
# --- the bell: a steel gong with split modes, struck by a clapper on a buzzer coil fourteen times a second. Two seconds that join onto themselves
per, N = 1 / 14, 28; L = int(per * N * SR); gong = [(f * d, a, t, R.uniform(0, 6)) for f, a, t in [(742, .5, .55), (1870, 1, .42), (3310, .8, .28), (4980, .55, .17), (6900, .34, .1), (9100, .2, .06)] for d in (1, 1.0031)]; one = modes(1.6, gong); tick = flt(R.normal(size=900), 1800, 9000) * np.exp(-np.arange(900) / 110) / 3; bell = np.zeros(L)
for i in range(N): s = one * R.uniform(.75, 1.1); s[:900] += tick * R.uniform(.7, 1.2); at = int((i * per + R.normal() * .0016) * SR) % L; np.add.at(bell, (at + np.arange(len(s))) % L, s)
t = np.arange(L) / SR; bell += .06 * np.abs(bell).max() * np.sign(np.sin(2 * np.pi * 56 * t)) * .4; bell = np.tanh(bell / np.abs(bell).max() * 1.7)
clk = read(F + 'mechanical/mechanical-switch-light.flac'); latch = read(F + 'mechanical/mechanical-latch-heavy.flac'); latchL = read(F + 'mechanical/mechanical-latch-light.flac'); heavy = read(F + 'mechanical/mechanical-lock-heavy.flac'); slide = read(F + 'mechanical/mechanical-slider-heavy.flac'); slideL = read(F + 'mechanical/mechanical-slider-light.flac'); rat = read(F + 'mechanical/mechanical-ratchet-light.flac'); notes = read(F + 'money/money-notes.flac'); reg = read(F + 'money/money-register.flac'); coins = read(F + 'money/money-coin-stack.flac')
paper = [read(F + f'foley/foley-{k}.flac') for k in ('paper-touch', 'paper-slide', 'card-slide', 'card-touch')]; creak = [read(G + f'rpg-audio/creak{i}.mp3') for i in (1, 2, 3)]; crack = [read(G + f'rpg-audio/{k}.mp3') for k in ('chop', 'doorClose_4')]; steel = [read(G + f'impact-sounds/impactMetal_{k}.mp3') for k in ('heavy_000', 'heavy_002', 'medium_001', 'medium_003')]
glass = read(G + 'impact-sounds/impactGlass_heavy_001.mp3') if os.path.exists(G + 'impact-sounds/impactGlass_heavy_001.mp3') else read(F + 'foley/foley-glass-touch.flac')
step = [np.asarray(rat[int(i * .057 * SR):int((i * .057 + .05) * SR)]) for i in (0, 2, 4, 6)]
hum = lambda sec, f: sum(a * np.sin(2 * np.pi * f * k * np.arange(int(sec * SR)) / SR) for k, a in ((1, 1), (2, .5), (3, .3), (5, .12)))
def tape(): n = int(2 * SR); h = flt(R.normal(size=n), 900, 5200) * .22 + hum(2, 118) * .16 + hum(2, 47) * .1; t = np.arange(n) / SR; h *= 1 + .25 * np.sin(2 * np.pi * 9 * t); return h
S = {'alarm-bell': [(bell, .72, None)], 'key': [(mix(.09, (0, .5, clk), (.004, .34, piezo(f, .07))), .42, .01) for f in (1590, 1610, 1575)], 'alarm-beep': [(piezo(2740, .11), .4, .01)], 'alarm-off': [(mix(.42, (0, .5, piezo(1976, .1)), (.15, .5, piezo(2637, .2))), .45, .02)], 'alarm-no': [(mix(.5, (0, .6, piezo(415, .16)), (.21, .6, piezo(311, .24))), .45, .02)],
 'drawer': [(mix(1.15, (0, .75, reg), (.02, .5, latch), (.05, .55, slide), (.3, .22, coins)), .85, .1)], 'drawer-shut': [(mix(.8, (0, .5, slideL), (.4, 1, latch), (.41, .35, coins), (.4, .5, flt(steel[2], 0, 2500))), .7, .1)],
 'bills': [(mix(.42, (0, 1, notes[int(a * SR):int((a + .4) * SR)])), .62, .08) for a in (0, .2, .4)], 'bundle': [(mix(.34, (0, .9, paper[0]), (0, .5, paper[3]), (.0, .55, flt(crack[1], 60, 420)), (.02, .3, flt(R.normal(size=1600), 1500, 7000) * np.exp(-np.arange(1600) / 260) * .3)), .6, .05), (mix(.34, (0, .8, paper[3]), (.01, .6, paper[0]), (0, .5, flt(crack[1], 60, 360))), .6, .05)], 'pocket-cash': [(mix(.7, (0, .8, notes[:int(.3 * SR)]), (.16, .8, paper[1]), (.3, .35, paper[2])), .7, .1)],
 'dial': [(done(s, 1, .012), .4, .01) for s in step], 'tumbler': [(mix(.25, (0, 1, latchL), (.002, .6, flt(steel[2], 300, 3200))), .6, .05)], 'safe-open': [(mix(1.5, (0, 1, heavy), (.36, .8, latch), (.4, .5, flt(steel[0], 40, 900)), (.62, .3, flt(creak[1], 200, 2600))), .85, .2)],
 'pry': [(mix(.7, (0, .9, flt(c, 120, 5000)), (.05, .35, flt(steel[3], 500, 6000)), (.28, .3, flt(crack[0], 100, 3500))), .75, .1) for c in creak], 'lock-break': [(mix(1.0, (0, 1, crack[0]), (.004, .9, flt(steel[0], 80, 7000)), (.03, .7, latch), (.02, .8, flt(crack[1], 40, 900)), (.2, .3, steel[3])), .95, .2)], 'locked': [(mix(.42, (0, .8, latch), (.11, .9, latch), (.0, .5, flt(crack[1], 60, 700))), .6, .08)],
 'tape': [(tape(), .32, None)], 'tape-done': [(mix(.5, (0, .8, latch), (.12, .6, slideL), (.3, .7, latchL)), .55, .1)], 'cam-break': [(mix(.6, (0, .9, glass), (.0, .5, steel[2]), (.1, .25, flt(R.normal(size=9000), 2500, 9000) * np.exp(-np.arange(9000) / 1500) * .25)), .75, .1)]}
O = {}
for k, xs in S.items():
    O[k] = []
    for i, (x, peak, fade) in enumerate(xs): f = f'{k}-{i + 1}.mp3'; x = x / np.abs(x).max() * peak if fade is None else done(x, peak, fade); O[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **O}, open(p, 'w')); print({k: len(v) for k, v in O.items()})
