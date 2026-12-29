"""Builds every sound the range uses: python3 tools/bake-sounds.py <folder with the CC0 recordings>
Shots are layered: real recordings at two pitches, the pressure of the blast, burning powder, a low thump and the action. They are dry: the range adds no echo of its own. Mechanical sounds are trimmed recordings, retuned per weapon."""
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
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None      # a few names: only those are written, the rest stays as it is
def save(name, x, q='96k'):
    if ONLY and name not in ONLY: return
    LIST.setdefault(name, []); f = f'{name}-{len(LIST[name]) + 1}.mp3'; LIST[name].append(f)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', q, '-map_metadata', '-1', os.path.join(HERE, f)], input=x.astype(np.float32).tobytes(), check=True)
def conv(a, b): n = len(a) + len(b); return np.fft.irfft(np.fft.rfft(a, n) * np.fft.rfft(b, n), n)
def cut(f, at, s=.42): x = load(f)[int(at * SR):]; x = onset(x[:int((s + .1) * SR)], .2); return norm(fit(x, min(s, len(x) / SR), .08))
rec = [cut(f'opengameart/gunshot-{i}.mp3', a) for i, a in ((1, 0), (2, 0), (2, .6), (3, 0), (3, .62), (4, 0), (4, .38), (4, .74))]                       # eight real shots
crunch = [norm(onset(load(f'sci-fi-sounds/explosionCrunch_00{i}.mp3'), .1)) for i in range(5)]; boom = [norm(onset(load(f'sci-fi-sounds/lowFrequency_explosion_00{i}.mp3'), .1)) for i in (0, 1)]
def blast(s, ms, neg=.45):      # pressure from a muzzle: straight up, falls through zero, sucks back
    t = T(s); d = ms / 1000; return (1 - t / d) * np.exp(-neg * 2.2 * t / d)
def push(x, d): return np.tanh(x * d) / np.tanh(d)
def loud(x, want, ms=90):       # same loudness for the first moment of every take, peaks rounded off instead of cut
    n = int(ms / 1000 * SR)
    for _ in range(6): x = push(x * (want / max(1e-9, np.sqrt((x[:n] ** 2).mean()))), 1.15)
    return x / max(1, np.abs(x).max() / .97)
EDGE = (30, 80, 250, 1000, 4000, 17000)
def balance(x, want, first=.12):          # match how real shots spread over deep, low, middle, high and top; small speakers play only the middle and up
    n = len(x) * 2; f = np.fft.rfftfreq(n, 1 / SR); k = int(first * SR)
    for _ in range(4):
        F = np.abs(np.fft.rfft(x[:k] * np.linspace(1, .3, k), n)) ** 2; e = np.array([F[(f >= a) & (f < b)].sum() for a, b in zip(EDGE, EDGE[1:])]); g = np.clip(np.sqrt(np.array(want) / (e / e.sum() + 1e-9)), .12, 5)
        c = [np.log(np.sqrt(a * b)) for a, b in zip(EDGE, EDGE[1:])]; x = np.fft.irfft(np.fft.rfft(x, n) * np.exp(np.interp(np.log(np.maximum(f, 1)), c, np.log(g))), n)[:len(x)]
    return x
