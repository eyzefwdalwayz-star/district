// The roads of the city as lines that meet: how to get from one place to another by car, and the lanes everybody else drives in.
export const LAKE = 104.6, FOUNDRY = 73, VINE = 188, MERCER = 244, ORCHARD_AVE = -68, DEPOT_ST = 324, GATE = [6, LAKE];
const N = { west: [ORCHARD_AVE, LAKE], gate: GATE, east: [FOUNDRY, LAKE], south: [FOUNDRY, VINE], church: [ORCHARD_AVE, VINE], park: [ORCHARD_AVE, 77], bridge: [FOUNDRY, 48], yard: [6, 17], hollis: [6, 57.6], canal: [FOUNDRY, 57.6], corner: [FOUNDRY, MERCER], tavern: [ORCHARD_AVE, MERCER], motors: [34, MERCER], deck: [23, MERCER], bays: [23, 266], lot: [34, 224], freight: [FOUNDRY, DEPOT_ST], station: [ORCHARD_AVE, DEPOT_ST], gateW: [-25, DEPOT_ST], gateE: [35, DEPOT_ST], yardW: [-25, 309], yardE: [35, 309] }, E = [['park', 'west'], ['west', 'gate'], ['gate', 'east'], ['bridge', 'canal'], ['canal', 'east'], ['gate', 'hollis'], ['hollis', 'yard'], ['hollis', 'canal'], ['east', 'south'], ['south', 'church'], ['church', 'west'], ['south', 'corner'], ['corner', 'motors'], ['motors', 'deck'], ['deck', 'tavern'], ['tavern', 'church'], ['deck', 'bays'], ['motors', 'lot'], ['corner', 'freight'], ['freight', 'gateE'], ['gateE', 'gateW'], ['gateW', 'station'], ['station', 'tavern'], ['gateW', 'yardW'], ['gateE', 'yardE'], ['yardW', 'yardE']];
const near = (x, z) => { let best = null, d0 = 1e9; for (const e of E) { const [a, b] = [N[e[0]], N[e[1]]], ux = b[0] - a[0], uz = b[1] - a[1], l = Math.hypot(ux, uz), t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / l / l)), p = [a[0] + ux * t, a[1] + uz * t], d = Math.hypot(p[0] - x, p[1] - z); if (d < d0) { d0 = d; best = { e, p }; } } return best; };
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** the corners on the shortest way by road */
export function way(s, g) {
  const a = near(s.x, s.z), b = near(g.x, g.z); if (a.e === b.e) return [a.p, b.p]; const D = {}, F = {}, open = new Set(Object.keys(N)); for (const n in N) D[n] = a.e.includes(n) ? len(a.p, N[n]) : 1e9; while (open.size) { let c = null; for (const n of open) if (c === null || D[n] < D[c]) c = n; open.delete(c); for (const [p, q] of E) { const o = p === c ? q : q === c ? p : null; if (o && D[c] + len(N[c], N[o]) < D[o]) { D[o] = D[c] + len(N[c], N[o]); F[o] = c; } } }
  let n = b.e.reduce((p, q) => D[p] + len(N[p], b.p) < D[q] + len(N[q], b.p) ? p : q); const out = [b.p]; for (; n; n = F[n]) out.unshift(N[n]); out.unshift(a.p); return out;
}
/** how far that is */
export const far = (s, g) => { const p = way(s, g); let l = 0; for (let i = 0; i + 1 < p.length; i++) l += len(p[i], p[i + 1]); return l; };
/** a point some way along, and how far it is to the first real corner */
export function along(path, on) {
  let turn = 1e9, l = 0, at = null; for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], d = len(a, b); if (!at && l + d >= on) { const t = (on - l) / d; at = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } l += d; const c = path[i + 2]; if (c && turn > 1e8 && Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) > 1) turn = l; } return { at: at ?? path[path.length - 1], turn, left: l };
}
// ---------- the big round, one lane each way
const BACK = 2.6; /* from the middle of a car to its bumper */
/** points a metre apart: [x, z, how fast], and where to stop. dir 1: east along Lake Street first */
function lane(dir, end = VINE) {
  const o = 2.4, k = 1.75, R = 7.5, C = dir > 0 ? [[ORCHARD_AVE + o, LAKE + k], [FOUNDRY - o, LAKE + k], [FOUNDRY - o, end - o], [ORCHARD_AVE + o, end - o]] : [[FOUNDRY + o, LAKE - k], [ORCHARD_AVE - o, LAKE - k], [ORCHARD_AVE - o, end + o], [FOUNDRY + o, end + o]], P = [], n = C.length;
  for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], c = C[(i + 2) % n], l = len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = len(b, c), v = [(c[0] - b[0]) / m, (c[1] - b[1]) / m]; for (let s = R; s < l - R; s++) P.push([a[0] + u[0] * s, a[1] + u[1] * s, 8.6]); const p = [b[0] - u[0] * R, b[1] - u[1] * R], q = [b[0] + v[0] * R, b[1] + v[1] * R]; for (let j = 0; j < 12; j++) { const t = j / 12, w = 1 - t; P.push([p[0] * w * w + 2 * b[0] * w * t + q[0] * t * t, p[1] * w * w + 2 * b[1] * w * t + q[1] * t * t, 4.3]); } }
  const stops = (dir > 0 ? [[ORCHARD_AVE + o, 115.6 + BACK], [-57.4 + BACK, end - o]] : [[ORCHARD_AVE - o, end - 10.3 - BACK], [60.7 - BACK, end + o], [FOUNDRY + o, 115.3 + BACK]]).map(s => { let b = 0; P.forEach((p, i) => { if (len(p, s) < len(P[b], s)) b = i; }); return b; });
  /* slow down in time for the corners */ for (let r = 0; r < 2; r++) for (let i = P.length - 1; i >= 0; i--) { const v = P[(i + 1) % P.length][2]; P[i][2] = Math.min(P[i][2], Math.sqrt(v * v + 2 * 1.9)); } return { P, stops };
}
export const LANES = [lane(1), lane(-1), lane(1, MERCER), lane(-1, MERCER), lane(1, DEPOT_ST), lane(-1, DEPOT_ST)];
