// How everybody is built: the dressed models come with wide shoulders and thick limbs; this gives each one an everyday body.
// Half widths in metres at these shares of the way from hip to neck: hem, waist, ribs, chest, shoulders
const AT = [-.07, .17, .42, .7, .86];
//            half width                         front                              back                             arms  legs  x    neck  head  how far out the arms sit
const BUILD = {
  dunn: { w: [0.212, 0.203, 0.206, 0.200, 0.163], f: [0.138, 0.140, 0.138, 0.132, 0.095], b: [0.112, 0.108, 0.112, 0.116, 0.094], arm: .74, leg: .8, lx: .84, neck: .8, head: .93, out: .178 },
  vega: { w: [0.188, 0.156, 0.159, 0.163, 0.130], f: [0.110, 0.094, 0.114, 0.120, 0.075], b: [0.108, 0.086, 0.090, 0.094, 0.077], arm: .66, leg: .81, lx: .84, neck: .62, head: .91, out: .142 },
  finn: { w: [0.183, 0.168, 0.171, 0.173, 0.143], f: [0.108, 0.100, 0.104, 0.108, 0.079], b: [0.092, 0.088, 0.094, 0.100, 0.081], arm: .72, leg: .82, lx: .84, neck: .76, head: .93, out: .152 }, // slim
  ray: { w: [0.198, 0.183, 0.186, 0.188, 0.157], f: [0.120, 0.114, 0.118, 0.120, 0.088], b: [0.104, 0.098, 0.104, 0.110, 0.090], arm: .76, leg: .86, lx: .87, neck: .8, head: .93, out: .168 },    // average
  june: { w: [0.194, 0.180, 0.184, 0.187, 0.155], f: [0.118, 0.112, 0.116, 0.118, 0.086], b: [0.102, 0.096, 0.102, 0.108, 0.088], arm: .74, leg: .85, lx: .86, neck: .79, head: .93, out: .166 },
  dre: { w: [0.194, 0.177, 0.181, 0.186, 0.157], f: [0.114, 0.108, 0.112, 0.116, 0.086], b: [0.100, 0.095, 0.102, 0.108, 0.090], arm: .74, leg: .84, lx: .86, neck: .78, head: .94, out: .168 },     // tall and lean
  cole: { w: [0.212, 0.203, 0.206, 0.200, 0.163], f: [0.138, 0.140, 0.138, 0.132, 0.095], b: [0.112, 0.108, 0.112, 0.116, 0.094], arm: .74, leg: .8, lx: .84, neck: .8, head: .93, out: .178 },   // a little soft round the middle
  tow: { w: [0.226, 0.219, 0.222, 0.217, 0.179], f: [0.148, 0.150, 0.148, 0.142, 0.101], b: [0.118, 0.114, 0.118, 0.124, 0.102], arm: .76, leg: .84, lx: .87, neck: .8, head: .94, out: .194 },   // big, not built
  otis: { w: [0.222, 0.224, 0.222, 0.204, 0.163], f: [0.166, 0.176, 0.168, 0.144, 0.098], b: [0.118, 0.114, 0.116, 0.118, 0.096], arm: .72, leg: .78, lx: .84, neck: .8, head: .94, out: .180 },  // short and round
  // the neighbours; the women have narrower shoulders, a waist and a finer neck and arms
  rosa: { w: [0.202, 0.176, 0.176, 0.176, 0.138], f: [0.128, 0.114, 0.128, 0.134, 0.082], b: [0.118, 0.096, 0.096, 0.100, 0.082], arm: .66, leg: .84, lx: .86, neck: .66, head: .91, out: .152 },
  nia: { w: [0.186, 0.152, 0.156, 0.160, 0.128], f: [0.108, 0.092, 0.112, 0.118, 0.074], b: [0.108, 0.084, 0.088, 0.092, 0.076], arm: .6, leg: .8, lx: .84, neck: .62, head: .91, out: .14 },
  gwen: { w: [0.188, 0.156, 0.159, 0.163, 0.130], f: [0.110, 0.094, 0.114, 0.120, 0.075], b: [0.108, 0.086, 0.090, 0.094, 0.077], arm: .61, leg: .81, lx: .84, neck: .62, head: .91, out: .142 },
  walt: { w: [0.196, 0.188, 0.184, 0.178, 0.148], f: [0.126, 0.130, 0.120, 0.112, 0.082], b: [0.102, 0.098, 0.108, 0.118, 0.096], arm: .68, leg: .8, lx: .85, neck: .74, head: .92, out: .162 },
  lena: { w: [0.194, 0.166, 0.170, 0.168, 0.134], f: [0.114, 0.104, 0.120, 0.124, 0.078], b: [0.108, 0.088, 0.092, 0.096, 0.078], arm: .67, leg: .83, lx: .85, neck: .63, head: .91, out: .148 },
  gus: { w: [0.214, 0.212, 0.212, 0.206, 0.168], f: [0.140, 0.146, 0.138, 0.134, 0.098], b: [0.112, 0.108, 0.114, 0.118, 0.098], arm: .78, leg: .85, lx: .86, neck: .84, head: .96, out: .18 },
  sal: { w: [0.226, 0.226, 0.222, 0.206, 0.166], f: [0.162, 0.172, 0.160, 0.140, 0.098], b: [0.118, 0.114, 0.118, 0.120, 0.098], arm: .74, leg: .8, lx: .85, neck: .8, head: .94, out: .184 },
  kit: { w: [0.180, 0.164, 0.168, 0.170, 0.140], f: [0.106, 0.098, 0.102, 0.106, 0.078], b: [0.092, 0.087, 0.093, 0.098, 0.080], arm: .7, leg: .82, lx: .85, neck: .74, head: .94, out: .15 },
  bao: { w: [0.248, 0.252, 0.250, 0.228, 0.182], f: [0.190, 0.202, 0.192, 0.162, 0.108], b: [0.128, 0.126, 0.128, 0.130, 0.105], arm: .74, leg: .78, lx: .85, neck: .82, head: .95, out: .200 },   // heavy
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
/** a soft line through the values given at AT */
function line(A, h) { if (h <= AT[0]) return A[0]; const n = AT.length - 1; if (h >= AT[n]) return A[n]; let i = 0; while (h > AT[i + 1]) i++; const d = AT[i + 1] - AT[i], t = (h - AT[i]) / d, g = k => k <= 0 || k >= n ? 0 : (A[k + 1] - A[k - 1]) / (AT[k + 1] - AT[k - 1]) * d, t2 = t * t, t3 = t2 * t; return A[i] * (2 * t3 - 3 * t2 + 1) + g(i) * (t3 - 2 * t2 + t) + A[i + 1] * (3 * t2 - 2 * t3) + g(i + 1) * (t3 - t2); }
const part = n => /^(face|lid|talk|head)/.test(n) ? 'head' : /^(sh|el|y[ab])/.test(n) ? 'arm' : /^foot/.test(n) ? 'foot' : /^(hip|knee|root)/.test(n) ? 'leg' : 'torso';

/** moves every point (and turns its normal along) into the new build. P, N: points and normals; SI, SW: bones and weights; names: name of each bone; shell: { p, n } of the shirt or null */
export function build(j, names, P, N, SI, SW, shell) {
  const G = BUILD[j.name]; if (!G) return null; const at = k => j.bones[names.indexOf(k)], hip = (at('hipL')[1] + at('hipR')[1]) / 2, neck = at('head')[1], H = y => (y - hip) / (neck - hip), n = P.length / 3, zc = -.04;
  // how wide the trunk is now, by height
  const T = shell ? shell.p : P.filter((_, i) => names[SI[(i / 3 | 0) * 4]] === 'body'), bins = 48, now = k => { const m = new Float64Array(bins); for (let i = 0; i < T.length / 3; i++) { const h = H(T[i * 3 + 1]), c = (h + .1) / 1.2 * (bins - 1), v = k(T[i * 3], T[i * 3 + 2] - zc); for (let b = Math.max(0, Math.ceil(c - 2.2)); b <= Math.min(bins - 1, c + 2.2); b++) m[b] = Math.max(m[b], v); } for (let b = 1; b < bins; b++) m[b] ||= m[b - 1]; for (let b = bins - 2; b >= 0; b--) m[b] ||= m[b + 1]; const s = m.map((_, b) => { let a = 0, w = 0; for (let d = -3; d <= 3; d++) { const q = clamp(b + d, 0, bins - 1), e = Math.exp(-d * d / 4); a += m[q] * e; w += e; } return a / w; }); return h => { const u = clamp((h + .1) / 1.2 * (bins - 1), 0, bins - 1.001), i = u | 0; return s[i] + (s[i + 1] - s[i]) * (u - i); }; };
  const wx = now(x => Math.abs(x)), wf = now((_, z) => -z), wb = now((_, z) => z), top = AT.at(-1), ratio = (A, w, h) => line(A, Math.min(h, top)) / w(Math.min(h, top));
  // where the middle of an arm runs
  const mid = {}; for (const s of ['L', 'R']) { const a = [9, -9, 9, -9], id = names.indexOf('sh' + s); for (let i = 0; i < n; i++) if (SI[i * 4] === id) { a[0] = Math.min(a[0], P[i * 3]); a[1] = Math.max(a[1], P[i * 3]); a[2] = Math.min(a[2], P[i * 3 + 2]); a[3] = Math.max(a[3], P[i * 3 + 2]); } mid[s] = [(a[0] + a[1]) / 2, (a[2] + a[3]) / 2]; }
  const wrist = at('elL')[1] - .262 * j.bulk[1], hd = at('head').slice(), hz = at('hipL')[2], hx = Math.abs(at('hipL')[0]), at0 = at('shL')[1];
  const throat = (p, k) => [p[0] * G.neck * k, p[1], hd[2] + (p[2] - hd[2]) * G.neck * k];
  const W = {
    torso(p) { const h = H(p[1]), z = p[2] - zc, a = ratio(G.f, wf, h), b = ratio(G.b, wb, h), u = sm(-.05, .05, z); const q = [p[0] * ratio(G.w, wx, h), p[1], zc + z * (a + (b - a) * u)], c = sm(top, 1, h); if (!c) return q; const t = throat(p, 1.05); return q.map((v, k) => v + (t[k] - v) * c); },
    arm(p) { const s = Math.sign(p[0]), m = mid[p[0] < 0 === mid.L[0] < 0 ? 'L' : 'R'], k = G.arm + (.95 - G.arm) * sm(wrist + .05, wrist - .03, p[1]) + (1 - G.arm) * .45 * sm(-.14, .0, p[1] - at0); return [s * G.out + (p[0] - m[0]) * k, p[1], m[1] + (p[2] - m[1]) * k]; },
    leg(p) { const a = Math.sign(p[0]) * hx * sm(0, .04, Math.abs(p[0])), u = sm(.3, .2, p[1]), k = G.lx + (.95 - G.lx) * u; return [a * G.lx + (p[0] - a) * k, p[1], hz + (p[2] - hz) * (G.leg + (.96 - G.leg) * u)]; },
    foot(p) { return W.leg(p); },
    head(p) { const k = G.head, q = p.map((v, c) => hd[c] + (v - hd[c]) * k), t = (G.neck / k) + (1 - G.neck / k) * sm(neck + .015, neck + .085, p[1]); const o = [q[0] * t, q[1], hd[2] + (q[2] - hd[2]) * t], c = sm(neck + .03, neck - .03, p[1]); if (!c) return o; /* the bottom of the neck goes where the collar goes */ const w = W.torso(p); return o.map((v, i) => v + (w[i] - v) * c); },
  };
  const move = (p, L) => { const o = [0, 0, 0]; for (const [b, w] of L) { const q = W[part(b)](p, b); for (let k = 0; k < 3; k++) o[k] += q[k] * w; } return o; };
  const apply = (P, N, i, L) => { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], o = move(p, L), e = 2e-3, J = [0, 1, 2].map(k => { const a = p.slice(), b = p.slice(); a[k] += e; b[k] -= e; const A = move(a, L), B = move(b, L); return A.map((v, c) => (v - B[c]) / (2 * e)); }), x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], C = [x(J[1], J[2]), x(J[2], J[0]), x(J[0], J[1])], m = [0, 1, 2].map(c => N[i * 3] * C[0][c] + N[i * 3 + 1] * C[1][c] + N[i * 3 + 2] * C[2][c]), l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) { P[i * 3 + k] = o[k]; N[i * 3 + k] = m[k] / l; } };
  for (let i = 0; i < n; i++) { const L = []; let s = 0; for (let k = 0; k < 4; k++) if (SW[i * 4 + k] > 0) { L.push([names[SI[i * 4 + k]], SW[i * 4 + k]]); s += SW[i * 4 + k]; } for (const l of L) l[1] /= s; apply(P, N, i, L); }
  if (shell) for (let i = 0; i < shell.p.length / 3; i++) apply(shell.p, shell.n, i, [['body', 1]]);
  const old = j.bones.map(b => b.slice()); names.forEach((nm, i) => { if (/^(y[ab]|body)/.test(nm)) return; j.bones[i] = nm === 'root' ? old[i] : W[part(nm)](old[i], nm); }); for (const y of j.yoke) for (const k of [y.k, y.k2]) k[0] *= G.arm; return G;
}