def shot(name, ms, crack, takes, pitch, weight, meat, low, sub, bright, tail, dark, clack, want, mix, length=.75, takes_n=3):
    """ms: how long the pressure lasts (bigger gun, longer)   crack: the bullet's snap   weight: the same shots an octave down   meat: burning powder   low, sub: the thump   clack: the action, (delay s, tune, gain)"""
    for v in range(takes_n):
        t = T(length); j = lambda a, by=.05: a * R.uniform(1 - by, 1 + by); at = lambda x, g, d=0: np.concatenate([np.zeros(int(d * SR)), x])[:len(t)] if len(x) + int(d * SR) >= len(t) else np.pad(np.concatenate([np.zeros(int(d * SR)), x]), (0, len(t) - len(x) - int(d * SR)))
        a = blast(length, j(ms)) * 1.5; snap = np.zeros_like(t); n = int(.0004 * SR); snap[:n] = np.linspace(1, -1, n); snap += band(noise(length), 2600, 16000) * np.exp(-t / .0032) * .55
        real = at(tune(rec[takes[v % len(takes)]], j(pitch)), 1); real2 = at(tune(rec[takes[(v + 1) % len(takes)]], j(pitch * 1.32)), 1); deep = at(tune(rec[takes[(v + 2) % len(takes)]], j(pitch * .55)), 1)
        body = push(real * 1.0 + real2 * .55, 2.6) * np.exp(-t / .16); deep = push(band(deep, 0, 1800), 2) * np.exp(-t / .2) * weight
        m = at(tune(crunch[(v + takes[0]) % 5], j(1.5 if meat < .6 else 1.1)), 1); m = push(band(m, 120, 7000), 2) * np.exp(-t / .13) * meat
        f = low + low * 2.4 * np.exp(-t / .012); th = push(np.sin(2 * np.pi * np.cumsum(f) / SR) * 1.6, 1.6) * np.exp(-t / (.045 + sub * .05)) * sub                                     # rounded off, so small speakers still hear it
        air = band(noise(length), 500, bright) * (np.exp(-t / .02) * .5 + np.exp(-t / .09) * .16)
        x = a + snap * crack + body * 1.15 + deep + m + th * 1.2 + air; x = band(push(x, 1.5), 32, 17500)
        d, k, g = clack; act = np.zeros_like(t)
        if g:
            for f_, dd, kk, gg in ((L3, 0, k, 1), (LA, d, k * 1.15, .9)): y = norm(tune(cache.setdefault(f_, onset(load(f_), .06)), kk)); i = int((.02 + dd) * SR); y = y[:len(t) - i]; act[i:i + len(y)] += band(y, 700, 14000) * g * gg
        dry = loud(balance(x, mix), want); rum = band(fit(tune(boom[v % 2], j(1.0 if sub > .9 else 1.5)), length, .2), 45, 520) * np.exp(-t / (.1 + .14 * sub)) * .3 * min(1.2, sub); save(name, fit(norm(push(dry + act * .3 + rum, 1.05), .97), length, .25), '144k')
cache = {}; L3, LA = 'opengameart/reload-3.mp3', 'rpg-audio/metalLatch.mp3'
#     name            ms  crack takes      pitch weight meat low sub bright tail dark clack               loud
shot('shot-pistol',   1.1, .8, (3, 4, 1),  1.12, .55,  .35, 74, .75, 9000, 1.3, 4200, (.045, 1.25, 1.0), .25, (.06, .2, .34, .32, .08))
shot('shot-revolver', 2.2, 1.0, (0, 5, 6),  .82, .95,  .75, 52, 1.1, 7000, 2.1, 3400, (0, 1, 0),         .31, (.15, .25, .33, .22, .05), .95)
shot('shot-smg',       .8, .7, (4, 2, 7),  1.34, .4,   .25, 88, .6, 10500, 1.0, 4800, (.03, 1.5, 1.3),   .23, (.04, .18, .36, .33, .09), .5, 4)
shot('shot-carbine',  1.4, 1.5, (5, 1, 6),  1.0, .7,   .5,  64, .9,  9500, 1.7, 5000, (.038, 1.05, 1.1), .29, (.08, .2, .32, .31, .09), .75, 4)
shot('shot-shotgun',  3.2, .5, (0, 6, 7),   .66, 1.25, 1.1, 44, 1.35, 5600, 2.2, 2800, (0, 1, 0),        .34, (.2, .3, .32, .15, .03), 1.0)
shot('shot-rifle',    2.6, 1.8, (6, 0, 5),  .76, 1.1,  .8,  46, 1.25, 8200, 2.7, 3900, (0, 1, 0),        .33, (.16, .24, .3, .24, .06), 1.1)
for name, tone, wd, L, k in (('pistol', 1500, .022, .5, 1.25), ('smg', 1900, .017, .42, 1.5), ('carbine', 1250, .028, .6, 1.05), ('rifle', 950, .042, .8, .9)):         # with a suppressor: a cough of gas, a thud, and the action itself
    for v in range(3):
        t = T(L); r = tune(rec[(3, 4, 5)[v]], k * .8); r = np.pad(r, (0, max(0, len(t) - len(r))))[:len(t)]; x = band(noise(L), tone * .4, tone * 2.4) * (np.exp(-t / (wd * R.uniform(.92, 1.08))) + .16 * np.exp(-t / (wd * 4.5))) * .55 + band(r, 60, 1500) * np.exp(-t / .05) * 1.0 + np.sin(2 * np.pi * np.cumsum(82 + 150 * np.exp(-t / .01)) / SR) * np.exp(-t / .035) * .6
        for f_, d, kk, g in ((L3, .018, k, .5), (LA, .055, k * 1.1, .42)): y = norm(tune(cache.setdefault(f_, onset(load(f_), .06)), kk)); i = int(d * SR); y = y[:len(t) - i]; x[i:i + len(y)] += band(y, 500, 12000) * g * (0 if name == 'rifle' else 1)
        save('quiet-' + name, fit(loud(balance(x, (.03, .3, .35, .25, .07)), .16), L, .15), '128k')
