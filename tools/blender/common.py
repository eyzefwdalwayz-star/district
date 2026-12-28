"""pieces several long guns share"""
from kit import *


def dup(o):
    q = o.copy(); q.data = o.data.copy(); bpy.context.scene.collection.objects.link(q); return q


def pgrip(g, f, h, mat='grip', tilt=-22, L=94, base='polymer'):
    """a rifle's pistol grip, its top at (f, h)"""
    k = math.tan(math.radians(-tilt)); S = []
    for u, a, b in ((0, 22, 12.4), (.16, 21.5, 14), (.42, 23.5, 15.8), (.7, 22.4, 15.2), (.93, 24.5, 15.8), (1, 24.6, 15.6)): S.append(dict(f=f - k * L * u, h=h - L * u, a=a, b=b, e=3.0, t=tilt * .8))
    g.add('body', loft(smooth_secs(S, 5), 34), mat, 1.4, 3)
    g.add('body', loft([dict(f=f - k * (L + 1), h=h - L - 1, a=25, b=16.2, e=3, t=tilt * .8), dict(f=f - k * (L + 5), h=h - L - 5, a=24.6, b=15.8, e=3, t=tilt * .8)], 34), base, 1.2, 3)
    g.anchor('grip', f - k * L * .42, h - L * .42)


def trigger(g, f, h, s=1.0, mat='steel'):
    P = [(-4, 1, 1.5), (4, 1, 1.5), (5, -6, 5), (1.6, -15, 6), (6.4, -25, 1.2), (3, -25.6, 1), (-3.4, -15, 6), (-3, -5, 5)]
    g.add('trigger', prof([(f + a * s, h + b * s, *(r)) for a, b, *r in P], 7), mat, 1, 3, pivot=(f, h, 0))


def curved(f, h0, h1, d, lean, bend, n=10):
    """outline of a curved magazine: depth d, leaning forward by lean, bending more toward the bottom"""
    A, B = [], []
    for i in range(n + 1):
        u = i / n; h = h0 + (h1 - h0) * u; c = f + lean * u + bend * u * u; A.append((c - d / 2, h - .10 * d * u)); B.append((c + d / 2, h + .10 * d * u))
    return A + B[::-1]


def ironsights(g, fr, ff, h, off=0):
    """flip-up sights on a rail whose top is at h"""
    r = prof([(fr - 7, h - 5), (fr + 7, h - 5), (fr + 7, h + 5, 2), (fr - 7, h + 5, 2)], 22); g.add('body', r, 'black', .8)
    a = prof([(fr - 4, h + 1), (fr + 3, h + 1), (fr + 2.6, h + 31, 3), (fr - 3, h + 31, 3)], 14); cut(a, cyl(fr - 12, fr + 12, 2.0, h + 24, n=20)); cut(a, box(fr - 20, fr - .8, h + 17, h + 40, 9)); g.add('sight_r', a, 'black', .7, pivot=(fr, h + 2, 0))
    r = prof([(ff - 7, h - 5), (ff + 7, h - 5), (ff + 7, h + 5, 2), (ff - 7, h + 5, 2)], 22); g.add('body', r, 'black', .8)
    a = prof([(ff - 3.5, h + 1), (ff + 3.5, h + 1), (ff + 3, h + 31, 2), (ff - 3, h + 31, 2)], 20); cut(a, box(ff - 20, ff + 20, h + 11, h + 60, 12)); g.add('sight_f', a, 'black', .7, pivot=(ff, h + 2, 0))
    g.add('sight_f', cyl(h + 9, h + 23.6, 1.25, n=14, axis='h', f=ff), 'steel', .2); g.add('sight_f', cyl(ff - 1.5, ff - 1.1, .75, h + 22.4, n=12), 'glow', 0)
    g.anchor('sight', fr, h + 24)


def rounds(g, make, f, h, tilt, n=2, dh=10, x=5, part='rounds'):
    for i in range(n):
        for o, m in make(): rot(o, tilt); move(o, f, h - dh * i, x * (1 if i % 2 else -1)); g.add(part, o, m, 0)


def rifle_round(L=45, r=4.75, neck=3.1, b=57, n=16):
    c = lathe([(-L * .45, 0), (-L * .45, r - .2), (-L * .45 + 1.2, r), (-L * .45 + 1.6, r - .7), (-L * .45 + 2.6, r - .7), (-L * .45 + 3.2, r), (L * .32, r * .95), (L * .42, neck), (L * .55, neck)], 0, 0, n)
    k = lathe([(L * .54, neck * .9), (L * .66, neck * .9), (L * .82, neck * .62), (b - L * .45, 0)], 0, 0, n); return (c, 'brass'), (k, 'copper')
