"""VESPER P9: a compact modern service pistol."""
from kit import *


def round9(f, h, tip=True, n=20):
    """a loaded round lying forward: case and bullet"""
    c = lathe([(-10, 0), (-10, 4.6), (-9, 4.9), (-8.4, 4.9), (-8, 4.4), (-7.4, 4.4), (-6.8, 4.9), (9, 4.9), (9, 4.4)], h, 0, n); move(c, f)
    b = lathe([(9, 4.45), (12, 4.4), (15, 3.7), (17.4, 2.4), (18.6, 0)], h, 0, n); move(b, f); return c, b


def build(path):
    g = Gun('pistol')
    # ---- frame
    fr = prof([(-40, 0), (-47, -4, 2), (-49, -9, 3), (-36, -15, 7), (-28, -20, 4), (12, -20, 4), (18, -33, 5), (24, -38, 6), (62, -39, 12), (71, -20, 5), (76, -15, 3), (138, -14, 4), (142, -8, 3), (142, 0)], 24)
    cut(fr, prof([(23, -9, 3), (24, -30, 7), (30, -34.5, 5), (60, -34.5, 9), (67, -16, 4), (64, -9, 3)], 40))
    cut(fr, box(-22, 130, -5, 3, 15.5), box(-24, 20, -40, 3, 15.5))
    cut(fr, join([box(84 + i * 12, 88.5 + i * 12, -17, -11.4, 40) for i in range(4)]))
    cut(fr, prof([(78, -9.5), (136, -9.5), (136, -6.8), (78, -6.8)], 3, 12.5), prof([(78, -9.5), (136, -9.5), (136, -6.8), (78, -6.8)], 3, -12.5))
    g.add('body', fr, 'polymer', 0.9)
    gr = loft(smooth_secs([dict(f=-8, h=-7, a=25.5, b=11.9, e=5, t=-8), dict(f=-9, h=-17, a=23.6, b=12.7, e=3.6, t=-13), dict(f=-11, h=-31, a=24, b=14.2, e=3.0, t=-16), dict(f=-18, h=-54, a=25.8, b=15.6, e=2.8, t=-17),
                           dict(f=-24.5, h=-75, a=25.0, b=15.4, e=2.8, t=-17), dict(f=-31, h=-96, a=26.8, b=15.8, e=3.0, t=-17), dict(f=-32.6, h=-101.5, a=27.2, b=15.8, e=3.0, t=-17)], 5), 36)
    w2 = box(-19, 19, -72, 70, 18.4); rot(w2, -17); move(w2, -18.5, -54); cut(gr, w2)
    g.add('body', gr, 'grip', 1.2, 3)
    # finger shelf, thumb rest, magazine button, slide catch, pins
    for s in (1, -1):
        g.add('body', prof([(24, -14, 2), (30, -9.5, 2), (42, -9.5, 2), (38, -14, 2)], 1.4, 12.2 * s), 'polymer', 0.4)
        for f, h, r in ((-8, -12, 2.0), (52, -6, 2.2), (17, -12.5, 1.7)): g.add('body', cyl(11.4 * s, 12.6 * s, r, h, n=20, axis='x', f=f), 'steel', 0.3)
    g.add('body', cyl(-15.6, -11, 4.2, -27, n=24, axis='x', f=17.5), 'black', 0.7)
    g.add('body', prof([(-4, -4.4, 1), (30, -4.4, 1.2), (30, -1.2, 1), (12, -1.2, 1), (10, 0.8, 1), (0, 0.8, 1)], 2.2, -13), 'black', 0.4)
    g.add('body', text('VESPER', 108, -4, 12.02, 5.2), 'white', 0)
    # ---- slide
    S = front([(-12.8, 0), (-12.8, 14.5, 1), (-9.4, 23.4, 2.4), (9.4, 23.4, 2.4), (12.8, 14.5, 1), (12.8, 0)], -39, 145)
    cut(S, front([(-8.2, -1), (-8.2, 17, 5), (8.2, 17, 5), (8.2, -1)], -22, 138))
    cut(S, cyl(100, 160, 7.6, 11))
    cut(S, prof([(-4, 9.5, 1.5), (47, 9.5, 1.5), (47, 40), (-4, 40)], 20, 7))
    ser = join([rot(box(-1.05, 1.05, -2, 40, 3, 13.1 * s), 14, at=(0, 10, 0)) for s in (1, -1)])
    cut(S, join([move(_dup(ser), -33 + i * 4.3) for i in range(6)] + [move(_dup(ser), 112 + i * 4.3) for i in range(6)])); bpy.data.objects.remove(ser)
    cut(S, prof([(60, 20.5, 2), (104, 20.5, 2), (108, 30), (56, 30)], 9))
    cut(S, box(-29, -21, 21, 30, 40))
    g.add('slide', S, 'black', 0.55)
    g.add('slide', box(-24, -21.5, 1, 17, 15), 'steel', 0.3)
    g.add('slide', prof([(-3.5, 11, 0.6), (13, 11, 0.6), (13, 15.6, 0.6), (-3.5, 15.6, 0.6)], 1.4, 12.4), 'bright', 0.3)
    # sights: a rear notch with two dots, a front post with one
    r = prof([(-31, 23), (-19.5, 23), (-20.5, 29.8, 1), (-29, 29.8, 2.4)], 19); cut(r, box(-40, 0, 25.6, 40, 3.8)); g.add('slide', r, 'steel', 0.4)
    for s in (1, -1): g.add('slide', cyl(-31.3, -30.3, 1.05, 27.2, 5.2 * s, 16), 'glow', 0)
    g.add('slide', prof([(128, 22.8), (139, 22.8), (137.5, 29.6, 0.8), (131.5, 29.6, 0.8)], 3.4), 'steel', 0.3)
    g.add('slide', cyl(130.6, 132, 1.15, 27.3, n=16), 'glow', 0)
    g.add('slide', text('P9 COMPACT', 78, 9.5, 12.82, 4.6), 'white', 0); g.add('slide', text('VESPER ARMS · DISTRICT', 76, 8.5, -12.82, 4.4, -1), 'white', 0)
    # ---- barrel, chamber block and the spring under it
    b = tube(20, 149, 7.0, 4.5, 11); g.add('barrel', b, 'bright', 0.7)
    ch = front([(-8, 2), (-8, 15.6, 3), (8, 15.6, 3), (8, 2)], -2, 45); cut(ch, cyl(-8, 60, 4.9, 11)); g.add('barrel', ch, 'steel', 0.5)
    g.add('barrel', cyl(18, 138, 3.6, 0.6, n=16), 'steel', 0.4)
    g.add('barrel', cyl(60, 61, 4.6, 11, n=20), 'bore', 0)
    # ---- trigger
    t = prof([(38, -7, 1.5), (46, -7, 1.5), (47, -14, 5), (43.5, -23, 6), (48, -32, 1.2), (44.8, -32.5, 1), (38.5, -23, 6), (39, -13, 5)], 7.4); g.add('trigger', t, 'black', 1.0, 3)
    g.add('trigger', prof([(46.4, -13, 1), (47.9, -13, 1), (46.4, -25, 3), (44.6, -22, 3)], 2.6), 'steel', 0.3); g.pivot('trigger', 42, -8)
    # ---- magazine (drawn in place, tipped with the grip)
    def tip(o): return move(rot(o, -17), -18.5, -54)
    m = box(-17.4, 17.4, -49, 45, 16.4); cut(m, box(-15.8, 15.8, -44, 50, 14.4))
    cut(m, join([cyl(-20, 20, 1.6, -30 + i * 13, n=14, axis='x', f=-9) for i in range(5)])); g.add('mag', tip(m), 'steel', 0.8)
    bp = prof([(-24, -49.5, 2), (-22, -58, 3), (25, -58, 3), (26, -49.5, 2)], 22.5); g.add('mag', tip(bp), 'polymer', 1.4, 3)
    g.add('mag', tip(box(-14, 14, 20, 24, 13.4)), 'red', 0.8)
    # the two rounds you can see on top are their own parts, so the magazine can look empty
    for i, (h, x) in enumerate(((44.5, 0),)):
        c, b = round9(-2, 0); 
        for o, mt in ((c, 'brass'), (b, 'copper')): rot(o, 17); move(o, 0, h, x); g.add('rounds', tip(o), mt, 0)
    for i, x in enumerate((3.2, -3.2)):
        c, b = round9(-2, 0)
        for o, mt in ((c, 'brass'), (b, 'copper')): rot(o, 17); move(o, 0, h - 8.2 * (i + 1), x); g.add('rounds', tip(o), mt, 0)
    g.pivot('mag', -18.5, -54); g.pivot('rounds', -18.5, -54)
    g.anchor('muzzle', 149, 11); g.anchor('eject', 22, 15, 12); g.anchor('grip', -18, -46); g.anchor('sight', -30, 27.2); g.anchor('well', -31, -90); g.anchor('rail_under', 108, -14); g.anchor('rear', -38, 12)
    g.finish(path)


def _dup(o):
    q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); return q


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
