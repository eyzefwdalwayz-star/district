// Bus 49, Crosstown: the road it takes, where it stops, and when. It runs by the real time, so everybody sees it in the same place without a word being sent.
import { LAKE, FOUNDRY, MERCER, ORCHARD_AVE } from './roads.js';

const U = [ORCHARD_AVE + 2.4, LAKE + 1.75, FOUNDRY - 2.4, MERCER - 2.4], CR = 9, STEP = .5, TOP = 8.4, TURN = 3.9, UPK = 1, DOWN = 1.15;
export const DWELL = 15, HALF = [1.25, 4.7], DOOR = -3.85;
/** name, the middle of the bus when it stands there, and how far it pulls over to the kerb */
export const STOPS = [['Lake Street', 25.85, LAKE + 1.75, 2.72], ['Foundry Avenue', FOUNDRY - 2.4, 156, 3.05], ['Mercer Street', 9.4, MERCER - 2.4, 2.1], ['Orchard Avenue', ORCHARD_AVE + 2.4, 125, 2.1]].map(([name, x, z, over]) => ({ name, x, z, over }));
const P = [], C = [[U[0], U[1]], [U[2], U[1]], [U[2], U[3]], [U[0], U[3]]], smooth = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
{ const raw = []; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], c = C[(i + 2) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = Math.hypot(c[0] - b[0], c[1] - b[1]), w = [(c[0] - b[0]) / m, (c[1] - b[1]) / m], s = STOPS[i], n = [-u[1], u[0]];
  for (let q = CR; q < l - CR; q += STEP) { const x = a[0] + u[0] * q, z = a[1] + u[1] * q, d = Math.abs((x - s.x) * u[0] + (z - s.z) * u[1]), o = s.over * (1 - smooth((d - 2) / 14)); raw.push([x + n[0] * o, z + n[1] * o, TOP]); } const p = [b[0] - u[0] * CR, b[1] - u[1] * CR], r = [b[0] + w[0] * CR, b[1] + w[1] * CR]; for (let j = 0; j < 28; j++) { const t = j / 28, k = 1 - t; raw.push([p[0] * k * k + 2 * b[0] * k * t + r[0] * t * t, p[1] * k * k + 2 * b[1] * k * t + r[1] * t * t, TURN]); }
  s.at = [s.x + n[0] * s.over, s.z + n[1] * s.over]; s.yaw = Math.atan2(-u[0], -u[1]); s.n = n; s.u = u; } P.push(...raw); }
const N = P.length, L = new Float64Array(N + 1), T = new Float64Array(N + 1), W = P.map(p => p[2]); for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; L[i + 1] = L[i] + Math.hypot(b[0] - a[0], b[1] - a[1]); }
for (const s of STOPS) { let b = 0; P.forEach((p, i) => { if (Math.hypot(p[0] - s.at[0], p[1] - s.at[1]) < Math.hypot(P[b][0] - s.at[0], P[b][1] - s.at[1])) b = i; }); s.i = b; W[b] = 0; }
for (let r = 0; r < 2; r++) { for (let i = N - 1; i >= 0; i--) W[i] = Math.min(W[i], Math.sqrt(W[(i + 1) % N] ** 2 + 2 * DOWN * (L[i + 1] - L[i]))); for (let i = 0; i < N; i++) { const j = (i + 1) % N; W[j] = Math.min(W[j], Math.sqrt(W[i] ** 2 + 2 * UPK * (L[i + 1] - L[i]))); } }
for (let i = 0; i < N; i++) { const s = STOPS.find(q => q.i === i); if (s) { s.t = T[i]; T[i] += DWELL; } T[i + 1] = T[i] + 2 * (L[i + 1] - L[i]) / Math.max(.05, W[i] + W[(i + 1) % N]); }
/** how long once round takes, and how far it is */
export const ROUND = T[N], LONG = L[N];
const mod = (a, n) => ((a % n) + n) % n;
/** how far along after t seconds, and how fast */
export function when(t) {
  t = mod(t, ROUND); for (const s of STOPS) if (t >= s.t && t <= s.t + DWELL) return { s: L[s.i], v: 0, stop: s, left: s.t + DWELL - t, since: t - s.t }; let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } const q = t - T[a], d = L[a + 1] - L[a], v0 = W[a], v1 = W[(a + 1) % N], k = (v1 * v1 - v0 * v0) / (2 * d); return { s: L[a] + Math.min(d, v0 * q + .5 * k * q * q), v: Math.max(0, v0 + k * q), stop: null, left: 0, since: 0 };
}
/** the place s metres along */
export function place(s, o) { s = mod(s, LONG); let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const k = (s - L[a]) / (L[a + 1] - L[a]), p = P[a], q = P[(a + 1) % N]; o[0] = p[0] + (q[0] - p[0]) * k; o[1] = p[1] + (q[1] - p[1]) * k; return o; }
/** seconds from t until a bus is at a stop: 0 while it stands there */
export const until = (s, t) => { const d = mod(s.t - t, ROUND); return d > ROUND - DWELL ? 0 : d; };