def mech(name, parts, length, gain=.8, thud=0):   # parts: (file, start s, tune, gain, delay s, lowpass)
    x = np.zeros(int(SR * length))
    for f, st, k, g, d, hi in parts:
        y = tune(cache.setdefault(f, onset(load(f), .06))[int(st * SR):], k); y = band(norm(y), 90, hi) * g; i = int(d * SR); m = min(len(y), len(x) - i); x[i:i + m] += y[:m]
    if thud: t = T(length); at = max(p[4] for p in parts); u = np.maximum(0, t - at); x += np.sin(2 * np.pi * thud * u * (1 + .5 * np.exp(-u / .008))) * np.exp(-u / .018) * (t >= at) * .75       # metal with weight behind it
    save(name, fit(norm(push(x, 1.6), gain), length, min(.06, length / 3)), '128k')
oga, imp, rpg = 'opengameart/', 'impact-sounds/', 'rpg-audio/'
L1, L2, L3, L4 = (oga + f'reload-{i}.mp3' for i in (1, 2, 3, 4)); U = [oga + f'unlock-{i}.mp3' for i in (1, 2, 3, 4)]; CL, LA = rpg + 'metalClick.mp3', rpg + 'metalLatch.mp3'; M = lambda k, i: imp + f'impactMetal_{k}_00{i}.mp3'
# pistol: tight and light       smg: thin and rattly       carbine: solid       shotgun: big and hollow       rifle: slow, oiled steel
for n, k, hi in (('pistol', 1.15, 12000), ('smg', 1.4, 14000), ('carbine', .95, 9500)):
    mech(f'back-{n}', [(L3, 0, k, .9, 0, hi), (LA, 0, k * 1.1, .45, .012, hi)], .2, thud=190); mech(f'fwd-{n}', [(LA, 0, k, 1, 0, hi), (M('medium', 1), 0, k * 1.25, .5, .008, hi)], .22, thud=150)
    mech(f'magin-{n}', [(L4, 0, k * 1.05, .7, 0, hi), (M('heavy', 2), 0, k * 1.35, .8, .05, hi * .7)], .3, thud=130); mech(f'magout-{n}', [(CL, 0, k * 1.2, .7, 0, hi), (rpg + 'dropLeather.mp3', 0, k, .35, .02, 5000), (L1, .1, k * 1.1, .4, .03, hi)], .28)
