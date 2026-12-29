# Shops and food: bites, gulps, paper, the till, the bell over the door. Short CC0 recordings, trimmed and levelled; the scanner, the tab of a can and the kitchen bell are made from tones.
#   python3 tools/bake-shop-sounds.py <folder with game-sound-effects and @fastmotion/sfx from npm>
import json, os, subprocess, sys, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); SRC = sys.argv[1]; A = SRC + '/game-sound-effects/public/sounds/opengameart/'; F = SRC + '/@fastmotion/sfx/sounds/'
def read(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def tidy(x, peak=.8, most=None):
    m = np.abs(x).max(); on = np.nonzero(np.abs(x) > m * .03)[0]; x = x[max(0, on[0] - 200):on[-1] + 1500]; x = x[:int(most * SR)] if most else x; n = min(len(x), 1800); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * peak
def tone(sec, parts, att=.002): t = np.arange(int(sec * SR)) / SR; return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in parts) * np.clip(t / att, 0, 1) * np.clip((sec - t) / .01, 0, 1)
R = np.random.default_rng(4); t = np.arange(int(.42 * SR)) / SR; n = R.normal(size=len(t)); hiss = np.diff(n, prepend=0); tab = .9 * np.exp(-t / .004) * n + .5 * hiss * np.exp(-np.maximum(0, t - .02) / .09) * (t > .018) + .35 * np.sin(2 * np.pi * 1900 * t) * np.exp(-t / .012)
S = {'eat': [tidy(read(A + f'eat-{i}.mp3'), .7) for i in range(1, 6)], 'gulp': [tidy(read(A + f'drink-{i}.mp3'), .7) for i in range(2, 6)], 'paper': [tidy(read(A + f'paper-{i}.mp3'), .6) for i in range(1, 5)], 'till': [tidy(read(F + 'money/money-register.flac'), .8)], 'coins': [tidy(read(A + 'cash-1.mp3'), .7)], 'shop-bell': [tidy(read(F + 'everyday-props/props-shop-bell.flac'), .7)], 'scan': [tidy(tone(.13, [(2010, 1, .5), (4020, .22, .3)]), .5)], 'nope': [tidy(np.concatenate([tone(.12, [(330, 1, .4), (660, .4, .3)]), np.zeros(2200), tone(.2, [(247, 1, .4), (494, .4, .3)])]), .5)], 'ding': [tidy(tone(1.5, [(2093, 1, .42), (4310, .5, .2), (6750, .3, .1), (2101, .6, .5)], .0008), .6)], 'tab': [tidy(tab, .7)]}
L = {}
for k, xs in S.items():
    L[k] = []
    for i, x in enumerate(xs): f = f'{k}-{i + 1}.mp3'; L[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', os.path.join(OUT, f)], input=x.astype(np.float32).tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w')); print({k: [round(len(x) / SR, 2) for x in v] for k, v in S.items()})
