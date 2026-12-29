"""A heavy old V-twin: the engine fills the frame, the tank sits on it, the seat is low between tank and mudguard. Forks, bars, lamp and dial turn together."""
from ride import *

HEAD, RAKE = (468, 880, 0), 29                 # where the forks turn, and how far they lean
RW, R = -770, 327                              # rear axle, wheel radius
CRANK = (12, 335)


def ax(d, off=0, x=0):
    """a point on the forks: d down from the head, off in front of it"""
    a = math.radians(RAKE); return (HEAD[0] + math.sin(a) * d + math.cos(a) * off, HEAD[1] - math.cos(a) * d + math.sin(a) * off, x)


FW = ax(660, 50)[0]


def build(path):
    g = Gun('moto', 200.0); A = g.add; fk = dict(pivot=HEAD)
    side = lambda s: (lambda o: o if s > 0 else flip(o))
    def bar(p, r=17, m='black', part='body', bend=70, n=16): A(part, sweep(bends(p, bend, 7), r, r, 2, n), m, 0)
    def pipe(p, r, m='bright', n=20, taper=None, part='body'): A(part, sweep(curve(p, 8), r, r, 2, n, taper=taper), m, 0)
    # ---- tank: a long drop, wide in front of the knees, on top of the frame
    T = [dict(f=452, h=858, a=40, b=52, e=2.2), dict(f=436, h=858, a=68, b=88, e=2.3), dict(f=360, h=852, a=96, b=140, e=2.4), dict(f=240, h=842, a=101, b=158, e=2.5), dict(f=110, h=822, a=92, b=142, e=2.5), dict(f=-10, h=792, a=66, b=102, e=2.5), dict(f=-80, h=768, a=38, b=62, e=2.4)]
    t = along(T, 48, 7); cut(t, box(-140, 480, 690, 800, 86)); A('body', t, 'paint2', 3, 2, 60)
    A('body', loft([dict(f=f, h=h, a=7, b=b, e=3.2, t=90) for f, h, b in ((405, 946, 22), (380, 951, 32), (240, 944, 34), (110, 915, 30), (0, 858, 22), (-50, 826, 14))], 20), 'black', 0)
    A('body', lathe([(940, 0), (940, 37), (956, 38), (964, 32), (967, 0)], 0, 0, 36, 'h', 300), 'bright', 0)
    for s in (-1, 1):
        A('body', sweep(curve([(425, 838, s * 108), (350, 832, s * 140), (240, 822, s * 158.5), (110, 806, s * 142), (0, 782, s * 104)], 7), 3, 5, 2.4, 8), 'cream', 0)
    # ---- seat: a deep bucket, and a pad behind it
    S = [dict(f=-46, h=764, a=26, b=70, e=3), dict(f=-90, h=742, a=42, b=108, e=3), dict(f=-190, h=708, a=46, b=150, e=3.2), dict(f=-300, h=706, a=50, b=168, e=3.2), dict(f=-392, h=742, a=62, b=160, e=3), dict(f=-440, h=766, a=52, b=136, e=3), dict(f=-462, h=768, a=26, b=106, e=2.8)]
    A('body', along(S, 40, 6), 'brown', 0)
    P = [dict(f=-470, h=752, a=18, b=74, e=3), dict(f=-500, h=758, a=32, b=100, e=3), dict(f=-620, h=766, a=34, b=104, e=3), dict(f=-740, h=750, a=30, b=92, e=3), dict(f=-775, h=742, a=16, b=66, e=3)]
    A('body', along(P, 32, 5), 'brown', 0)
    for i in range(5): f = -160 - 48 * i; A('body', sweep(curve([(f, 716 + i, -152 - 3 * i), (f, 744 + i * i * 1.2, -100), (f, 751.5 + i * i * 1.9, 0), (f, 744 + i * i * 1.2, 100), (f, 716 + i, 152 + 3 * i)], 6), 4, 4, 2, 6), 'brown', 0)
    A('body', along([dict(f=-60, h=726, a=18, b=66, e=4), dict(f=-200, h=668, a=16, b=138, e=4), dict(f=-400, h=690, a=18, b=140, e=4), dict(f=-450, h=716, a=14, b=112, e=4)], 28, 5), 'black', 0)
    # ---- frame: a spine under the tank, a cradle round the engine, a triangle behind it
    A('body', sweep([ax(-62), ax(118)], 39, 39, 2, 28), 'black', 3); A('body', sweep([ax(-66), ax(-50)], 45, 45, 2, 28), 'bright', 2); A('body', sweep([ax(106), ax(122)], 45, 45, 2, 28), 'bright', 2)
    bar([ax(-10), (250, 806, 0), (-110, 706, 0), (-270, 560, 0), (-296, 372, 0)], 27, bend=120)
    for s in (-1, 1):
        bar([ax(70, 0, s * 20), (372, 520, s * 84), (300, 196, s * 104), (-246, 190, s * 112), (-306, 372, s * 118), (-250, 640, s * 104), (-90, 722, s * 60)], 18, bend=110)
        bar([(-150, 690, s * 92), (-330, 655, s * 128), (-560, 640, s * 134)], 17); bar([(-300, 380, s * 118), (-470, 640, s * 130)], 14)
        A('body', side(s)(prof([(-262, 330, 26), (-262, 420, 26), (-336, 420, 26), (-336, 330, 26)], 30, 112)), 'black', 5, 3)       # pivot plates
        A('body', sweep(bends([(-290, 372, s * 118), (-460, 352, s * 138), (RW - 34, R, s * 138)], 120, 6), 15, 27, 5, 18), 'black', 0); A('body', side(s)(cyl(116, 162, 24, R, 0, 24, 'x', RW)), 'bright', 3)
        # shocks: a cover above, the spring below
        lo, hi = Vector((-672, 372, s * 168)), Vector((-520, 640, s * 164)); q = lambda u: tuple(lo.lerp(hi, u)); A('body', sweep([q(0), q(.98)], 13, 13, 2, 16), 'bright', 0); A('body', sweep([q(.52), q(.97)], 33, 33, 2, 26), 'bright', 3); A('body', sweep([q(.06), q(.13)], 33, 33, 2, 26), 'bright', 2)
        d = (hi - lo).normalized(); n1 = d.cross(Vector((0, 0, 1))).normalized(); n2 = d.cross(n1); A('body', sweep([tuple(lo.lerp(hi, .12 + .42 * i / 72) + n1 * 25 * math.cos(i / 72 * 2 * math.pi * 6) + n2 * 25 * math.sin(i / 72 * 2 * math.pi * 6)) for i in range(73)], 5.5, 5.5, 2, 7, (0, 0, 1)), 'black', 0)
        A('body', side(s)(join([cyl(138, 176, 17, 372, 0, 16, 'x', -672), cyl(130, 176, 17, 640, 0, 16, 'x', -520)])), 'bright', 2)
    # ---- what fills the gap under the seat: oil tank, battery, side covers
    A('body', along([dict(f=-128, h=560, a=70, b=96, e=3.4), dict(f=-150, h=560, a=96, b=122, e=3.6), dict(f=-240, h=556, a=108, b=132, e=3.8), dict(f=-318, h=552, a=92, b=128, e=3.6), dict(f=-342, h=552, a=60, b=100, e=3.2)], 36, 5), 'paint2', 0)
    for s in (-1, 1): A('body', side(s)(cyl(128, 142, 34, 572, 0, 32, 'x', -236)), 'bright', 4, 3); A('body', side(s)(cyl(140, 146, 22, 572, 0, 28, 'x', -236)), 'black', 1.5)
    # ---- engine: crankcase, two big barrels in a V, covers left and right
    c = CRANK; A('body', along([dict(f=214, h=316, a=66, b=86, e=3), dict(f=184, h=322, a=106, b=108, e=3.2), dict(f=40, h=330, a=126, b=118, e=3.4), dict(f=-120, h=332, a=116, b=116, e=3.4), dict(f=-250, h=338, a=100, b=108, e=3.2), dict(f=-292, h=342, a=62, b=86, e=3)], 40, 5), 'grey', 0)
    for tilt in (-23, 23):
        put = lambda o: move(rot(o, tilt), c[0], c[1]); A('body', put(prof([(-82, 96, 20), (82, 96, 20), (82, 132, 8), (-82, 132, 8)], 176)), 'grey', 5, 3)
        A('body', put(lathe([(130, 0), (130, 66), (330, 66), (330, 0)], 0, 0, 40, 'h')), 'soft', 0)
        fins = []
        for i in range(10): r = 92 - .5 * abs(i - 4); h0 = 138 + 14.6 * i; fins.append(lathe([(h0, 40), (h0, r - 2), (h0 + 1.6, r), (h0 + 4.4, r), (h0 + 6, r - 2), (h0 + 6, 40)], 0, 0, 44, 'h'))
        A('body', put(join(fins)), 'black', 0); A('body', put(join([lathe([(138 + 14.6 * i + 1.7, 91.6 - .5 * abs(i - 4)), (138 + 14.6 * i + 1.7, 92.8 - .5 * abs(i - 4)), (138 + 14.6 * i + 4.3, 92.8 - .5 * abs(i - 4)), (138 + 14.6 * i + 4.3, 91.6 - .5 * abs(i - 4))], 0, 0, 44, 'h') for i in range(10)])), 'bright', 0)
        for i in range(4): A('body', put(prof([(-88 + 3 * i, 286 + 13 * i, 22), (88 - 3 * i, 286 + 13 * i, 22), (88 - 3 * i, 292.5 + 13 * i, 3), (-88 + 3 * i, 292.5 + 13 * i, 3)], 172 - 5 * i)), 'black', 1)
        A('body', put(prof([(-74, 336, 10), (74, 336, 10), (68, 392, 34), (-68, 392, 34)], 148)), 'bright', 12, 4)
        for s in (-1, 1): A('body', put(cyl(70, 77, 26, 362, 0, 24, 'x') if s > 0 else flip(cyl(70, 77, 26, 362, 0, 24, 'x'))), 'black', 2)
        A('body', put(join([sweep([(sf * 26, 120, 100), (sf * 34, 338, 78)], 10, 10, 2, 14) for sf in (-1, 1)])), 'bright', 0)                        # push rods
    A('body', lathe([(108, 0), (108, 104), (132, 104), (142, 96), (148, 78), (150, 0)], 330, 0, 48, 'x', 20), 'bright', 0); A('body', cyl(146, 154, 46, 330, 0, 36, 'x', 20), 'black', 2); A('body', cyl(150, 157, 30, 330, 0, 32, 'x', 20), 'bright', 2)
    A('body', prof([(-60, 250, 30), (-60, 410, 30), (-250, 410, 40), (-250, 262, 40)], 40, 118), 'bright', 10, 4)
    A('body', flip(prof([(140, 236, 104), (140, 432, 104), (-270, 424, 88), (-270, 262, 88)], 78, 146)), 'bright', 16, 5); A('body', flip(cyl(180, 192, 68, 334, 0, 44, 'x', 44)), 'black', 3); A('body', flip(cyl(184, 197, 46, 334, 0, 40, 'x', 44)), 'bright', 3); A('body', flip(cyl(180, 191, 48, 342, 0, 40, 'x', -186)), 'black', 3)
    for q in ((112, 414), (112, 254), (-60, 420), (-60, 250), (-240, 408), (-240, 278)): A('body', flip(cyl(182, 190, 6.5, q[1], 0, 6, 'x', q[0])), 'steel', 0)
    A('body', cyl(96, 178, 74, 604, 0, 48, 'x', 12), 'bright', 14, 5); A('body', cyl(174, 183, 46, 604, 0, 44, 'x', 12), 'black', 3); A('body', cyl(178, 186, 28, 604, 0, 36, 'x', 12), 'bright', 2); A('body', cyl(-60, 110, 34, 604, 0, 28, 'x', 12), 'black', 2)     # air cleaner in the V
    # ---- pipes, both on the right, one above the other
    pipe([(196, 632, 26), (262, 640, 70), (330, 560, 142), (322, 400, 184), (238, 268, 204), (80, 240, 208), (-160, 240, 210), (-300, 246, 210)], 25); pipe([(-122, 640, 66), (-150, 600, 150), (-146, 500, 196), (-176, 408, 212), (-260, 366, 214), (-340, 354, 214)], 25)
    A('body', sweep([(188, 626, 18), (212, 636, 34)], 36, 36, 2, 22), 'bright', 2)
    muf = lambda u: .54 + .46 * min(1, u * 7) - .2 * max(0, (u - .86) / .14)
    pipe([(-290, 246, 210), (-420, 249, 211), (-700, 258, 214), (-960, 268, 216)], 47, n=28, taper=muf); pipe([(-330, 355, 214), (-450, 352, 216), (-720, 364, 220), (-980, 378, 222)], 47, n=28, taper=muf)
    A('body', sweep([(-948, 267, 216), (-963, 268, 216)], 24, 24, 2, 18), 'bore', 0); A('body', sweep([(-968, 377, 222), (-983, 378, 222)], 24, 24, 2, 18), 'bore', 0)
    A('body', prof([(-560, 246, 10), (-520, 246, 10), (-500, 420, 10), (-540, 420, 10)], 10, 170), 'black', 2)
    # ---- foot boards, pedals
    for s in (-1, 1):
        w = 252 if s > 0 else 236; A('body', side(s)(prof([(250, 268, 5), (262, 288, 5), (238, 286, 4), (-10, 262, 4), (-10, 252, 4), (236, 274)], 96, w)), 'black', 3, 2); A('body', side(s)(join([move(prof([(-6, 0), (6, 0), (5, 7, 2), (-5, 7, 2)], 78, w), 12 + 30 * i, 264 + 2.6 * i) for i in range(8)])), 'rubber', 0)
        A('body', side(s)(join([sweep([(200, 214, 100), (200, 262, w - 20)], 10, 10), sweep([(40, 206, 104), (40, 252, w - 20)], 10, 10)])), 'black', 0)
    A('body', sweep(bends([(60, 236, 170), (190, 246, 190), (272, 316, 236)], 40), 8, 8), 'bright', 0); A('body', prof([(250, 318, 6), (300, 330, 6), (302, 342, 6), (250, 330, 6)], 66, 240), 'rubber', 2)
    A('body', sweep(bends([(130, 330, -190), (240, 336, -204), (300, 330, -232)], 40), 7, 7), 'bright', 0); A('body', cyl(-262, -212, 12, 330, 0, 16, 'x', 300), 'rubber', 3)
    # ---- belt and its guard
    A('body', flip(prof([(-230, 420, 6), (RW, R + 108, 6), (RW, R + 100), (-230, 412)], 30, 116)), 'rubber', 0); A('body', flip(prof([(-230, 262, 4), (RW, R - 100), (RW, R - 108), (-230, 254, 4)], 30, 116)), 'rubber', 0)
    A('body', flip(prof([(-240, 414, 6), (-240, 446, 16), (RW - 60, R + 146, 40), (RW - 60, R + 112, 6)], 44, 118)), 'black', 4, 3)
    # ---- mudguards with rolled edges, their stays, the tail lamp
    def guard(c, r, a0, a1, w, part, crown=26, n=34):
        sec = lambda j: (r + crown * (1 - abs(j / 6) ** 2.6), w * math.sin(j / 6 * math.pi / 2)); A(part, sheet([[(c[0] + sec(j)[0] * math.cos(t), c[1] + sec(j)[0] * math.sin(t), sec(j)[1]) for j in range(-6, 7)] for t in [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]], 5, c[0], c[1], 0), 'paint2', 0)
        for s in (-1, 1): A(part, sweep([(c[0] + (r - 4) * math.cos(t), c[1] + (r - 4) * math.sin(t), s * (w - 2)) for t in [math.radians(a0 + (a1 - a0) * i / n) for i in range(n + 1)]], 6, 7, 2, 8, (0, 0, 1)), 'paint2', 0)
    guard((RW, R + 16), R + 26, 38, 186, 112, 'body', 30)
    for s in (-1, 1): A('body', sweep(curve([(-430, 650, s * 128), (-560, 668, s * 130), (-760, 660, s * 128), (-930, 600, s * 124), (-1000, 540, s * 120)], 6), 8, 25, 4, 16), 'bright', 0)
    lt = (-1086, 560); A('body', move(rot(prof([(-30, -46, 14), (22, -40, 14), (22, 34, 14), (-26, 28, 14)], 120), 6), lt[0] + 6, lt[1]), 'black', 5, 3); o = lathe([(-34, 0), (-32, 28), (-20, 41), (0, 44), (0, 0)], 0, 0, 32); A('body', move(o, lt[0] - 20, lt[1] - 4), 'lampr', 0)
    A('body', move(rot(prof([(-2, -58, 4), (2, -58, 4), (2, 58, 4), (-2, 58, 4)], 178), 10), -1112, 430), 'white', 1)
    for s in (-1, 1): A('body', sweep([(-960, 604, s * 120), (-968, 604, s * 176)], 7, 7), 'bright', 0); A('body', move(lathe([(-30, 0), (-26, 22), (-10, 32), (14, 32), (30, 16), (33, 0)], 0, 0, 26), -968, 604, s * 192), 'accent', 0)
    # ---- what turns: thick forks between two yokes, lamp, bars, dial
    OFF = 50
    for s in (-1, 1):
        x = s * 104; L = lambda d: ax(d, OFF, x); A('fork', sweep([L(-84), L(330)], 24, 24, 2, 26), 'bright', 0, **fk); A('fork', sweep([L(-20), L(196)], 37, 37, 2, 30), 'black', 4, 3); A('fork', sweep([L(190), L(204)], 41, 41, 2, 30), 'bright', 2); A('fork', sweep([L(300), L(326)], 38, 38, 2, 30), 'rubber', 4)
        A('fork', sweep([L(318), L(640)], 34, 34, 2, 30), 'grey', 3); A('fork', sweep([L(628), L(700)], 30, 36, 4, 22), 'grey', 6, 3); A('fork', sweep([L(-92), L(-80)], 27, 27, 2, 26), 'bright', 3); A('fork', sweep([ax(470, OFF, s * 102), ax(470, OFF + 30, s * 74)], 12, 34, 4, 14), 'grey', 3)
        c = ax(116, 96, s * 168); A('fork', sweep([ax(116, 78, s * 134), c], 7, 7), 'bright', 0); A('fork', move(lathe([(-32, 0), (-29, 16), (-12, 31), (12, 33), (26, 25), (31, 0)], 0, 0, 26), *c), 'accent', 0)
        A('fork', sweep([ax(-88, 22, s * 48), ax(-150, 10, s * 48)], 19, 19, 5, 18), 'bright', 4, 3)
        bars = bends([ax(-150, 10, 0), ax(-150, 10, s * 96), (392, 1090, s * 176), (272, 1098, s * 306), (212, 1088, s * 412)], 46, 6); A('fork', sweep(bars, 13, 13, 2, 18), 'bright', 0)
        A('fork', sweep(curve([(290, 1106, s * 284), (318, 1158, s * 308), (326, 1204, s * 334)], 6), 5.5, 5.5, 2, 10), 'bright', 0); m = lathe([(-14, 0), (-13, 42), (-2, 63), (8, 66), (12, 62), (12, 0)], 0, 0, 38); rot(m, 180, 'h'); rot(m, s * -10, 'h'); A('fork', move(m, 326, 1212, s * 344), 'bright', 0); m = cyl(0, .8, 60, 0, 0, 36); rot(m, 180, 'h'); rot(m, s * -10, 'h'); A('fork', move(m, 313.4, 1212, s * 346.2), 'steel', 0)
        A('fork', sweep(curve([(318, 1088, s * 262), (420, 1010, s * 190), (470, 880, s * 96), (430, 800, s * 52)], 7), 5, 5, 2, 9), 'rubber', 0)
    up = (-math.sin(math.radians(RAKE)) * -1, math.cos(math.radians(RAKE)), 0)
    for d, w in ((-60, 21), (150, 24)): A('fork', sweep([ax(d, 30, -146), ax(d, 30, -118), ax(d, 26, 0), ax(d, 30, 118), ax(d, 30, 146)], 52, w, 4, 24, up), 'bright' if d < 0 else 'black', 0)
    A('fork', sweep([ax(-92, 0), ax(-78, 0)], 27, 27, 2, 6), 'bright', 2)
    c = ax(52, 182); o = lathe([(-128, 0), (-126, 24), (-104, 62), (-60, 92), (0, 106), (44, 110), (52, 106), (44, 98), (40, 0)], 0, 0, 52); rot(o, -2); A('fork', move(o, *c), 'bright', 0); o = lathe([(42, 98), (44, 114), (58, 116), (66, 108), (62, 98), (50, 96)], 0, 0, 52); A('fork', move(o, *c), 'bright', 0); o = lathe([(44, 99), (62, 82), (76, 42), (80, 0)], 0, 0, 44); A('fork', move(o, *c), 'lampw', 0)
    A('fork', sweep([ax(52, 60, -100), ax(52, 60, 100)], 22, 14, 4, 14), 'black', 2)
    c = ax(-128, 56); o = lathe([(-34, 0), (-34, 34), (-18, 54), (14, 58), (20, 58), (20, 51), (12, 49), (12, 0)], 0, 0, 44, 'h'); rot(o, 36); A('fork', move(o, *c), 'bright', 0); o = cyl(12, 13, 49.5, 0, 0, 44, 'h'); rot(o, 36); A('dials', move(o, *c), 'black', 0, pivot=HEAD)
    guard((FW, R + 8), R + 18, 34, 158, 76, 'fork', 22)
    for s in (-1, 1): A('fork', sweep([(FW - 40, R + 20, s * 74), (FW - 150, R + 300, s * 74)], 5, 12, 4, 10), 'bright', 0); A('fork', sweep([(FW + 30, R + 20, s * 74), (FW + 190, R + 280, s * 74)], 5, 12, 4, 10), 'bright', 0)
    A('fork', cyl(-142, 142, 13, R, 0, 18, 'x', FW), 'bright', 2)
    A('fork', prof([(FW - 190, R + 46, 18), (FW - 112, R + 30, 14), (FW - 98, R + 132, 20), (FW - 168, R + 150, 20)], 52, 78), 'black', 7, 3)
    # ---- wheels: cast, five double spokes. front and back differ only in how wide they are
    def wheel(part, w, k):
        h = w / 2; A(part, tyre(R, w, 226, 64, 0, 5), 'rubber', 0); A(part, turned([(-h * .8, 236), (-h * .84, 224), (-h * .7, 214), (-h * .46, 208), (0, 202), (h * .46, 208), (h * .7, 214), (h * .84, 224), (h * .8, 236), (0, 222)], 64), 'bright', 0)
        A(part, lathe([(-h * .74, 0), (-h * .74, 34), (-h * .6, 46), (-h * .5, 62), (h * .5, 62), (h * .6, 46), (h * .74, 34), (h * .74, 0)], 0, 0, 40, 'x'), 'black', 0)
        A(part, join([sweep([(48 * math.cos(b), 48 * math.sin(b), 0), (214 * math.cos(a), 214 * math.sin(a), 0)], 17, k, 4, 12, (0, 0, 1)) for a, b in [(math.radians(72 * i + d * 12), math.radians(72 * i + d * 22)) for i in range(5) for d in (-1, 1)]]), 'black', 0)
    wheel('wheel', 116, 24); wheel('wheelR', 184, 36)
    A('disc', turned([(-3, 92), (-3, 150), (3, 150), (3, 92)], 56), 'blade', 0); A('disc', turned([(-7, 40), (-7, 98), (7, 98), (7, 40)], 36), 'black', 0)
    # ---- side stand
    A('stand', sweep(bends([(40, 214, -126), (20, 110, -196), (14, 24, -262)], 40), 12, 12, 2, 14), 'black', 0, pivot=(40, 214, -126)); A('stand', sweep([(-12, 14, -276), (44, 14, -262)], 28, 6, 4, 14), 'black', 1)
    A('shade', prof([(-1080, 540), (-760, 790), (-440, 800), (-60, 800), (430, 930), (560, 700), (330, 200), (-300, 190)], 260), 'black', 0); A('shade', cyl(-60, 60, R, R, 0, 20, 'x', FW), 'black', 0); A('shade', cyl(-90, 90, R, R, 0, 20, 'x', RW), 'black', 0)
    g.anchor('wheel0', FW, R, 0); g.anchor('wheel1', RW, R, 0)
    for k, s in (('L', -1), ('R', 1)): g.anchor('bar' + k, 238, 1092, s * 366)
    g.anchor('head', *HEAD); g.anchor('dial', *ax(-128, 56)); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
