"""A crowbar: six-sided bar, a claw that hooks forward at the top, a flat blade at the bottom."""
from kit import *


def sweep(pts, n=26):
    """pts = (f, h, half depth, half width, roundness). Sections stand square to the way the bar runs"""
    S = smooth_secs([dict(f=f, h=h, a=a, b=b, e=e, e2=e) for f, h, a, b, e in pts], 6); out = []
    for i, s in enumerate(S):
        p, q = S[max(0, i - 1)], S[min(len(S) - 1, i + 1)]; ang = math.degrees(math.atan2(q['f'] - p['f'], q['h'] - p['h'])); s = dict(s); s['t'] = -ang; out.append(s)
    return loft(out, n)


def build(path):
    g = Gun('crowbar')
    bar = sweep([(20, -212, 1.5, 17, 8), (13, -194, 3.6, 16.5, 7), (4, -168, 7.2, 13, 5), (0, -140, 9.4, 10, 3.6), (0, -100, 9.6, 9.6, 3.2), (0, 0, 9.6, 9.6, 3.2), (0, 160, 9.6, 9.6, 3.2), (0, 300, 9.6, 9.6, 3.2), (0, 356, 9.8, 9.8, 3.2),
                 (6, 392, 10.2, 10.4, 3.4), (24, 420, 10.4, 11, 3.6), (52, 430, 9.6, 12.2, 4), (80, 418, 7.6, 14.4, 5), (100, 396, 4.8, 17, 7), (112, 372, 1.4, 18.4, 8)])
    # the slot of the claw
    sl = prof([(70, 330), (74, 392), (98, 440), (150, 440), (150, 330)], 11); cl = front([(-1.2, 470), (-7.6, 330), (7.6, 330), (1.2, 470)], 60, 160)
    k = front([(0, 424, 1), (-6.4, 340), (6.4, 340)], 74, 150); cut(bar, k); [bpy.data.objects.remove(o) for o in (sl, cl)]
    # paint in the middle, bare steel where it is used: cut in three at the paint line
    a = bar.copy(); a.data = bar.data.copy(); bpy.context.scene.collection.objects.link(a); c = bar.copy(); c.data = bar.data.copy(); bpy.context.scene.collection.objects.link(c)
    cut(bar, box(-200, 300, -400, -150, 200), box(-200, 300, 384, 700, 200)); cut(a, box(-200, 300, -150.2, 700, 200)); cut(c, box(-200, 300, -400, 383.8, 200))
    g.add('body', bar, 'paint', .5, 2, 24); g.add('body', a, 'steel', .5, 2, 24); g.add('body', c, 'steel', .5, 2, 24)
    # a rubber sleeve where you hold it
    r = [(-122, 9.8), (-122, 12.4), (-118, 13.6)]
    for i in range(9): h = -110 + i * 24; r += [(h, 13.6), (h + 1.5, 12.4), (h + 4.5, 12.4), (h + 6, 13.6)]
    r += [(106, 13.6), (110, 12.4), (110, 9.8)]; g.add('body', lathe(r, n=32, axis='h'), 'rubber', .4, 1)
    for s in (1, -1):
        t = text('HALLOW FORGE', 0, 0, 9.95 * s, 8, s, .1); t.data.transform(Matrix.Rotation(math.radians(90 * s), 4, 'X')); move(t, 0, 220); g.add('body', t, 'white', 0)
    g.anchor('grip', 0, 0); g.anchor('tip', 104, 384); g.anchor('top', 30, 424); g.anchor('low', 0, 96)
    g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
