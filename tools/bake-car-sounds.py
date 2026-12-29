"""Builds the car's sounds: an engine fired cylinder by cylinder through a modelled exhaust, the starter and horn, doors, glass, tyres and wind.
Nothing is recorded. Everything is worked out on a circle (FFT), so every loop joins up with itself; each is written with some of itself
on both ends, so the little delay an mp3 adds does not matter. Run: python3 tools/bake-car-sounds.py   (needs numpy and ffmpeg; 'new' only makes the truck and the motorcycle)"""
import json, os, subprocess, sys, wave
import numpy as np
SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
R = np.random.default_rng(7)
PAD = 0.12
def eq(f, bands):
    g = np.ones_like(f)
    for c, w, db in bands: g *= 10 ** (db / 20 * np.exp(-0.5 * (np.log2(np.maximum(f, 1) / c) / w) ** 2))
    return g
def lp(f, c, n=2): return 1 / np.sqrt(1 + (f / c) ** (2 * n))
def hp(f, c, n=2): return 1 / np.sqrt(1 + (c / np.maximum(f, 0.1)) ** (2 * n))
def filt(x, fn):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * fn(f), len(x))
def norm(x, rms=0.17): x = x - x.mean(); return x * rms / (np.sqrt((x ** 2).mean()) + 1e-9)
ENGINE = dict(fire=[(120 * i, 0) for i in range(6)], rpm=[760, 2500, 5400], pipe=[1.25, 1.25], refl=0.5, damp=1900, lope=0.06, rasp=0.32, mech=0.16, whine=0.05, drive=1.9, bands=[(110, .7, 5), (330, .5, 5), (900, .6, 3), (2400, .7, -2)], top=6000, low=38, horn=[392, 494], hr=0.6, turbo=0.10)
# the pickup: an old V8 with two pipes, uneven between them, which is the burble. The motorcycle: a V-twin, two close beats and a gap
TRUCK = {**ENGINE, 'fire': [(0, 0), (90, 1), (180, 0), (270, 0), (360, 1), (450, 0), (540, 1), (630, 1)], 'rpm': [640, 2000, 4300], 'pipe': [2.1, 2.35], 'refl': 0.56, 'damp': 1200, 'lope': 0.12, 'rasp': 0.36, 'mech': 0.12, 'whine': 0.02, 'drive': 2.2, 'bands': [(95, .7, 6), (240, .6, 5), (700, .6, 2), (2600, .7, -4)], 'top': 4600, 'low': 34, 'turbo': 0}
TWIN = {**ENGINE, 'fire': [(0, 0), (315, 0)], 'rpm': [820, 2200, 4600], 'pipe': [0.95, 0.95], 'refl': 0.42, 'damp': 1500, 'lope': 0.16, 'rasp': 0.5, 'mech': 0.24, 'whine': 0, 'drive': 2.6, 'bands': [(120, .8, 6), (300, .6, 6), (820, .7, 3), (2300, .7, -2)], 'top': 5200, 'low': 40, 'turbo': 0}
BANDS = [(0, 100), (100, 300), (300, 1000), (1000, 3000), (3000, 20000)]
def balance(x, want, lim=20):
    # headset speakers have no real bass, so the growl has to sit in the middle: pull the five bands to these shares
    for _ in range(4):
        F = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); s = [F[(f >= a) & (f < b)].sum() / F.sum() + 1e-6 for a, b in BANDS]
        g = [np.clip(10 * np.log10(w / 100 / q), -lim, lim) * 0.8 for w, q in zip(want, s)]
        x = filt(x, lambda f: 10 ** (np.interp(np.log2(np.maximum(f, 20)), np.log2([55, 175, 550, 1750, 5500]), g) / 20))
    return x
