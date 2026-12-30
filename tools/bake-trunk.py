# Cuts the trunk lid out of the back of the coupe and puts a space under it: the parts "lid" and "tub" of assets/models/coupe.glb. Run once: python3 tools/bake-trunk.py
import json, struct, numpy as np
F = 'assets/models/coupe.glb'; X, Z0, Z1, TOP, LOW, T = .69, 1.6, 2.29, .9, .47, .02          # the cut (half width, front, back), the floor of the space, how thick the lid is
d = open(F, 'rb').read(); l = struct.unpack('<I', d[12:16])[0]; g = json.loads(d[20:20 + l]); b = d[28 + l:]; TY = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1', 5120: 'i1'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
assert not any(n.get('name') == 'lid' for n in g['nodes']), 'it has a trunk already'
def rd(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype(TY[a['componentType']]); k = NC[a['type']]; s = v.get('byteStride') or t.itemsize * k; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    r = np.frombuffer(b, 'u1', (a['count'] - 1) * s + t.itemsize * k, o); r = np.concatenate([r, np.zeros(s, 'u1')])[:a['count'] * s].reshape(-1, s)[:, :t.itemsize * k]; return np.frombuffer(r.tobytes(), t).reshape(-1, k)
M = []
for m in g['meshes']: p = m['primitives'][0]; M.append([rd(p['attributes']['POSITION']).astype(float), rd(p['attributes']['NORMAL']) / 127., rd(p['attributes']['COLOR_0']).astype(float), rd(p['indices']).reshape(-1, 3).astype(int)])
bi = next(n['mesh'] for n in g['nodes'] if n.get('name') == 'body'); P, N, C, I = M[bi]
V = np.hstack([P, N, C]); tris = V[I]                                                   # n x 3 x 10
def clip(poly, ax, at, sign):
    out = []
    for i, p in enumerate(poly):
        q = poly[(i + 1) % len(poly)]; a, e = (p[ax] - at) * sign, (q[ax] - at) * sign
        if a >= 0: out.append(p)
        if (a >= 0) != (e >= 0): out.append(p + (q - p) * (a / (a - e)))
    return out
fan = lambda q: [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
rest, lid = [], []; PL = [(0, -X, 1), (0, X, -1), (2, Z0, 1), (2, Z1, -1)]
for t in tris:
    lo, hi = t[:, :3].min(0), t[:, :3].max(0)
    if hi[0] < -X or lo[0] > X or hi[2] < Z0 or lo[2] > Z1 or hi[1] < TOP:
        # the old floor under the deck makes room
        c = t[:, :3].mean(0)
        if abs(c[0]) < .66 and 1.44 < c[2] < 2.36 and .5 < c[1] < .9 and hi[2] < 2.4 and lo[2] > 1.42: continue
        if lo[1] > .48 and hi[1] < .95 and hi[0] > -.61 and lo[0] < .61 and hi[2] > 1.51 and lo[2] < 2.31 and abs(np.cross(t[1, :3] - t[0, :3], t[2, :3] - t[0, :3])[1]) > .5 * np.linalg.norm(np.cross(t[1, :3] - t[0, :3], t[2, :3] - t[0, :3])):
            poly = list(t)                                                      # anything lying across the space ends at its rim
            for ax, at, s in ((0, -.61, 1), (0, .61, -1), (2, 1.51, 1), (2, 2.31, -1)):
                out = clip(poly, ax, at, -s)
                if len(out) > 2: rest += fan(out)
                poly = clip(poly, ax, at, s)
                if len(poly) < 3: break
            continue
        rest.append(list(t)); continue
    poly = list(t)
    for ax, at, s in PL:
        out = clip(poly, ax, at, -s)
        if len(out) > 2: rest += fan(out)
        poly = clip(poly, ax, at, s)
        if len(poly) < 3: break
    if len(poly) > 2: lid += fan(poly)
rest, lid = np.array(rest), np.array(lid); print('lid', len(lid), 'body', len(rest))
def top(x, z):
    e = lid[:, :, [0, 2]]; q = np.array([x, z]); a, c, f = e[:, 0], e[:, 1], e[:, 2]; D = (c[:, 0] - a[:, 0]) * (f[:, 1] - a[:, 1]) - (f[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]); D = np.where(abs(D) < 1e-12, 1e9, D); u = ((q[0] - a[:, 0]) * (f[:, 1] - a[:, 1]) - (f[:, 0] - a[:, 0]) * (q[1] - a[:, 1])) / D; v = ((c[:, 0] - a[:, 0]) * (q[1] - a[:, 1]) - (q[0] - a[:, 0]) * (c[:, 1] - a[:, 1])) / D; k = (u > -1e-3) & (v > -1e-3) & (u + v < 1.001); y = lid[:, 0, 1] + u * (lid[:, 1, 1] - lid[:, 0, 1]) + v * (lid[:, 2, 1] - lid[:, 0, 1]); return y[k].max()
def quad(a, c, e, f, col, ao=(1, 1, 1, 1)):
    n = np.cross(np.subtract(c, a), np.subtract(e, a)); n = n / np.linalg.norm(n); v = [np.concatenate([p, n, [r * 255, 0, col, 255]]) for p, r in zip((a, c, e, f), ao)]; return [[v[0], v[1], v[2]], [v[0], v[2], v[3]]]
G, K = 24, 191; e = .0025; L = []; ys = lambda x, z: top(np.clip(x, -X + .001, X - .001), np.clip(z, Z0 + .001, Z1 - .001)); n = 10; xs = np.linspace(-X + e, X - e, n + 1); zs = np.linspace(Z0 + e, Z1 - e, n + 1)
for i in range(n):                                                                       # the edges of the lid, and its underside with a rib round it
    for z, s in ((Z0 + e, -1), (Z1 - e, 1)): p, q = (xs[i], xs[i + 1]) if s > 0 else (xs[i + 1], xs[i]); L += quad([p, ys(p, z) - T, z], [q, ys(q, z) - T, z], [q, ys(q, z), z], [p, ys(p, z), z], K, (.5, .5, .8, .8))
    for x, s in ((-X + e, -1), (X - e, 1)): p, q = (zs[i], zs[i + 1]) if s < 0 else (zs[i + 1], zs[i]); L += quad([x, ys(x, p) - T, p], [x, ys(x, q) - T, q], [x, ys(x, q), q], [x, ys(x, p), p], K, (.5, .5, .8, .8))
    for j in range(n): a, c, f, h = xs[i], xs[i + 1], zs[j], zs[j + 1]; L += quad([a, ys(a, f) - T, f], [c, ys(c, f) - T, f], [c, ys(c, h) - T, h], [a, ys(a, h) - T, h], G if 0 < i < n - 1 and 0 < j < n - 1 else K, (.6,) * 4)
lid = np.concatenate([lid - np.array([0] * 10), np.array(L)]); HZ = Z0; HY = float(ys(0, Z0)) - T; lid[:, :, 1] -= HY; lid[:, :, 2] -= HZ
# the space: carpet, sides up to the rim, a gutter with a rubber seal
W = []; x0, x1, z0, z1 = -.6, .6, 1.52, 2.3; box = [([x0, LOW, z1], [x1, LOW, z1], [x1, LOW, z0], [x0, LOW, z0], (.62, .62, .5, .5))]
rim = lambda x, z: ys(x, z) + HY - T - .012                                              # the lid hangs from its hinge by now
for i in range(n):
    a, c = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n; f, h = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n; box += [([a, LOW, z0], [c, LOW, z0], [c, rim(c, z0), z0], [a, rim(a, z0), z0], (.42, .42, .3, .3)), ([c, LOW, z1], [a, LOW, z1], [a, rim(a, z1), z1], [c, rim(c, z1), z1], (.5, .5, .8, .8)), ([x0, LOW, h], [x0, LOW, f], [x0, rim(x0, f), f], [x0, rim(x0, h), h], (.5, .5, .8, .8)), ([x1, LOW, f], [x1, LOW, h], [x1, rim(x1, h), h], [x1, rim(x1, f), f], (.5, .5, .8, .8))]
    for s in (-1, 1): p, q = s * .6, s * (X + .004); o = [[p, rim(p, f), f], [p, rim(p, h), h], [q, rim(q, h), h], [q, rim(q, f), f]]; box.append((*(o if s > 0 else o[::-1]), (.8,) * 4))
W = sum([quad(*q[:4], G, q[4]) for q in box], [])
def pack(t):
    v = np.asarray(t).reshape(-1, 10); nn = v[:, 3:6]; nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); r = np.hstack([v[:, :3].astype('<f4').view('u1').reshape(-1, 12), np.round(nn * 127).astype('i1').view('u1').reshape(-1, 3), np.clip(np.round(v[:, 6:]), 0, 255).astype('u1')]); u, inv = np.unique(r, axis=0, return_inverse=True); inv = inv.ravel().reshape(-1, 3); inv = inv[(inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2])]; return [np.frombuffer(u[:, :12].tobytes(), '<f4').reshape(-1, 3), np.frombuffer(u[:, 12:15].tobytes(), 'i1').reshape(-1, 3), u[:, 15:19], inv]
