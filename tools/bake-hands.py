"""Turns the plain hand model into bare hands: smoother, with nails, knuckles and lighter palms.
Writes assets/models/hand.json (joints) and hand.bin (mesh). Only the right hand is stored, the left one is its mirror image.
Hand space: the wrist joint at 0, fingers toward -z, back of the hand +y, little finger side +x."""
import json, struct, numpy as np, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
b = open(R + '/tools/source/hand-right.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; g = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; t = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride'); w = np.dtype(t).itemsize * k
    if s and s != w: return np.stack([np.frombuffer(B, t, k, o + s * j) for j in range(a['count'])])
    return np.frombuffer(B, t, a['count'] * k, o).reshape(-1, k)
at = g['meshes'][0]['primitives'][0]; P = acc(at['attributes']['POSITION']).astype(float); J = acc(at['attributes']['JOINTS_0']).astype(int); W = acc(at['attributes']['WEIGHTS_0']).astype(float); F = acc(at['indices']).reshape(-1, 3).astype(int)
sk = g['skins'][0]; names = [g['nodes'][i]['name'] for i in sk['joints']]; IB = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); BM = np.linalg.inv(IB)
w = names.index('wrist'); T = np.linalg.inv(BM[w])            # into wrist space
P = P @ T[:3, :3].T + T[:3, 3]; BM = np.array([T @ m for m in BM])
Wd = np.zeros((len(P), len(names)))
for i in range(len(P)):
    for k in range(4): Wd[i, J[i, k]] += W[i, k]
# weld the seams the texture needed
key = np.round(P * 1e5).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P = P[first]; Wd = Wd[first]; F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
def loop(P, Wd, F):
    """one step of Loop subdivision, weights included"""
    A = np.hstack([P, Wd]); E = {}; 
    for t in F:
        for k in range(3):
            a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; E.setdefault((min(a, b), max(a, b)), []).append(c)
    nb = [set() for _ in A]; bd = [set() for _ in A]
    for (a, b), o in E.items():
        nb[a].add(b); nb[b].add(a)
        if len(o) == 1: bd[a].add(b); bd[b].add(a)
    out = np.empty((len(A) + len(E), A.shape[1])); ix = {}
    for i in range(len(A)):
        if bd[i]: q = list(bd[i]); out[i] = A[i] * .75 + A[q].mean(0) * .25; continue
        q = list(nb[i]); m = len(q); be = 3 / 16 if m == 3 else 3 / (8 * m); out[i] = A[i] * (1 - m * be) + A[q].sum(0) * be
    for j, ((a, b), o) in enumerate(E.items()):
        k = len(A) + j; ix[(a, b)] = k; out[k] = (A[a] + A[b]) * (.375 if len(o) == 2 else .5) + (A[o].sum(0) * .125 if len(o) == 2 else 0)
    e = lambda a, b: ix[(min(a, b), max(a, b))]; G = []
    for a, b, c in F: x, y, z = e(a, b), e(b, c), e(c, a); G += [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]
    return out[:, :3], out[:, 3:], np.array(G)
P, Wd, F = loop(P, Wd, F)
def normals(P, F):
    N = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], f)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1))[:, None]
N = normals(P, F); print('bounds', P.min(0).round(3), P.max(0).round(3), 'verts', len(P), 'tris', len(F))
jp = {names[i]: BM[i][:3, 3] for i in range(len(names))}; jr = {names[i]: BM[i][:3, :3] for i in range(len(names))}
for k in names: print(k, jp[k].round(4), 'fwd', (-jr[k][:, 2]).round(2), 'up', jr[k][:, 1].round(2))
# ---- skin: lighter palms and finger pads, warmer knuckles, nails
FI = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
SKIN = np.array([.56, .26, .11]); pale, warm, nail = np.array([.70, .37, .20]), np.array([.47, .185, .075]), np.array([.76, .47, .33]); C = np.tile(SKIN, (len(P), 1)); rough = np.full(len(P), .6); kind = np.full(len(P), 2.5)
up = np.array([N[i] @ (lambda u: u / max(1e-6, np.linalg.norm(u)))(sum(Wd[i, j] * jr[names[j]][:, 1] for j in range(len(names)) if Wd[i, j] > 0)) for i in range(len(P))])       # +1 back of the hand, -1 palm
C += (pale - C) * (ss(.1, -.5, up) * ss(.03, -.02, P[:, 2]) * .75)[:, None]
for f in FI:
    for q, e, y in (('-phalanx-proximal', .0125, .007), ('-phalanx-intermediate', .009, .005), ('-phalanx-distal', .0065, .004)):
        p = jp[f + q]; d = np.linalg.norm(P - p - jr[f + q][:, 1] * y, axis=1); C += (warm - C) * (ss(e, e * .4, d) * ss(.1, .6, up) * .6)[:, None]
for f in FI + ['thumb']:
    a, b = jp[f + '-phalanx-distal'], jp[f + '-tip']; Rj = jr[f + '-phalanx-distal']; m = a + (b - a) * (.80 if f != 'thumb' else .82); v = (P - m) @ Rj; w0, l0 = (.0052, .0068) if f != 'thumb' else (.0066, .0084); w0 *= .84 if f == 'pinky-finger' else 1
    r = ((np.abs(v[:, 0]) / w0) ** 3 + (np.abs(v[:, 2]) / l0) ** 3) ** (1 / 3); k = ss(1.12, .92, r) * ss(.3, .6, up) * (Wd[:, names.index(f + '-phalanx-distal')] + Wd[:, names.index(f + '-tip')] > .5); C += (nail - C) * k[:, None]; rough += (.3 - rough) * k
