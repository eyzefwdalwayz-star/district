"""Modelling kit for DISTRICT weapons.

Everything is written in millimetres in the gun's own side view: f = forward, h = up, x = to the right.
Blender axes: X = right, Y = forward, Z = up. The glTF exporter turns that into three.js (x right, y up, -z forward).

Each vertex carries one colour: R = ambient occlusion, G = how worn the edge is, B = which material it is (id / 32).
One shader in the game reads it, so a whole weapon is a handful of draw calls.
"""
import bpy, bmesh, math, os, random, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

MATS = dict(black=0, steel=1, bright=2, polymer=3, grip=4, rubber=5, wood=6, brass=7, glass=8, white=9, red=10,
            glow=11, sand=12, bore=13, copper=14, grey=15, shell=16, accent=17, lens=18, blue=19,
            ash=20, blade=21, paint=22, tape=23,
            paint2=24, tan=25, soft=26, carpet=27, brown=28, cream=29, lampw=30, lampr=31,
            olive=32, bottle=33, amber=34, brick=35, rag=36, can=37, yellow=38)     # from 32 on: the half steps in between
MM = 0.001


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def fillet(pts, seg=5):
    """polygon corners given as (f, h) or (f, h, radius)"""
    out, n = [], len(pts)
    for i, p in enumerate(pts):
        r = p[2] if len(p) > 2 else 0
        P = Vector(p[:2])
        if r <= 0:
            out.append(P); continue
        a, b = Vector(pts[i - 1][:2]) - P, Vector(pts[(i + 1) % n][:2]) - P
        la, lb = a.length, b.length
        a.normalize(); b.normalize()
        ang = math.acos(max(-1, min(1, a.dot(b))))
        if ang > math.pi - 0.02:
            out.append(P); continue
        t = min(r / math.tan(ang / 2), la * 0.49, lb * 0.49)
        r = t * math.tan(ang / 2)
        c = P + (a + b).normalized() * (r / math.sin(ang / 2))
        s, e = P + a * t - c, P + b * t - c
        a0 = math.atan2(s.y, s.x); d = math.atan2(e.y, e.x) - a0
        while d > math.pi: d -= 2 * math.pi
        while d < -math.pi: d += 2 * math.pi
        k = max(2, int(seg * abs(d) / 1.2) + 1)
        for j in range(k + 1):
            q = a0 + d * j / k
            out.append(c + Vector((math.cos(q), math.sin(q))) * r)
    return out


def _obj(bm, name='o'):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def prof(pts, w, x=0, seg=5):
    """a side outline, w thick, centred on x"""
    bm = bmesh.new(); P = fillet(pts, seg)
    A = [bm.verts.new((x - w / 2, p.x, p.y)) for p in P]; B = [bm.verts.new((x + w / 2, p.x, p.y)) for p in P]
    bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(P)):
        j = (i + 1) % len(P); bm.faces.new((A[i], B[i], B[j], A[j]))
    return _obj(bm)


def front(pts, f0, f1, seg=5):
    """a front outline (x, h), stretched from f0 to f1"""
    bm = bmesh.new(); P = fillet(pts, seg)
    A = [bm.verts.new((p.x, f0, p.y)) for p in P]; B = [bm.verts.new((p.x, f1, p.y)) for p in P]
    bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(P)):
        j = (i + 1) % len(P); bm.faces.new((A[i], B[i], B[j], A[j]))
    return _obj(bm)


def box(f0, f1, h0, h1, w, x=0):
    return prof([(f0, h0), (f1, h0), (f1, h1), (f0, h1)], w, x)


def lathe(pr, h=0, x=0, n=36, axis='f', f=0):
    """turned part: pr = [(along, radius), ...] closed onto the axis at both ends when radius is 0"""
    bm = bmesh.new(); rings = []
    for a, r in pr:
        if r <= 1e-6: rings.append([bm.verts.new(_ax(a, 0, 0, axis, f, h, x))]); continue
        rings.append([bm.verts.new(_ax(a, r * math.cos(k / n * 2 * math.pi), r * math.sin(k / n * 2 * math.pi), axis, f, h, x)) for k in range(n)])
    for A, B in zip(rings, rings[1:]):
        if len(A) == 1 and len(B) == 1: continue
        for k in range(n):
            j = (k + 1) % n
            if len(A) == 1: bm.faces.new((A[0], B[k], B[j]))
            elif len(B) == 1: bm.faces.new((A[k], B[0], A[j]))
            else: bm.faces.new((A[k], B[k], B[j], A[j]))
    for R, flip in ((rings[0], 0), (rings[-1], 1)):
        if len(R) > 1: bm.faces.new(R if flip else R[::-1])
    return _obj(bm)