mech('back-shotgun', [(L1, 0, .78, 1, 0, 7000), (M('heavy', 0), 0, .9, .6, .03, 6000)], .26, thud=120); mech('fwd-shotgun', [(L4, 0, .8, .9, 0, 7500), (M('heavy', 4), 0, .85, .9, .04, 6500)], .28, thud=105); mech('shell-in', [(CL, 0, .95, .8, 0, 9000), (L3, 0, .85, .7, .05, 8000)], .22, thud=170)
mech('lift-rifle', [(U[3], 0, 1.0, .8, 0, 8000)], .2); mech('back-rifle', [(U[1], 0, 1.05, .8, 0, 8000), (M('medium', 4), 0, .95, .5, .06, 7000)], .3, thud=140); mech('fwd-rifle', [(U[0], 0, 1.1, .8, 0, 8500), (M('heavy', 2), 0, 1.05, .5, .07, 6500)], .32, thud=120); mech('drop-rifle', [(LA, 0, .85, .9, 0, 8000)], .2); mech('magin-rifle', [(L4, 0, .82, .7, 0, 8000), (M('heavy', 2), 0, 1.05, .8, .05, 6000)], .32, thud=110); mech('magout-rifle', [(CL, 0, .9, .8, 0, 9000), (L1, .1, .85, .4, .03, 8000)], .28)
mech('open-revolver', [(CL, 0, 1, .8, 0, 11000), (L3, 0, 1.25, .5, .05, 11000)], .24); mech('close-revolver', [(LA, 0, 1.05, 1, 0, 10000), (M('medium', 1), 0, 1.1, .5, .006, 9000)], .24, thud=160); mech('cock-revolver', [(CL, 0, 1.3, .7, 0, 12000), (CL, 0, 1.05, .9, .055, 12000)], .22); mech('tick-revolver', [(CL, 0, 1.6, .7, 0, 13000)], .09); mech('load-revolver', [(rpg + 'handleCoins2.mp3', 0, 1.1, .6, 0, 9000), (M('medium', 3), 0, 1.3, .7, .05, 8000)], .3)
mech('lock', [(L3, 0, 1.3, .8, 0, 13000), (LA, 0, 1.5, .8, .008, 13000)], .16, .8, thud=210)
mech('dry', [(CL, 0, 1.45, 1, 0, 12000)], .1); mech('switch', [(CL, 0, 1.8, 1, 0, 13000)], .08); mech('snap-on', [(LA, 0, 1.3, .9, 0, 11000), (CL, 0, 1, .6, .05, 11000)], .2); mech('snap-off', [(CL, 0, .9, .9, 0, 10000)], .16); mech('knob', [('interface-sounds/click_002.mp3', 0, 1, 1, 0, 9000)], .05); mech('press', [('interface-sounds/click_004.mp3', 0, .9, 1, 0, 8000)], .05)
for i in (1, 2, 3): mech('grab', [(rpg + f'cloth{i}.mp3', 0, 1.1, .8, 0, 5000), (M('light', i), 0, 1.2, .25, .01, 6000)], .22, .5)
for i in (1, 2): mech('holster', [(rpg + f'beltHandle{i}.mp3', 0, 1, .9, 0, 6000)], .3, .6); mech('pouch', [(rpg + ('clothBelt.mp3', 'clothBelt2.mp3')[i - 1], 0, 1.25, .8, 0, 6000)], .3, .5)
for i in (1, 2, 3): mech('case-brass', [(f'freesound/casing-{i}.mp3', 0, 1, 1, 0, 15000)], .55, .6)
for i in (0, 2, 4): mech('case-shell', [(imp + f'impactSoft_medium_00{i}.mp3', 0, 1.6, .8, 0, 6000), (imp + f'impactPlate_light_00{i}.mp3', 0, 1.9, .3, .01, 7000)], .25, .5)
for i in (0, 1, 2, 3): mech('hit-steel', [(imp + f'impactBell_heavy_00{i}.mp3', 0, 1.35, .8, 0, 12000), (M('heavy', i), 0, 1.1, 1, 0, 11000)], .9 if i < 2 else .7, .85)
for i in (0, 1, 2): mech('hit-paper', [(imp + f'impactSoft_medium_00{i}.mp3', 0, 1.5, .9, 0, 5000), (imp + f'impactWood_light_00{i}.mp3', 0, 1.3, .5, 0, 6000)], .2, .6); mech('hit-wall', [(imp + f'impactMining_00{(0, 1, 3)[i]}.mp3', 0, 1.2, 1, 0, 8000)], .4, .7); mech('hit-can', [(imp + f'impactTin_medium_00{(0, 2, 3)[i]}.mp3', 0, 1.1, 1, 0, 12000)], .3, .8); mech('hit-wood', [(imp + f'impactWood_heavy_00{(1, 2, 4)[i]}.mp3', 0, 1, 1, 0, 8000)], .3, .8); mech('drop', [(M('medium', i), 0, .85, .8, 0, 7000), (imp + f'impactPlate_light_00{i}.mp3', 0, 1, .4, .01, 6000)], .35, .7); mech('step', [(imp + f'footstep_concrete_00{i}.mp3', 0, 1, 1, 0, 6000)], .18, .5)
# people: feet, bodies meeting the floor, and bullets meeting bodies
P = lambda k, i: imp + f'impactPunch_{k}_00{i % 5}.mp3'; SO = lambda k, i: imp + f'impactSoft_{k}_00{i % 5}.mp3'
for i in range(5): mech('step', [(imp + f'footstep_concrete_00{i}.mp3', 0, .94, 1, 0, 6500), (rpg + f'cloth{i % 4 + 1}.mp3', 0, 1.3, .12, .02, 5000)], .24, .7)
for i in range(4): mech('fall-big', [(SO('heavy', i), 0, .8, 1, 0, 2600), (P('heavy', i), 0, .7, .5, .004, 2200), (rpg + f'cloth{i % 4 + 1}.mp3', 0, .95, .35, .02, 5000)], .42, .9, thud=62)
for i in range(4): mech('fall-small', [(SO('medium', i), 0, .95, 1, 0, 3500), (rpg + f'cloth{(i + 2) % 4 + 1}.mp3', 0, 1.15, .3, .01, 5000)], .24, .7)
for i in range(4): mech('hit-body', [(P('medium', i), 0, .92, 1, 0, 4200), (SO('medium', i), 0, 1.15, .6, .003, 3200), (rpg + f'cloth{i % 4 + 1}.mp3', 0, 1.6, .22, 0, 7000)], .24, .9, thud=115)
for i in range(4): mech('hit-body-big', [(P('heavy', i), 0, .82, 1, 0, 3600), (SO('heavy', i), 0, 1.0, .7, .003, 2600), (rpg + f'cloth{(i + 1) % 4 + 1}.mp3', 0, 1.4, .22, 0, 7000)], .32, .95, thud=82)
for i in range(3): mech('hit-head', [(P('medium', i + 1), 0, 1.2, .9, 0, 5200), (imp + f'impactWood_light_00{i}.mp3', 0, .85, .45, 0, 4200)], .2, .9, thud=150)
# hands: a fist on a body, a fist on a face, an open hand, a push, a handful of cloth, an arm through the air. The swing and the slap are made from noise
for i in range(5): mech('punch-body', [(P('heavy', i), 0, 1.02, 1, 0, 3000), (SO('heavy', (i + 2) % 5), 0, 1.25, .7, .002, 2400), (rpg + f'cloth{i % 4 + 1}.mp3', 0, 1.5, .3, 0, 7000)], .26, .95, thud=98)
for i in range(5): mech('punch-head', [(P('medium', i), 0, 1.12, 1, 0, 6500), (P('heavy', (i + 1) % 5), 0, 1.3, .6, .001, 3600), (SO('medium', i), 0, 1.35, .35, .002, 4200)], .2, .95, thud=138)
# a real punch landing: knuckles on skin first, then the meat behind it, then the weight of the whole body going through
def smack(name, i, skin, meat, low, bone=None):
    s = .34; t = T(s); y = np.zeros(len(t)); lay = lambda f, k, g, lo, hi, at=0.: np.concatenate([np.zeros(int(at * SR)), fit(band(norm(tune(onset(load(f)), k)), lo, hi), s, .08) * g])[:len(t)]
    n = noise(s); y += band(n, 1200, 6500) * np.exp(-t / .0035) * skin * .35 + band(n, 450, 2200) * np.exp(-t / .011) * skin * .4
    y += lay(P('heavy', i), 1.0 + .03 * i, meat, 60, 3400) + lay(P('medium', (i + 2) % 5), .82, meat * .8, 90, 4200, .002) + lay(P('heavy', (i + 3) % 5), .72, meat * .55, 50, 1400, .007)
    if bone: y += lay(imp + f'impactWood_light_00{i % 4}.mp3', .7, bone, 200, 2600, .001)
    f = low * (.55 + .75 * np.exp(-t / .028)); y += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .06) * np.minimum(1, t / .002) * .95
    x = loud(norm(y), .3, 70); save(name, fit(x, s, .1), '128k')
