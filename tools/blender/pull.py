"""A door handle: a bar that stands off the door, so there is room for fingers behind it. The door is at x 0, you are at +x."""
from kit import *
from kit import _obj


def build(path):
    g = Gun('pull'); n = 40; m = 14; L = []; bm = bmesh.new()
    for i in range(n + 1):
        t = i / n * 2 - 1; f = 92 * t; e = abs(t); k = 0 if e < .62 else (e - .62) / .38; k = k * k * (3 - 2 * k); x = 46 - 50 * k; rx, rh = 5.6 + 2.4 * k, 8.6 + 3 * k
        L.append((Vector((x, f, 0)), rx, rh))
    R = []
    for i, (p, rx, rh) in enumerate(L):
        d = (L[min(n, i + 1)][0] - L[max(0, i - 1)][0]).normalized(); s = Vector((0, 0, 1)); u = d.cross(s).normalized(); R.append([bm.verts.new(p + u * rx * math.cos(q) + s * rh * math.sin(q)) for q in (2 * math.pi * j / m for j in range(m))])
    for A, B in zip(R, R[1:]):
        for j in range(m): k = (j + 1) % m; bm.faces.new((A[j], B[j], B[k], A[k]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); g.add('bar', _obj(bm), 'bright', 0)
    for f in (-88, 88): g.add('bar', lathe([(-6, 0), (-6, 17), (0, 17), (3, 14.5), (3.6, 0)], n=32, axis='x', f=f), 'black', .8)
    g.anchor('grip', 0, 0, 46); g.finish(path)


if __name__ == '__main__':
    import sys; build(sys.argv[-1])