M[bi] = pack(np.concatenate([rest, np.array(W)])); nl = len(M); M = [[m[0].astype('<f4'), m[1] if m[1].dtype == np.dtype('i1') else np.round(m[1] * 127).astype('i1'), m[2].astype('u1'), m[3]] for m in M + [pack(lid)]]
g['nodes'].append({'mesh': nl, 'name': 'lid', 'translation': [0, HY, HZ]}); g['scenes'][0]['nodes'].append(len(g['nodes']) - 1) if g['scenes'][0]['nodes'] != [len(g['nodes']) - 2] and all('children' not in q for q in g['nodes']) else next(q for q in g['nodes'] if 'children' in q)['children'].append(len(g['nodes']) - 1)
A, BV, D, ME = [], [], b'', []
def put(arr, ct, ty, stride, target, **k):
    global D
    r = arr.tobytes() if not stride or arr.itemsize * arr.shape[1] == stride else np.hstack([arr.view('u1').reshape(len(arr), -1), np.zeros((len(arr), stride - arr.itemsize * arr.shape[1]), 'u1')]).tobytes()
    D += b'\0' * (-len(D) % 4); BV.append({'buffer': 0, 'byteOffset': len(D), 'byteLength': len(r), 'target': target, **({'byteStride': stride} if stride else {})}); D += r; A.append({'bufferView': len(BV) - 1, 'componentType': ct, 'count': len(arr) if ty != 'SCALAR' else arr.size, 'type': ty, **k}); return len(A) - 1
for p, nn, c, i in M: ix = i.astype('<u2' if len(p) < 65536 else '<u4').reshape(-1, 1); ME.append({'primitives': [{'attributes': {'POSITION': put(p, 5126, 'VEC3', 12, 34962, min=p.min(0).tolist(), max=p.max(0).tolist()), 'NORMAL': put(nn, 5120, 'VEC3', 4, 34962, normalized=True), 'COLOR_0': put(c, 5121, 'VEC4', 4, 34962, normalized=True)}, 'indices': put(ix, 5123 if ix.dtype == np.dtype('<u2') else 5125, 'SCALAR', 0, 34963)}]})
g.update(accessors=A, bufferViews=BV, meshes=ME, buffers=[{'byteLength': len(D)}]); D += b'\0' * (-len(D) % 4); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(F, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(D)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(D), 0x004E4942) + D); print('hinge', HY, HZ, 'size', len(D))
