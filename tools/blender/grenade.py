"""A hand grenade: a cast body cut into squares, a fuse in the top. Middle of the body at zero."""
from fuse import *


def build(path):
    g = Gun('grenade'); H = 41; pr = []
    cuts = (-27, -13.5, 0, 13.5, 27); at = sorted({-41, -40, -37, -33.5, 33.5, 37, 40, 41, -20.2, -6.8, 6.8, 20.2} | {c + d for c in cuts for d in (-2, -1.1, 0, 1.1, 2)})
    for h in at:
        r = 30.5 * max(0, 1 - (h / H) ** 2) ** .31; c = min(abs(h - k) for k in cuts); pr.append((h, max(0, r - (2.3 * max(0, 1 - c / 2) ** .6 if abs(h) < 33 else 0))))
    b = lathe(pr, n=80, axis='h')
    for v in b.data.vertices:                       # and the cuts from top to bottom
        q = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y); k = 2 * math.pi / 8; d = abs((q / k) % 1 - .5) * 2; s = max(0, (d - .86) / .14) ** .6 * 2.3 * (abs(v.co.z) < 33)
        if r > 12: v.co.x *= (r - s) / r; v.co.y *= (r - s) / r
    g.add('body', b, 'olive', 0); g.add('body', lathe([(H - 8, 0), (H - 8, 17.6), (H - 5, 18), (H + 1, 16.5), (H + 1, 0)], n=40, axis='h'), 'olive', .4); g.add('body', lathe([(28.6, 20), (28.6, 24.9), (32.6, 23.1), (32.6, 18)], n=44, axis='h'), 'yellow', .2)
    head(g, H + 2, 27, -26); pin(g, H + 18.5); g.anchor('grip', 0, 0); g.anchor('fuse', 0, H + 14); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
