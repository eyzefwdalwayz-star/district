"""MARSHAL .44: a big double-action revolver. The cylinder swings out to the left; six rounds go in with a round loader."""
from common import *


def r44(f, h, x, n=16, fired=False):
    c = lathe([(-17, 0), (-17, 6.3), (-15.8, 6.4), (-15.6, 5.7), (15, 5.7), (15, 5.2)], h, x, n); move(c, f); k = lathe([(15, 5.3), (17.6, 5.2), (21, 4.0), (22.4, 2.4), (22.6, 0)], h, x, n); move(k, f); return c, k


CY = 13.2  # how far below the barrel line the cylinder turns


def build(path):
    g = Gun('revolver')
    # frame: a window for the cylinder, a top strap, the grip tang
    fr = prof([(-36, 16, 4), (-30, 6, 3), (-44, -12, 6), (-50, -34, 10), (-36, -42, 6), (-2, -52, 8), (22, -43, 4), (72, -42, 5), (92, -30, 6), (92, 15, 3), (-20, 17, 3)], 16.5)
    cut(fr, box(13.5, 60, -36.6, 9.6, 60))
    cut(fr, prof([(59, -60), (120, -60), (120, -20.6), (72.4, -18.6), (69.4, -6.6), (59, -6.6)], 40)); cut(fr, box(-60, -20.5, -6, 40, 7)); g.add('body', fr, 'steel', 1.2, 3)
    tg = prof([(6, -42, 3), (12, -78, 12), (50, -80, 13), (60, -58, 9), (60, -40, 2), (54, -43, 2), (53, -58, 7), (46, -74, 9), (18, -72, 10), (17, -43, 3)], 10); g.add('body', tg, 'steel', 1.6, 3)
    g.add('body', prof([(-22, 15, 1), (88, 14, 1), (88, 18, 1), (-22, 18, 1)], 12), 'steel', .5)
    for s in (1, -1):
        for f, h in ((-26, -34), (4, -38), (80, -4)): g.add('body', cyl(7.6 * s, 9.3 * s, 2.6, h, n=20, axis='x', f=f), 'bright', .4)
    g.add('body', prof([(-8, -8, 2), (4, -7, 2), (4, -15, 2), (-8, -15, 2)], 4, -9.6), 'bright', .8)     # cylinder latch
    # barrel: full underlug and a vented rib
    b = front([(-9.5, -4, 4), (-9.5, 5, 6), (-5, 10, 3), (5, 10, 3), (9.5, 5, 6), (9.5, -4, 4), (7.6, -25, 6), (-7.6, -25, 6)], 88, 246); cut(b, cyl(86, 260, 5.6, 0, n=24)); cut(b, box(84, 172, -40, -8.6, 9.4)); g.add('body', b, 'steel', 1.1, 3)
    rb = prof([(88, 7), (244, 7), (244, 18, 1.5), (88, 18, 1.5)], 7.4); cut(rb, *[prof([(100 + i * 28, 10.6, 1.6), (118 + i * 28, 10.6, 1.6), (118 + i * 28, 13.8, 1.6), (100 + i * 28, 13.8, 1.6)], 30) for i in range(5)]); g.add('body', rb, 'steel', .5)
    g.add('body', cyl(234, 235, 5.5, 0, n=20), 'bore', 0)
    g.add('body', prof([(222, 17), (242, 17), (240, 27, 1), (236, 27, 1)], 3.4), 'black', .4); g.add('body', prof([(238.2, 18), (240.6, 18), (239.4, 26.4), (237.6, 26.4)], 2.4), 'accent', 0)
    r = prof([(-18, 17), (2, 17), (0, 21, 1), (-10, 25.4, 1), (-17, 25.4, 1)], 15); cut(r, box(-40, 20, 21.4, 60, 3.8)); g.add('body', r, 'black', .5)
    g.add('body', text('MARSHAL', 168, -7, 9.35, 8.4), 'bright', 0, smooth=False); g.add('body', text('.44', 168, -7, -9.35, 8.4, -1), 'bright', 0, smooth=False)
    # wooden grip with checkering panels and a medallion
    gr = loft(smooth_secs([dict(f=-32, h=-24, a=15, b=10.6, e=2.8, t=-10), dict(f=-33, h=-40, a=19, b=13.4, e=2.6, t=-16), dict(f=-37, h=-64, a=19.6, b=15.8, e=2.4, t=-18), dict(f=-45, h=-88, a=20, b=16, e=2.4, t=-18), dict(f=-55, h=-114, a=24, b=17.4, e=2.6, t=-16), dict(f=-57.4, h=-121, a=23.4, b=16.6, e=2.8, t=-16)], 5), 36)
    fuse(gr, prof([(-18, -36, 6), (-3, -56, 6), (-14, -70, 12), (-34, -62, 10), (-40, -40, 8)], 23)); g.add('body', gr, 'wood', 2.4, 3)
    for s in (1, -1): g.add('body', cyl(10 * s, 14.4 * s, 4.6, -47, n=24, axis='x', f=-32), 'brass', .5)
    # the crane carries the cylinder out: it turns about a pin low in the frame
    cr = prof([(60.6, -37, 4), (92, -31, 5), (96, -21, 3), (72, -19, 3), (69, -7, 4), (60.6, -7, 4)], 17.2); g.add('crane', cr, 'steel', .9); g.add('crane', cyl(8, 66, 4, -CY, n=16), 'bright', .3); g.pivot('crane', 78, -33, -5)
    cy = lathe([(15, 20.4), (17, 21.6), (57, 21.6), (59.4, 20)], -CY, n=48); hol = []
    for i in range(6):
        a = math.radians(90 + 60 * i); q = math.radians(60 + 60 * i); hol.append(cyl(0, 80, 6.0, -CY + 13.2 * math.sin(a), 13.2 * math.cos(a), 24)); hol.append(lathe([(33, 0), (33, 4), (37, 5.2), (80, 5.6)], -CY + 23.4 * math.sin(q), 23.4 * math.cos(q), 18))
    for c in hol: cut(cy, c)
    g.add('cylinder', cy, 'steel', .5); g.add('cylinder', cyl(9.5, 15.2, 5, -CY, n=12), 'bright', .4); g.pivot('cylinder', 37, -CY)
    for i in range(6):
        a = math.radians(90 + 60 * i); c, k = r44(34, 0, 0, 14); d = (0, -CY + 13.2 * math.sin(a), 13.2 * math.cos(a)); g.add('case%d' % i, move(c, *d), 'brass', 0); g.add('case%d' % i, cyl(16.2, 16.9, 2.1, d[1], d[2], 12), 'copper', 0); g.pivot('case%d' % i, 34, d[1], d[2]); g.add('lead%d' % i, move(k, *d), 'copper', 0); g.pivot('lead%d' % i, 34, d[1], d[2])
    # ejector rod under the barrel, moves with the crane
    g.add('ejector', cyl(62, 122, 3, -CY, n=16), 'bright', .3); g.add('ejector', cyl(118, 126, 4.2, -CY, n=16), 'steel', .8); g.pivot('ejector', 62, -CY)
    hm = prof([(-30, -14, 4), (-18, -14, 4), (-15, 4, 3), (-14, 13, 2), (-22, 14, 4), (-34, 22, 5), (-44, 19, 2), (-41, 15, 2), (-30, 9, 6)], 6.4); g.add('hammer', hm, 'bright', 1, 3, pivot=(-24, -14, 0)); g.add('hammer', prof([(-45, 18, 2), (-36, 21, 2), (-34, 23.4, 2), (-44, 21.4, 2)], 11), 'steel', .7)
    trigger(g, 36, -42, 1.05, 'bright')
    g.anchor('muzzle', 246, 0); g.anchor('eject', 16, -CY); g.anchor('grip', -44, -72); g.anchor('sight', -16, 24.6); g.anchor('well', 14, -CY); g.anchor('rear', -30, 16)
    g.finish(path)


def loader(path):
    """the round loader: six rounds held in a knob"""
    g = Gun('loader')
    b = lathe([(-34, 15), (-32, 17), (-24, 17), (-22, 16)], n=32); g.add('body', b, 'black', .8); g.add('body', lathe([(-58, 8), (-55, 10), (-40, 10), (-37, 7), (-32, 7)], n=12), 'accent', 1)
    for i in range(6):
        a = math.radians(90 + 60 * i); c, k = r44(0, 13.2 * math.sin(a), 13.2 * math.cos(a), 14); g.add('rounds', c, 'brass', 0); g.add('rounds', k, 'copper', 0)
        c = r44(-11, 0, 0, 14)
        for o in c: bpy.data.objects.remove(o)
    g.anchor('grip', -46, 0); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1]); loader(sys.argv[-1].replace('revolver', 'loader'))