joints = [dict(name=names[i], m=[round(float(x), 6) for x in BM[i].T.ravel()]) for i in range(len(names))]
# the wrist: the hand grows its own piece of forearm, shaped and coloured like the arm it meets (wrist.json comes from bake-body.mjs), and bends in between
f = ss(-.018, .012, P[:, 2]); Wd = np.hstack([Wd * (1 - f)[:, None], f[:, None]]); WJ = json.load(open(R + '/tools/source/wrist.json')); rz = np.array([r['z'] for r in WJ['rings']]); rv = np.array([r['v'] for r in WJ['rings']])
def arm(th, z):
    a = ((th + np.pi) / (2 * np.pi) * 48) % 48; i = int(a); u = a - i; q = rv[:, i % 48] * (1 - u) + rv[:, (i + 1) % 48] * u; return np.array([np.interp(z, rz, q[:, c]) for c in range(7)])
cut = [t for t in F if min(P[j, 2] for j in t) < .0015]; F = np.array(cut); ed = {}
for a, b, c in F:
    for x, y in ((a, b), (b, c), (c, a)): ed[(x, y)] = 1
op = {x: y for (x, y) in ed if (y, x) not in ed}; st = next(iter(op)); lp = [st]
while op[lp[-1]] != st: lp.append(op[lp[-1]])
assert len(lp) == len(op), (len(lp), len(op)); m = len(lp); c0 = np.array([.0, .0]); th = np.array([np.arctan2(P[j, 1] - c0[1], P[j, 0] - c0[0]) for j in lp]); r0 = np.array([np.hypot(P[j, 0] - c0[0], P[j, 1] - c0[1]) for j in lp]); z0 = P[lp, 2]; prev = lp; print('wrist loop', m, z0.min().round(4), z0.max().round(4))
sm = lambda v, n: v if n == 0 else sm((np.roll(v, 1) + v * 2 + np.roll(v, -1)) / 4, n - 1); steps = np.linspace(.0105, WJ['cut'] + .012, 11)
for q, z in enumerate(steps):
    k = ss(.002, .045, z); inn = .0008 * ss(WJ['cut'] - .004, WJ['cut'] + .012, z); zz = z + (z0 - z0.mean()) * max(0, 1 - q / 3); cur = []; rr = sm(r0, 3 * (q + 1))
    for i in range(m):
        cur.append(len(P) + i)
    P = np.vstack([P, [[c0[0] + np.cos(th[i]) * (rr[i] + (arm(th[i], zz[i])[0] - rr[i]) * k - inn), c0[1] + np.sin(th[i]) * (rr[i] + (arm(th[i], zz[i])[0] - rr[i]) * k - inn), zz[i]] for i in range(m)]])
    C = np.vstack([C, [C[lp[i]] + (arm(th[i], zz[i])[1:4] - C[lp[i]]) * k for i in range(m)]]); W1 = np.zeros((m, Wd.shape[1])); W1[:, -1] = 1; Wd = np.vstack([Wd, W1]); rough = np.append(rough, [.6] * m); kind = np.append(kind, [2.5] * m)
    F = np.vstack([F, [t for i in range(m) for t in ((prev[(i + 1) % m], prev[i], cur[i]), (prev[(i + 1) % m], cur[i], cur[(i + 1) % m]))]]); prev = cur
used = np.unique(F); mp = np.full(len(P), -1); mp[used] = np.arange(len(used)); P, C, Wd, rough, kind = P[used], C[used], Wd[used], rough[used], kind[used]; F = mp[F]; N = normals(P, F)
for i in np.where(P[:, 2] > .02)[0]:      # light must run on over the join: lean toward the arm's own normals
    a = arm(np.arctan2(P[i, 1], P[i, 0]), P[i, 2])[4:]; k = ss(.02, .052, P[i, 2]); v = N[i] * (1 - k) + a / max(1e-6, np.linalg.norm(a)) * k; N[i] = v / np.linalg.norm(v)
top = np.argsort(-Wd, 1)[:, :4]; tw = np.take_along_axis(Wd, top, 1); tw /= tw.sum(1, keepdims=True); q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1)
blob = [('position', '<f4', P.astype('<f4')), ('normal', 'i1', np.hstack([np.round(N * 127), np.zeros((len(N), 1))]).astype('i1')), ('tint', 'u1', np.clip(np.round(np.hstack([np.sqrt(np.clip(C, 0, 1)), rough[:, None]]) * 255), 0, 255).astype('u1')), ('kind', 'u1', np.hstack([np.round(kind[:, None] * 100), np.zeros((len(P), 3))]).astype('u1')), ('skinIndex', 'u1', top.astype('u1')), ('skinWeight', 'u1', q.astype('u1')), ('index', '<u2', F.astype('<u2').ravel())]
out, meta, off = b'', {}, 0
for k, t, a in blob: d = a.tobytes(); d += b'\0' * (-len(d) % 4); meta[k] = dict(o=off, n=int(a.size), t=t.strip('<'), s=a.shape[1] if a.ndim > 1 else 1); out += d; off += len(d)
os.makedirs(R + '/assets/models', exist_ok=True); open(R + '/assets/models/hand.bin', 'wb').write(out); json.dump(dict(joints=joints, buffers=meta), open(R + '/assets/models/hand.json', 'w'), separators=(',', ':')); print('hand', len(P), 'verts', len(F), 'tris', len(out), 'bytes')