def _ax(a, u, v, axis, f, h, x):
    if axis == 'f': return (x + u, a, h + v)
    if axis == 'x': return (a, f + u, h + v)
    return (x + u, f + v, a)  # h


def cyl(a0, a1, r, h=0, x=0, n=36, axis='f', f=0):
    return lathe([(a0, r), (a1, r)], h, x, n, axis, f)


def tube(a0, a1, r, ri, h=0, x=0, n=36, axis='f', f=0):
    bm = bmesh.new(); L = []
    for a, q in ((a0, r), (a1, r), (a1, ri), (a0, ri)):
        L.append([bm.verts.new(_ax(a, q * math.cos(k / n * 2 * math.pi), q * math.sin(k / n * 2 * math.pi), axis, f, h, x)) for k in range(n)])
    for i in range(4):
        A, B = L[i], L[(i + 1) % 4]
        for k in range(n):
            j = (k + 1) % n; bm.faces.new((A[k], B[k], B[j], A[j]))
    return _obj(bm)


def loft(secs, n=28):
    """sections: dict(f, h, a=half depth, b=half width, e=roundness 2..6, t=tilt in degrees of the depth direction, x=0)"""
    bm = bmesh.new(); rings = []
    for s in secs:
        t = math.radians(s.get('t', 0)); d = Vector((0, math.cos(t), math.sin(t))); e = s.get('e', 2.6); R = []
        for k in range(n):
            q = (k + 0.5) / n * 2 * math.pi; c, sn = math.cos(q), math.sin(q)
            u = math.copysign(abs(c) ** (2 / e), c) * s['a']; v = math.copysign(abs(sn) ** (2 / s.get('e2', e)), sn) * s['b']
            R.append(bm.verts.new(Vector((s.get('x', 0) + v, s['f'], s['h'])) + d * u))
        rings.append(R)
    for A, B in zip(rings, rings[1:]):
        for k in range(n):
            j = (k + 1) % n; bm.faces.new((A[k], B[k], B[j], A[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    return _obj(bm)


def smooth_secs(keys, steps):
    """more loft sections between the given ones, eased with a Catmull-Rom curve"""
    names = sorted({k for s in keys for k in s}); dflt = dict(e=2.6, t=0, x=0); out = []
    full = [{k: s.get(k, dflt.get(k, s.get('e', 2.6))) for k in names} for s in keys]; m = len(full)
    for i in range(m - 1):
        p0, p1, p2, p3 = full[max(0, i - 1)], full[i], full[i + 1], full[min(m - 1, i + 2)]
        for j in range(steps):
            u = j / steps
            out.append({k: 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u ** 3) for k in names})
    out.append(full[-1]); return out


def text(s, f, h, x, size, side=1, depth=0.12):
    """raised lettering on a side. side 1 = right, -1 = left"""
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.extrude = depth; c.resolution_u = 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o)
    M = Matrix(((0, 0, side, x), (side, 0, 0, f), (0, 1, 0, h), (0, 0, 0, 1)))
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.transform(M)
    bpy.data.objects.remove(o); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); return o


def move(o, f=0, h=0, x=0):
    o.data.transform(Matrix.Translation((x, f, h))); return o


def rot(o, deg, axis='x', at=(0, 0, 0)):
    """axis 'x' tips it in the side view, 'f' rolls it, 'h' turns it. at = (f, h, x)"""
    p = Vector((at[2], at[0], at[1])); a = {'x': 'X', 'f': 'Y', 'h': 'Z'}[axis]
    o.data.transform(Matrix.Translation(p) @ Matrix.Rotation(math.radians(deg), 4, a) @ Matrix.Translation(-p)); return o


