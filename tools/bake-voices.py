"""Voices for everybody in the city: python3 tools/bake-voices.py <folder with the CC0 breaths> <folder with the voice takes as .wav>
Real voice actors, only trimmed, evened out and tuned a little so nobody sounds like anybody else. No words. Where they come from: assets/sounds/LICENSE.md"""
import sys, os, json, glob, subprocess, wave, numpy as np
BREATH, TAKES, HERE = sys.argv[1], sys.argv[2], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SR = 44100
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float).copy()
def tune(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)
def shape(x, lo=70, hi=11000): X = np.fft.rfft(x, len(x) * 2); f = np.fft.rfftfreq(len(x) * 2, 1 / SR); return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 8))[:len(x)]
def level(x, w=.012): n = int(w * SR); return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same'))
def trim(x, longest=9.): e = level(x); on = np.where(e > e.max() * .06)[0]; a = max(0, on[0] - int(.004 * SR)); return x[a:min(on[-1] + int(.03 * SR), a + int(longest * SR))].copy()
def even(x, want=.23):          # the same loudness for everybody, measured where the voice is loudest
    for _ in range(4): e = level(x, .06); x = np.tanh(x * want / np.percentile(e, 88) * 1.02)
    return x
def ends(x, out=.05): k = int(out * SR); x = x.copy(); x[:90] *= np.linspace(0, 1, 90); x[-k:] *= np.linspace(1, 0, k) ** 1.5; return x
def take(n, rate, longest=9.): x = trim(load(os.path.join(TAKES, n + '.wav'))); full = len(x) / SR / rate <= longest; x = even(shape(tune(x, rate))); return ends(x) if full else ends(x[:int(longest * SR)], longest * .5)      # a long cry is let go early, not chopped
def air(f, d, throat): x = trim(load(os.path.join(BREATH, f)))[:int(d * SR)]; return ends(shape(tune(x, throat), 260, 6500) / np.abs(x).max() * .3, .1)
def join(a, b, at): n = max(len(a), int(at * SR) + len(b)); y = np.zeros(n); y[:len(a)] += a; y[int(at * SR):int(at * SR) + len(b)] += b; return y
M, U, W = lambda *n: [f'za_male_death_{i:02d}' for i in n], lambda *n: [f'za_death_{i}' for i in n], lambda *n: [f'za_female_death_{i:02d}' for i in n]
#        tuning, then: a knock (oof), out of breath (effort), a startled one (flinch), real pain (hurt), lying there (groan), going out (out)
PEOPLE = [
 (.93, M(60, 59, 56, 1), M(58, 12), M(1, 43, 31), M(45, 36, 37, 61), M(40, 57, 52), M(37, 62, 56)),
 (.88, U(13, 16, 11, 14), M(3, 25), U(11, 17, 16), U(14, 17, 18, 15), M(47, 35, 55), U(15, 13, 14)),
 (.97, M(6, 27, 15, 8), M(29, 4), M(7, 16, 8), M(10, 2, 18, 48), M(42, 26, 34), M(23, 20, 33)),
 (.9, M(27, 33, 1, 59), M(12, 30), M(28, 14, 43), M(33, 27, 19, 45), M(58, 47, 50), M(33, 36, 27)),
 (.86, M(56, 61, 6, 8), M(25, 58), M(43, 13, 44), M(61, 56, 60, 20), M(35, 40, 42), M(62, 59, 45)),
 (.98, M(1, 32, 60, 6), M(30, 3), M(31, 8, 7), M(37, 19, 36, 10), M(52, 58, 57), M(45, 61, 37)),
 (.8, M(59, 27, 62, 32), M(35, 12), M(1, 28, 32), M(62, 59, 47, 33), M(40, 58, 52), M(56, 33, 60)),
 (.93, U(18, 11, 13, 16), M(4, 29), U(16, 18, 11), U(18, 15, 14, 17), M(55, 40, 47), U(14, 15, 18)),
 # the women
 (.94, W(10, 8, 3, 2), W(9, 8), W(10, 3, 9), W(1, 11, 7, 12), W(6, 4, 5), W(12, 7, 11)),
 (.89, W(2, 9, 10, 3), W(3, 10), W(8, 2, 10), W(7, 12, 1, 11), W(4, 5, 6), W(11, 1, 12)),
 (1.01, W(3, 10, 9, 8), W(2, 9), W(9, 10, 8), W(11, 1, 12, 7), W(5, 6, 4), W(7, 12, 1)),
]
if __name__ == '__main__':
    p = os.path.join(HERE, 'list.json'); LIST = {k: v for k, v in json.load(open(p)).items() if k.split('-')[0] not in ('oof', 'flinch', 'hurt', 'groan', 'effort', 'out', 'gasp')}
    for v, (rate, *sets) in enumerate(PEOPLE):
        out = {k: [take(n, rate * (1 + .012 * (i - 1)), m) for i, n in enumerate(L)] for k, m, L in zip(('oof', 'effort', 'flinch', 'hurt', 'groan', 'out'), (.42, .55, .32, .95, 1.7, 1.15), sets)}
        breaths = [('opengameart/breath-1.mp3', .4), ('opengameart/breath-2.mp3', .29)]; out['effort'] = [join(x, air(*breaths[i % 2], rate), len(x) / SR * .94) for i, x in enumerate(out['effort'])]
        out['gasp'] = [air('freesound/gasp-1.mp3', .36, rate), air('freesound/gasp-2.mp3', .36, rate)]
        tape, at, f = [], 0., f'voice-{v}.mp3'
        for k, L in out.items():
            for x in L: x = x / max(1, np.abs(x).max() / .95); d = len(x) / SR; LIST.setdefault(f'{k}-{v}', []).append([f, round(at, 4), round(d + .02, 4)]); tape += [x, np.zeros(int(.12 * SR))]; at += d + int(.12 * SR) / SR
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', '-map_metadata', '-1', os.path.join(HERE, f)], input=np.concatenate(tape).astype(np.float32).tobytes(), check=True)
        print(v, {k: [round(len(x) / SR, 2) for x in L] for k, L in out.items()})
    json.dump(LIST, open(p, 'w'))
