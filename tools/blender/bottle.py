"""A long-necked bottle, empty, with a paper label; and the same bottle filled, with a rag in its neck. The middle of the body is at zero."""
from kit import *


def glass(g, mat):
    pr = [(-88, 0), (-84, 18), (-88, 25), (-86, 29.5), (-80, 31), (-53, 31), (16, 31), *[(22 + 84 * k / 14, 13.9 + 17.1 * (1 - (lambda u: u * u * (3 - 2 * u))(k / 14))) for k in range(15)], (120, 13.4), (134, 13.2), (136, 14.8), (141, 15), (143, 13.6), (150, 13.4), (151.5, 12), (151, 9.4), (120, 9)]
    g.add('body', lathe([(p.x, max(0, p.y)) for p in fillet(pr)], n=48, axis='h'), mat, 0)


def label(g, word, col, back):
    g.add('body', lathe([(-52, 31), (-52, 31.25), (14, 31.25), (14, 31)], n=56, axis='h'), back, 0)
    for h in (-48, 9.5): g.add('body', lathe([(h - 1.2, 31.2), (h - 1.2, 31.4), (h + 1.2, 31.4), (h + 1.2, 31.2)], n=56, axis='h'), col, 0)
    for s in (1, -1):
        o = text(word, 0, 0, 0, 17, 1, .1)
        for v in o.data.vertices: u, h = v.co.y, v.co.z; q = u / 31.3; v.co = Vector((s * 31.42 * math.cos(q), s * 31.42 * math.sin(q), h - 19))
        g.add('body', o, col, 0)


def rag(g):
    """a strip of cloth stuffed in the neck: up out of it, folded over, and down one side"""
    rng = random.Random(4); P = [(0, 0, 118, 8, 8), (0, 0, 142, 8.4, 8.4), (1, 0, 156, 13, 9.5), (4, 0, 172, 17, 9), (12, 0, 186, 19, 7), (23, 1, 189, 20, 5.5), (32, 2, 178, 20, 4.4), (36, 3, 160, 21, 3.6), (37, 4, 140, 22, 3), (35, 5, 124, 23, 2.4)]
    bm = bmesh.new(); n = 28; rings = []; steps = []
    for a, b in zip(P, P[1:]):
        for k in range(4): t = k / 4; steps.append([p + (q - p) * t for p, q in zip(a, b)])
    steps.append(list(P[-1]))
    for i, (f, x, h, w, th) in enumerate(steps):
        a, b = steps[max(0, i - 1)], steps[min(len(steps) - 1, i + 1)]; d = Vector((0, b[0] - a[0], b[2] - a[2])).normalized(); N = Vector((1, 0, 0)).cross(d); R = []
        for k in range(n):
            q = 2 * math.pi * k / n; c, s = math.cos(q), math.sin(q); out = max(0, i - 7) / 30; fold = out * 3.6 * math.sin(c * 6.5 + i * .16) + out * 1.2 * math.sin(c * 15 + 1.3); R.append(bm.verts.new(Vector((x + c * w, f, h)) + N * (s * th * (1 - .5 * abs(c)) + fold) + d * (out * 5 * math.sin(c * 4 + 2) if i == len(steps) - 1 else 0)))
        rings.append(R)
    for a, b in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); import kit; g.add('rag', kit._obj(bm), 'rag', 0)


def build(path):
    fire = 'molotov' in path; g = Gun('molotov' if fire else 'bottle'); glass(g, 'amber' if fire else 'bottle')
    if fire: rag(g); g.anchor('rag', 22, 180, 0)
    else: label(g, 'LAKER', 'accent', 'rag')
    g.anchor('grip', 0, 0); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
