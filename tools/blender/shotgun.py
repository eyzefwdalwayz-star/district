"""BRUISER 12: a pump shotgun. Shells go up into the tube one by one."""
from common import *


def shell_(n=18):
    a = lathe([(-32, 0), (-32, 11), (-30.4, 11.2), (-30, 10.3), (-14, 10.3), (-14, 10.1)], 0, 0, n); b = lathe([(-14, 10.05), (29, 10.05), (31, 8.6), (31.6, 5), (30, 0)], 0, 0, n); c = cyl(-32.3, -31.9, 3, 0, n=12); return (a, 'brass'), (b, 'shell'), (c, 'copper')


def build(path):
    g = Gun('shotgun')
    rc = front([(-15.5, -30, 2), (-15.5, 8, 5), (-9, 16, 6), (9, 16, 6), (15.5, 8, 5), (15.5, -30, 2)], -58, 152)
    cut(rc, cyl(-30, 170, 12, 0, n=28)); cut(rc, prof([(34, -9, 4), (108, -9, 4), (108, 9, 4), (34, 9, 4)], 16, 15)); cut(rc, prof([(26, -60), (112, -60), (112, -16, 3), (26, -16, 3)], 24)); g.add('body', rc, 'black', 1.1, 3)
    g.add('body', rail(-34, 132, 15.4), 'black', .4)
    bl = cyl(-26, 98, 11.6, 0, n=28); g.add('bolt', bl, 'bright', .8); g.add('bolt', cyl(98, 101, 8, 0, n=20), 'steel', .5)
    g.add('gate', prof([(32, -25, 2), (108, -25, 2), (104, -21.4, 1), (36, -21.4, 1)], 22), 'steel', .8, pivot=(32, -23, 0))
    # trigger plate and guard
    gd = prof([(-44, -28), (-40, -34, 4), (-6, -36, 3), (-4, -62, 10), (40, -62, 10), (44, -36, 3), (56, -34, 4), (58, -28)], 15); cut(gd, prof([(0, -37, 3), (2, -56.6, 7), (35, -56.6, 7), (39, -37, 3)], 40)); g.add('body', gd, 'black', 1.4, 3)
    trigger(g, 19, -36); g.add('body', cyl(-9.4, 9.4, 3.2, -33, n=18, axis='x', f=-18), 'accent', .5)
    g.add('body', prof([(44, -40, 2), (56, -38, 2), (54, -46, 3), (46, -47, 3)], 6), 'steel', .8)
    # stock with a full pistol grip shape cut from one piece of polymer
    st = prof([(-46, 7, 6), (-58, 8, 3), (-120, -6, 40), (-268, -10, 8), (-280, -20, 8), (-284, -128, 8), (-272, -134, 6), (-170, -80, 50), (-92, -56, 24), (-76, -84, 12), (-90, -124, 9), (-54, -134, 9), (-38, -72, 24), (-30, -36, 6), (-40, -26, 4)], 33)
    cut(st, prof([(-140, -34, 16), (-190, -40, 16), (-190, -70, 14), (-150, -58, 14)], 60)); g.add('body', st, 'polymer', 7, 4, 50)
    for s in (1, -1): g.add('body', _panel(s), 'grip', .5)
    bp = prof([(-279, -14, 7), (-298, -20, 10), (-302, -122, 12), (-280, -130, 6)], 34); cut(bp, *[box(-320, -298.6, -112 + i * 15, -107 + i * 15, 60) for i in range(6)]); g.add('body', bp, 'rubber', 3, 3)
    # barrel, tube, clamp, heat shield
    b = lathe([(140, 14.4), (170, 13.2), (560, 12.4)], n=32); cut(b, cyl(400, 600, 9.4, 0, n=28)); g.add('body', b, 'steel', .8); g.add('body', cyl(405, 406, 9.3, 0, n=24), 'bore', 0)
    g.add('body', lathe([(140, 13), (498, 13), (500, 14.6), (520, 14.6), (524, 11), (526, 0)], -29, n=32), 'steel', .7)
    g.add('body', prof([(476, -44, 5), (490, -44, 5), (490, 15, 5), (476, 15, 5)], 9), 'black', 1); 
    for h, r in ((0, 15.6), (-29, 17)): g.add('body', tube(476, 490, r, r - 3.6, h, n=28), 'black', .5)
    hs = tube(168, 380, 18.6, 17, 0, n=32); cut(hs, box(100, 500, -40, -5.5, 60)); 
    for a in (-52, 0, 52): cut(hs, join([rot(prof([(184 + i * 32, 0, 3), (206 + i * 32, 0, 3), (206 + i * 32, 40, 3), (184 + i * 32, 40, 3)], 7, seg=2), a, 'f') for i in range(6)]))
    g.add('body', hs, 'black', .3, 1)
    # sights: a ghost ring on the rail and a tall front blade
    a = prof([(-24, 23), (-8, 23), (-10, 43, 3), (-17, 43, 3)], 17); cut(a, cyl(-40, 20, 4.4, 35, n=20)); g.add('body', a, 'black', .7)
    for s in (1, -1): g.add('body', prof([(530, 9), (550, 9), (546, 24, 2), (534, 24, 2)], 2, 6.4 * s), 'black', .5)
    g.add('body', prof([(526, 8), (554, 8), (554, 14, 2), (526, 14, 2)], 17), 'black', .8); g.add('body', prof([(533, 12), (548, 12), (545, 35, .8), (540, 35, .8)], 2.6), 'steel', .3); g.add('body', cyl(539.2, 540.2, 1.4, 33.4, n=14), 'glow', 0)
    g.add('body', text('BRUISER 12', 74, -3, -15.55, 8.4, -1), 'white', 0); g.add('body', text('12 GA', 128, -22, 15.55, 5.6), 'white', 0)
    # pump: ribbed fore-end with two action bars
    pr = [(210, 18), (214, 20.4)]
    for i in range(9): f = 222 + i * 15; pr += [(f, 21.6), (f + 8, 21.6), (f + 10, 19.4), (f + 13, 19.4)]
    pr += [(360, 21.4), (366, 18.4)]
    p = lathe(pr, -29, n=32); cut(p, cyl(190, 390, 14, -29, n=28)); cut(p, box(190, 390, -19.4, 20, 60)); g.add('pump', p, 'polymer', .9)
    for s in (1, -1): g.add('pump', prof([(96, -23, 1), (214, -23, 1), (214, -17, 1), (96, -17, 1)], 2.4, 13.4 * s), 'steel', .4)
    g.pivot('pump', 288, -29)
    # side saddle with four spare shells
    g.add('body', prof([(-46, -20, 3), (32, -20, 3), (32, 2, 3), (-46, 2, 3)], 4, -17), 'black', 1)
    g.anchor('muzzle', 560, 0); g.anchor('eject', 70, 2, 16); g.anchor('grip', -62, -86); g.anchor('sight', -16, 35); g.anchor('well', 70, -32); g.anchor('fore', 288, -36); g.anchor('butt', -298, -70); g.anchor('rail_top', 30, 23.4); g.anchor('rail_under', 512, -44)
    for i in range(4): g.anchor('saddle%d' % i, -36 + i * 20, -9, -30)
    g.finish(path)


def _panel(s):
    o = prof([(-68, -72, 8), (-44, -70, 8), (-58, -122, 8), (-81, -118, 8)], 2.2, 16.2 * s); return o


def shell(path):
    g = Gun('shell')
    for o, m in shell_(20): g.add('body', o, m, 0)
    g.anchor('grip', 0, 0); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1]); shell(sys.argv[-1].replace('shotgun', 'shell'))
