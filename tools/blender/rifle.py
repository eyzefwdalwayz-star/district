"""LONGVIEW 30: a bolt-action marksman rifle in a wooden stock."""
from common import *


def build(path):
    g = Gun('rifle')
    # stock: one long loft, thin at the wrist, deep at the butt
    S = [dict(f=-300, h=-58, a=62, b=19, e=3.2, t=94), dict(f=-240, h=-50, a=52, b=19.5, e=3.0, t=92), dict(f=-170, h=-38, a=36, b=18.6, e=2.6, t=90), dict(f=-120, h=-32, a=24, b=17, e=2.4, t=88), dict(f=-86, h=-28, a=19.4, b=16.8, e=2.4, t=88), dict(f=-50, h=-26, a=20, b=18.6, e=2.8, t=90), dict(f=0, h=-26, a=21, b=20.5, e=3.4, t=90), dict(f=110, h=-26, a=20, b=21, e=3.4, t=90), dict(f=220, h=-24, a=18, b=20, e=2.8, t=90), dict(f=330, h=-20, a=14.6, b=17.4, e=2.6, t=90), dict(f=372, h=-17, a=11.5, b=14.4, e=2.6, t=90), dict(f=384, h=-15.5, a=8, b=11, e=2.6, t=90)]
    st = loft(smooth_secs(S, 4), 36)
    gp = loft(smooth_secs([dict(f=-66, h=-28, a=25, b=15.4, e=2.6, t=-26), dict(f=-80, h=-54, a=22, b=16.6, e=2.5, t=-24), dict(f=-92, h=-82, a=22, b=17, e=2.5, t=-20), dict(f=-100, h=-108, a=24, b=17.4, e=2.6, t=-18), dict(f=-102, h=-115, a=23.4, b=16.6, e=2.8, t=-18)], 5), 32)
    fuse(st, gp); cut(st, cyl(-62, 420, 14.4, 0, n=32)); cut(st, box(-62, 116, -10, 30, 25)); cut(st, box(36, 108, -80, 0, 16)); g.add('body', st, 'wood', 1.4, 2)
    ck = loft([dict(f=-222, h=-1, a=11, b=16, e=3, t=90), dict(f=-140, h=-1, a=11, b=15.6, e=3, t=90)], 28); g.add('body', ck, 'polymer', 3, 3)
    bp = loft([dict(f=-317, h=-62, a=61, b=18.4, e=3.4, t=94), dict(f=-313, h=-62, a=63, b=19.6, e=3.2, t=94), dict(f=-300, h=-58, a=62.6, b=19.6, e=3.2, t=94)], 36); g.add('body', bp, 'rubber', 1, 2)
    # receiver
    rc = lathe([(-62, 13), (-58, 15), (118, 15), (124, 13)], n=36); cut(rc, cyl(-80, 140, 9.2, 0, n=28)); cut(rc, prof([(26, -3, 3), (104, -3, 3), (104, 40), (26, 40)], 26, 9)); cut(rc, prof([(-46, 2, 1), (-4, 2, 1), (-4, 40), (-46, 40)], 11, 9)) ; g.add('body', rc, 'steel', .7)
    g.add('body', rail(-40, 112, 14.6), 'black', .4)
    # bolt with a turned-down handle
    b = cyl(-86, 96, 8.8, 0, n=28); g.add('bolt', b, 'bright', .6); g.add('bolt', lathe([(-106, 9), (-102, 11.4), (-84, 11.4), (-80, 10)], n=28), 'steel', .8)
    g.add('bolt', rot(cyl(6, 46, 4.6, 0, n=20, axis='x', f=-30), 28, 'f'), 'bright', .8); kn = lathe([(43, 0), (43, 5), (48, 9), (56, 10.6), (62, 8), (65, 0)], 0, 0, 24, 'x', -30); g.add('bolt', rot(kn, 28, 'f'), 'black', .5)
    g.pivot('bolt', -30, 0)
    # barrel and brake
    g.add('body', lathe([(116, 14), (150, 13.4), (230, 11.4), (610, 9.4)], n=32), 'steel', .5)
    mz = lathe([(606, 10.4), (609, 12.6), (660, 12.6), (664, 11)], n=32); cut(mz, cyl(612, 690, 5, 0, n=20)); cut(mz, *[prof([(616 + i * 15, -5, 3), (625 + i * 15, -5, 3), (625 + i * 15, 5, 3), (616 + i * 15, 5, 3)], 60) for i in range(3)]); g.add('body', mz, 'steel', .6); g.add('body', cyl(612, 613, 4.9, 0, n=20), 'bore', 0)
    # guard, trigger, floor metal
    gd = prof([(-52, -44, 3), (-46, -72, 10), (0, -72, 10), (8, -46, 3), (30, -44, 2), (30, -48, 2), (110, -48, 2), (110, -42, 1), (-52, -40, 1)], 13); cut(gd, prof([(-45, -47, 3), (-41, -66.6, 8), (-4, -66.6, 8), (2, -47, 3)], 40)); cut(gd, box(36, 108, -80, 0, 12.8)); g.add('body', gd, 'steel', 1.3, 3)
    trigger(g, -20, -46, .95, 'bright'); g.add('body', prof([(24, -48, 2), (32, -48, 2), (32, -62, 3), (27, -62, 3)], 8), 'steel', 1)
    mg = prof([(37, -8), (107, -8), (108, -92, 2), (38, -92, 2)], 12); cut(mg, prof([(39, 0), (105, 0), (106, -86), (40, -86)], 10.4)); 
    for s in (1, -1): cut(mg, *[prof([(50 + i * 18, -54, 2), (58 + i * 18, -54, 2), (58 + i * 18, -86, 2), (50 + i * 18, -86, 2)], 1.4, 6 * s) for i in range(3)])
    g.add('mag', mg, 'steel', .8); g.add('mag', prof([(34, -91, 2), (34, -98, 3), (111, -98, 3), (111, -91, 2)], 16), 'polymer', 1.4, 3); g.add('mag', box(42, 102, -14, -17, 9), 'red', .4)
    rounds(g, lambda: rifle_round(50, 5.6, 3.7, 62, 14), 64, -7, 0, 2, 8.4, 0); g.pivot('mag', 72, -12); g.pivot('rounds', 72, -12)
    # iron sights for when the scope is off, sling studs
    g.add('body', prof([(585, 8), (606, 8), (602, 30, 1), (596, 30, 1)], 3), 'steel', .4); g.add('body', cyl(594.8, 595.8, 1.2, 28.4, n=14), 'glow', 0)
    a = prof([(-38, 22), (-24, 22), (-26, 32, 2), (-34, 32, 2)], 13); cut(a, box(-60, 0, 27.4, 60, 3)); g.add('body', a, 'black', .5)
    for f, h in ((-230, -92), (352, -32)): g.add('body', tube(-1.6, 1.6, 9, 6.4, h, 0, 20, 'x', f), 'steel', .5)
    g.add('body', text('LONGVIEW 30', 60, -5.6, -15.0, 6.4, -1), 'white', 0) if False else None
    g.anchor('muzzle', 664, 0); g.anchor('eject', 60, 6, 10); g.anchor('grip', -88, -72); g.anchor('sight', -32, 28.4); g.anchor('well', 72, -46); g.anchor('fore', 215, -34); g.anchor('butt', -314, -60); g.anchor('rail_top', 40, 22.6); g.anchor('knob', -30, -24, 47)
    g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
