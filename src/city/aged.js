// The blank sides of houses. A side that was never meant to be looked at still has a drain down it, windows someone bricked up, a meter, and forty winters running down from the roof.
// It is done last, when everything else stands, so nothing here lands on a door, a painted sign or a neighbour.
import { sash } from './facade.js';
import { mark } from './grime.js';

const root = k => { while (k.k) k = k.k; return k; }, out = (k, p) => { while (k.P) { p = k.P(p); k = k.k; } return p; };
/** remember a side: how long, from where to where, and where its windows would be */
export function side(S, o) { (root(S.k).walls ??= []).push({ S, ...o }); }
export function aged(kit) {
  const L = kit.walls; if (!L) return; kit.walls = null; const C = 8, cells = new Map(), key = (x, z) => Math.floor(x / C) * 4096 + Math.floor(z / C);
  for (const w of L) { const a = out(w.S.k, w.S.at(0, 0, 0)), b = out(w.S.k, w.S.at(w.D, 0, 0)), n = out(w.S.k, w.S.at(0, 0, 1)); w.a = a; w.u = [(b[0] - a[0]) / w.D, (b[2] - a[2]) / w.D]; w.n = [n[0] - a[0], n[2] - a[2]]; w.hit = (w.keep ?? []).map(h => [...h]); const seen = new Set(); for (let s = -C; s <= w.D + C; s += 4) for (const d of [-C, 0, C]) { const c = key(a[0] + w.u[0] * s + w.n[0] * d, a[2] + w.u[1] * s + w.n[1] * d); if (seen.has(c)) continue; seen.add(c); (cells.get(c) ?? cells.set(c, []).get(c)).push(w); } }
  for (const b of kit.m.values()) { if (b.inside || /shadow|grime|leaf/.test(b.mat)) continue; const P = b.P; for (let i = 0; i < P.length; i += 18) { const W = cells.get(key((P[i] + P[i + 6]) / 2, (P[i + 2] + P[i + 8]) / 2)); if (!W) continue; for (const w of W) {
    let a0 = 1e9, a1 = -1e9, y0 = 1e9, y1 = -1e9, d0 = 1e9, d1 = -1e9; for (const j of [0, 3, 6, 15]) { const x = P[i + j] - w.a[0], z = P[i + j + 2] - w.a[2], a = x * w.u[0] + z * w.u[1], d = x * w.n[0] + z * w.n[1], y = P[i + j + 1]; if (a < a0) a0 = a; if (a > a1) a1 = a; if (d < d0) d0 = d; if (d > d1) d1 = d; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    /* the wall itself does not count; what stands on it or close in front of it does, and so does a neighbour's wall flat against it */
    const away = b.N[i] * w.n[0] + b.N[i + 2] * w.n[1]; if (d1 < (away < -.9 ? -.2 : .004) || d0 > 1.6 || a1 < 0 || a0 > w.D || y1 < .3) continue; w.hit.push([a0, a1, y0, y1]);
  } } }
  for (const w of L) dress(w);
}
function dress(w) {
  const { S, D, lo = 0, H, base = 0, gh = 3.9, fh = 3.15, floors = 1, rear = '#b3a48e', front = 0 } = w; let s = Math.abs(Math.round(w.a[0] * 131 + w.a[2] * 977 + w.n[0] * 53 + w.n[1] * 31)) % 2147483646 + 1; for (let i = 0; i < 3; i++) s = s * 16807 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647, pick = a => a[r() * a.length | 0];
  const free = (a0, a1, y0, y1) => a0 >= .05 && a1 <= D - .05 && y0 >= lo && !w.hit.some(h => h[0] < a1 && h[1] > a0 && h[2] < y1 && h[3] > y0), keep = (a0, a1, y0, y1) => { w.hit.push([a0, a1, y0, y1]); }, back = d => front ? d : D - d, box = (...q) => S.box('flat', ...q);
  // a course of stone along the top
  if (free(.06, D - .06, H - .14, H - .02)) box(.02, D - .02, H - .15, H, 0, .07, '#9a9181');
  // the drain, at the far end from the street
  { const a = back(.5), y0 = Math.max(lo + .1, base + .05), y1 = H - .42; if (y1 - y0 > 2.4 && free(a - .17, a + .17, y0, y1)) { const c = pick(['#5d6462', '#6b5a4e', '#4a4f50']), e = front ? -1 : 1; box(a - .05, a + .05, y0 + .16, y1, .03, .13, c); box(a - .13, a + .13, y1 - .02, y1 + .24, .02, .2, c); if (lo < 1) box(a - .05, a + .05, y0 + .06, y0 + .18, .03, .26, c); for (let y = y0 + .9; y < y1 - .3; y += 2.2) box(a - .085, a + .085, y, y + .05, 0, .14, '#3b3f3e'); mark(S, 'drip', a - .75, a + .6, Math.max(y0, y1 - 3.4), y1 + .1, .8, { fx: e > 0 }); keep(a - .3, a + .3, y0, y1); } }
  // where a house next door has gone: its roof line is still on the wall
  if (floors > 1 && D > 8 && r() < .3) { const c = D * (.42 + r() * .16), h = base + gh + fh * .35, q = Math.min(3.6, D * .32), t = h + 1.7; if (free(c - q, c + q, h - .3, t + .2)) { for (const e of [-1, 1]) { const A = S.at(c, t, .011), B = S.at(c + e * q, h, .011), A1 = S.at(c, t - .16, .011), B1 = S.at(c + e * q, h - .16, .011), k = [.95, .95, .95, .95]; e > 0 ? S.k.quad('flat', A1, B1, B, A, '#4b443b', null, k) : S.k.quad('flat', B1, A1, A, B, '#4b443b', null, k); } keep(c - q, c + q, h - .3, t + .2); mark(S, 'peel', c - 1.3, c + 1.1, h - 2, h - .1, .75); } }
  // windows: a few still there, the rest bricked up
  const n = Math.max(1, Math.round((D - 1.6) / 3.6)), odd = r() * .9 - .45, dark = shade(rear, .8), pale = shade(rear, 1.12);
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const a = D * (i + .5) / n + odd, y = base + gh + f * fh + .85, v = r(); if (v < .22 || !free(a - .72, a + .72, y - .2, y + 1.85)) continue; if (v < .6) { sash(S, [a - .48, a + .48, y, y + 1.6], { deep: -.012, sill: '#a8a294', frame: pick(['#cfcabd', '#8d8a80', '#5d6a62']), look: v < .42 ? 0 : v < .5 ? 5 : 3 }); if (r() < .35) box(a - .3, a + .3, y + .06, y + .46, .02, .34, '#b9b8b0'); } else { S.face('brick', a - .48, a + .48, y, y + 1.6, .012, v < .8 ? dark : pale, [[a, y + .03], [a + .96, y + .03], [a + .96, y + 1.63], [a, y + 1.63]]); box(a - .58, a + .58, y - .11, y, 0, .06, '#a09888'); box(a - .6, a + .6, y + 1.6, y + 1.79, 0, .03, '#a09888'); } if (r() < .5) mark(S, 'drip', a - .6, a + .6, y - 1.5, y - .1, .75); keep(a - .8, a + .8, y - .3, y + 1.9); }
  if (lo < 1) {
    // meters and the pipe they hang on, an air brick or two, a hood over a kitchen fan
    { const a = front ? D - 1.5 : 1.5, y = base + 1.15; if (free(a - .5, a + .8, base + .1, y + 2.2)) { for (const e of [-.3, .12]) { box(a + e, a + e + .3, y, y + .44, 0, .15, '#8d9391'); box(a + e + .06, a + e + .24, y + .2, y + .38, .15, .17, '#2b3133'); } box(a - .02, a + .02, y + .44, y + 2.1, .01, .05, '#6f7674'); box(a - .3, a + .42, y - .08, y - .04, .01, .05, '#6f7674'); keep(a - .5, a + .8, base, y + 2.2); } }
    { const a = D * (.35 + r() * .3), y = base + 2.35; if (free(a - .4, a + .4, y - .8, y + .6)) { box(a - .26, a + .26, y, y + .4, 0, .24, '#7f8685'); for (let i = 0; i < 4; i++) box(a - .22, a + .22, y + .05 + i * .085, y + .085 + i * .085, .24, .262, '#4b5150'); mark(S, 'drip', a - .55, a + .55, y - 1.5, y + .02, 1); keep(a - .4, a + .4, y - 1, y + .6); } }
    // damp from the ground, and the splash along the foot
    for (let a = .02; a < D - .3; a += 3.2) { const b = Math.min(D - .02, a + 3.2); if (free(Math.max(.06, a), Math.min(D - .06, b), base + .3, base + .9)) mark(S, 'edge', a, b, base, base + 1.05, .8, { fx: a % 6.4 > 3 }); }
  }
  for (let i = 0; i < D / 5; i++) { const a = .5 + r() * (D - 3), h = H - .16; if (free(a, a + 2.2, h - 2.2, h - .1)) { mark(S, r() < .7 ? 'drip' : 'leak', a, a + 2.2, h - 2 - r(), h, .85); keep(a, a + 2.2, h - 2.4, h - .1); } }
  if (r() < .6) { const a = 1 + r() * (D - 4), y = Math.max(lo, base + 1.2) + r() * 1.2; if (free(a, a + 1.5, y, y + 2.6)) mark(S, 'crack', a, a + 1.5, y, y + 2.6, .9); }
}
const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