for i in range(5): smack('smack-body', i, .55, 1., 78); smack('smack-head', i, 1., .85, 105, .3)
for i in range(4):
    t = T(.16); n = noise(.16); a = band(n, 900, 7500) * np.exp(-t / .006) + band(n, 500, 2600) * np.exp(-t / .02) * .5 + band(noise(.16), 180, 900) * np.exp(-t / .016) * .7; a *= np.minimum(1, t / .0006); save('slap', fit(norm(push(norm(tune(a, .92 + .07 * i)), 1.8), .85), .15, .05), '128k')
for i in range(4): mech('shove', [(SO('medium', i), 0, .85, 1, 0, 2200), (rpg + f'cloth{i % 4 + 1}.mp3', 0, 1.2, .75, .005, 6000)], .3, .8)
for i in range(4): mech('handful', [(rpg + f'cloth{i % 4 + 1}.mp3', 0, 1.35, 1, 0, 6500), (SO('medium', i), 0, 1.5, .22, 0, 2000)], .26, .7)
for i in range(4):
    L = .3 + .03 * i; t = T(L); u = t / L; env = np.sin(np.pi * u ** .8) ** 3; n = noise(L); lo, mid = band(n, 180, 620), band(n, 420, 1500); save('swing', fit(norm(lo * env + mid * np.sin(np.pi * u ** .8) ** 7 * .8, .6), L, .08), '96k')