def mirror(o):
    m = o.data.copy(); m.transform(Matrix.Diagonal((-1, 1, 1, 1))); m.flip_normals()
    q = bpy.data.objects.new('m', m); bpy.context.scene.collection.objects.link(q); return q


def join(objs):
    bm = bmesh.new()
    for o in objs: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    me = bpy.data.meshes.new('j'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('j', me); bpy.context.scene.collection.objects.link(o); return o


def _apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o


def boolean(o, other, op='DIFFERENCE'):
    # the manifold solver is quick; it answers with nothing (or the piece unchanged) when a mesh isn't closed, so then the slow one runs
    before = o.data.copy(); n0 = len(before.polygons)
    m = o.modifiers.new('b', 'BOOLEAN'); m.object = other; m.operation = op; m.solver = 'MANIFOLD'
    _apply(o); n1 = len(o.data.polygons)
    if n1 == 0 or n1 == n0:
        o.data = before; m = o.modifiers.new('b', 'BOOLEAN'); m.object = other; m.operation = op; m.solver = 'EXACT'; _apply(o)
        print('exact solver used', n0, '->', len(o.data.polygons))
    else: bpy.data.meshes.remove(before)
    bpy.data.objects.remove(other)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.01)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(0.6), verts=bm.verts, edges=bm.edges); bm.to_mesh(o.data); bm.free(); return o


def cut(o, *others):
    for c in others: boolean(o, c)
    return o


def fuse(o, *others):
    for c in others: boolean(o, c, 'UNION')
    return o


def rows(f0, step, n, make):
    return join([move(make(), f0 + step * i) for i in range(n)])


