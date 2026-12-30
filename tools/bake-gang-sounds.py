# Somebody whistles through two fingers: the whole yard looks up. Worked out from scratch.
#   python3 tools/bake-gang-sounds.py
import json, os, subprocess, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); R = np.random.default_rng(68)
def noise(n, lo, hi): f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); y = np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), n); return y / np.abs(y).max()
def whistle(points, T, tail):
    # the pitch glides from point to point, wobbles a little with the breath, and air hisses round the tone
    n = int((T + tail) * SR); t = np.arange(n) / SR; f = np.interp(t, [p[0] for p in points], [p[1] for p in points]); f = np.convolve(np.pad(f, 700, 'edge'), np.hanning(1401) / np.hanning(1401).sum(), 'same')[700:-700]; f *= 1 + .006 * np.sin(2 * np.pi * 27 * t) + .004 * noise(n, 4, 40); a = np.interp(t, [p[0] for p in points], [p[2] for p in points]); a = np.convolve(np.pad(a, 300, 'edge'), np.hanning(601) / np.hanning(601).sum(), 'same')[300:-300]; ph = 2 * np.pi * np.cumsum(f) / SR; tone = np.sin(ph) + .16 * np.sin(2 * ph + .4) + .05 * np.sin(3 * ph); y = tone * a * (1 + .12 * noise(n, 20, 300)) + .16 * a * noise(n, 1800, 5200)
    # a brick wall and a fence give a little of it back
    out = y.copy()
    for d, g in [(.031, .2), (.053, .15), (.088, .11), (.131, .07), (.19, .045)]: k = int(d * SR); e = np.convolve(y, np.ones(9) / 9, 'same'); out[k:] += g * e[:-k]
    out[-900:] *= np.linspace(1, 0, 900); return out / np.abs(out).max() * .62
L = {'gang-whistle': []}
for i, x in enumerate([whistle([(0, 1500, 0), (.03, 1750, .9), (.16, 2650, 1), (.24, 2700, .9), (.27, 2500, .05), (.31, 1900, .05), (.34, 2000, 1), (.5, 2950, 1), (.62, 2100, .7), (.68, 1700, 0)], .68, .28), whistle([(0, 1700, 0), (.03, 2100, 1), (.13, 2850, 1), (.16, 2850, .05), (.2, 2000, .05), (.23, 2150, 1), (.33, 2900, 1), (.36, 2900, .05), (.4, 2100, .05), (.43, 2200, 1), (.66, 3050, .9), (.74, 2600, 0)], .74, .28)]):
    f = f'gang-whistle-{i + 1}.mp3'; L['gang-whistle'].append(f); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=(x * 32767).astype('<i2').tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **L}, open(p, 'w'))
