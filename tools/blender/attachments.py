"""attachments. Every one has its own mounting point at 0, 0"""
from common import *


def clamp(g, w=27, l=34, top=8, f=0):
    o = front([(-w / 2, 3, 2), (-w / 2, 11, 2), (w / 2, 11, 2), (w / 2, 3, 2), (w / 2 - 3, 0, 1), (w / 2 - 6, 5, 1), (-w / 2 + 6, 5, 1), (-w / 2 + 3, 0, 1)], f - l / 2, f + l / 2)
    g.add('body', o, 'black', .7); g.add('body', cyl(w / 2 - 1, w / 2 + 4, 4.6, 5.5, n=6, axis='x', f=f), 'steel', .6)


def reddot(path):
    g = Gun('reddot'); clamp(g, l=38)
    b = prof([(-24, 9, 2), (-24, 20, 4), (-8, 22, 3), (12, 22, 3), (24, 18, 4), (24, 9, 2)], 29); g.add('body', b, 'black', 1.4, 3)
    h = front([(-19, 16, 3), (-19, 50, 8), (19, 50, 8), (19, 16, 3)], 0, 25); cut(h, front([(-15.4, 21, 3), (-15.4, 46.6, 6), (15.4, 46.6, 6), (15.4, 21, 3)], -10, 60)); g.add('body', h, 'black', 1.1, 3)
    for s in (1, -1): g.add('body', prof([(-20, 18, 3), (2, 18, 1), (2, 40, 3), (-6, 34, 6)], 3.4, 17 * s), 'black', .9)
    g.add('body', cyl(14, 19.6, 6, 17, n=24, axis='x', f=-12), 'steel', .7); g.add('body', cyl(-17.4, -14, 5, 16, n=24, axis='x', f=-12), 'polymer', .8)
    g.add('lens', front([(-15.8, 20.6, 3), (-15.8, 47, 6), (15.8, 47, 6), (15.8, 20.6, 3)], 16, 17), 'lens', 0)
    g.anchor('sight', -20, 34); g.anchor('glass', 16, 34); g.anchor('grip', 0, 28); g.finish(path)


def scope(path):
    g = Gun('scope'); H = 42
    for f in (-38, 38):
        clamp(g, l=20, f=f); g.add('body', prof([(f - 8, 9, 1), (f + 8, 9, 1), (f + 6, 28, 2), (f - 6, 28, 2)], 15), 'black', .8); g.add('body', tube(f - 8, f + 8, 19.6, 15, H, n=36), 'black', 1)
        for s in (1, -1): g.add('body', cyl(18 * s, 21 * s, 3, H, n=16, axis='x', f=f), 'steel', .5)
    o = lathe([(-150, 21.4), (-146, 22.6), (-118, 22.6), (-112, 20.6), (-108, 20.6), (-104, 21.6), (-90, 21.6), (-76, 15.2), (62, 15.2), (96, 25.6), (152, 25.6), (156, 24.6)], H, n=44)
    cut(o, cyl(-170, -94, 18.8, H, n=36), cyl(97, 180, 22.6, H, n=36), cyl(-90, 90, 12.8, H, n=28)); g.add('body', o, 'black', .9)
    kn = join([rot(box(-109, -99, H + 20.4, H + 23.4, 3), 20 * i, 'f', at=(0, H, 0)) for i in range(18)]); g.add('body', kn, 'rubber', .6)
    g.add('body', cyl(H + 14, H + 24, 10, 0, n=30, axis='h', f=0), 'black', .8)
    tr = lathe([(H + 24, 11.4), (H + 36, 11.4), (H + 38, 10)], 0, 0, 30, 'h', 0); g.add('body', tr, 'steel', .6)
    g.add('body', cyl(13, 24, 9.6, H, n=30, axis='x'), 'black', .8); g.add('body', lathe([(24, 11), (34, 11), (36, 9.6)], H, 0, 30, 'x', 0), 'steel', .6); g.add('body', lathe([(-34, 9.8), (-32, 11), (-13, 11)], H, 0, 30, 'x', 0), 'black', .8)
    g.add('front', lathe([(146, 0), (146, 22.8)], H, n=36), 'lens', 0)
    g.anchor('sight', -146, H); g.anchor('glass', -143, H); g.anchor('grip', 0, H); g.finish(path)


