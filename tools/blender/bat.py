"""A wooden baseball bat, standing up: the hands are at the bottom, the barrel at the top."""
from kit import *


def build(path):
    g = Gun('bat')
    pr = [(-152, 0), (-152, 17), (-149, 23.5), (-144, 25.4), (-139, 24.2), (-133, 18), (-126, 14.2), (-112, 12.9), (-40, 12.6), (60, 13), (150, 14.4), (230, 17), (310, 20.8), (390, 25.4), (460, 29.4), (520, 31.8), (570, 32.9), (640, 33.2), (668, 32.6), (682, 30), (690, 25), (694, 16), (695, 13)]
    b = lathe([(a, r) for a, r in pr] + [(691, 9), (690, 0)], n=36, axis='h'); g.add('body', b, 'ash', 0)
    # tape wound round the handle: a shallow spiral with a raised edge
    T, n = [], 220
    for i in range(n + 1):
        h = -128 + 236 * i / n; k = (i * 14 / n) % 1; T.append((h, 13.4 + .9 * (0 if k > .12 else 1 - k / .12) + (.5 if i in (0, n) else 0)))
    T = [(-128.2, 12.2)] + T + [(108.4, 12.6)]; t = lathe(T, n=40, axis='h')
    for v in t.data.vertices:  # the wind climbs as it goes round
        q = math.atan2(v.co.y, v.co.x) / (2 * math.pi); 
        if -127 < v.co.z < 107: v.co.z = max(-127.6, min(107.8, v.co.z + q * 236 / 14))
    g.add('body', t, 'tape', 0)
    for h, w in ((114, 3.2), (430, 1.4), (437, 1.4)): g.add('body', lathe([(h - w, 13.2 if h < 200 else 27.0), (h - w, 14.9 if h < 200 else 28.4), (h + w, 14.9 if h < 200 else 28.6), (h + w, 13.2 if h < 200 else 27.0)], n=44, axis='h'), 'accent' if h < 200 else 'black', .3, 1)
    # the maker's mark, burned in on both sides, wrapped round the barrel
    for s in (1, -1):
        o = text('KESTREL', 0, 0, 0, 36, 1, .1); o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); R = 33.05
        for v in o.data.vertices:
            u, h = v.co.y, v.co.z; u, h = h, u
            a = u / R; v.co = Vector((s * (R + .12) * math.cos(a), s * (R + .12) * math.sin(a), 590 + h))
        g.add('body', o, 'black', 0)
    g.anchor('grip', 0, 0); g.anchor('tip', 0, 660); g.anchor('low', 0, -96)
    g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
