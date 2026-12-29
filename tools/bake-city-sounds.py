# The street: air, the train, a cooler, doors. Made from noise and tones, like the cars.
import importlib.util, json, os, numpy as np
s = importlib.util.spec_from_file_location('cars', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake-car-sounds.py')); C = importlib.util.module_from_spec(s); s.loader.exec_module(C)
SR, hp, lp, eq, R = C.SR, C.hp, C.lp, C.eq, np.random.default_rng(11)
def ring(n, rms):  # noise that joins up with itself
    def f(shape): F = np.fft.rfft(R.normal(size=n)); q = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(F * shape(q), n); return x / x.std() * rms
    return f
def air(sec=9):
    n = int(sec * SR); r = ring(n, 1); t = np.arange(n) / n * 2 * np.pi; x = r(lambda f: hp(f, 60) * lp(f, 520, 1) * eq(f, [(160, .8, 4)])) * (1 + .3 * np.sin(t) + .16 * np.sin(3 * t + 1)); x += .16 * r(lambda f: hp(f, 900) * lp(f, 3200, 1)) * (1 + .5 * np.sin(2 * t + 2))
    for at, k, d in ((.21, .9, 1.3), (.62, .7, 1.8), (.86, .5, 1.0)):  # cars going by a few streets away
        u = (np.arange(n) / n - at + .5) % 1 - .5; x += k * r(lambda f: hp(f, 110) * lp(f, 900, 1)) * np.exp(-(u * sec / d) ** 2)
    return x / x.std() * .1
def hit(n, at, freqs, dec, g):
    y = np.zeros(n); m = int(.3 * SR); t = np.arange(m) / SR; q = sum(a * np.sin(2 * np.pi * f * t + p) * np.exp(-t / dec / (1 + f / 2500)) for f, a, p in freqs) + .8 * R.normal(size=m) * np.exp(-t / .006); i = (int(at * SR) + np.arange(m)) % n; y[i] += g * q; return y
def train(sec=5.2):
    n = int(sec * SR); r = ring(n, 1); x = 1.0 * r(lambda f: hp(f, 55) * lp(f, 320, 1) * eq(f, [(95, .7, 6), (210, .6, 5)])) + .5 * r(lambda f: hp(f, 300) * lp(f, 2200, 1) * eq(f, [(640, .5, 6), (1250, .4, 5)])) + .1 * r(lambda f: hp(f, 2600) * lp(f, 6500, 1))
    fr = [(148, .9, 0), (236, .8, 1), (410, .7, 2), (905, .5, .5), (1720, .35, 1.4), (2660, .2, .3)]
    for k in range(4):  # two wheels, two wheels over every joint
        b = k * sec / 4
        for d, g in ((0, 1), (.15, .85), (.52, .95), (.67, .8)): x += hit(n, b + d, [(f * (1 + .02 * R.normal()), a, p) for f, a, p in fr], .045, 2.2 * g)
    t = np.arange(n) / SR
    for f, g in ((1871, .05), (2790, .035)): w = 1 + np.sin(2 * np.pi * t / sec * 2 + f); x += g * w * w * np.sin(2 * np.pi * round(f * sec) / sec * t + 3 * np.sin(2 * np.pi * t / sec * 5))
    x = np.tanh(x / x.std() * .5); return x / x.std() * .2
def cooler(sec=2):
    n = int(sec * SR); t = np.arange(n) / SR; x = sum(a * np.sin(2 * np.pi * f * t + f) for f, a in ((60, .4), (120, 1), (180, .35), (240, .5), (360, .22), (480, .1))); x = x / x.std() + .5 * ring(n, 1)(lambda f: hp(f, 200) * lp(f, 1400, 1)); return x / x.std() * .07
def swing():
    n = int(.62 * SR); t = np.arange(n) / SR; x = hit(n, .0, [(420, .6, 0), (980, .5, 1), (2100, .3, 2)], .018, .8); e = np.clip(t / .05, 0, 1) * np.exp(-np.maximum(0, t - .1) / .16); x += .28 * C.filt(R.normal(size=n), lambda f: hp(f, 250) * lp(f, 1700, 1)) * e
    ph = np.cumsum(330 + 160 * np.sin(np.pi * np.clip(t / .5, 0, 1)) + 14 * R.normal(size=n)) / SR; x += .06 * np.sign(np.sin(2 * np.pi * ph)) * e; x *= np.clip((.62 - t) / .08, 0, 1); return x / np.abs(x).max() * .7
def shut():
    n = int(.5 * SR); x = hit(n, .0, [(96, 1, 0), (175, .9, 1), (320, .6, 2), (610, .3, 0)], .05, 1) + hit(n, .045, [(1450, .5, 0), (2300, .4, 1), (3400, .2, 1)], .014, .5); return x / np.abs(x).max() * .8
M = C.write('city', [('city-air', air(), True), ('train', train(), True), ('cooler-hum', cooler(), True), ('door-open', swing(), False), ('door-shut', shut(), False)])
p = os.path.join(C.OUT, 'list.json'); json.dump({**json.load(open(p)), **M}, open(p, 'w')); print(M)