def rail(f0, f1, h, w=21, up=1):
    """an accessory rail: the slotted top of it"""
    y = lambda v: h + up * v
    o = front([(-w / 2 + 2.6, y(0)), (-w / 2 + 2.6, y(2.2)), (-w / 2, y(4.6)), (-w / 2, y(5.8)), (-w / 2 + 2.2, y(8)), (w / 2 - 2.2, y(8)), (w / 2, y(5.8)), (w / 2, y(4.6)), (w / 2 - 2.6, y(2.2)), (w / 2 - 2.6, y(0))], f0, f1)
    n = int((f1 - f0 - 8) // 10)
    lo, hi = sorted((y(5.0), y(9)))
    if n > 0:
        off = (f1 - f0 - (n - 1) * 10) / 2
        cut(o, join([box(f0 + off + i * 10 - 2.6, f0 + off + i * 10 + 2.6, lo, hi, w + 4) for i in range(n)]))
    o['one'] = 1; return o


class Gun:
    def __init__(self, name, reach=34.0): self.name = name; self.reach = reach; self.parts = {}; self.anchors = {}; reset(); random.seed(7)

    def add(self, part, o, mat, bevel=0.5, seg=2, angle=32, smooth=True, pivot=None):
        """finish a piece: round its edges, mark the worn ones, and put it on a moving part"""
        while len(o.data.materials) < 2: o.data.materials.append(bpy.data.materials.new('b%d' % len(o.data.materials)))
        for p in o.data.polygons: p.material_index = 0; p.use_smooth = smooth
        if bevel:
            m = o.modifiers.new('v', 'BEVEL'); m.width = bevel; m.segments = 1 if o.get('one') else seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.material = 1
            m.use_clamp_overlap = True; m.miter_outer = 'MITER_ARC' if seg > 1 else 'MITER_SHARP'; m.offset_type = 'OFFSET'
        _apply(o)
        for p in o.data.polygons: p.use_smooth = smooth
        me = o.data; bev = [p.material_index == 1 for p in me.polygons]; nv = len(me.vertices); onb = [True] * nv; tot = [0] * nv
        for p, b in zip(me.polygons, bev):
            for v in p.vertices: tot[v] += 1; onb[v] = onb[v] and b
        nb = [[] for _ in range(nv)]
        for e in me.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
        wear = [0.0] * nv
        for i in range(nv):
            if tot[i] and onb[i] and nb[i]:
                c = sum((me.vertices[j].co for j in nb[i]), Vector()) / len(nb[i])
                if (c - me.vertices[i].co).dot(me.vertices[i].normal) < -1e-4: wear[i] = 1.0
        a = me.attributes.new('wear', 'FLOAT', 'POINT'); a.data.foreach_set('value', wear)
        a = me.attributes.new('mid', 'FLOAT', 'POINT'); a.data.foreach_set('value', [MATS[mat]] * nv)
        me.materials.clear()
        self.parts.setdefault(part, dict(obs=[], pivot=(0, 0, 0)))['obs'].append(o)
        if pivot: self.parts[part]['pivot'] = pivot
        return o

    def pivot(self, part, f, h, x=0): self.parts[part]['pivot'] = (f, h, x)

    def anchor(self, name, f, h, x=0): self.anchors[name] = (f, h, x)

    def finish(self, path):
        ob = {}
        for k, P in self.parts.items():
            me0 = P['obs'][0]
            with bpy.context.temp_override(active_object=me0, object=me0, selected_objects=P['obs'], selected_editable_objects=P['obs']):
                if len(P['obs']) > 1: bpy.ops.object.join()
            me0.name = k; ob[k] = me0
            m = me0.modifiers.new('t', 'TRIANGULATE'); m.min_vertices = 4
            w = me0.modifiers.new('w', 'WEIGHTED_NORMAL'); w.mode = 'FACE_AREA'; w.weight = 60; w.keep_sharp = True
            _apply(me0)
        t0 = time.time(); self._ao(ob); t0 = time.time() - t0
        mat = bpy.data.materials.new('weapon')
        for k, o in ob.items():
            f, h, x = self.parts[k]['pivot']; o.data.materials.clear(); o.data.materials.append(mat)
            o.data.transform(Matrix.Scale(MM, 4) @ Matrix.Translation((-x, -f, -h))); o.location = (x * MM, f * MM, h * MM)
        for k, (f, h, x) in self.anchors.items():
            e = bpy.data.objects.new('at_' + k, None); bpy.context.scene.collection.objects.link(e); e.location = (x * MM, f * MM, h * MM)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_apply=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_materials='EXPORT', export_animations=False, export_texcoords=False, export_normals=True)
        t = sum(len(o.data.polygons) for o in ob.values()); print('BUILT', self.name, 'ao %.0fs' % t0, 'tris', t, {k: len(o.data.polygons) for k, o in ob.items()})

    def _ao(self, ob, n=int(os.environ.get('AO', 40))):
        """how much open space each point sees: near corners and seams get dark"""
        V, F, off = [], [], 0
        for o in ob.values():
            V += [v.co.copy() for v in o.data.vertices]; F += [tuple(i + off for i in p.vertices) for p in o.data.polygons]; off += len(o.data.vertices)
        tree = BVHTree.FromPolygons(V, F); rng = random.Random(3); dirs = []
        for i in range(n):
            u, v = (i + 0.5) / n, (i * 0.618034) % 1; r = math.sqrt(u); q = 2 * math.pi * v; dirs.append(Vector((r * math.cos(q), r * math.sin(q), math.sqrt(1 - u))))
        R = self.reach                                  # how far a corner's shade carries
        for o in ob.values():
            me = o.data; w = [d.value for d in me.attributes['wear'].data]; m = [d.value for d in me.attributes['mid'].data]
            c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            nor = [v.normal.copy() for v in me.vertices]; col = []
            for i, v in enumerate(me.vertices):
                N = (nor[i] + Vector((.0137, .0113, .0171))).normalized(); T = N.cross(Vector((.361, .583, .728))).normalized(); B = N.cross(T); s = 0; p = v.co + N * 0.12
                for d in dirs:
                    h = tree.ray_cast(p, T * d.x + B * d.y + N * d.z, R)
                    s += 1 if h[0] is None else (h[3] / R) ** 0.6
                a = s / n; col += (min(1, a * 1.08), w[i], (m[i] if m[i] < 32 else m[i] - 31.5) / 32, 1)
            c.data.foreach_set('color', col)
            me.color_attributes.active_color = c; me.color_attributes.render_color_index = me.color_attributes.active_color_index
            me.attributes.remove(me.attributes['wear']); me.attributes.remove(me.attributes['mid'])