# things to hit with. Wood rings short and hollow, steel rings long and bright; on a body the ring is choked by what it lands in
def blow(name, i, body, ring, meat, low, dur=.4, keep=.05, want=.3):
    """body: [(file, tune, gain, lo, hi)] of the thing itself   keep: how long it rings   meat, low: what it lands in"""
    t = T(dur); y = np.zeros(len(t)); lay = lambda f, k, g, lo, hi, at=0.: np.concatenate([np.zeros(int(at * SR)), fit(band(norm(tune(onset(load(f)), k)), lo, hi), dur, .08) * g])[:len(t)]
    for f, k, g, lo, hi in body: y += lay(f, k * R.uniform(.97, 1.03), g, lo, hi) * np.exp(-t / keep)
    for hz, g, d in ring: y += np.sin(2 * np.pi * hz * R.uniform(.98, 1.02) * t + R.uniform(0, 6)) * np.exp(-t / d) * g * np.minimum(1, t / .0008)
    if meat: y += lay(P('heavy', i), .86, meat, 50, 2800, .001) + lay(SO('heavy', (i + 1) % 5), .8, meat * .8, 40, 2000, .003)
    if low: f = low * (.55 + .8 * np.exp(-t / .03)); y += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .07) * np.minimum(1, t / .002)
    n = noise(dur); y += band(n, 1500, 9000) * np.exp(-t / .0028) * .3; save(name, fit(loud(norm(y), want, 70), dur, .12), '128k')
W_ = lambda k, i: imp + f'impactWood_{k}_00{i}.mp3'
for i in range(4):
    blow('bat-hit', i, [(W_('heavy', i), 1.12, 1, 60, 9000), (W_('medium', i), 1.35, .8, 200, 11000)], [(412, .3, .05), (1130, .22, .028), (2150, .1, .014)], 0, 0, .38, .11, .28)
    blow('bat-body', i, [(W_('heavy', i), .92, .55, 60, 3200)], [(330, .16, .03)], 1.1, 74, .42, .06, .33)
    blow('bat-head', i, [(W_('heavy', (i + 1) % 5), 1.05, 1, 80, 7000), (W_('medium', i), 1.15, .7, 200, 9000)], [(395, .35, .04), (980, .28, .022)], .55, 96, .4, .055, .33)
    blow('bar-hit', i, [(M('heavy', i), 1.05, .8, 80, 13000), (M('medium', i), 1.3, .7, 200, 14000)], [(1240, .34, .16), (2890, .26, .11), (4730, .16, .07), (6900, .08, .04)], 0, 0, .6, .16, .27)
    blow('bar-body', i, [(M('medium', i), .8, .3, 80, 3600)], [(1240, .1, .05), (2890, .06, .03)], 1.1, 70, .42, .05, .33)
    blow('bar-head', i, [(M('heavy', i), .95, .6, 100, 9000), (W_('light', i), .8, .5, 200, 3500)], [(1240, .24, .08), (2890, .15, .05)], .65, 98, .45, .06, .33)
    blow('knife-hit', i, [(M('light', i), 1.5, 1, 500, 15000)], [(3150, .3, .09), (5420, .22, .06)], 0, 0, .35, .09, .16)
    blow('whip', i, [(M('light', i), .95, .8, 200, 8000), (M('medium', i), 1.2, .4, 200, 6000)], [], .5, 105, .3, .035, .28)
def wet(L, d, lo, hi): t = T(L); g = np.maximum(0, band(noise(L), 14, 70)); return band(noise(L), lo, hi) * (g / g.max()) ** 1.4 * np.exp(-t / d) * np.minimum(1, t / .003)
for i in range(4):
    L = .3; t = T(L); y = fit(band(norm(tune(onset(load(rpg + ('knifeSlice.mp3', 'knifeSlice2.mp3')[i % 2])), 1.15 + .1 * i)), 700, 11000), L, .08) * .7 + fit(band(norm(onset(load(rpg + f'cloth{i + 1}.mp3'))), 900, 9000), L, .08) * np.exp(-t / .05) * .55 + norm(wet(L, .05, 500, 3800)) * .5; save('cut', fit(loud(norm(y), .2, 80), L, .08), '128k')
    y = np.zeros(int(SR * .34)); t = T(.34); lay = lambda x, g, at=0.: np.concatenate([np.zeros(int(at * SR)), fit(x, .34, .08)])[:len(y)] * g
    y += lay(band(norm(tune(onset(load(P('medium', i))), 1.05)), 60, 2600), 1) + lay(norm(wet(.3, .055, 300, 3000)), .75, .004) + lay(band(norm(tune(onset(load(rpg + 'chop.mp3')), 1.1 + .06 * i)), 120, 4200), .55) + lay(band(norm(tune(onset(load(rpg + f'cloth{i + 1}.mp3')), 1.4)), 1200, 9000), .3); save('stab', fit(loud(norm(y), .27, 80), .34, .1), '128k')
    y = np.zeros(int(SR * .32)); t = T(.32); y += norm(wet(.32, .11, 420, 3400)) * .9 * np.sin(np.pi * np.minimum(1, t / .2) ** .6) + band(noise(.32), 2600, 9000) * np.exp(-((t - .1) / .04) ** 2) * .1; save('pull', fit(norm(y, .6), .3, .1), '128k')
