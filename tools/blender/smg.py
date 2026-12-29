"""WASP 9: a stubby submachine gun. Side charging handle, straight magazine, folding stock."""
from common import *
from pistol import round9


def build(path):
    g = Gun('smg')
    u = front([(-15, -15, 2), (-15, 13, 5), (-8, 21, 3), (8, 21, 3), (15, 13, 5), (15, -15, 2)], -62, 152); cut(u, cyl(-80, 170, 10, 0)); cut(u, prof([(34, -7, 2), (84, -7, 2), (84, 8, 2), (34, 8, 2)], 14, 13))
    cut(u, prof([(36, 7.6, 2), (118, 7.6, 2), (118, 12.4, 2), (36, 12.4, 2)], 14, -14)); g.add('body', u, 'black', .9)
    g.add('body', rail(-46, 142, 20), 'black', .4)
    b = cyl(-30, 80, 9.4, 0, n=28); g.add('bolt', b, 'steel', .8); g.add('bolt', cyl(80, 84, 6, 0, n=20), 'bright', .4)
    lo = prof([(-64, -13), (-66, -30, 8), (-30, -38, 6), (-8, -38), (-8, -65, 8), (42, -65, 9), (50, -46, 3), (52, -84, 3), (94, -84, 3), (98, -44, 10), (112, -34, 8), (150, -30, 6), (152, -13)], 27)
    cut(lo, prof([(-2, -39, 4), (0, -59.5, 7), (37, -59.5, 7), (45, -40, 4)], 60)); cut(lo, box(56.5, 91, -100, 0, 20)); g.add('body', lo, 'sand', 1.6, 3)
    pan = prof([(60, -52, 3), (88, -52, 3), (87, -78, 3), (59, -78, 3)], 28.6); cut(pan, box(56.5, 91, -100, 0, 20)); g.add('body', pan, 'sand', .7)
    for s in (1, -1):
        for f, h in ((-48, -22), (118, -22)): g.add('body', cyl(13 * s, 14.6 * s, 3.2, h, n=20, axis='x', f=f), 'steel', .4)
    pgrip(g, -22, -36, base='sand'); trigger(g, 19, -38)
    g.add('body', prof([(43, -52, 2), (53, -50, 2), (53, -62, 2), (45, -64, 2)], 10), 'black', 1.2)          # paddle magazine release
    s_ = cyl(-17, -13, 5.4, -25, n=24, axis='x', f=-24); g.add('selector', s_, 'black', .6, pivot=(-24, -25, -14)); g.add('selector', prof([(-26.6, -24, 2.4), (-21, -21.5, 2.4), (-6, -22, 2.4), (-6, -27, 2.4), (-21, -29, 2.4)], 2.8, -17.4), 'black', .9)
    g.add('body', text('WASP 9', 100, -23, -13.55, 7, -1), 'white', 0); g.add('body', text('WASP', 100, -23, 13.55, 7), 'white', 0)
    # shroud and barrel
    sh = tube(150, 236, 18, 13.5, 0, n=32)
    for i in range(4):
        for a in range(0, 180, 45): cut(sh, rot(cyl(-30, 30, 5.2, 0, n=12, axis='x', f=164 + i * 18 + (4 if a % 90 else 0)), a, 'f'))
    g.add('body', sh, 'black', .5, 1); g.add('body', cyl(120, 256, 7.4, 0, n=28), 'steel', .5)
    mz = lathe([(236, 12), (240, 14), (260, 14), (264, 12.4)], n=32); cut(mz, cyl(238, 280, 5, 0, n=20)); g.add('body', mz, 'black', .7); g.add('body', cyl(239, 240, 4.9, 0, n=20), 'bore', 0)
    # hand stop under the shroud
    hs = loft(smooth_secs([dict(f=172, h=-18, a=34, b=13, e=3.4, t=0), dict(f=170, h=-30, a=27, b=13.6, e=3, t=6), dict(f=166, h=-52, a=20, b=14, e=2.8, t=8), dict(f=163, h=-76, a=19.5, b=14, e=2.8, t=8), dict(f=162, h=-82, a=18, b=13, e=2.8, t=8)], 4), 32); g.add('body', hs, 'grip', 1.2, 3); g.add('body', prof([(134, -14, 3), (208, -14, 3), (208, -22, 4), (134, -22, 4)], 25), 'sand', 1.6, 3)
    # charging handle on the left
    g.add('charge', cyl(-33, -16, 5.4, 10, n=24, axis='x', f=110), 'black', 1.4, 3, pivot=(110, 10, -20)); g.add('charge', prof([(100, 7.4, 1), (118, 7.4, 1), (118, 12.6, 1), (100, 12.6, 1)], 5, -15), 'steel', .5)
    # folding stock
    for s in (1, -1): g.add('stock', cyl(-232, -60, 4.2, 6, 11.4 * s, n=16), 'steel', .3)
    bt = prof([(-226, 18, 6), (-244, 15, 8), (-247, -84, 9), (-234, -88, 6), (-229, -10, 8)], 30); g.add('stock', bt, 'rubber', 2.4, 3); g.add('stock', _strut(), 'black', 1); g.pivot('stock', -62, 6)
    g.add('body', prof([(-70, -14, 3), (-60, -14, 1), (-60, 14, 1), (-70, 14, 3)], 31), 'black', 1.4)
    # magazine
    mg = prof([(57.5, -8), (90, -8), (91, -196, 1), (58.5, -196, 1)], 17.6); cut(mg, prof([(59.5, 0), (88, 0), (89, -190), (60.5, -190)], 15.6)); cut(mg, join([cyl(-20, 20, 1.7, -96 - i * 14, n=14, axis='x', f=66) for i in range(7)])); g.add('mag', mg, 'steel', .9)
    g.add('mag', prof([(54, -195, 2), (56, -204, 3), (95, -204, 3), (95, -195, 2)], 22), 'polymer', 1.4, 3); g.add('mag', box(61, 87, -15, -18, 13.6), 'red', .5)
    def mk(): c, b = round9(0, 0); return (c, 'brass'), (b, 'copper')
    rounds(g, mk, 70, -8, 4, 2, 7.6, 3.4); g.pivot('mag', 74, -12); g.pivot('rounds', 74, -12)
    ironsights(g, -34, 130, 28)
    g.anchor('muzzle', 264, 0); g.anchor('eject', 58, 0, 15); g.anchor('well', 74, -86); g.anchor('fore', 166, -50); g.anchor('butt', -246, -34); g.anchor('rail_top', 40, 28); g.anchor('rail_side', 200, 0, 18)
    g.finish(path)


def _strut():
    o = prof([(-236, 9, 2), (-120, 9, 3), (-120, 2, 3), (-134, 0, 4), (-222, -72, 5), (-236, -74, 2)], 9); cut(o, prof([(-226, 0, 4), (-150, 0, 5), (-224, -60, 5)], 30)); return o


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
