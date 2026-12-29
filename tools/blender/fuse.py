"""What a grenade and a smoke can share: the head with its lever along the back, and the ring at the front."""
from kit import *


def head(g, h, back, low):
    """h: where the head starts   back: how far behind the middle the lever hangs   low: how far down it reaches"""
    g.add('body', cyl(h - 6, h + 5, 14.5, axis='h', n=32), 'steel', 1); g.add('body', cyl(h + 5, h + 13, 11.5, axis='h', n=32), 'grey', .8)
    g.add('body', box(-9, 12, h + 11, h + 22, 13), 'grey', 1.2); g.add('body', cyl(-8, 8, 2.1, h=h + 18, f=0, axis='x', n=14) if False else box(5, 9, h + 14, h + 18, 17), 'steel', .5)
    # the lever: over the top and down along the back, bent out of one strip
    P = [(13, h + 23), (-4, h + 25.5), (-14, h + 23.5), (-back + 2, h + 12), (-back - 3, h - 6), (-back - 5, low + 26), (-back - 1.5, low + 6), (-back + 3, low)]
    out = fillet([(a, b, 9) if 0 < i < len(P) - 1 else (a, b) for i, (a, b) in enumerate(P)], 5); n = len(out); inn = []
    for i, p in enumerate(out):
        a, b = out[max(0, i - 1)], out[min(n - 1, i + 1)]; d = (b - a).normalized(); inn.append(p + Vector((-d.y, d.x)) * 1.5)
    bm = bmesh.new(); W = lambda i: 7.6 - 1.6 * min(1, i / n * 1.6); ring = []
    for i, (a, b) in enumerate(zip(out, inn)): w = W(i); ring.append([bm.verts.new((x, q.x, q.y)) for x, q in ((-w, a), (w, a), (w, b), (-w, b))])
    for a, b in zip(ring, ring[1:]):
        for k in range(4): bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k]))
    bm.faces.new(ring[0][::-1]); bm.faces.new(ring[-1]); o = _o(bm); g.add('lever', o, 'steel', .5, pivot=(9, h + 20, 0))


def _o(bm):
    import kit; return kit._obj(bm)


def pin(g, h, part='pin'):
    g.add(part, cyl(-11, 11, 1.25, h=h, f=0, axis='x', n=10), 'bright', 0); g.add(part, cyl(8, 13, 1.25, h=h, axis='f', n=10), 'bright', 0)
    bpy.ops.mesh.primitive_torus_add(major_radius=11.5, minor_radius=1.15, major_segments=36, minor_segments=8); o = bpy.context.object; o.data.transform(Matrix.Translation((0, 23.5, h - 1)) @ Matrix.Rotation(math.radians(14), 4, 'X')); g.add(part, o, 'bright', 0)