for i in range(3):
    mech('draw', [(rpg + f'drawKnife{i + 1}.mp3', 0, 1.2, 1, 0, 13000)], .5, .6); mech('flip', [(rpg + f'cloth{i + 1}.mp3', 0, 1.7, .9, 0, 7000), (M('light', i), 0, 1.6, .2, .05, 9000)], .16, .4)
    mech('stick', [(W_('heavy', i), 0, 1.25, 1, 0, 6500), (rpg + 'chop.mp3', 0, 1.2, .7, 0, 7000)], .3, .85); t = T(.3)
for nm, L, lo, hi, d in (('bat', .36, 130, 700, 0), ('bar', .32, 160, 950, .12), ('knife', .2, 900, 5200, .3)):
    for i in range(3):
        l = L * (1 + .08 * i); t = T(l); u = t / l; env = np.sin(np.pi * u ** .85) ** 3; n = noise(l); f = 1 + .5 * np.sin(np.pi * u); y = band(n, lo, hi * .6) * env + band(n, hi * .5, hi * 1.7) * np.sin(np.pi * u ** .85) ** 8 * (.55 + d); save('whoosh-' + nm, fit(norm(y, .7), l, .08), '96k')
# things to throw
G_ = lambda k, i: imp + f'impactGlass_{k}_00{i}.mp3'
def put(y, x, g=1., at=0.): i = int(at * SR); n = min(len(y) - i, len(x)); y[i:i + n] += x[:n] * g
def loopable(x, s, cross=.35): n, k = int(s * SR), int(cross * SR); y = x[:n].copy(); f = np.linspace(0, 1, k) ** .5; y[:k] = x[:k] * f + x[n:n + k] * f[::-1]; return y      # the end runs into the start
for i in range(3):
    L = 2.6; t = T(L); y = np.zeros(len(t)); put(y, blast(L, 9, .3), 1.6); put(y, push(tune(crunch[i], .62), 3), 1.1); put(y, push(tune(crunch[(i + 2) % 5], .42), 2.4), 1., .012); put(y, push(tune(boom[i % 2], .8), 2.2), .9, .004)
    f = 34 + 74 * np.exp(-t / .09); y += push(np.sin(2 * np.pi * np.cumsum(f) / SR) * 1.8, 1.8) * np.exp(-t / .34) * .95; y += band(noise(L), 60, 900) * np.exp(-t / .3) * .7 + band(noise(L), 900, 7000) * np.exp(-t / .07) * .55
    for k in range(26):      # what comes down again
        at = .22 + R.random() ** 1.6 * 1.7; put(y, fit(band(norm(tune(onset(load(imp + f'impactMining_00{k % 5}.mp3')), R.uniform(1.1, 2.3))), 300, 9000), .2, .05), R.uniform(.015, .075) * (1.4 - at / 2), at)
    y = push(y, 1.5) * np.exp(-np.maximum(0, t - 1.2) / .6); save('boom', fit(loud(norm(y), .42, 220), L, .5), '128k')
for i in range(2):
    mech('pin', [(M('light', i), 0, 2.1, .8, .03, 14000), (M('light', i + 2), 0, 2.7, .5, .075, 15000), (rpg + 'metalClick.mp3', 0, 1.5, .7, 0, 12000)], .22, .55)
    L = .5; t = T(L); y = sum(np.sin(2 * np.pi * hz * t + k) * np.exp(-t / d) * g for k, (hz, g, d) in enumerate([(2310, .5, .1), (3870, .34, .07), (6120, .2, .05)])) * (1 + .5 * np.sin(2 * np.pi * 47 * t) * np.exp(-t / .06)); put(y, fit(norm(onset(load(M('light', i)))), .2, .05), .9); save('lever', fit(norm(y, .5), L, .15), '96k')