def loop(E, rpm, k, secs):
    cyc = 120.0 / rpm; nc = max(6, round(secs / cyc)); n = int(round(nc * cyc * SR)); f = np.fft.rfftfreq(n, 1 / SR); dt = 1 / SR
    load = [0.25, 0.7, 1.0][k]; tr = np.zeros((2, n)); mech = np.zeros(n)
    # every cylinder is a little different, and at idle every fire is too
    cylg = 1 + R.normal(0, 0.09, len(E['fire'])); wob = E['lope'] * [1.0, 0.35, 0.15][k]; j = [0.012, 0.005, 0.0025][k]
    slow = np.fft.irfft(np.r_[0, R.normal(size=5) + 1j * R.normal(size=5), np.zeros(max(0, nc // 2 + 1 - 6))][:nc // 2 + 1], nc) if nc > 12 else np.zeros(nc); slow = slow / (np.abs(slow).max() + 1e-9)
    for c in range(nc):
        for i, (a, b) in enumerate(E['fire']):
            t = ((c + a / 720 + R.normal(0, j)) * cyc / dt) % n; g = cylg[i] * (1 + R.normal(0, wob) + slow[c] * wob * 0.8); q = int(t); fr = t - q
            tr[b, q % n] += g * (1 - fr); tr[b, (q + 1) % n] += g * fr
        for i in range(len(E['fire']) * 2):
            mech[int((c + i / (len(E['fire']) * 2) + R.normal(0, 0.002)) * cyc / dt) % n] += 0.5 + 0.5 * R.random()
    tm = np.arange(n) * dt; w = np.clip(0.055 * cyc, 0.00045, 0.0032)
    pul = (tm / w) * np.exp(1 - tm / w) - 0.32 * (tm / (w * 3.2)) * np.exp(1 - tm / (w * 3.2)); P = np.fft.rfft(pul)
    env = np.fft.rfft(np.exp(-tm / (w * 1.6))); out = np.zeros(n)
    for b in (0, 1):
        if not tr[b].any(): continue
        T = np.fft.rfft(tr[b]); D = 2 * E['pipe'][b] / 400.0; ref = -E['refl'] * lp(f, E['damp'], 1) * np.exp(-2j * np.pi * f * D); D2 = D * 0.37; ref2 = -0.35 * E['refl'] * lp(f, E['damp'] * 1.6, 1) * np.exp(-2j * np.pi * f * D2)
        H = 1 / (1 - ref - ref2); x = np.fft.irfft(T * P * H, n); x /= np.abs(x).max() + 1e-9
        e = np.maximum(0, np.fft.irfft(T * env, n)); e /= e.max() + 1e-9; nz = np.fft.irfft(np.fft.rfft(R.normal(size=n)) * hp(f, 500) * lp(f, 5200, 1) * H, n); nz /= nz.std() * 3
        x = x + E['rasp'] * load ** 0.6 * nz * e ** 1.3 * 0.9; out += x * (1.0 if b == 0 else 0.86)
    m = np.fft.irfft(np.fft.rfft(mech) * np.fft.rfft(np.exp(-tm / 0.0011) * np.sin(2 * np.pi * 3100 * tm) + 0.6 * np.exp(-tm / 0.002) * np.sin(2 * np.pi * 1750 * tm)), n); m /= np.abs(m).max() + 1e-9
    out = out / (np.abs(out).max() + 1e-9) + E['mech'] * m * [0.5, 0.3, 0.2][k]
    base = nc / (n * dt)                                  # turns of the cam a second: whole number of them in the loop
    for h, g in ((23, 1), (46, 0.4)): out += E['whine'] * load * 0.5 * g * np.sin(2 * np.pi * base * h * 2 * tm + 0.4 * np.sin(2 * np.pi * base * tm))
    if E.get('turbo') and k: 
        c = round(5200 * n * dt) / (n * dt); out += E['turbo'] * load * 0.2 * np.sin(2 * np.pi * c * tm) + E['turbo'] * filt(R.normal(size=n), lambda f: hp(f, 4200) * lp(f, 7500)) * load
    out = np.tanh(out / (np.abs(out).max() + 1e-9) * E['drive']) ; out = filt(out, lambda f: eq(f, E['bands']) * hp(f, E['low'], 2) * lp(f, E['top'] * [0.55, 0.8, 1.0][k], 2))
    out = balance(out, [w * (1 - q) + v * q for w, v, q in zip(E.get('lo', [24, 46, 22, 7, 1]), E.get('hi', [5, 34, 42, 16, 3]), [[0, .55, 1][k]] * 5)]); return norm(np.tanh(out / (np.abs(out).max() + 1e-9) * 1.6))
def fade(x, a=0.003, b=0.03):
    x = x.copy(); na, nb = int(a * SR), int(b * SR); x[:na] *= np.linspace(0, 1, na); x[-nb:] *= np.linspace(1, 0, nb) ** 2; return x
def horn(E):
    n = int(0.75 * SR); t = np.arange(n) / SR; x = np.zeros(n); g = np.minimum(1, t / 0.018) * np.minimum(1, (0.75 - t) / 0.07)
    for f0 in E['horn']:
        fr = f0 * (1 - 0.03 * np.exp(-t / 0.03)); ph = 2 * np.pi * np.cumsum(fr) / SR
        for h in range(1, 22): x += np.sin(h * ph + h * h * 0.31) / h ** E['hr']
        f0 *= 1.0
    x = np.tanh(x / np.abs(x).max() * 2.2); return norm(filt(x * g, lambda f: hp(f, 220) * lp(f, 5200) * eq(f, [(900, .5, 5), (2100, .5, 7)])), 0.2)
def starter(E, sup):
    n = int(0.62 * SR); t = np.arange(n) / SR; x = np.zeros(n); beat = 11.5 if sup else 9
    f = 300 + 40 * np.sin(2 * np.pi * beat * t) + 90 * np.minimum(1, t / 0.1); ph = 2 * np.pi * np.cumsum(f) / SR
    for h, g in ((1, .5), (2, .6), (3.01, .5), (5.02, .35), (7.9, .2)): x += g * np.sin(h * ph + 0.3 * np.sin(2 * np.pi * beat * t))
    am = 0.55 + 0.45 * np.maximum(0, np.sin(2 * np.pi * beat * t)) ** 0.7; x = x * am + 0.5 * R.normal(size=n) * am; x = filt(x, lambda f: hp(f, 160) * lp(f, 4200) * eq(f, [(1300, .7, 5)]))
    c = int(0.012 * SR); x[:c] += R.normal(size=c) * np.linspace(3, 0, c); return fade(norm(x, 0.12), 0.002, 0.09)
def modes(n, fs, ds, gs):
    t = np.arange(n) / SR; return sum(g * np.exp(-t / d) * np.sin(2 * np.pi * f * t + p) for f, d, g, p in zip(fs, ds, gs, R.random(len(fs)) * 6.28))
def crash():
    n = int(1.5 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    x += 1.5 * np.exp(-t / 0.075) * np.sin(2 * np.pi * (52 + 70 * np.exp(-t / 0.03)) * t); x += 1.1 * np.exp(-t / 0.05) * filt(R.normal(size=n), lambda f: lp(f, 1500))
    fs = R.uniform(180, 3400, 46); x += 0.16 * modes(n, fs, 0.03 + 0.13 * R.random(46) * (900 / (fs + 500)), R.uniform(.3, 1, 46))
    for _ in range(26):                                 # sheet metal folding, a lot of small cracks
        s = int(R.exponential(0.11) * SR); 
        if s > n - 4000: continue
        m = int(R.uniform(900, 3600)); f = R.uniform(400, 4200); q = np.arange(m) / SR; x[s:s + m] += R.uniform(.1, .5) * np.exp(-q / R.uniform(.004, .02)) * (np.sin(2 * np.pi * f * q) + 0.8 * R.normal(size=m))
    for _ in range(60):                                 # bits of trim and glass
        s = int((0.06 + R.exponential(0.24)) * SR)
        if s > n - 5000: continue
        f = R.uniform(3500, 9500); q = np.arange(4000) / SR; x[s:s + 4000] += R.uniform(.02, .11) * np.exp(-q / R.uniform(.006, .03)) * np.sin(2 * np.pi * f * q)
    x = balance(x, [22, 24, 26, 20, 8]); return fade(np.tanh(x / np.abs(x).max() * 2.2) * 0.9, 0.0005, 0.25)
def door():
    n = int(0.36 * SR); t = np.arange(n) / SR; x = 1.0 * np.exp(-t / 0.04) * np.sin(2 * np.pi * (72 + 50 * np.exp(-t / 0.012)) * t) + 0.5 * np.exp(-t / 0.018) * filt(R.normal(size=n), lambda f: lp(f, 900)) + 0.1 * modes(n, [240, 410, 660, 1150], [.05, .03, .025, .012], [1, .8, .5, .5])
    s = int(0.022 * SR); x[s:] += 0.16 * np.exp(-t[:n - s] / 0.004) * np.sin(2 * np.pi * 2300 * t[:n - s]); return fade(x * 0.75, 0.0008, 0.08)
def shift():
    n = int(0.16 * SR); t = np.arange(n) / SR; return fade(0.6 * np.exp(-t / 0.012) * filt(R.normal(size=n), lambda f: hp(f, 300) * lp(f, 3000)) * 2 + 0.4 * np.exp(-t / 0.03) * np.sin(2 * np.pi * 130 * t), 0.0005, 0.05)
def roll(n, bands, am):
    x = filt(R.normal(size=n), bands); e = filt(R.normal(size=n), lambda f: lp(f, 9)); e = e / e.std(); return norm(x * np.clip(1 + am * e, 0.15, 3))
def latch():
    """a handle pulled: the catch lets go, then the spring behind it"""
    n = int(.2 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for at, g, f, d in ((0, .6, 1500, .009), (.034, 1, 760, .016), (.041, .5, 2500, .008)):
        s = int(at * SR); q = t[: n - s]; x[s:] += g * sum(a * np.exp(-q / (d * b)) * np.sin(2 * np.pi * f * h * q + h) for a, b, h in ((1, 1, 1), (.6, .8, 1.5), (.4, .6, 2.2), (.3, .5, 3.1))) + g * .8 * np.exp(-q / .003) * R.normal(size=n - s)
    return fade(filt(x / np.abs(x).max() * .7, lambda f: hp(f, 160, 1) * lp(f, 7000, 1)), .0003, .05)
def motor():
    """the little motor that winds a window"""
    n = SR; t = np.arange(n) / SR; ph = 2 * np.pi * 212 * t + .5 * np.sin(2 * np.pi * 9 * t); x = sum(g * np.sin(h * ph) for h, g in ((1, .5), (2, .6), (3, .3), (6, .25), (11, .12))) * (1 + .12 * np.sin(2 * np.pi * 18 * t)); return norm(x + .5 * filt(R.normal(size=n), lambda f: hp(f, 600) * lp(f, 3600)), .1)
def glass():
    """a side window goes: one crack, then a rush of little pieces"""
    n = int(1.1 * SR); t = np.arange(n) / SR; x = 1.5 * np.exp(-t / .004) * R.normal(size=n) + .7 * np.exp(-t / .03) * filt(R.normal(size=n), lambda f: hp(f, 1800) * lp(f, 9000))
    for _ in range(230):
        s = int(min(1.0, R.exponential(.16)) * SR); q = np.arange(min(3600, n - s)) / SR; f = R.uniform(2600, 11000); x[s:s + len(q)] += R.uniform(.02, .2) * np.exp(-s / SR * 2.2) * np.exp(-q / R.uniform(.003, .022)) * np.sin(2 * np.pi * f * q + R.random() * 6)
    x = balance(x, [3, 9, 20, 34, 34], 14); return fade(np.tanh(x / np.abs(x).max() * 1.9) * .85, .0002, .3)
def knock():
    """something soft and heavy against the bonnet"""
    n = int(.5 * SR); t = np.arange(n) / SR; x = 1.3 * np.exp(-t / .07) * np.sin(2 * np.pi * np.cumsum(58 + 80 * np.exp(-t / .02)) / SR) + np.exp(-t / .03) * filt(R.normal(size=n), lambda f: lp(f, 1100)) + .25 * modes(n, R.uniform(140, 900, 14), .05 + .05 * R.random(14), R.uniform(.3, 1, 14)); return fade(np.tanh(x / np.abs(x).max() * 2) * .85, .0005, .15)
def hold(x, a, b, k=.05):
    """a loop out of the steady middle of a sound, its end melted into its start"""
    i, j, m = int(a * SR), int(b * SR), int(k * SR); y = x[i:j].copy(); w = np.sqrt(np.linspace(0, 1, m)); y[:m] = y[:m] * w + x[j:j + m] * w[::-1]; return y
def write(name, segs):
    buf = []; meta = {}; pos = 0.0
    for k, x, lo in segs:
        p = int(PAD * SR); y = np.r_[x[-p:], x, x[:p]] if lo else np.r_[np.zeros(p), x, np.zeros(p)]; meta[k] = [[name + '.mp3', round(pos + PAD, 5), round(len(x) / SR, 5)]]; buf.append(y); pos += len(y) / SR
    y = np.clip(np.concatenate(buf), -1, 1); tmp = os.path.join(OUT, name + '.wav')
    with wave.open(tmp, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32000).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', os.path.join(OUT, name + '.mp3')], check=True); os.remove(tmp); return meta
if __name__ == '__main__':
    M = {}
    for f, E, k0 in (('truck-engine', TRUCK, 'truck'), ('moto-engine', TWIN, 'moto')): M |= write(f, [('%s-%d' % (k0, k), loop(E, r, k, [2.6, 1.6, 1.2][k]), True) for k, r in enumerate(E['rpm'])] + [(k0 + '-start', starter(E, k0 == 'moto'), False)])
    n = 2 * SR; M |= {} if 'new' in sys.argv else write('car-engine', [('engine-%d' % k, loop(ENGINE, r, k, [2.4, 1.5, 1.2][k]), True) for k, r in enumerate(ENGINE['rpm'])] + [('car-start', starter(ENGINE, True), False), ('car-horn', hold(horn(ENGINE), .2, .5), True)])
    M |= {} if 'new' in sys.argv else write('car-fx', [('car-crash', crash(), False), ('car-door', door(), False), ('car-latch', latch(), False), ('car-shift', shift(), False), ('car-glass', glass(), False), ('car-knock', knock(), False), ('car-window', motor(), True),
        ('car-tyre', roll(n, lambda f: hp(f, 45) * lp(f, 420, 1) * eq(f, [(110, .6, 5)]), 0.22), True), ('car-skid', roll(n, lambda f: hp(f, 380) * lp(f, 2600, 1) * eq(f, [(820, .4, 8), (1500, .4, 4)]), 0.4), True), ('car-wind', roll(n, lambda f: hp(f, 120) * lp(f, 900, 1), 0.3), True)])
    p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **M}, open(p, 'w')); print(len(M), 'car sounds')
