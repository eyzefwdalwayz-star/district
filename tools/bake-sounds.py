"""Builds every sound the range uses: python3 tools/bake-sounds.py <folder with the CC0 recordings>
Shots are layered: a crack, the blast, a low thump, a real recording and the room answering. Mechanical sounds are trimmed recordings, retuned per weapon."""
import sys, os, json, subprocess, numpy as np
SRC, HERE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SR = 44100; R = np.random.default_rng(7); LIST = {}
def load(f): b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, np.float32).astype(float).copy()
def band(x, lo=0, hi=1e9, soft=.35):
    n = len(x) * 2; f = np.fft.rfftfreq(n, 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (2 / soft))
    if hi < SR / 2: g *= 1 / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(x, n) * g, n)[:len(x)]
T = lambda s: np.arange(int(SR * s)) / SR
def noise(s): return R.standard_normal(int(SR * s))
def onset(x, th=.12): a = np.abs(x) / np.abs(x).max(); return x[max(0, int(np.argmax(a > th)) - 40):]
def tune(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)
def fit(x, s, fade=.03):
    n = int(SR * s); y = np.zeros(n); y[:min(n, len(x))] = x[:n]; k = int(SR * fade); y[-k:] *= np.linspace(1, 0, k) ** 2; return y
def norm(x, p=.9): return x / max(1e-9, np.abs(x).max()) * p
def save(name, x, q='96k'):
    LIST.setdefault(name, []); f = f'{name}-{len(LIST[name]) + 1}.mp3'; LIST[name].append(f)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', q, '-map_metadata', '-1', os.path.join(HERE, f)], input=x.astype(np.float32).tobytes(), check=True)
def room(s, rt, dark):       # a big bare hall: a few early walls, then a tail that gets duller
    t = T(s); y = noise(s) * np.exp(-t / rt * 6.9) * np.minimum(1, t / .02); y = band(y, 120, dark) * .55
    for d, g in ((.011, .7), (.019, .55), (.031, .5), (.047, .38), (.068, .3), (.094, .2)): k = int((d + R.uniform(-.001, .001)) * SR); y[k:k + 30] += g * R.choice([-1, 1]) * np.hanning(30) * 6
    return y
def conv(a, b): n = len(a) + len(b); return np.fft.irfft(np.fft.rfft(a, n) * np.fft.rfft(b, n), n)
rec = [onset(load(f'opengameart/gunshot-{i}.mp3')) for i in (1, 2, 3, 4)]
def shot(name, crack, tone, width, thump, low, body, take, pitch, tail, dark, drive, length=1.1, quiet=False):
    for v in range(2 if quiet else 3):
        t = T(length); j = lambda a: a * R.uniform(.94, 1.06); w = np.zeros_like(t); n = int(.0011 * SR); w[:n] = np.linspace(1, -1, n)                    # the sharp front of the sound
        a = band(noise(length), 2300, 15000) * np.exp(-t / .0045) * crack + band(w, 700) * crack * 3
        b = band(noise(length), tone * .45, tone * 2.6) * (np.exp(-t / j(width)) + .25 * np.exp(-t / (width * 3))) * body
        c = np.sin(2 * np.pi * np.cumsum(low + (thump * 2.6 - low) * np.exp(-t / .016)) / SR) * np.exp(-t / (.05 + .03 * (low < 60))) * 1.5
        r = fit(tune(norm(rec[take]), j(pitch)), length) * np.exp(-t / .11) * (0 if quiet else .8)
        dry = a + b + c + r; dry = np.tanh(dry * drive) / np.tanh(drive); wet = conv(dry[:int(.12 * SR)], room(length, tail, dark))[:len(t)]; wet = norm(wet, .34 if not quiet else .13)
        save(name, fit(norm(np.tanh((dry * np.exp(-t / .22) + wet) * 1.25)), length, .25), '112k')