for i in range(4):
    L = 1.05; y = np.zeros(int(L * SR)); put(y, norm(tune(onset(load(G_('heavy', i))), .95)), 1.); put(y, norm(tune(onset(load(G_('medium', (i + 1) % 5))), 1.15)), .8, .008); put(y, band(noise(.05), 2500, 14000) * np.exp(-T(.05) / .012), .9)
    for k in range(16): at = .05 + R.random() ** 1.5 * .8; put(y, fit(norm(tune(onset(load(G_('light', k % 5))), R.uniform(1.25, 2.3))), .22, .08), R.uniform(.07, .3) * (1.1 - at), at)
    save('glass', fit(loud(norm(y), .24, 60), L, .25), '128k')
    blow('bottle-hit', i, [(G_('light', i), .9, 1, 200, 9000), (G_('medium', i), .8, .5, 200, 6000)], [(1870, .2, .05), (3340, .1, .03)], 0, 0, .35, .08, .2); blow('bottle-body', i, [(G_('light', i), .75, .5, 150, 3500)], [], 1., 78, .4, .05, .3); blow('bottle-head', i, [(G_('medium', i), .85, .9, 200, 7000)], [(1870, .24, .04)], .6, 98, .4, .05, .32)
    B_ = imp + f'impactMining_00{i}.mp3'; blow('brick-hit', i, [(B_, .85, 1, 60, 7000), (imp + f'impactGeneric_light_00{i}.mp3', .8, .7, 80, 5000)], [(230, .2, .03)], 0, 0, .4, .09, .28); blow('brick-body', i, [(B_, .75, .4, 60, 2600)], [], 1.15, 68, .42, .05, .34); blow('brick-head', i, [(B_, .95, .9, 80, 5200), (W_('light', i), .8, .5, 200, 3500)], [], .7, 92, .42, .05, .34)
    L = .8; t = T(L); u = t / L; f = 60 + 40 * u; y = band(noise(L), 90, 700) * (np.minimum(1, t / .05) * np.exp(-t / .22)) + band(noise(L), 500, 3500) * np.minimum(1, t / .03) * np.exp(-t / .12) * .6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / .04) * np.exp(-t / .16) * .8; save('ignite', fit(norm(push(norm(y), 1.6), .85), L, .2), '112k')
n = int(5.6 * SR); camp = norm(band(load('opengameart/campfire-1.mp3'), 60, 12000)[SR:][:n]); save('fire', norm(loopable(camp + norm(band(noise(6), 70, 420))[:n] * .3, 5), .8), '112k')
h = noise(3); save('hiss', norm(loopable(band(h, 1300, 9000) + band(h, 300, 1100) * .5, 2.4), .5), '96k')
for i in range(3):      # a tyre: the bang of the air, a flutter of rubber, and what is left hissing out
    t = T(1.5); n = noise(1.5); bang = band(n, 70, 1500 - 180 * i) * np.exp(-t * 46) * 1.5 + np.sin(2 * np.pi * (92 - 7 * i) * t * (1 - .9 * t)) * np.exp(-t * 24) * .8; h = band(noise(1.5), 900, 7000 - 700 * i)
    air = h * np.exp(-t * (2.8 + .5 * i)) * np.clip(t * 60, 0, 1) * (1 + .5 * np.sin(2 * np.pi * (31 - 12 * t) * t)) * .2; save('tyre-pop', fit(norm(push(bang / np.abs(bang).max(), 2) + air / np.abs(air).max() * .34, .9), 1.5, .3))
for i in range(4):      # a flat one going round: a soft slap on the road
    t = T(.17); n = noise(.17); y = band(n, 60, 520 + 90 * i) * np.exp(-t * 42) + band(noise(.17), 900, 3200) * np.exp(-t * 75) * .18 + np.sin(2 * np.pi * (74 + 6 * i) * t) * np.exp(-t * 30) * .02; save('tyre-flap', fit(norm(y, .8), .17, .05))
mech('lighter-open', [(M('light', 1), 0, 2.4, .9, 0, 14000), (rpg + 'metalClick.mp3', 0, 1.9, .8, .008, 14000)], .2, .5); mech('lighter-close', [(M('light', 3), 0, 1.9, 1, 0, 12000), (rpg + 'metalLatch.mp3', 0, 1.8, .6, .004, 12000)], .18, .55)
for i in range(2): t = T(.26); y = band(noise(.26), 2500, 14000) * np.exp(-((t - .03) / .018) ** 2) + band(noise(.26), 300, 1800) * np.minimum(1, np.maximum(0, t - .05) / .03) * np.exp(-np.maximum(0, t - .08) / .06) * .8; save('lighter-strike', fit(norm(y, .55), .26, .08), '96k')
OUT = os.path.join(HERE, 'list.json')
if os.path.exists(OUT): LIST = {**json.load(open(OUT)), **LIST}
json.dump(LIST, open(os.path.join(HERE, 'list.json'), 'w')); print(len(LIST), 'sounds', sum(len(v) for v in LIST.values()), 'files')
