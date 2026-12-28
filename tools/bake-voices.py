"""Eight voices for the people on the range: python3 tools/bake-voices.py <folder with the CC0 recordings> [short grunts .npy]   (after bake-sounds.py)
Real grunts, groans and gasps are taken apart into pitch, throat and breath, then spoken again by a different throat: every take has its own melody, length and strain. No words."""
import sys, os, json, subprocess, numpy as np, pyworld as pw
from concurrent.futures import ProcessPoolExecutor
SRC, HERE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SR, STEP = 44100, 5.0
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float).copy()
def part(f, a, b): return load(f)[int(a * SR):int(b * SR)]
OG = 'opengameart/'
def sources():
    s = {'z5': part(OG + 'zombie-5.mp3', .02, .6), 'z3': part(OG + 'zombie-3.mp3', 0, .62), 'z2a': part(OG + 'zombie-2.mp3', .05, .8), 'z2b': part(OG + 'zombie-2.mp3', .7, 1.5), 'z4': part(OG + 'zombie-4.mp3', .05, .75), 'z1': part(OG + 'zombie-1.mp3', .1, 1.4), 'l1': part(OG + 'laugh-1.mp3', .1, .55), 'l2': part(OG + 'laugh-1.mp3', .5, 1.0), 'l3': part(OG + 'laugh-1.mp3', 1.1, 1.6), 'a1': part('freesound/gasp-1.mp3', 0, .3), 'a2': part('freesound/gasp-2.mp3', 0, .4), 'b1': part(OG + 'breath-1.mp3', 0, .4), 'b2': part(OG + 'breath-2.mp3', 0, .29)}
    if len(sys.argv) > 2:
        y = np.nan_to_num(np.load(sys.argv[2])).astype(float)
        for i, (a, b) in enumerate([(6.28, 6.44), (.66, .86), (18.42, 18.58), (26.92, 27.14)]): s[f'g{i}'] = y[int(a * SR):int(b * SR)]
    return {k: v / np.abs(v).max() * .8 for k, v in s.items()}
def analyse(x):
    f0, t = pw.harvest(x, SR, f0_floor=65, f0_ceil=520, frame_period=STEP); f0 = pw.stonemask(x, f0, t, SR); return f0, pw.cheaptrick(x, np.where(f0 > 0, f0, 120), t, SR), pw.d4c(x, np.where(f0 > 0, f0, 120), t, SR)
