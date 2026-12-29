"""A steering wheel: stitched leather rim, three spokes, a horn pad. It faces the driver, who is behind it (-f). The axle is at 0,0."""
from kit import *

R, r = 183, 15.2


def ring(rad, tube_, n=72, m=16, a0=0, a1=360, f=0, sq=1.0):
    """a round bar bent in a circle around the axle; angles run from 3 o'clock upward"""
    bm = bmesh.new(); full = a1 - a0 >= 360; rings = []
    for i in range(n if full else n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a)
        rings.append([bm.verts.new(((rad + tube_ * math.cos(q)) * c, f + tube_ * sq * math.sin(q), (rad + tube_ * math.cos(q)) * s)) for q in (2 * math.pi * j / m for j in range(m))])
    for i in range(n):
        A, B = rings[i], rings[(i + 1) % len(rings)]
        for j in range(m): k = (j + 1) % m; bm.faces.new((A[j], B[j], B[k], A[k]))
    if not full: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return _obj(bm)


from kit import _obj


def build(path):
    g = Gun('wheel')
    g.add('steer', ring(R, r, 84, 18, sq=1.06), 'brown', 0)
    for a in (0, 180): g.add('steer', ring(R, r + .9, 26, 18, a - 30, a + 30, sq=1.06), 'soft', .6, 1)      # darker leather where the hands rest
    for a in (30, -30, 150, 210): g.add('steer', ring(R, r + 1.5, 2, 18, a - .5, a + .5, sq=1.06), 'bright', .3, 1)
    # thread along the inside of the rim
    for i in range(96):
        a = 360 * i / 96; o = box(-1, 1, -4.2, 4.2, 1.5); rot(o, 28, 'x'); move(o, -5, 0, R - r - .2); rot(o, -a, 'f'); g.add('steer', o, 'cream', 0)
    # spokes: left, right, down. Slim arms that sweep from the pad to the rim
    for a in (0, 180, -90):
        n = 9; S = []
        for i in range(n):
            t = i / (n - 1); x = 44 + (R - r + 3 - 44) * t; S.append(dict(f=6 + 10 * math.sin(t * math.pi) * .6 - 4 * t, h=0, x=x, a=4.2, b=0, w=17 - 6 * math.sin(t * math.pi) + (2 if t in (0, 1) else 0)))
        for off in ((9, -9) if a != -90 else (10, -10)):
            bm = bmesh.new(); L = []
            for s in S:
                w = s['w'] * .33; L.append([bm.verts.new((s['x'], s['f'] + u * 3.4, off * (1.15 - .25 * math.sin((s['x'] - 44) / (R - 44) * math.pi)) + v * w)) for u, v in ((-1, -.8), (-1, .8), (-.6, 1), (.6, 1), (1, .8), (1, -.8), (.6, -1), (-.6, -1))])
            for A, B in zip(L, L[1:]):
                for j in range(8): k = (j + 1) % 8; bm.faces.new((A[j], B[j], B[k], A[k]))
            bm.faces.new(L[0][::-1]); bm.faces.new(L[-1]); o = _obj(bm); rot(o, -a, 'f'); g.add('arms', o, 'grey', .8, 2, 40)
    # the pad you press for the horn, its ring, and the column behind
    g.add('horn', lathe([(-19, 0), (-18.6, 12), (-17, 28), (-13, 42), (-7, 50), (2, 53), (12, 50), (12, 0)], n=56), 'soft', 0); g.add('horn', ring(33, 1.3, 56, 8, f=-16.6), 'bright', 0)
    t = text('SOLANO', 0, 0, 0, 10.5, 1, .35); t.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Z')); move(t, -19.2); g.add('horn', t, 'bright', 0)
    g.add('arms', lathe([(6, 0), (6, 56), (14, 58), (24, 52), (34, 34), (60, 30), (60, 0)], n=48), 'black', .8)
    g.anchor('hub', -19, 0); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
