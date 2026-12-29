"""A fixed-blade knife, blade up, edge forward."""
from kit import *


def blade(h0, h1, n=46):
    """ground blade: thick at the spine, hollowed down to the edge, dropping to a point"""
    bm = bmesh.new(); R = []
    for i in range(n + 1):
        u = i / n; h = h0 + (h1 - h0) * u; tip = max(0, (u - .56) / .44)
        edge = 15.6 + 1.2 * math.sin(min(1, u / .56) * math.pi) - 21.4 * tip ** 2.1; spine = -12.6 + 1.6 * u + 5.2 * max(0, (u - .5) / .5) ** 1.7
        if i == n: edge = spine + .5
        w = edge - spine; t = 2.25 * (1 - .62 * tip ** 1.6); g = spine + w * (.40 if w > 6 else .3); mid = spine + w * .72
        R.append([bm.verts.new(p) for p in ((-t, spine, h), (t, spine, h), (t, g, h), (t * .44, mid, h), (.10, edge, h), (-.10, edge, h), (-t * .44, mid, h), (-t, g, h))])
    for A, B in zip(R, R[1:]):
        for k in range(8): j = (k + 1) % 8; bm.faces.new((A[k], A[j], B[j], B[k]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); return _obj2(bm)


def _obj2(bm):
    from kit import _obj; return _obj(bm)


def build(path):
    g = Gun('knife'); b = blade(66, 226)
    cut(b, join([rot(box(-15, -11.0, 78 + i * 5, 80.4 + i * 5, 9), 0) for i in range(6)]))     # thumb notches on the spine
    g.add('body', b, 'blade', .22, 1, 24)
    for s in (1, -1):
        t = text('MERIDIAN', 0, 0, 0, 6.4, s, .06); t.data.transform(Matrix.Rotation(math.radians(90 * s), 4, 'X')); move(t, -6.5, 116, 2.27 * s); g.add('body', t, 'black', 0)
    # guard, handle with a palm swell and finger grooves, pommel
    g.add('body', prof([(-17, 58, 2), (23, 58, 3), (27, 63, 2.4), (22, 68, 2.4), (-15, 68, 3)], 11), 'steel', 1.4, 3)
    K = [dict(f=1, h=59, a=13.6, b=8.6), dict(f=1.5, h=49, a=13.4, b=10.2), dict(f=.4, h=36, a=15.0, b=11.4), dict(f=-.6, h=22, a=14.0, b=12.4), dict(f=0, h=6, a=15.6, b=13), dict(f=-.8, h=-10, a=14.8, b=12.6), dict(f=-.6, h=-26, a=15.8, b=11.8), dict(f=-1.8, h=-42, a=14.6, b=10.8), dict(f=-1, h=-54, a=17, b=10.8), dict(f=-1, h=-58, a=16.8, b=10.6)]
    ha = loft(smooth_secs([dict(k, e=2.7) for k in K], 5), 40); g.add('body', ha, 'grip', .8, 2)
    g.add('body', loft(smooth_secs([dict(f=1, h=59.4, a=13.8, b=2.3, e=6), dict(f=.4, h=36, a=15.3, b=2.3, e=6), dict(f=-.6, h=22, a=14.3, b=2.3, e=6), dict(f=0, h=6, a=15.9, b=2.3, e=6), dict(f=-.8, h=-10, a=15.1, b=2.3, e=6), dict(f=-.6, h=-26, a=16.1, b=2.3, e=6), dict(f=-1.8, h=-42, a=14.9, b=2.3, e=6), dict(f=-1, h=-60, a=17.2, b=2.3, e=6)], 5), 28), 'steel', .2, 1)
    pm = prof([(-19, -58, 2), (17, -58, 2), (16, -66, 4), (8, -70, 3), (-14, -70, 4)], 15); cut(pm, cyl(-20, 20, 3.4, -64.4, n=20, axis='x', f=-10)); g.add('body', pm, 'steel', 1.4, 3)
    for h, r in ((40, 3), (6, 3), (-34, 3)):
        g.add('body', cyl(-12.9 if h == 6 else -11.8, 12.9 if h == 6 else 11.8, r, h, n=20, axis='x', f=0), 'brass', .3)
    g.anchor('grip', 0, 0); g.anchor('tip', -5, 222); g.anchor('edge', 16, 130)
    g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