#          pitch  throat  rough    the eight people, same order as they stand in assets/people: deep and big to light and thin
VOICE = [(118, 1.0, .25), (92, .9, .4), (142, 1.1, .15), (104, .95, .45), (112, .93, .2), (128, 1.03, .35), (98, .9, .3), (136, 1.07, .25)]
def speak(A, voice, dur, tune, env, strain=.3, breath=.3, seed=0, start=0., stop=1.):
    """tune, env: points (time 0..1, value) for pitch (times this voice's own) and loudness"""
    R = np.random.default_rng(seed); f0, sp, ap = A; base, throat, rough = voice; n = max(12, int(dur * 1000 / STEP)); u = np.linspace(0, 1, n); m = len(f0); at = (start + (stop - start) * u) * (m - 1); i = np.clip(at.astype(int), 0, m - 2); k = (at - i)[:, None]
    S = np.exp(np.log(sp[i] + 1e-12) * (1 - k) + np.log(sp[i + 1] + 1e-12) * k); P = ap[i] * (1 - k) + ap[i + 1] * k; bins = S.shape[1]; q = np.clip(np.arange(bins) / throat, 0, bins - 1); j = np.minimum(q.astype(int), bins - 2); w = q - j; S = np.exp(np.log(S[:, j]) * (1 - w) + np.log(S[:, j + 1]) * w); P = P[:, j] * (1 - w) + P[:, j + 1] * w
    S /= S.sum(1, keepdims=True) ** .85                                                                                       # even out, the shape comes from env
    f = np.arange(bins) / bins * SR / 2; lift = 1 + strain * 1.6 * np.exp(-((f - 2300) / 1500) ** 2); S = S * lift ** 2       # a strained throat is brighter
    F = base * np.interp(u, *zip(*tune)); slow = np.interp(np.arange(n), np.arange(0, n + 8, 6), R.standard_normal(len(np.arange(0, n + 8, 6)))); F = F * (1 + .018 * slow + (.012 + .03 * rough * strain) * R.standard_normal(n)); F *= 1 + rough * strain * .1 * np.sign(np.sin(np.arange(n) * np.pi * .5 + 1e-3))
    P = np.clip(P * (.75 + .3 * rough) + breath * (f / 9000)[None, :] * .6, .001, .995); x = pw.synthesize(F.astype(float), S.copy(order='C'), P.copy(order='C'), SR, STEP); t = np.linspace(0, 1, len(x)); x = x / (np.sqrt(np.convolve(x ** 2, np.ones(1323) / 1323, 'same')) + .12 * np.sqrt((x ** 2).mean()) + 1e-9); x *= np.interp(t, *zip(*env))
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (75 / np.maximum(fr, 1)) ** 4) / (1 + (fr / 9500) ** 6); return np.fft.irfft(X, len(x))
def air(S, name, dur, gain, throat, seed): x = S[name]; y = np.interp(np.linspace(0, len(x) - 1, int(dur * SR)), np.arange(len(x)), x); X = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); return np.fft.irfft(X / (1 + (260 / np.maximum(f, 1)) ** 4) / (1 + (f / (6500 * throat)) ** 4), len(y)) * gain
def join(a, b, at): n = max(len(a), int(at * SR) + len(b)); y = np.zeros(n); y[:len(a)] += a; y[int(at * SR):int(at * SR) + len(b)] += b; return y
def done(x, peak=.9): x = np.tanh(x / (np.abs(x).max() + 1e-9) * 1.5) / np.tanh(1.5) * peak; k = int(.012 * SR); x[:44] *= np.linspace(0, 1, 44); x[-k:] *= np.linspace(1, 0, k); return x
def person(a):
    v, S = a; V = VOICE[v]; A = {k: analyse(x) for k, x in S.items() if k[0] in 'zlg'}; have = [k for k in A if k[0] == 'g']; R = np.random.default_rng(100 + v); r = R.uniform; out = {}
    short = ['l1', 'z5', 'l2', 'z3'] + have; long_ = ['z2a', 'z3', 'z5', 'z2b', 'z4', 'l3']; R.shuffle(short); R.shuffle(long_)
    hitTune = lambda hi, end: [(0, hi * r(.72, .85)), (r(.1, .18), hi), (.45, hi * r(.72, .86)), (1, end)]; hitEnv = lambda hold: [(0, 0), (.035, 1), (hold, r(.7, .9)), (.8, .28), (1, 0)]
    out['flinch'] = [speak(A[short[i % len(short)]], V, r(.13, .24), hitTune(r(1.25, 1.75), r(.85, 1.05)), hitEnv(r(.3, .5)), r(.3, .7), r(.2, .5), v * 50 + i, r(0, .15), r(.6, 1)) for i in range(5)]
    out['hurt'] = []
    for i in range(5):
        d = r(.3, .62); x = speak(A[long_[i % len(long_)]], V, d, hitTune(r(1.45, 2.15), r(.8, 1.0)), [(0, 0), (.02, 1), (r(.35, .55), .9), (.8, .4), (1, 0)], r(.6, 1), r(.2, .5), v * 50 + 10 + i, r(0, .1), r(.75, 1))
        if i % 2: x = join(x, air(S, ('b1', 'b2')[i % 4 // 2], r(.3, .42), .3, V[1], i), d * .92)
        out['hurt'].append(x)
    out['groan'] = [speak(A[long_[(i + 2) % len(long_)]], V, r(.8, 1.35), [(0, r(1.05, 1.2)), (.25, r(1.2, 1.4)), (.6, r(.95, 1.1)), (1, r(.7, .8))], [(0, 0), (.12, .7), (.35, 1), (.7, .6), (1, 0)], r(.1, .35), r(.4, .7), v * 50 + 20 + i) for i in range(3)]
    out['effort'] = [join(speak(A[(short + long_)[i + 1]], V, r(.35, .55), [(0, r(.95, 1.05)), (.5, r(1.15, 1.35)), (1, r(.95, 1.1))], [(0, 0), (.25, .5), (.7, 1), (.9, .7), (1, 0)], r(.5, .9), r(.5, .8), v * 50 + 30 + i), air(S, 'b1', .35, .35, V[1], i), .42) for i in range(2)]
    out['out'] = [join(speak(A[long_[(i + 4) % len(long_)]], V, r(.55, .9), [(0, r(1.3, 1.6)), (.2, r(1.2, 1.4)), (1, r(.6, .7))], [(0, 0), (.03, 1), (.3, .7), (.7, .3), (1, 0)], r(.2, .5), r(.5, .8), v * 50 + 40 + i), air(S, 'b1', r(.55, .8), .3, V[1], i), .5) for i in range(3)]
    out['gasp'] = [air(S, ('a1', 'a2')[i], r(.24, .34), 1, V[1], i) for i in range(2)]
    # one file per person: all takes behind each other, with a breath of silence between
    names, tape, at, f = {}, [], 0., f'voice-{v}.mp3'
    for kind, L in out.items():
        for x in L: x = done(x); d = len(x) / SR; names.setdefault(f'{kind}-{v}', []).append([f, round(at, 4), round(d + .03, 4)]); tape += [x, np.zeros(int(.12 * SR))]; at += d + int(.12 * SR) / SR
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '88k', '-map_metadata', '-1', os.path.join(HERE, f)], input=np.concatenate(tape).astype(np.float32).tobytes(), check=True); return names
if __name__ == '__main__':
    S = sources(); p = os.path.join(HERE, 'list.json'); LIST = {k: v for k, v in json.load(open(p)).items() if k.split('-')[0] not in ('flinch', 'hurt', 'groan', 'effort', 'out', 'gasp')}
    with ProcessPoolExecutor(3) as pool:
        for n in pool.map(person, [(v, S) for v in range(len(VOICE))]): LIST.update(n)
    json.dump(LIST, open(p, 'w')); print(len(LIST), 'sounds', sum(len(v) for v in LIST.values()), 'files')
