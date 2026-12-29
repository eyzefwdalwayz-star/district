"""An old pickup: round shoulders, chrome in front, a bench to sit on and a wooden bed behind. Its cabin has the wheel and the seat where the other cars have them, 200 higher."""
from ride import *

W, C, B, FW, RW, R, RA = 965, 930, 1190, 1750, -1620, 400, 478          # half width, crease, waist, axles, wheel, wheel arch
SILL, NOSE = 425, 2520


def low(f):
    for c in (FW, RW):
        d = abs(f - c)
        if d < RA: return max(SILL, R + math.sqrt(RA * RA - d * d))
    return SILL


def cols(f0, f1, step=70):
    """places along the car: close together round a wheel arch"""
    F = {f0, f1}
    for c in (FW, RW):
        for i in range(25): F.add(c + RA * math.cos(math.pi * i / 24))
    f = min(f0, f1)
    while f < max(f0, f1): F.add(f); f += step
    a, b = sorted((f0, f1)); L = sorted(f for f in F if a <= f <= b); o = [L[0]]
    for f in L[1:]:
        if f - o[-1] > 3 or f == b: o.append(f)
    return o


def side(h, w=W, top=B, sh=95):
    if h <= C: return w - 46 * ((C - h) / 505) ** 2
    t = min(1, (h - C) / (top - C)); return w - 9 - (sh - 9) * (1 - math.sqrt(max(0, 1 - t * t)))


def nose(f):
    """how the front end rounds off: (narrower, lower)"""
    s = max(0, min(1, (f - 2330) / (NOSE - 2330))); k = 1 - math.sqrt(max(0, 1 - s * s)); return 46 * k, 74 * k


def flank(f0, f1, top, sh=95):
    P = []
    for f in cols(f0, f1):
        a, d = nose(f); lo = low(f); w = W - a; tp = top - d; r = [lo + (C - lo) * i / 7 for i in range(8)] + [C + (tp - C) * math.sin(math.pi / 2 * i / 9) for i in range(10)]
        P.append([(f, h, side(h, w, tp, sh)) for h in r])
    return P


