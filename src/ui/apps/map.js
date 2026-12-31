// The map: a bright street map you look down on, with a line to search on top and a sheet at the bottom that says where you are going.
import { W, circle, lift, lines, pin, back, wrap, face } from './kit.js';
import { SANS } from '../touch.js';
import { AREA, PX } from '../hud.js';
import { PLACES, ATMS } from '../../city/places.js';
import { STOPS } from '../../vehicle/busline.js';
import { far, way, LAKE, FOUNDRY, VINE, MERCER, DEPOT_ST, PRAIRIE, ORCHARD_AVE } from '../../vehicle/roads.js';

export const ink = '#1d2126';
const BLUE = '#2a6ff0', TEXT = '#1d2126', GREY = '#6c747d';
/** the colours of the paper map; the street plan itself comes from the display (hud.js) */
const PAPER = { ground: '#ebe7de', yard: '#dfdacf', road: '#ffffff', edge: '#c9c1b2', lane: '#f8f5ee', water: '#a9d6ee', grass: '#c5e6b2', court: '#b4dcc8', wall: '#bfb7a8', big: '#d6cfc1', small: '#ddd6c9', open: '#f8d9a4', rail: '#b0a99d', track: '#ffffff' };
/** a place you found: whose it is, and whether it is worth going back */
const note = (g, n) => { const a = g.raid?.about(n); return a ? `${a.crew} · ${a.level} · ${a.state}` : 'Hidden place'; };
const KIND = ['Place', '', 'Shop', 'Food', '', '', '', 'Flat', 'Garage', 'Ball court'];
const STREETS = [['Lake Street', LAKE, 0, [-52, 56]], ['Vine Street', VINE, 0, [-52, 52]], ['Foundry Avenue', FOUNDRY, 1, [118, 236]], ['Orchard Avenue', ORCHARD_AVE, 1, [112, 236]], ['Mercer Street', MERCER, 0, [-52, 60]], ['Mercer Street', MERCER, 0, [174, 240]], ['Quay Drive', 164, 1, [196, 312]], ['County Road', DEPOT_ST, 0, [-280, -100]], ['Prairie Road', PRAIRIE, 0, [-280, -160]]];
/** what the buttons under the search line leave on the map */
const SETS = [['Shops', [2, 15, 18, 21, 22, 23]], ['Food', [3]], ['Cash', [19]], ['Homes', [7, 17]], ['Cars', [4, 8, 18]], ['Finds', [20]], ['Bus', [24]]], shows = (ph, i) => { const F = ph.only; return !F?.size || SETS.some(([n, L]) => F.has(n) && L.includes(i)); };
let paper = null;
const goal = ph => ph.marker ?? (ph.game.events?.job ? ph.game.events.goal() : null), walk = d => `${Math.max(1, Math.round(d / 95))} min`, metres = d => d < 1000 ? `${Math.round(d / 5) * 5} m` : `${(d / 1000).toFixed(1)} km`;
/** the street plan with everything on it. w, h: the window; cx, cy: where you are in it; z: pixels a metre */
export function sheet(ph, q, w, h, cx, cy, z, small) {
  const g = ph.game, x = q.x, H = g.body.head, X = a => cx + (a - H.x) * z, Z = b => cy + (b - H.z) * z; paper ??= g.hud.plan(PAPER); x.fillStyle = PAPER.ground; x.fillRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(paper, X(AREA[0]), Z(AREA[2]), paper.width / PX * z, paper.height / PX * z);
  if (!small) { /* street names, as many as fit without touching */ x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `600 17px ${SANS}`; for (const [n, c, up, [a, b]] of STREETS) { const need = x.measureText(n).width + 90, P = [], m = (a + b) / 2, k = Math.max(1, Math.min(4, Math.floor((b - a) * z / need))); for (let i = 0; i < k; i++) P.push(k === 1 ? m : a + (b - a) * (i + .5) / k); for (const t of P) { x.save(); if (up) { x.translate(X(c), Z(t)); x.rotate(-Math.PI / 2); } else x.translate(X(t), Z(c)); x.lineWidth = 5; x.strokeStyle = '#fff'; x.strokeText(n, 0, 0); x.fillStyle = '#6b6459'; x.fillText(n, 0, 0); x.restore(); } } }
  const to = goal(ph); if (to) { const P = [[X(H.x), Z(H.z)], ...way(H, to).map(([a, b]) => [X(a), Z(b)]), [X(to.x), Z(to.z)]]; lines(q, P, '#fff', small ? 9 : 13); lines(q, P, BLUE, small ? 5 : 8); }
  const r = small ? 12 : z < 1.5 ? 16 : 19; if (z > 1.2 || small) for (const [a, b] of small || shows(ph, 19) ? ATMS : []) pin(q, ph, 19, X(a), Z(b), r * .66); if (g.bus && (small || shows(ph, 24))) { for (const s of STOPS) { const u = X(s.at[0]), w = Z(s.at[1]), k = small ? 3.5 : 6; circle(q, u, w, k + 2.5, '#1f5a48'); circle(q, u, w, k, '#fff'); } for (const s of g.bus.list) pin(q, ph, 24, X(s.move.x), Z(s.move.z), r); } for (const [i, a, b] of PLACES) if (i && (small || shows(ph, i))) pin(q, ph, i, X(a), Z(b), r); for (const car of [g.garage.home, ...g.fleet?.mine ?? []]) if (!car.seated && (small || shows(ph, 4))) pin(q, ph, 4, X(car.root.position.x), Z(car.root.position.z), r * .92); for (const [i, a, b] of g.events?.marks() ?? []) pin(q, ph, i, X(a), Z(b), r * 1.05);
  /* friends who are in the city */ for (const p of g.online?.players.values() ?? []) if (p.who?.shown && !p.hid && g.chat.friends.has(p.name)) { const a = X(p.who.fig.at.x), b = Z(p.who.fig.at.z); circle(q, a, b, r + 2, '#fff'); face(q, ph, p.name + ' ', a, b, r); }
  if (ph.marker) { const a = X(ph.marker.x), b = Z(ph.marker.z), k = small ? .7 : 1.15; x.save(); x.translate(a, b); x.scale(k, k); x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(0, 0, 8, 3.4, 0, 0, 7); x.fill(); x.fillStyle = '#e2443a'; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-3, -12, -15, -16, -15, -29); x.arc(0, -29, 15, Math.PI, 0); x.bezierCurveTo(15, -16, 3, -12, 0, 0); x.fill(); circle(q, 0, -29, 5.6, '#fff'); x.restore(); }
  // you: a dot, and a beam the way you look
  const e = g.headM.elements, a = Math.atan2(-e[8], e[10]), s = small ? .75 : 1; x.save(); x.translate(cx, cy); x.scale(s, s); x.rotate(a); const G = x.createRadialGradient(0, 0, 4, 0, 0, 56); G.addColorStop(0, 'rgba(42,111,240,.55)'); G.addColorStop(1, 'rgba(42,111,240,0)'); x.fillStyle = G; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 56, -Math.PI / 2 - .5, -Math.PI / 2 + .5); x.fill(); x.save(); x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = 6; circle(q, 0, 0, 14, '#fff'); x.restore(); circle(q, 0, 0, 9.5, BLUE); x.restore();
}
export function draw(ph, q) {
  const g = ph.game, x = q.x, H = g.body.head, z = ph.zoom, h = ph.H, cy = 350, to = goal(ph), top = to ? h - 158 : h - 200; sheet(ph, q, W, h, W / 2, cy, z);
  q.btn('plan', 0, 160, W - 76, top - 160, () => { const [u, v] = q.tap, a = H.x + (u - W / 2) / z, b = H.z + (v - cy) / z, p = PLACES.find(p => Math.hypot(p[1] - a, p[2] - b) < 16 / Math.sqrt(z)); ph.mark(a, b, p); });
  { /* so the time stays readable */ const G = x.createLinearGradient(0, 0, 0, 56); G.addColorStop(0, 'rgba(255,255,255,.9)'); G.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = G; x.fillRect(0, 0, W, 56); }
  const hot = q.btn('places', 12, 48, W - 24, 58, () => ph.go('places')); lift(q, 12, 48, W - 24, 58, 29, hot ? '#eef3ff' : '#fff'); x.strokeStyle = GREY; x.lineWidth = 4; x.beginPath(); x.arc(41, 74, 10, 0, 7); x.stroke(); lines(q, [[49, 82], [56, 89]], GREY, 4); q.text('Where to?', 72, 78, 25, GREY, 'left', 500);
  { let X = 12; for (const [n] of SETS) { x.font = `600 17px ${SANS}`; const w = x.measureText(n).width + 19, on = ph.only?.has(n), h = q.btn('f' + n, X, 112, w, 46, () => { const F = ph.only ??= new Set(); on ? F.delete(n) : F.add(n); }); lift(q, X, 116, w, 36, 18, on ? BLUE : h ? '#eef3ff' : '#fff', 6, .22); q.text(n, X + w / 2, 135, 17, on ? '#fff' : '#444b53', 'center', 600); X += w + 6; } }
  lift(q, W - 68, top - 142, 56, 126, 16, '#fff'); q.rect(W - 58, top - 80, 36, 2, 0, '#e2e4e8'); for (const [id, y, s, f] of [['in', top - 142, 1, () => { ph.zoom = Math.min(4.2, z * 1.45); }], ['out', top - 79, 0, () => { ph.zoom = Math.max(.95, z / 1.45); }]]) { const on = q.btn(id, W - 76, y, 76, 63, f), c = on ? BLUE : '#444b53'; lines(q, [[W - 50, y + 32], [W - 30, y + 32]], c, 4); if (s) lines(q, [[W - 40, y + 22], [W - 40, y + 42]], c, 4); }
  // the sheet
  lift(q, 0, top, W, h - top + 40, 26, '#fff', 20, .25); q.rect(W / 2 - 22, top + 10, 44, 5, 2.5, '#d5d8dd'); if (to) {
    const d = far(H, to) + 4, job = !ph.marker && g.events.job, n = ph.marker ? ph.marker.n ?? 'Dropped pin' : job.got ? job.to.n : job.name; q.text(n, 20, top + 44, 28, TEXT, 'left', 700, SANS, W - 40); q.text(walk(d), 20, top + 82, 24, '#1a8f4a', 'left', 700); const k = x.measureText(walk(d)).width; q.text(`${metres(d)}${job ? ` · ${g.events.left()} left` : ' on foot'}`, 28 + k, top + 82, 22, GREY, 'left', 500);
    if (ph.marker) { const on = q.btn('clear', W - 134, top + 60, 124, 56, () => { ph.marker = null; }); q.rect(W - 128, top + 64, 112, 46, 23, on ? '#c9352c' : '#e2443a'); q.text('End', W - 72, top + 88, 23, '#fff', 'center', 700); } return;
  }
  q.text('Near you', 20, top + 36, 24, TEXT, 'left', 700); PLACES.map(p => [p, Math.hypot(H.x - p[4], H.z - p[5])]).filter(([p, d]) => p[0] && d > 6).sort((a, b) => a[1] - b[1]).slice(0, 3).forEach(([p, d], i) => { const X = 12 + i * 114, on = q.btn('n' + i, X, top + 56, 108, 108, () => ph.mark(0, 0, p)); q.rect(X, top + 56, 108, 108, 18, on ? '#dfe9ff' : '#f2f4f7'); pin(q, ph, p[0], X + 28, top + 84, 19); q.text(metres(d), X + 98, top + 85, 17, GREY, 'right', 600); const L = wrap(q, p[3].replace(' & Paint', '').replace(' & Trade', ''), 18, 92, 600); L.slice(0, 2).forEach((l, k) => q.text(l, X + 10, top + (L.length > 1 ? 124 : 135) + k * 22, 18, TEXT, 'left', 600, SANS, 92)); });
}
/** every place, nearest first */
export function places(ph, q) {
  const H = ph.game.body.head, x = q.x; x.fillStyle = '#fff'; x.fillRect(0, 0, W, ph.H); q.rect(12, 48, W - 24, 58, 29, '#eef0f4'); back(q, '#444b53', () => ph.go('map'), 77); q.text('Where to?', 72, 78, 25, GREY, 'left', 500);
  PLACES.map((p, i) => [p, i, Math.hypot(H.x - p[4], H.z - p[5])]).sort((a, b) => a[2] - b[2]).forEach(([p, i, d], k) => { const y = 116 + k * 56, hot = q.btn('p' + i, 0, y, W, 55, () => { ph.mark(0, 0, p); ph.go('map'); }); if (hot) q.rect(0, y, W, 55, 0, '#e8f0ff'); if (p[0]) pin(q, ph, p[0], 34, y + 27, 19); else { circle(q, 34, y + 27, 18, '#e3e7ec'); circle(q, 34, y + 27, 6.5, '#7d8792'); } q.text(p[3], 66, y + 19, 22, TEXT, 'left', 600, SANS, 204); q.text(p[0] === 20 ? note(ph.game, p[3]) : KIND[p[0]], 66, y + 41, 16, GREY, 'left', 500, SANS, W - 130); q.text(metres(d), W - 16, y + 28, 19, GREY, 'right', 500); if (k) q.rect(66, y, W - 66, 1, 0, '#e6e8ec'); });
}