def suppressor(path, name='suppressor', L=168, r=19.5):
    g = Gun(name)
    pr = [(-14, r - 5), (-12, r - 3), (4, r - 3), (6, r - 1), (8, r)] + [(L - 6, r), (L - 1, r - 2), (L, r - 4)]
    b = lathe(pr, n=44); cut(b, cyl(-30, 10, 12.4, 0, n=28), cyl(0, 400, 5.4, 0, n=22)); 
    cut(b, *[rot(prof([(14, r - 1.2), (40, r - 1.2), (40, r + 9), (14, r + 9)], 4), 30 * i, 'f') for i in range(12)]); g.add('body', b, 'black', .9)
    g.add('body', tube(L * .62, L * .62 + 3, r + .5, r - 1, n=44), 'steel', .3); g.add('body', cyl(L - 6, L - 5.4, 5.3, 0, n=20), 'bore', 0)
    g.anchor('muzzle', L, 0); g.anchor('grip', L * .5, 0); g.finish(path)


def flashlight(path):
    """hangs under a rail: 0, 0 is the underside of the rail"""
    g = Gun('flashlight'); o = front([(-13, -11, 2), (-13, -3, 2), (-10.5, 0, 1), (-7, -5, 1), (7, -5, 1), (10.5, 0, 1), (13, -3, 2), (13, -11, 2)], -17, 17); g.add('body', o, 'black', .7)
    h = -23; b = lathe([(-34, 0), (-34, 10), (-31, 12.4), (22, 12.4), (30, 16), (50, 16), (52, 14.6)], h, n=36); cut(b, lathe([(44, 0), (44, 5), (70, 15.8)], h, n=30)); g.add('body', b, 'black', .9)
    for i in range(3): g.add('body', tube(-22 + i * 7, -19 + i * 7, 13.2, 11, h, n=36), 'black', .4)
    g.add('body', cyl(-38, -33, 6, h, n=20), 'rubber', 1.2); g.add('bulb', lathe([(45, 0), (45, 13.4)], h, n=30), 'white', 0); g.add('body', cyl(13 - 1, 18, 4, -6, n=6, axis='x'), 'steel', .5)
    g.anchor('light', 46, h); g.anchor('grip', 0, h); g.finish(path)


def laser(path):
    g = Gun('laser'); o = front([(-13, -11, 2), (-13, -3, 2), (-10.5, 0, 1), (-7, -5, 1), (7, -5, 1), (10.5, 0, 1), (13, -3, 2), (13, -11, 2)], -20, 20); g.add('body', o, 'black', .7)
    b = front([(-13, -27, 5), (-13, -9, 2), (13, -9, 2), (13, -27, 5)], -24, 26); cut(b, cyl(20, 40, 4.4, -18, n=20)); g.add('body', b, 'sand', 1.6, 3); g.add('body', cyl(21, 22, 4.2, -18, n=20), 'red', 0); g.add('body', cyl(12, 14.6, 5, -18, n=22, axis='x', f=-8), 'rubber', .8); g.add('body', cyl(-14.6, -12, 5, -18, n=22, axis='x', f=-8), 'rubber', .8)
    g.anchor('light', 27, -18); g.anchor('grip', 0, -18); g.finish(path)


def foregrip(path):
    g = Gun('foregrip'); o = front([(-14, -13, 2), (-14, -3, 2), (-10.5, 0, 1), (-7, -5, 1), (7, -5, 1), (10.5, 0, 1), (14, -3, 2), (14, -13, 2)], -22, 22); g.add('body', o, 'black', .9)
    s = loft(smooth_secs([dict(f=0, h=-11, a=21, b=13.4, e=3.6), dict(f=0, h=-22, a=16.4, b=13.4, e=3), dict(f=-3, h=-46, a=17.4, b=15, e=2.6, t=-5), dict(f=-6, h=-74, a=16.8, b=14.6, e=2.6, t=-5), dict(f=-7, h=-84, a=18, b=15, e=2.8, t=-5)], 5), 32); g.add('body', s, 'grip', 1, 3)
    g.add('body', loft([dict(f=-7, h=-84, a=18.2, b=15.2, e=2.8, t=-5), dict(f=-7.3, h=-89, a=17.6, b=14.6, e=2.8, t=-5)], 32), 'polymer', 1.2, 3); g.anchor('grip', -4, -48); g.finish(path)


if __name__ == '__main__':
    import sys; d = sys.argv[-1].replace('attachments.glb', '')
    for n in ('reddot', 'scope', 'suppressor', 'flashlight', 'laser', 'foregrip'): globals()[n](d + n + '.glb')