def build(path):
    g = Gun('pickup', 420.0); A = g.add
    # ---- front: wings, bonnet, face
    def wing():
        P = flank(NOSE, 902, B)
        for r in P:
            f, h, x = r[-1]; r += [(f, h + 1.5, x - 14), (f, h + 2.5, x - 26)]
        return sheet(P, 9, 1700, 800, 0)
    both(g, 'body', wing, 'paint2', 2, 2, 50)
    P = []
    for f in [902 + (2505 - 902) * i / 26 for i in range(27)] + [NOSE - 4]:
        a, d = nose(f); xe = W - a - 95 - 32; r = []
        for i in range(-14, 15):
            u = i / 14; x = xe * u; bulge = 34 * (1 - u * u) + 15 * (1 / (1 + math.exp((abs(x) - 300) / 16))); r.append((f, B - d + 2.5 + bulge * (1 - d / 74 * .5), x))
        P.append(r)
    A('body', sheet(P, 9, 1700, 700, 0), 'paint2', 2.5, 2, 50)
    A('body', sweep([(930, B + 52, 0), (1500, B + 53, 0), (2100, B + 53, 0), (2300, B + 48, 0)], 8, 6, 3, 10), 'bright', 0)
    face = [(-905, 640, 30), (905, 640, 30), (912, 930, 40), (806, 1112, 60), (-806, 1112, 60), (-912, 930, 40)]
    A('body', front(face, 2478, NOSE - 2), 'paint2', 10, 3)
    A('body', front([(-585, 742, 40), (585, 742, 40), (585, 1035, 40), (-585, 1035, 40)], 2500, NOSE + 1), 'black', 1)
    A('body', sweep(bends([(NOSE + 6, 742, 0), (NOSE + 6, 742, 585), (NOSE + 6, 1035, 585), (NOSE + 6, 1035, -585), (NOSE + 6, 742, -585), (NOSE + 6, 742, 0)], 46, 6), 13, 13, 2.6, 10, (1, 0, 0), False), 'bright', 0)
    for i in range(5): A('body', sweep([(NOSE + 8, 788 + 50 * i, x) for x in (-575, -290, 0, 290, 575)], 7, 9, 3, 10, (0, 1, 0)), 'bright', 0)
    for i in range(7): A('body', box(NOSE - 1, NOSE + 5, 750, 1028, 7, -480 + 160 * i), 'steel', 1)
    for s in (-1, 1):
        A('body', lathe([(NOSE - 10, 0), (NOSE - 10, 118), (NOSE + 12, 122), (NOSE + 26, 112), (NOSE + 22, 100), (NOSE + 6, 96), (NOSE + 6, 0)], 890, s * 738, 44), 'bright', 0)
        A('body', lathe([(NOSE + 4, 97), (NOSE + 22, 88), (NOSE + 34, 58), (NOSE + 38, 0)], 890, s * 738, 36), 'lampw', 0)
        A('body', lathe([(NOSE - 5, 0), (NOSE - 5, 46), (NOSE + 8, 46), (NOSE + 16, 34), (NOSE + 18, 0)], 706, s * 738, 28), 'accent', 0); A('body', hoop_f(48, 5, NOSE + 5, 706, s * 738), 'bright', 0)
    def bumper(f, h, w, d): return sweep(curve([(f - 160 * d, h, -w), (f - 34 * d, h, -w + 70), (f, h, -w + 260), (f + 14 * d, h, 0), (f, h, w - 260), (f - 34 * d, h, w - 70), (f - 160 * d, h, w)], 6), 13, 62, 5, 16)
    A('body', bumper(2606, 545, 965, 1), 'bright', 0); A('body', bumper(-2618, 545, 900, -1), 'bright', 0)
    for s in (-1, 1): A('body', prof([(2625, 430, 12), (2645, 430, 12), (2652, 655, 14), (2625, 655, 14)], 52, s * 330), 'bright', 8, 3)
    for f0, f1 in ((2480, 2596), (-2606, -2480)):
        for s in (-1, 1): A('body', box(f0, f1, 505, 570, 60, s * 400), 'black', 2)
    # ---- the wheel arches: a rolled lip outside, black inside
    for c in (FW, RW):
        both(g, 'body', lambda c=c: sweep([(c + RA * math.cos(t), max(SILL - 2, R + RA * math.sin(t)), side(max(SILL, R + RA * math.sin(t))) - 1) for t in [math.pi * i / 26 for i in range(27)]], 9, 7, 2, 8, (0, 0, 1)), 'paint2', 0)
        both(g, 'body', lambda c=c: outward(grid([[(c + (RA + 4) * math.cos(t), R - 40 + (RA + 4) * math.sin(t) + 40, x) for x in (945, 760, 560 if c > 0 else 650)] for t in [math.pi * i / 14 for i in range(15)]]), c, R, 5000), 'black', 0)
    # ---- the cab: lower corners, step, back wall, floor
    def post(f0, f1, h0=SILL): r = [h0 + (C - h0) * i / 5 for i in range(6)] + [C + (B - C) * math.sin(math.pi / 2 * i / 8) for i in range(9)]; return front([(side(h), h) for h in r] + [(760, B), (760, h0)], f0, f1)
    both(g, 'body', lambda: post(-620, -396), 'paint2', 4, 2, 40); both(g, 'body', lambda: post(864, 902), 'paint2', 2, 1, 40)
    both(g, 'body', lambda: front([(side(SILL) - 4, SILL - 6, 10), (side(SILL) - 14, 318, 30), (700, 300), (700, SILL - 6)], -620, 1268), 'paint2', 4, 2, 40)
    both(g, 'body', lambda: front([(905, 372, 6), (985, 372, 14), (985, 346, 10), (905, 340, 6)], -560, 820), 'black', 4, 2); both(g, 'body', lambda: rows(-500, 70, 19, lambda: box(-8, 8, 371, 377, 60, 948)), 'rubber', 1)
    A('body', box(-622, -598, 300, B + 40, 1720), 'paint2', 3)
    A('body', box(-600, 880, 284, 300, 1560), 'carpet', 0); A('body', prof([(880, 300), (640, 300, 60), (880, 470)], 1560), 'carpet', 0); A('body', box(866, 884, 300, 1190, 1560), 'black', 0)
    A('body', along([dict(f=870, h=330, a=150, b=190, e=3.2), dict(f=300, h=312, a=90, b=150, e=3), dict(f=-580, h=300, a=50, b=130, e=3)], 24, 5), 'carpet', 0)
    A('body', box(-2520, 2470, 205, 280, 74, 385), 'black', 3); A('body', box(-2520, 2470, 205, 280, 74, -385), 'black', 3); A('body', box(900, 2470, 430, 1090, 1020), 'black', 4)
    for c in (FW, RW): A('body', cyl(-700, 700, 42, R, 0, 16, 'x', c), 'black', 0)
    A('body', lathe([(-120, 0), (-120, 60), (-80, 130), (80, 130), (120, 60), (120, 0)], R, 90, 24, 'x', RW), 'black', 0); A('body', sweep(curve([(700, 330, 280), (-500, 320, 300), (-1500, 340, 480), (-2380, 360, 560), (-2660, 330, 590)], 6), 30, 30, 2, 14), 'steel', 0)
    # ---- glass house: pillars, roof, frames
    AP = [(884, B + 2, 842), (690, 1420, 792), (512, 1638, 722)]
    both(g, 'body', lambda: sweep(curve(AP, 5), 27, 32, 4, 12, (0, 0, 1)), 'paint2', 0)
    both(g, 'body', lambda: sweep([(-428, B - 4, 852), (-428, 1420, 798), (-428, 1642, 738)], 30, 26, 5, 12, (0, 0, 1)), 'paint2', 0)
    both(g, 'body', lambda: sheet([[(f, h, x + dx) for f, dx in ((-420, 0), (-520, -6), (-580, -26), (-612, -70), (-620, -170))] for h, x in ((B - 6, 862), (1300, 838), (1420, 808), (1540, 774), (1648, 742))], 16, 0, 1300, 0), 'paint2', 3)
    P = []; n, m = 26, 32
    for i in range(n + 1):
        v = -1 + 2 * i / n; r = []; vv = math.copysign(1 - (1 - abs(v)) ** 1.6, v)
        for j in range(m + 1):
            u = -1 + 2 * j / m; uu = math.copysign(1 - (1 - abs(u)) ** 1.6, u); e = (1 - abs(uu) ** 2.7) ** (1 / 2.2) * (1 - abs(vv) ** 3.2) ** (1 / 2.2)
            r.append((-52 + 592 * vv - 16 * abs(uu) ** 3, 1640 + 86 * e, uu * (752 - 10 * abs(vv) ** 4)))
        P.append(r)
    A('body', sheet(P, 12, 0, 1000, 0), 'paint2', 0)
    A('body', front([(-725, 1634, 20), (725, 1634, 20), (715, 1652, 8), (-715, 1652, 8)], -610, 505), 'cream', 6, 2)
    both(g, 'body', lambda: sweep(bends([(520, 1638, 700), (520, 1638, 744), (-600, 1638, 752), (-628, 1638, 700)], 40, 5), 9, 6, 3, 8), 'bright', 0)
    for f, h in ((-640, 1648),): A('body', sweep([(-628, 1638, -705), (-634, 1638, 0), (-628, 1638, 705)], 9, 6, 3, 8), 'bright', 0)
    A('body', sweep([(528, 1638, -705), (540, 1638, 0), (528, 1638, 705)], 9, 6, 3, 8), 'bright', 0)
    A('body', box(-622, -600, 1590, 1645, 1400), 'paint2', 3); A('body', front([(-860, B - 4), (860, B - 4), (852, B + 60), (-852, B + 60)], -622, -600), 'paint2', 2)
    # windscreen: bent a little, rubber round it
    def ws(u, v): a = [Vector(p) for p in curve(AP, 5)]; k = v * (len(a) - 1); i = min(len(a) - 2, int(k)); p = a[i].lerp(a[i + 1], k - i); return (p[0] + 46 * (1 - u * u), p[1] - 2, (p[2] - 22) * u)
    A('glass', outward(grid([[ws(-1 + 2 * j / 14, .03 + .93 * i / 6) for j in range(15)] for i in range(7)]), 0, 1000, 0), 'glass', 0)
    ring_ = [ws(-1 + 2 * j / 14, .03) for j in range(15)] + [ws(1, .03 + .93 * i / 6) for i in range(1, 7)] + [ws(1 - 2 * j / 14, .96) for j in range(1, 15)] + [ws(-1, .96 - .93 * i / 6) for i in range(1, 7)]
    A('body', sweep(ring_, 11, 9, 2.5, 8, (.6, .8, 0), False), 'rubber', 0)
    rw = lambda u, v: (-622 + 14 * (1 - u * u) * -1, 1256 + 328 * v, (672 - 40 * v) * u); A('glass', outward(grid([[rw(-1 + j / 5, i / 3) for j in range(11)] for i in range(4)]), 0, 1400, 0), 'glass', 0)
    A('body', sweep(bends([rw(0, 0), rw(1, 0), rw(1, 1), rw(-1, 1), rw(-1, 0), rw(0, 0)], 50, 5), 13, 12, 2.5, 8, (1, 0, 0), False), 'rubber', 0)
    A('body', prof([(902, B - 6), (902, B + 22, 8), (872, B + 14, 6), (840, B - 10)], 1690), 'paint2', 2); 
    for s in (-1, 1): A('body', sweep(curve([(902, B + 26, s * 60 + 90), (850, B + 70, s * 60 + 260), (800, B + 128, s * 60 + 400)], 5), 5, 4, 3, 8), 'black', 0)
    # ---- doors
    for s, k in ((1, 'R'), (-1, 'L')):
        d, piv = 'door' + k, (840, 0, s * 880); q = lambda o: o if s > 0 else flip(o)
        r = [432 + (C - 432) * i / 6 for i in range(7)] + [C + (B - C) * math.sin(math.pi / 2 * i / 8) for i in range(9)]
        A(d, q(front([(side(h), h) for h in r] + [(822, B - 2, 12), (822, 432)], -390, 858)), 'paint2', 5, 3, 40, pivot=piv)
        A(d, q(front([(824, 470, 10), (806, 470, 20), (800, 800, 20), (806, 1172, 14), (824, 1172, 6)], -372, 836)), 'tan', 5, 2, 40)
        A(d, q(front([(803, 960, 6), (796, 960, 4), (796, 1150, 4), (803, 1150, 6)], -340, 800)), 'paint2', 4, 2, 40)
        A(d, q(prof([(-60, 818, 14), (330, 818, 14), (330, 868, 22), (-60, 868, 22)], 86, 770)), 'soft', 8, 3)              # arm rest
        A(d, q(box(124, 306, 846, 851, 58, 648 + 122)), 'black', 1)
        for i in range(3): A(d, q(move(prof([(-15, 849), (15, 849), (12, 860, 4), (-12, 860, 4)], 40, 770), 277 - 45 * i)), 'grey', 1.5, 2)
        A(d, q(sweep(bends([(828, B - 8, 848), (780, 1262, 836), (500, 1626, 742), (-352, 1626, 742), (-386, B - 8, 848)], 46, 6), 12, 15, 4, 10, (0, 0, 1))), 'paint2', 0)
        A(d, q(front([(853, B - 10), (853, B + 8, 4), (838, B + 8, 4), (838, B - 10)], -376, 812)), 'bright', 1)
        A(d, q(sweep([(-388, C, 966), (858, C, 966)], 8, 13, 4, 10, (0, 1, 0))), 'bright', 0)
        A(d, q(join([sweep(bends([(812, B + 6, 868), (800, B + 70, 1010)], 10), 7, 7, 2, 10), cyl(780, 806, 88, B + 130, 1024, 32)])), 'bright', 5, 3); A(d, q(cyl(776.5, 780.5, 80, B + 130, 1024, 32)), 'glass', 0)
        def pane(u, v): lo = Vector((-374 + 1160 * u, B - 30, 846)); hi = Vector((-350 + 846 * u, 1622, 744)); a = lo.lerp(hi, v); f1 = 812 - (a[1] - 1230) * .86 if a[1] > 1230 else 812; return (min(a[0], f1), a[1], a[2])
        A('window' + k, q(outward(grid([[pane(j / 6, i / 4) for j in range(7)] for i in range(5)]), 0, 1400, 0)), 'glass', 0, pivot=piv)
    both(g, 'body', lambda: sweep([(902, C, 966), (1255, C, 966)], 8, 13, 4, 10, (0, 1, 0)), 'bright', 0); both(g, 'body', lambda: sweep([(-394, C, 966), (-620, C, 966)], 8, 13, 4, 10, (0, 1, 0)), 'bright', 0)
    # ---- inside
    A('body', prof([(866, 1188), (560, 1206, 30), (418, 1200, 34), (404, 1168, 16), (412, 1080, 12), (440, 930, 40), (560, 880, 40), (866, 880)], 1590), 'soft', 6, 3)
    for s in (-1, 1): A('body', prof([(410, 1176, 6), (397, 1174, 6), (402, 1096, 6), (414, 1094, 6)], 614, s * 473), 'paint2', 3, 2)
    A('body', prof([(640, 1330, 60), (406, 1330, 26), (396, 1310, 12), (398, 1300), (430, 1290), (430, 1170), (640, 1170)], 372, -380), 'soft', 8, 3)          # hood over the dials
    A('body', prof([(440, 1185), (416, 1170), (406, 1290), (440, 1300)], 340, -380), 'black', 2)
    A('body', prof([(450, 1010), (428, 1012), (402, 1184), (440, 1196)], 320, 0), 'black', 2); A('body', sweep(bends([(401, 1188, 0), (401, 1188, 156), (428, 1006, 156), (428, 1006, -156), (401, 1188, -156), (401, 1188, 0)], 16, 4), 6, 6, 3, 8, (1, 0, 0), False), 'bright', 0)
    for x in (-690, 330, 700):
        A('body', lathe([(424, 0), (424, 42), (398, 46), (390, 40), (394, 34), (410, 32), (410, 0)], 1136, x, 28), 'bright', 0); A('body', join([box(400, 408, 1136 + 11 * i - 2, 1136 + 11 * i + 2, 60, x) for i in (-2, -1, 0, 1, 2)]), 'black', 0)
    A('body', prof([(424, 1070, 4), (412, 1070, 4), (426, 960, 4), (440, 960, 4)], 420, 515), 'paint2', 3, 2); A('body', cyl(404, 420, 16, 1040, 515, 20), 'bright', 1.5)
    for i in range(4): A('body', lathe([(440, 0), (440, 13), (414, 11), (412, 0)], 962, -110 + 72 * i, 18), 'bright', 0)
    A('body', sweep([(330, 1012, -380), (560, 930, -380), (800, 700, -380)], 30, 30, 2, 18), 'black', 0)               # column
    A('body', sweep(bends([(380, 1000, -350), (350, 1030, -240), (346, 1040, -186)], 30, 5), 6, 6, 2, 10), 'bright', 0); A('body', lathe([(-20, 0), (-18, 11), (0, 15), (18, 11), (20, 0)], 1040, -172, 18, 'x', 346), 'cream', 0)
    for x, h, w in ((-245, 420, 52), (-395, 455, 78)): A('body', rot(prof([(0, -34, 6), (10, -34, 6), (10, 34, 6), (0, 34, 6)], w), 24), 'black', 2, 2) and move(g.parts['body']['obs'][-1], 668, h + 20, x); A('body', sweep([(690, h + 20, x), (780, h + 160, x), (840, h + 300, x)], 7, 7, 2, 8), 'black', 0)
    N = 10; w = 1480 / N                                                                                                             # the bench, in pleats
    for i in range(N):
        x = -740 + w * (i + .5); A('body', prof([(236, 560, 30), (250, 700, 70), (120, 722, 90), (-250, 700, 60), (-330, 690, 20), (-330, 560)], w - 1, x), 'tan', 15, 3, 24); A('body', prof([(-300, 690, 30), (-372, 1010, 200), (-420, 1235, 40), (-520, 1240, 40), (-520, 690)], w - 1, x), 'tan', 15, 3, 24)
    A('body', sweep(bends([(246, 640, -742), (252, 640, 0), (246, 640, 742)], 10), 6, 5, 2, 8), 'cream', 0); A('body', box(-520, 225, 300, 566, 1440), 'black', 4); A('body', sweep([(-462, 1246, -740), (-462, 1246, 740)], 6, 6, 2, 8), 'cream', 0)
    A('body', box(-600, -590, 300, B + 58, 1640), 'soft', 0); A('body', sweep([(478, 1600, 0), (520, 1636, 0)], 7, 7, 2, 8), 'black', 0); A('body', move(rot(prof([(-7, -34, 14), (7, -34, 6), (7, 34, 6), (-7, 34, 14)], 230), 8), 470, 1586), 'black', 5, 3); A('body', move(rot(box(-8.6, -7.4, -28, 28, 214), 8), 470, 1586), 'bright', 0)
    # ---- the bed
    T = 1140; both(g, 'body', lambda: sheet(flank(-684, -2540, T, 80), 9, -1600, 800, 0), 'paint2', 2, 2, 50)
    both(g, 'body', lambda: front([(812, 700), (812, T + 2, 6), (892, T + 6, 10), (892, T - 6, 4), (824, T - 12, 4), (824, 700)], -2540, -684), 'paint2', 3, 2)
    A('body', box(-712, -684, 690, T + 4, 1740), 'paint2', 5); A('body', join([box(-722, -684, 780 + 90 * i, 800 + 90 * i, 1600) for i in range(4)]), 'paint2', 6, 2)
    both(g, 'body', lambda: front([(W - 88, SILL + 60), (W - 12, SILL + 60), (W - 6, C), (W - 14, 1050), (W - 78, T, 20), (806, T), (806, SILL + 60)], -2546, -2520), 'paint2', 4, 2)
    for i in range(9): A('body', box(-2530, -714, 684, 700, 164, -696 + 174 * i), 'ash', 2.5)
    for i in range(8): A('body', box(-2530, -714, 690, 703, 12, -609 + 174 * i), 'bright', 1.5)
    A('body', box(-2530, -684, 660, 686, 1640), 'black', 0); A('body', box(-2512, -2496, 470, 690, 1640), 'paint2', 4)
    both(g, 'body', lambda: along([dict(f=-1118, h=700, a=60, b=100, e=5, x=712), dict(f=-1130, h=700, a=130, b=100, e=5, x=712), dict(f=-1210, h=700, a=196, b=100, e=5, x=712), dict(f=-1330, h=700, a=214, b=100, e=5, x=712), dict(f=-1910, h=700, a=214, b=100, e=5, x=712), dict(f=-2030, h=700, a=196, b=100, e=5, x=712), dict(f=-2110, h=700, a=130, b=100, e=5, x=712), dict(f=-2122, h=700, a=60, b=100, e=5, x=712)], 28), 'paint2', 0)
    both(g, 'body', lambda: sweep([(-684, C, 966), (-1150, C, 966)], 8, 13, 4, 10, (0, 1, 0)), 'bright', 0); both(g, 'body', lambda: sweep([(-2095, C, 966), (-2540, C, 966)], 8, 13, 4, 10, (0, 1, 0)), 'bright', 0)
    for s in (-1, 1):
        A('body', lathe([(-2540, 0), (-2540, 62), (-2562, 62), (-2570, 54), (-2566, 50), (-2556, 48), (-2556, 0)], 800, s * 878, 32), 'bright', 0); A('body', lathe([(-2552, 50), (-2568, 46), (-2578, 26), (-2580, 0)], 800, s * 878, 28), 'lampr', 0)
    gp = (-2520, 700, 0); A('gate', box(-2546, -2510, 706, T, 1604), 'paint2', 7, 3, pivot=gp); A('gate', join([box(-2551, -2540, 740, 752, 1480), box(-2551, -2540, 1086, 1098, 1480), box(-2551, -2540, 740, 1098, 12, -735), box(-2551, -2540, 740, 1098, 12, 735)]), 'paint2', 3, 2)
    t = text('HOLLIS', 0, 0, 0, 178, 1, 5); t.data.transform(Matrix.Rotation(math.radians(-90), 4, 'Z')); move(t, -2550, 862, 0); g.add('gate', t, 'cream', 0)
    A('gate', prof([(-2550, 1034, 8), (-2566, 1034, 10), (-2566, 1064, 10), (-2550, 1064, 8)], 190), 'bright', 4, 3); A('gate', sweep([(-2514, T + 2, -795), (-2514, T + 2, 795)], 16, 6, 4, 10), 'paint2', 0)
    # ---- one wheel, standing at the middle of everything; its outside looks left
    A('wheel', tyre(R, 212, 212), 'rubber', 0); A('wheel', lathe([(-92, 214), (-104, 206), (-96, 196), (-60, 190), (60, 190), (92, 214), (60, 219), (-60, 219)], 0, 0, 48, 'x'), 'cream', 0)
    A('wheel', lathe([(-62, 192), (-50, 176), (-40, 130), (-62, 96), (-66, 0)], 0, 0, 40, 'x'), 'cream', 0); A('wheel', lathe([(-62, 100), (-84, 92), (-96, 60), (-100, 24), (-100, 0)], 0, 0, 36, 'x'), 'bright', 0); A('wheel', lathe([(60, 192), (40, 170), (36, 0)], 0, 0, 32, 'x'), 'black', 0)
    A('wheel', join([cyl(-54, -38, 11, 152 * math.sin(a), 0, 10, 'x', 152 * math.cos(a)) for a in [math.pi / 4 * i for i in range(8)]]), 'black', 0); A('wheel', hoop(247, 9, 0, 0, -103, 56, 8, .4), 'white', 0)
    # ---- what throws the shadow
    A('shade', box(-2600, 2560, 420, 1150, 1880), 'black', 0); A('shade', front([(-850, 1100), (850, 1100), (735, 1715), (-735, 1715)], -610, 520), 'black', 0)
    g.anchor('steer', 300, 1005, -380); g.anchor('seat', -120, 690, -380)
    for i, (f, x) in enumerate(((FW, -806), (FW, 806), (RW, -806), (RW, 806))): g.anchor('wheel%d' % i, f, R, x)
    g.finish(path)


def hoop_f(rad, r, f, h, x): return lathe([(f + r * math.cos(t), rad + r * math.sin(t)) for t in [2 * math.pi * i / 8 for i in range(9)]], h, x, 28)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
