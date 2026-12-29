"""A smoke can: a rolled steel cylinder with holes in the lid and a coloured band."""
from fuse import *


def build(path):
    g = Gun('smoke'); a, b = -62, 54; pr = [(a, 0), (a, 24), (a + 1.5, 27), (a + 3, 28.6), (a + 5.5, 28.6), (a + 7, 27.4)]
    for k in (-24, 24): pr += [(k - 3, 27.4), (k - 1.4, 26.3), (k + 1.4, 26.3), (k + 3, 27.4)]
    pr += [(b - 7, 27.4), (b - 5.5, 28.6), (b - 2, 28.6), (b, 27), (b - 1, 24.5), (b - 2, 0)]
    g.add('body', lathe(pr, n=56, axis='h'), 'can', .3); g.add('body', lathe([(28, 27.4), (28, 27.75), (43, 27.75), (43, 27.4)], n=56, axis='h'), 'accent', 0)
    for i in range(4): q = math.pi / 4 + i * math.pi / 2; g.add('body', move(cyl(b - 2.4, b - .9, 3.1, axis='h', n=16), f=19 * math.cos(q), x=19 * math.sin(q)), 'bore', 0)
    for s in (1, -1):
        o = text('SMOKE', 0, 0, 0, 15, 1, .1); R = 27.5
        for v in o.data.vertices: u, h = v.co.y, v.co.z; q = u / R; v.co = Vector((s * (R + .1) * math.cos(q), s * (R + .1) * math.sin(q), h - 1))
        g.add('body', o, 'white', 0)
    head(g, b + 2, 25, -36); pin(g, b + 18.5); g.anchor('grip', 0, 0); g.anchor('fuse', 0, b); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
