# The phone and what it is used for: the ring, the buzz, a message in and out, a tap on the glass, a job done, a wallet. All cut from CC0 recordings in @fastmotion/sfx.
#   python3 tools/bake-phone-sounds.py <folder with @fastmotion/sfx from npm>
import json, os, subprocess, sys, numpy as np
SR, OUT = 44100, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds'); F = sys.argv[1] + '/@fastmotion/sfx/sounds/'
def read(p): x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', F + p + '.flac', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).astype(float); m = np.abs(x).max(); on = np.nonzero(np.abs(x) > m * .02)[0]; return x[max(0, on[0] - 60):on[-1] + 900] / m
def flt(x, lo=0, hi=1e9, n=4): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (lo / np.maximum(f, 1)) ** n) / (1 + (f / hi) ** n); return np.fft.irfft(X, len(x))
def mix(n, *P):
    y = np.zeros(int(n * SR))
    for at, k, x in P: i = int(at * SR); m = min(len(x), len(y) - i); y[i:i + m] += k * x[:m]
    return y
def done(x, p, fade=.03): n = min(len(x), int(fade * SR)); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x / np.abs(x).max() * p
ring, buzz, inn, out, tap = (read(p) for p in ('phone/phone-ring-modern', 'phone/phone-vibrate-hand', 'notifications/notification-message-in-soft', 'notifications/notification-message-out-soft', 'interface/click-tap-soft'))
small = lambda x: flt(x, 320, 7500)      # a speaker as big as a fingernail
S = {'phone-ring': [(small(ring), .5)], 'phone-buzz': [(buzz, .5)], 'phone-in': [(small(mix(len(inn) / SR + .1, (0, 1, inn), (0, .35, flt(buzz[:int(.3 * SR)], 60, 900)))), .5)], 'phone-out': [(small(out), .42)], 'phone-tap': [(small(tap), .35)],
 'job-done': [(read('notifications/notification-success-warm'), .5)], 'pocket': [(mix(.4, (0, 1, read('foley/foley-fabric-slide')), (.1, .3, read('foley/foley-fabric-touch'))), .5), (read('foley/foley-fabric-touch'), .45)], 'wallet': [(mix(.6, (0, .8, read('foley/foley-card-slide')), (.05, .6, read('foley/foley-fabric-touch')), (.2, .5, read('foley/foley-paper-touch'))), .55)], 'doorbell': [(read('everyday-props/props-doorbell'), .5)], 'zip': [(read('everyday-props/props-zip'), .5)]}
O = {}
for k, xs in S.items():
    O[k] = []
    for i, (x, p) in enumerate(xs): f = f'{k}-{i + 1}.mp3'; O[k].append(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '96k', os.path.join(OUT, f)], input=done(x, p).astype(np.float32).tobytes(), check=True)
p = os.path.join(OUT, 'list.json'); json.dump({**json.load(open(p)), **O}, open(p, 'w')); print({k: [round(len(x[0]) / SR, 2) for x in v] for k, v in S.items()})