shot('shot-pistol', 1.0, 900, .017, 95, 70, 1.0, 2, 1.1, .75, 4200, 2.2)
shot('shot-revolver', 1.2, 560, .032, 80, 48, 1.3, 0, .86, 1.2, 3400, 3.2, 1.5)
shot('shot-smg', .8, 1150, .012, 105, 82, .85, 2, 1.3, .55, 4800, 1.9, .8)
shot('shot-carbine', 1.5, 760, .021, 90, 62, 1.0, 3, 1.05, .95, 5200, 2.8, 1.2)
shot('shot-shotgun', .8, 380, .046, 70, 42, 1.5, 0, .72, 1.25, 2600, 3.4, 1.5)
shot('shot-rifle', 1.7, 520, .034, 78, 44, 1.2, 3, .78, 1.6, 4200, 3.6, 1.9)
for n, tone, wd, L in (('pistol', 620, .02, .5), ('smg', 760, .016, .45), ('carbine', 520, .024, .6), ('rifle', 380, .034, .8)): shot('quiet-' + n, .16, tone, wd, 110, 84, .75, 2, 1, .4, 1500, 1.3, L, True)
def mech(name, parts, length, gain=.8):   # parts: (file, start s, tune, gain, delay s, lowpass)
    x = np.zeros(int(SR * length))
    for f, st, k, g, d, hi in parts:
        y = tune(cache.setdefault(f, onset(load(f), .06))[int(st * SR):], k); y = band(norm(y), 90, hi) * g; i = int(d * SR); m = min(len(y), len(x) - i); x[i:i + m] += y[:m]
    save(name, fit(norm(x, gain), length, min(.06, length / 3)))
cache = {}; oga, imp, rpg = 'opengameart/', 'impact-sounds/', 'rpg-audio/'
L1, L2, L3, L4 = (oga + f'reload-{i}.mp3' for i in (1, 2, 3, 4)); U = [oga + f'unlock-{i}.mp3' for i in (1, 2, 3, 4)]; CL, LA = rpg + 'metalClick.mp3', rpg + 'metalLatch.mp3'; M = lambda k, i: imp + f'impactMetal_{k}_00{i}.mp3'
# pistol: tight and light       smg: thin and rattly       carbine: solid       shotgun: big and hollow       rifle: slow, oiled steel
for n, k, hi in (('pistol', 1.15, 12000), ('smg', 1.4, 14000), ('carbine', .95, 9500)):
    mech(f'back-{n}', [(L3, 0, k, .9, 0, hi), (LA, 0, k * 1.1, .45, .012, hi)], .2); mech(f'fwd-{n}', [(LA, 0, k, 1, 0, hi), (M('medium', 1), 0, k * 1.25, .5, .008, hi)], .22)
    mech(f'magin-{n}', [(L4, 0, k * 1.05, .7, 0, hi), (M('heavy', 2), 0, k * 1.35, .8, .05, hi * .7)], .3); mech(f'magout-{n}', [(CL, 0, k * 1.2, .7, 0, hi), (rpg + 'dropLeather.mp3', 0, k, .35, .02, 5000), (L1, .1, k * 1.1, .4, .03, hi)], .28)
