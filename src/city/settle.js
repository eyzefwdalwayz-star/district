// Two surfaces in the same place flicker, because the headset cannot tell which one is in front. This finds them before the meshes are made, and lifts whatever lies on top a few millimetres off what is below it.
const SAME = .0005, SKIP = /grime|glass|shadow|glow|neon/;
/** bins: { mat, inside, P positions, N normals, C colours, I order } as Kit keeps them, six corners to a face */
export function settle(bins) {
  const G = [[], [], [], [], [], []];
  for (const b of bins) {
    if (SKIP.test(b.mat)) continue; const { P, N } = b, w = b.rgba ? 4 : 3;
    for (let i = 0, q = 0; i < P.length; i += 18, q++) {
      const k = Math.abs(N[i]) > .9995 ? 0 : Math.abs(N[i + 1]) > .9995 ? 1 : Math.abs(N[i + 2]) > .9995 ? 2 : -1; if (k < 0 || Math.abs(N[i + 6 + k]) < .9995) continue; const s = N[i + k] > 0 ? 1 : -1, u = k === 0 ? 1 : 0, v = k === 2 ? 1 : 2, a = P[i + u], c = P[i + 6 + u], e = P[i + v], f = P[i + 6 + v]; let u0 = Math.min(a, c), u1 = Math.max(a, c), v0 = Math.min(e, f), v1 = Math.max(e, f); if (u1 - u0 < .004 || v1 - v0 < .004) continue;
      const j = q * 6 * w; G[k * 2 + (s > 0 ? 1 : 0)].push({ b, i, k, s, d: P[i + k] * s, u0, u1, v0, v1, A: (u1 - u0) * (v1 - v0), n: b.I[q], c: b.C[j] * 7 + b.C[j + 1] * 31 + b.C[j + 2] * 101, up: 0, low: null });
    }
  }
  let moved = 0;
  for (const L of G) {
    L.sort((p, q) => p.d - q.d); let from = 0;
    for (let i = 1; i <= L.length; i++) {
      if (i < L.length && L[i].d - L[i - 1].d < .0046) continue; if (i - from > 1) moved += slab(L.slice(from, i)); from = i;
    }
  }
  return moved;
}
function slab(S) {
  S.sort((p, q) => p.u0 - q.u0); let any = false;
  for (let i = 0; i < S.length; i++) {
    const p = S[i]; for (let j = i + 1; j < S.length; j++) {
      const q = S[j]; if (q.u0 > p.u1 - .006) break; const w = Math.min(p.u1, q.u1) - q.u0, h = Math.min(p.v1, q.v1) - Math.max(p.v0, q.v0); if (h < .006 || w < .006) continue; const g = q.d - p.d, far = p.b.mat === 'far' && q.b.mat === 'far'; if ((p.b.mat === 'far') !== (q.b.mat === 'far') || p.b.inside && q.b.inside && p.b.inside !== q.b.inside) continue;
      const need = far ? .2 : w * h > .06 ? p.b.inside || q.b.inside ? .0045 : .008 : w * h > .004 ? .0024 : .0012; if (Math.abs(g) >= need || Math.abs(g) < SAME && p.b.mat === q.b.mat && Math.abs(p.c - q.c) < .02 && p.b.mat === 'flat') continue;
      /* on top: what was in front already, or else the smaller one, or the one that came later */ const top = Math.abs(g) > SAME ? g > 0 : Math.abs(p.A - q.A) > .02 * p.A ? q.A < p.A : q.n > p.n, hi = top ? q : p, lo = top ? p : q; (hi.low ??= []).push([lo, need]); any = true;
    }
  }
  if (!any) return 0; let n = 0; const seen = new Set(), rise = (q, depth) => { if (seen.has(q)) return q.up; seen.add(q); if (q.low && depth < 40) { let m = q.d; for (const [l, need] of q.low) m = Math.max(m, l.d + rise(l, depth + 1) + need); q.up = Math.min(m - q.d, q.b.mat === 'far' ? .8 : .03); } return q.up; };
  for (const q of S) if (rise(q, 0) > 0) { n++; for (let j = 0; j < 18; j += 3) q.b.P[q.i + j + q.k] += q.up * q.s; } return n;
}
