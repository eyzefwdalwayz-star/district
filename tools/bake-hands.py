"""Turns the plain hand model into gloved hands: smoother, with padded knuckles, leather palms, a cuff and a sleeve.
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
# ---- glove: how far each point is from the knuckles, the palm, the finger pads
FI = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger']; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
fabric, leather, rubber, seam = np.array([.040, .043, .050]), np.array([.017, .0165, .017]), np.array([.013, .013, .014]), np.array([.008, .008, .009])
C = np.tile(fabric, (len(P), 1)); rough = np.full(len(P), .88); kind = np.zeros(len(P)); D = np.zeros(len(P))
up = np.zeros(len(P))                                     # +1 back of the hand / finger, -1 palm side
for i in range(len(P)): u = sum(Wd[i, j] * jr[names[j]][:, 1] for j in range(len(names)) if Wd[i, j] > 0); up[i] = N[i] @ u / max(1e-6, np.linalg.norm(u))
palm = ss(.0, -.22, up) * ss(.052, .02, P[:, 2]); C += (leather - C) * palm[:, None]; rough -= .24 * palm; kind += palm
edge = np.exp(-((up + .13) / .05) ** 2) * ss(.05, .02, P[:, 2]); C += (seam - C) * (edge * .8)[:, None]; D -= edge * .00035
for f in FI:
    p = jp[f + '-phalanx-proximal']; d = np.linalg.norm((P - p - jr[f + '-phalanx-proximal'][:, 1] * .008) * [1.0, .8, .82], axis=1); k = ss(.0135, .0095, d) * ss(.1, .5, up); D += k * .0016; C += (rubber - C) * k[:, None]; rough += (.55 - rough) * k; r = np.exp(-((d - .0122) / .0012) ** 2) * ss(.1, .5, up); C += (seam - C) * (r * .8)[:, None]
    for q, e, s in (('-phalanx-intermediate', .0085, .0009), ('-phalanx-distal', .0065, .0009)):
        p = jp[f + q]; d = np.linalg.norm(P - p - jr[f + q][:, 1] * .006, axis=1); k = ss(e + .003, e, d) * ss(.15, .55, up); D += k * s; C += (rubber - C) * k[:, None]; rough += (.6 - rough) * k
P = P + N * (.0007 + D)[:, None]; N = normals(P, F)
joints = [dict(name=names[i], m=[round(float(x), 6) for x in BM[i].T.ravel()]) for i in range(len(names))]
# ---- cuff and sleeve, all on the wrist joint
def ring(z, a, b, y=0, x=0, n=36, wob=0, ph=0): q = np.arange(n) / n * 2 * np.pi; r = 1 + wob * np.sin(q * 3 + ph) + wob * .6 * np.sin(q * 5 + ph * 2.1); return np.stack([x + np.cos(q) * a * r, y + np.sin(q) * b * r, np.full(n, z)], 1)
def tube(rs, cols, rg, kd):
    n = len(rs[0]); V = np.concatenate(rs); T = []
    for i in range(len(rs) - 1):
        for k in range(n): a, b, c, d = i * n + k, i * n + (k + 1) % n, (i + 1) * n + k, (i + 1) * n + (k + 1) % n; T += [(a, b, c), (b, d, c)]
    T = np.array(T); return V, normals(V, T), T, np.repeat(np.array(cols), n, 0), np.repeat(rg, n), np.repeat(kd, n)
zc = P[:, 2].max(); wr = P[P[:, 2] > .012]; cx, cy = (wr[:, 0].max() + wr[:, 0].min()) / 2, (wr[:, 1].max() + wr[:, 1].min()) / 2; ax, ay = (wr[:, 0].max() - wr[:, 0].min()) / 2, (wr[:, 1].max() - wr[:, 1].min()) / 2; print('wrist', zc, cx, cy, ax, ay)
cu = [(-.004, .0008), (-.0035, .0022), (.004, .003), (.02, .003), (.0215, .0022), (.0225, .003), (.034, .0034), (.036, .002), (.036, -.004)]; V1 = tube([ring(z, ax + e, ay + e, cy, cx) for z, e in cu], [seam, rubber, rubber, rubber, seam, fabric, fabric, seam, seam], [.7] * 9, [0] * 9)
cloth = np.array([.055, .060, .052]); cl2 = np.array([.036, .039, .034]); rs, cs = [], []
prof = [(.030, -.002), (.0295, .0032), (.032, .0052), (.044, .0054), (.046, .0040), (.049, .0050)]
for z, e in prof: rs.append(ring(z, ax + e, ay + e + .001, cy, cx)); cs.append(cl2)
# the sleeve runs on over the elbow to the shoulder. FA = wrist to elbow, UA = elbow to shoulder
FA, UA = .265, .29; zs = [.049 + i * (FA + UA - .049 + .02) / 34 for i in range(1, 35)]
for i, z in enumerate(zs):
    u = min(1, (z - .049) / .17); e = .004 + u * .0155 + (.007 if z > FA else 0) * min(1, (z - FA) / .12) + .0017 * np.sin(i * 2.1) * (1 + .6 * np.exp(-((z - FA) / .05) ** 2)); rs.append(ring(z, ax + e, ay + e * 1.45 + .002 * u, cy * (1 - u * .4), cx, wob=.018 * min(1, u * 3), ph=i * 1.3)); cs.append(cloth * (1 + .10 * np.sin(i * 2.1)))
rs.append(ring(FA + UA + .035, .03, .03, cy, cx)); cs.append(cl2); V2 = tube(rs, cs, [.95] * len(rs), [2] * len(rs))
names2 = names + ['forearm', 'upperarm']; joints += [dict(name='forearm', m=[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), dict(name='upperarm', m=[1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, FA, 1])]
Wd = np.hstack([Wd, np.zeros((len(Wd), 2))])
VP, VN, VT, VC, VR, VK, VW = [P], [N], [F], [C], [rough], [kind], [Wd]; o = len(P); parts = [('hand', 0, len(F))]
for nm, (v, nn, t, c, r, k) in (('cuff', V1), ('sleeve', V2)):
    ww = np.zeros((len(v), len(names) + 2)); z = v[:, 2]; a1 = ss(.02, .075, z) if nm == 'sleeve' else 0 * z; a2 = ss(FA - .045, FA + .045, z); ww[:, w] = 1 - a1; ww[:, -2] = a1 * (1 - a2); ww[:, -1] = a1 * a2; VP.append(v); VN.append(nn); VT.append(t + o); VC.append(c); VR.append(np.array(r)); VK.append(np.array(k, float)); VW.append(ww); parts.append((nm, sum(map(len, VT)) - len(t), len(t))); o += len(v)
P, N, F, C, rough, kind, Wd = map(np.concatenate, (VP, VN, VT, VC, VR, VK, VW))
top = np.argsort(-Wd, 1)[:, :4]; tw = np.take_along_axis(Wd, top, 1); tw /= tw.sum(1, keepdims=True); q = np.round(tw * 255).astype(int); q[:, 0] += 255 - q.sum(1)
blob = [('position', '<f4', P.astype('<f4')), ('normal', 'i1', np.hstack([np.round(N * 127), np.zeros((len(N), 1))]).astype('i1')), ('tint', 'u1', np.clip(np.round(np.hstack([np.sqrt(np.clip(C, 0, 1)), rough[:, None]]) * 255), 0, 255).astype('u1')), ('kind', 'u1', np.hstack([np.round(kind[:, None] * 100), np.zeros((len(P), 3))]).astype('u1')), ('skinIndex', 'u1', top.astype('u1')), ('skinWeight', 'u1', q.astype('u1')), ('index', '<u2', F.astype('<u2').ravel())]
out, meta, off = b'', {}, 0
for k, t, a in blob: d = a.tobytes(); d += b'\0' * (-len(d) % 4); meta[k] = dict(o=off, n=int(a.size), t=t.strip('<'), s=a.shape[1] if a.ndim > 1 else 1); out += d; off += len(d)
os.makedirs(R + '/assets/models', exist_ok=True); open(R + '/assets/models/hand.bin', 'wb').write(out); json.dump(dict(joints=joints, arm=[FA, UA], buffers=meta, parts=parts), open(R + '/assets/models/hand.json', 'w'), separators=(',', ':')); print('hand', len(P), 'verts', len(F), 'tris', len(out), 'bytes')