mech('back-shotgun', [(L1, 0, .78, 1, 0, 7000), (M('heavy', 0), 0, .9, .6, .03, 6000)], .26); mech('fwd-shotgun', [(L4, 0, .8, .9, 0, 7500), (M('heavy', 4), 0, .85, .9, .04, 6500)], .28); mech('shell-in', [(CL, 0, .95, .8, 0, 9000), (L3, 0, .85, .7, .05, 8000)], .22)
mech('lift-rifle', [(U[3], 0, 1.0, .8, 0, 8000)], .2); mech('back-rifle', [(U[1], 0, 1.05, .8, 0, 8000), (M('medium', 4), 0, .95, .5, .06, 7000)], .3); mech('fwd-rifle', [(U[0], 0, 1.1, .8, 0, 8500), (M('heavy', 2), 0, 1.05, .5, .07, 6500)], .32); mech('drop-rifle', [(LA, 0, .85, .9, 0, 8000)], .2); mech('magin-rifle', [(L4, 0, .82, .7, 0, 8000), (M('heavy', 2), 0, 1.05, .8, .05, 6000)], .32); mech('magout-rifle', [(CL, 0, .9, .8, 0, 9000), (L1, .1, .85, .4, .03, 8000)], .28)
mech('open-revolver', [(CL, 0, 1, .8, 0, 11000), (L3, 0, 1.25, .5, .05, 11000)], .24); mech('close-revolver', [(LA, 0, 1.05, 1, 0, 10000), (M('medium', 1), 0, 1.1, .5, .006, 9000)], .24); mech('cock-revolver', [(CL, 0, 1.3, .7, 0, 12000), (CL, 0, 1.05, .9, .055, 12000)], .22); mech('tick-revolver', [(CL, 0, 1.6, .7, 0, 13000)], .09); mech('load-revolver', [(rpg + 'handleCoins2.mp3', 0, 1.1, .6, 0, 9000), (M('medium', 3), 0, 1.3, .7, .05, 8000)], .3)
mech('dry', [(CL, 0, 1.45, 1, 0, 12000)], .1); mech('switch', [(CL, 0, 1.8, 1, 0, 13000)], .08); mech('snap-on', [(LA, 0, 1.3, .9, 0, 11000), (CL, 0, 1, .6, .05, 11000)], .2); mech('snap-off', [(CL, 0, .9, .9, 0, 10000)], .16); mech('knob', [('interface-sounds/click_002.mp3', 0, 1, 1, 0, 9000)], .05); mech('press', [('interface-sounds/click_004.mp3', 0, .9, 1, 0, 8000)], .05)
for i in (1, 2, 3): mech('grab', [(rpg + f'cloth{i}.mp3', 0, 1.1, .8, 0, 5000), (M('light', i), 0, 1.2, .25, .01, 6000)], .22, .5)
for i in (1, 2): mech('holster', [(rpg + f'beltHandle{i}.mp3', 0, 1, .9, 0, 6000)], .3, .6); mech('pouch', [(rpg + ('clothBelt.mp3', 'clothBelt2.mp3')[i - 1], 0, 1.25, .8, 0, 6000)], .3, .5)
for i in (1, 2, 3): mech('case-brass', [(f'freesound/casing-{i}.mp3', 0, 1, 1, 0, 15000)], .55, .6)
for i in (0, 2, 4): mech('case-shell', [(imp + f'impactSoft_medium_00{i}.mp3', 0, 1.6, .8, 0, 6000), (imp + f'impactPlate_light_00{i}.mp3', 0, 1.9, .3, .01, 7000)], .25, .5)
for i in (0, 1, 2, 3): mech('hit-steel', [(imp + f'impactBell_heavy_00{i}.mp3', 0, 1.35, .8, 0, 12000), (M('heavy', i), 0, 1.1, 1, 0, 11000)], .9 if i < 2 else .7, .85)
for i in (0, 1, 2): mech('hit-paper', [(imp + f'impactSoft_medium_00{i}.mp3', 0, 1.5, .9, 0, 5000), (imp + f'impactWood_light_00{i}.mp3', 0, 1.3, .5, 0, 6000)], .2, .6); mech('hit-wall', [(imp + f'impactMining_00{(0, 1, 3)[i]}.mp3', 0, 1.2, 1, 0, 8000)], .4, .7); mech('hit-can', [(imp + f'impactTin_medium_00{(0, 2, 3)[i]}.mp3', 0, 1.1, 1, 0, 12000)], .3, .8); mech('hit-wood', [(imp + f'impactWood_heavy_00{(1, 2, 4)[i]}.mp3', 0, 1, 1, 0, 8000)], .3, .8); mech('drop', [(M('medium', i), 0, .85, .8, 0, 7000), (imp + f'impactPlate_light_00{i}.mp3', 0, 1, .4, .01, 6000)], .35, .7); mech('step', [(imp + f'footstep_concrete_00{i}.mp3', 0, 1, 1, 0, 6000)], .18, .5)
json.dump(LIST, open(os.path.join(HERE, 'list.json'), 'w')); print(len(LIST), 'sounds', sum(len(v) for v in LIST.values()), 'files')
