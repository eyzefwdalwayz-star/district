"""Pieces that vehicles are made of: panels that bend, bars that turn corners, cushions. Millimetres, f forward, h up, x right, like the rest."""
from kit import *
from kit import _obj


def grid(P, t=0):
    """a surface through rows of points (f, h, x); t = thickness, laid on the side away from the outside"""
    bm = bmesh.new(); L = [[bm.verts.new((p[2], p[0], p[1])) for p in r] for r in P]
    for A, B in zip(L, L[1:]):
        for j in range(len(A) - 1):
            q = []
            for v in (A[j], A[j + 1], B[j + 1], B[j]):
                if all((v.co - w.co).length > .02 for w in q): q.append(v)
            if len(q) > 2: bm.faces.new(q)
    if not t: bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.02); return _obj(bm)
    o = _obj(bm); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = abs(t); m.offset = -1 if t > 0 else 1; m.use_even_offset = False
    from kit import _apply
    return _apply(o)


def outward(o, f=0, h=0, x=0):
    """turns a single surface so that it faces away from a point"""
    me = o.data; c = Vector((x, f, h)); s = sum((p.center - c).dot(p.normal) * p.area for p in me.polygons)
    if s < 0: me.flip_normals()
    return o


def sheet(P, t, f=0, h=0, x=0):
    """a panel t thick, whose outside looks away from (f, h, x)"""
    o = outward(grid(P), f, h, x); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = t; m.offset = -1
    from kit import _apply
    return _apply(o)


def curve(pts, n=8):
    """a smooth line through (f, h, x) points"""
    P = [Vector(p) for p in pts]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(n):
            u = j / n; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return out + [P[-1]]


def bends(pts, r=60, n=6):
    """straight pieces with round corners"""
    P = [Vector(p) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        k = min(r, (a - b).length * .48, (c - b).length * .48); s, e = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        for i in range(n + 1): u = i / n; out.append(s * (1 - u) ** 2 + b * 2 * u * (1 - u) + e * u * u)
    return out + [P[-1]]


def sweep(pts, a, b=None, e=2, n=14, up=(0, 1, 0), caps=True, taper=None):
    """a bar along a line of (f, h, x) points: a = half width across, b = half height toward up; e = 2 round .. 8 square"""
    b = b or a; P = [Vector(p) for p in pts]; bm = bmesh.new(); L = []; U = Vector(up); old = None
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); s = t.cross(U)
        if old and s.length < .5: s = old - t * old.dot(t)                       # going straight up: keep facing the way it did
        elif s.length < .05: s = t.cross(Vector((1, 0, 0)))
        s.normalize()
        if old and s.dot(old) < 0: s = -s
        old = s; U1 = s.cross(t).normalized(); R = []; k = taper(i / (len(P) - 1)) if taper else 1
        for j in range(n):
            q = (j + .5) / n * 2 * math.pi; c, d = math.cos(q), math.sin(q); w = p + s * (math.copysign(abs(c) ** (2 / e), c) * a * k) + U1 * (math.copysign(abs(d) ** (2 / e), d) * b * k); R.append(bm.verts.new((w[2], w[0], w[1])))
        L.append(R)
    for A, B in zip(L, L[1:]):
        for j in range(n): k = (j + 1) % n; bm.faces.new((A[j], B[j], B[k], A[k]))
    if caps: bm.faces.new(L[0][::-1]); bm.faces.new(L[-1])
    return _obj(bm)


def hoop(rad, r, f=0, h=0, x=0, n=48, m=10, sq=1.0, a0=0, a1=360):
    """a ring round the x axis"""
    k = n if a1 - a0 >= 360 else n + 1; P = []
    for i in range(k + (a1 - a0 >= 360)):
        a = math.radians(a0 + (a1 - a0) * i / n); P.append((f + rad * math.cos(a), h + rad * math.sin(a), x))
    bm = bmesh.new(); L = []
    for i in range(k):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a); L.append([bm.verts.new((x + r * sq * math.sin(q), f + (rad + r * math.cos(q)) * c, h + (rad + r * math.cos(q)) * s)) for q in (2 * math.pi * j / m for j in range(m))])
    full = a1 - a0 >= 360
    for i in range(k if full else k - 1):
        A, B = L[i], L[(i + 1) % k]
        for j in range(m): q = (j + 1) % m; bm.faces.new((A[j], B[j], B[q], A[q]))
    if not full: bm.faces.new(L[0][::-1]); bm.faces.new(L[-1])
    return _obj(bm)


def both(g, part, make, mat, *a, **k):
    """the same piece left and right"""
    for s in (1, -1):
        o = make(); o = o if s > 0 else flip(o); g.add(part, o, mat, *a, **k)


def flip(o):
    q = mirror(o); bpy.data.objects.remove(o); return q


def turned(pr, n=48, x=0):
    """a closed outline turned round the x axis: a ring with a hole"""
    bm = bmesh.new(); L = [[bm.verts.new((x + a, r * math.cos(q), r * math.sin(q))) for q in (2 * math.pi * k / n for k in range(n))] for a, r in pr]
    for i in range(len(L)):
        A, B = L[i], L[(i + 1) % len(L)]
        for k in range(n): j = (k + 1) % n; bm.faces.new((A[k], B[k], B[j], A[j]))
    return _obj(bm)


def along(secs, n=28, steps=0):
    """a body whose sections stand upright, one behind the other: dict(f, h, a = half height, b = half width, e)"""
    S = [dict(s, t=90) for s in secs]; return loft(smooth_secs(S, steps) if steps else S, n)


def tyre(r, w, ri, n=56, x=0, tread=5):
    """rubber, turned round the x axis: treads, shoulders, side walls"""
    h = w / 2; P = [(-h * .74, ri), (-h * .9, ri + 6), (-h, ri + (r - ri) * .42), (-h * .97, ri + (r - ri) * .74), (-h * .86, r - 7), (-h * .74, r - 1.5)]; k = tread
    for i in range(k):
        c = -h * .74 + (h * 1.48) * (i + 1) / (k + 1)
        P += [(c - 4.5, r), (c - 3.4, r - 7), (c + 3.4, r - 7), (c + 4.5, r)]
    return turned(P + [(-a, b) for a, b in P[:6][::-1]], n, x)
