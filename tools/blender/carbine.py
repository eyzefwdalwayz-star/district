"""HALCYON C5: the all-round carbine. T-shaped charging handle at the back, curved magazine, long accessory rail."""
from common import *


def build(path):
    g = Gun('carbine')
    # upper receiver with the ejection port on the right
    u = front([(-13.5, -16, 1), (-13.5, 10, 4), (-9, 22, 2), (9, 22, 2), (13.5, 10, 4), (13.5, -16, 1)], -54, 136)
    cut(u, cyl(-70, 150, 9.6, 0)); cut(u, prof([(30, -8, 2), (92, -8, 2), (92, 8, 2), (30, 8, 2)], 14, 12)); g.add('body', u, 'black', .8)
    g.add('body', rail(-52, 134, 21), 'black', .4)
    g.add('body', prof([(94, -10, 2), (108, -10, 3), (102, 9, 3), (94, 9, 2)], 5, 14.4), 'black', 1)     # brass deflector
    g.add('cover', prof([(31, -8.4, 1), (91, -8.4, 1), (91, -6, 1), (31, -6, 1)], 13, 19), 'black', .3); g.pivot('cover', 60, -8, 13.6)
    b = cyl(-28, 88, 9.1, 0, n=28); cut(b, box(70, 74, 4, 20, 40)); g.add('bolt', b, 'steel', .7); g.add('bolt', cyl(88, 94, 6.6, 0, n=24), 'bright', .5)
    # lower receiver
    lo = prof([(-60, -14), (-60, -32, 6), (-32, -40, 5), (-9, -40), (-8, -67, 6), (44, -67, 7), (49, -46, 2), (49, -76, 2), (117, -71, 2), (119, -14)], 23)
    cut(lo, prof([(-2, -40, 3), (1, -61.5, 6), (39, -61.5, 6), (44, -41, 3)], 60)); mw = prof([(50, -80), (50, -10), (116, -10), (116, -80)], 22.6); 
    fuse(lo, prof([(47.5, -30, 6), (47.5, -78, 2), (119, -73, 2), (121, -24, 6), (84, -20, 14)], 30)); cut(lo, mw); g.add('body', lo, 'polymer', 1.1)
    for f, h, r in ((-46, -24, 3.2), (108, -22, 3.2), (12, -28, 2.0), (34, -30, 2.0)):
        for s in (1, -1): g.add('body', cyl(11.4 * s, (13 if f < 50 else 15.8) * s, r, h, n=20, axis='x', f=f), 'steel', .4)
    g.add('body', cyl(14.5, 17.4, 5.2, -36, n=24, axis='x', f=44), 'black', .8)                             # magazine button
    g.add('catch', prof([(48, -14, 3), (60, -14, 3), (60, -26, 3), (55, -44, 3), (49, -44, 3)], 2.6, -14.6), 'steel', .7, pivot=(54, -24, -14))
    s_ = cyl(-15.6, -11, 5.4, -27, n=24, axis='x', f=-20); g.add('selector', s_, 'black', .6, pivot=(-20, -27, -13)); g.add('selector', prof([(-22.6, -26, 2.4), (-17, -23.5, 2.4), (-1, -24, 2.4), (-1, -29, 2.4), (-17, -31, 2.4)], 2.8, -16), 'black', .9)
    g.add('body', text('SAFE', -20, -18.6, -11.55, 3.2, -1), 'white', 0); g.add('body', text('AUTO', -20, -36.4, -11.55, 3.2, -1), 'white', 0); g.add('body', text('SEMI', 6, -27, -11.55, 3.2, -1), 'white', 0)
    g.add('body', text('HALCYON C5', 84, -38, -15.1, 6.2, -1), 'white', 0); g.add('body', text('5.56', 84, -48, -15.1, 4.4, -1), 'white', 0); g.add('body', text('HALCYON', 84, -40, 15.1, 6.2), 'white', 0)
    pgrip(g, -20, -38); trigger(g, 20, -40)
    # handguard: eight sided, hollow, slotted
    hg = front([(-21, -10, 2), (-21, 10, 2), (-11, 21, 2), (11, 21, 2), (21, 10, 2), (21, -10, 2), (11, -23, 2), (-11, -23, 2)], 138, 345)
    cut(hg, cyl(120, 360, 16.5, 0)); sl = []
    for i in range(5):
        c = 162 + i * 38
        sl += [prof([(c - 13, -3.6, 3.5), (c + 13, -3.6, 3.5), (c + 13, 3.6, 3.5), (c - 13, 3.6, 3.5)], 90, seg=2)]
        for a in (47, -47): sl.append(rot(prof([(c - 13, -3.4, 3.3), (c + 13, -3.4, 3.3), (c + 13, 3.4, 3.3), (c - 13, 3.4, 3.3)], 40, 24, 2), a, 'f'))
        for a in (133, -133): sl.append(rot(prof([(c - 13, -3.4, 3.3), (c + 13, -3.4, 3.3), (c + 13, 3.4, 3.3), (c - 13, 3.4, 3.3)], 40, 24, 2), a, 'f'))
    for x in sl: cut(hg, x)
    g.add('body', hg, 'black', .6, 1); g.add('body', rail(136, 344, 20.5), 'black', .4)
    g.add('body', tube(128, 139, 19, 12, 0), 'steel', .8); g.add('body', rail(300, 340, -22, up=-1), 'black', .4)
    # barrel, gas tube, muzzle device
    g.add('body', lathe([(130, 10.5), (240, 10.5), (244, 8.6), (398, 8.6)], n=28), 'steel', .4); g.add('body', cyl(140, 262, 2.6, 13, n=12), 'bright', .2)
    mz = lathe([(396, 9.6), (400, 11), (446, 11), (450, 9.8)], n=32); cut(mz, cyl(410, 470, 4.2, 0, n=20))
    for a in (0, 60, 120): cut(mz, rot(prof([(412, -1.8, 1.7), (440, -1.8, 1.7), (440, 1.8, 1.7), (412, 1.8, 1.7)], 40), a, 'f'))
    g.add('body', mz, 'black', .6); g.add('body', cyl(411, 412, 4.1, 0, n=20), 'bore', 0)
    # buffer tube and stock
    g.add('body', cyl(-196, -58, 14.6, -1, n=32), 'black', .8); g.add('body', lathe([(-66, 17.5), (-58, 17.5)], -1, n=32), 'steel', .8)
    st = prof([(-98, 16, 6), (-236, 19, 10), (-246, 10, 6), (-250, -104, 6), (-240, -108, 5), (-222, -92, 14), (-176, -26, 18), (-104, -24, 6)], 35)
    cut(st, prof([(-186, -34, 8), (-232, -78, 8), (-234, -24, 6)], 60)); cut(st, prof([(-116, -20, 3), (-168, -20, 3), (-168, -30, 3), (-116, -30, 3)], 60)) if False else None
    for s in (1, -1): cut(st, prof([(-116, -2, 3), (-216, -2, 3), (-216, 5, 3), (-116, 5, 3)], 4, 18 * s))
    g.add('body', st, 'polymer', 3.2, 3)
    bp = prof([(-245, 17, 6), (-258, 12, 8), (-262, -98, 10), (-250, -107, 4)], 36); cut(bp, *[box(-280, -258.5, -90 + i * 16, -84 + i * 16, 60) for i in range(6)]); g.add('body', bp, 'rubber', 2, 3)
    # charging handle
    ch = prof([(-70, 11.5, 2), (-58, 11.5, 2), (-58, 18.5, 2), (-70, 18.5, 2)], 50); g.add('charge', ch, 'black', 1.6, 3, pivot=(-60, 15, 0)); g.add('charge', box(-60, 40, 13, 17, 10), 'black', .4)
    # magazine
    mg = prof(curved(83, -20, -172, 58, 8, 20), 21); cut(mg, prof(curved(83, -10, -160, 54, 8, 20), 18.6))
    for s in (1, -1):
        for i in range(3): cut(mg, prof(curved(83 + (i - 1) * 15, -84, -158, 5, 5, 13), 1.6, 10.6 * s))
    g.add('mag', mg, 'grey', 1.2); bt = move(rot(prof([(-32, 0, 2), (-32, -8, 3), (32, -8, 3), (32, 0, 2)], 24), 12), 111, -172); g.add('mag', bt, 'black', 1.4, 3)
    g.add('mag', prof([(58, -26), (108, -26), (108, -30), (58, -30)], 17), 'red', .4)
    rounds(g, lambda: rifle_round(43, 4.75, 3.1, 50, 14), 76, -16, 0, 2, 7.5, 4.4); g.pivot('mag', 83, -20); g.pivot('rounds', 83, -20)
    ironsights(g, -40, 326, 29)
    g.anchor('muzzle', 450, 0); g.anchor('eject', 60, 0, 14); g.anchor('well', 84, -74); g.anchor('fore', 235, -14); g.anchor('butt', -260, -40); g.anchor('rail_top', 40, 29); g.anchor('rail_under', 318, -30); g.anchor('rail_side', 300, 0, 21)
    g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
