// The jobs app: a notice board in work-vest orange. Your level as a badge, every job there is as a ticket you can tear off, and the route you are on as a list to tick.
import { W, circle, cut, lines } from './kit.js';
import { PLACES } from '../../city/places.js';
import { FREIGHT, YARD, TINT } from '../../shop/haul.js';

const BG = '#f4ecdd', INK = '#191613', HOT = '#ff5f0f', DIM = '#7d7263', BLOCK = '"Arial Black", "Archivo Black", Arial, sans-serif', TYPE = '"Courier New", monospace';
export const ink = INK;
/** little drawings in one colour, 44 across */
const DRAW = {
  truck(q, c) { const x = q.x; x.fillStyle = c; x.fillRect(-22, -14, 27, 21); x.beginPath(); x.moveTo(7, -8); x.lineTo(15, -8); x.lineTo(22, 0); x.lineTo(22, 7); x.lineTo(7, 7); x.fill(); for (const a of [-12, 13]) { circle(q, a, 9, 6.6, c); circle(q, a, 9, 2.8, BG); } },
  broom(q, c) { const x = q.x; x.save(); x.rotate(.5); lines(q, [[0, -24], [0, 4]], c, 4.4); x.fillStyle = c; x.beginPath(); x.moveTo(-9, 4); x.lineTo(9, 4); x.lineTo(13, 20); x.lineTo(-13, 20); x.fill(); x.strokeStyle = BG; x.lineWidth = 1.6; for (const a of [-5, 0, 5]) { x.beginPath(); x.moveTo(a, 10); x.lineTo(a * 1.4, 20); x.stroke(); } x.restore(); },
  pan(q, c) { const x = q.x; x.save(); x.rotate(-.5); circle(q, -6, 2, 15, c); circle(q, -6, 2, 10.5, BG); circle(q, -6, 2, 6, c); lines(q, [[9, 2], [25, 2]], c, 6); x.restore(); },
  bag(q, c) { const x = q.x; x.fillStyle = c; x.beginPath(); x.roundRect(-15, -7, 30, 27, 3); x.fill(); x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); x.arc(0, -8, 8, Math.PI, 0); x.stroke(); },
};
/** a ticket: a hole punched in each side, a stub on the right with the money */
function ticket(q, id, y, h, pic, title, line, pay, label, act, tone = INK) {
  const x = q.x, X = 12, w = W - 24, stub = 100, on = !!act, hot = on && q.btn(id, X, y, w, h, act); x.save(); x.shadowColor = 'rgba(70,46,16,.3)'; x.shadowBlur = 7; x.shadowOffsetY = 3; x.fillStyle = hot ? '#fff' : '#fffaf0'; x.beginPath(); x.roundRect(X, y, w, h, 7); x.moveTo(X + w - stub + 8, y); x.arc(X + w - stub, y, 8, 0, Math.PI, false); x.closePath(); x.moveTo(X + w - stub + 8, y + h); x.arc(X + w - stub, y + h, 8, 0, Math.PI, true); x.closePath(); x.fill('evenodd'); x.restore(); x.strokeStyle = '#cfc2a8'; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.moveTo(X + w - stub, y + 12); x.lineTo(X + w - stub, y + h - 12); x.stroke(); x.setLineDash([]);
  x.save(); x.translate(X + 36, y + 34); DRAW[pic](q, on ? HOT : '#b9ab92'); x.restore(); q.text(title, X + 68, y + 24, 20, INK, 'left', 900, BLOCK, 160); q.text(cut(q, line[0], 16, 166, 600), X + 68, y + 47, 16, DIM, 'left', 600); if (line[1]) q.text(line[1], X + 14, y + h - 19, 15.5, DIM, 'left', 700, TYPE, w - stub - 24);
  const c = X + w - stub / 2; q.text(`$${pay}`, c, y + h / 2 - 17, 33, on ? tone : '#a99c86', 'center', 900, BLOCK, stub - 14); q.rect(X + w - stub + 12, y + h - 42, stub - 24, 30, 4, on ? hot ? HOT : INK : 'rgba(0,0,0,0)'); q.text(label, c, y + h - 26, on ? 16 : 14.5, on ? '#fff' : DIM, 'center', 800, undefined, stub - 34);
}
function head(ph, q, H) {
  const x = q.x, k = ph.game.work; x.fillStyle = BG; x.fillRect(0, 0, W, H); /* board */ x.fillStyle = 'rgba(120,88,40,.05)'; for (let i = 0; i < 46; i++) x.fillRect(0, i * 17, W, 1);
  q.text('SHIFT', 16, 74, 47, INK, 'left', 900, BLOCK, 190); x.save(); x.beginPath(); x.rect(16, 101, 176, 11); x.clip(); for (let i = -1; i < 12; i++) { x.fillStyle = i % 2 ? INK : '#ffc21a'; x.beginPath(); x.moveTo(16 + i * 18, 112); x.lineTo(34 + i * 18, 112); x.lineTo(45 + i * 18, 101); x.lineTo(27 + i * 18, 101); x.fill(); } x.restore();
  const n = Object.values(k.jobs).reduce((a, b) => a + b, 0); q.text(n ? `${n} ${n === 1 ? 'job' : 'jobs'} done` : 'Odd jobs in Lake City', 16, 133, 17, DIM, 'left', 700, TYPE); q.text(k.extra ? `+${k.extra}% pay` : 'Each level: +10% pay', 16, 157, 17, k.extra ? '#c23f00' : DIM, 'left', 800, TYPE);
  const cx = W - 66, cy = 106; x.lineWidth = 11; x.lineCap = 'butt'; x.strokeStyle = '#dccfb5'; x.beginPath(); x.arc(cx, cy, 46, 0, 7); x.stroke(); x.strokeStyle = HOT; x.beginPath(); x.arc(cx, cy, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.004, k.part)); x.stroke(); circle(q, cx, cy, 36, INK); q.text('LEVEL', cx, cy - 16, 13, '#ffc21a', 'center', 800); q.text(String(k.level), cx, cy + 9, 36, '#fff', 'center', 900, BLOCK, 56);
}
/** every job there is, and what it takes to start it */
export function list(ph) {
  const g = ph.game, E = g.events, h = g.haul, J = g.shops.sweep, L = [], busy = E.job || h.job, show = (x, z, n) => () => { ph.mark(x, z, null); ph.marker.n = n; ph.go('map'); };
  const r = h.route, why = h.why; L.push(['j-truck', 'truck', 'Truck route', [`${r.stops.length} stops, ${r.boxes} boxes`, why || `from ${YARD.n}`], h.pay(r), why ? 'Not now' : 'Start', why ? null : () => { if (h.accept()) ph.screen.dirty = true; }]);
  if (J) { const p = PLACES.find(q => q[3] === 'Second Shift'), shut = g.shops.guards.wear?.shut || !g.shops.list.wear.keeper?.open, dirty = J.state === 'dirty' && !shut; L.push(['j-sweep', 'broom', 'Sweep a floor', ['Second Shift', shut ? 'closed today' : dirty ? `${J.left} spots to sweep` : 'clean for now'], J.pay, dirty ? 'Show me' : 'Later', dirty ? show(p[4], p[5], p[3]) : null]); }
  if (g.shops.grill) { const k = g.shops.grill; L.push(['j-cook', 'pan', 'Cook', ['Nora’s Diner', k.on ? `on shift: $${k.money}` : k.shut ? 'closed today' : 'per plate, plus tips'], g.work.pay(9), k.shut ? 'Not now' : 'Show me', k.shut ? null : show(-4.8, 121.6, 'Nora’s Diner')]); }
  for (const [id, n] of [['diner', 'Nora’s Diner'], ['store', 'Lakeshore Grocery']]) { const s = g.shops.list[id], no = busy ? 'one job at a time' : !s.keeper?.open || g.shops.guards[id]?.shut ? 'closed today' : s.owed > 0 ? 'you owe them money' : '', o = (ph.gigs ??= {})[id] ??= E.offer(id); L.push(['j-' + id, 'bag', 'Carry a bag', [n, no || `to ${o.to.n}`], g.work.pay(o.base), no ? 'Not now' : 'Take it', no ? null : () => { ph.gigs[id] = null; E.accept({ ...o, pay: g.work.pay(o.base) }); show(...(id === 'diner' ? [0, 112.6] : [-12, 112.6]), n)(); }]); }
  return L;
}
export function draw(ph, q) {
  const g = ph.game, x = q.x, H = ph.H, j = g.haul.job, E = g.events; head(ph, q, H); let y = 184; if (j) { route(ph, q, j, y); return; }
  if (E.job) { q.rect(12, y, W - 24, 92, 7, HOT); const hot = q.btn('on', 12, y, W - 24, 92, () => ph.go('map')); if (hot) { x.globalAlpha = .15; q.rect(12, y, W - 24, 92, 7, '#fff'); x.globalAlpha = 1; } q.text('ON THE JOB', 28, y + 22, 15, '#ffe2c4', 'left', 900, BLOCK); q.text(E.job.got ? `To ${E.job.to.n}` : `Pick up: ${E.job.name}`, 28, y + 48, 21, '#fff', 'left', 800, undefined, W - 60); q.text(`${E.left()} left   $${E.job.pay}`, 28, y + 74, 18, '#fff', 'left', 700, TYPE); y += 104; }
  const L = list(ph).filter(l => !(E.job && l[1] === 'bag')); for (const l of L) { ticket(q, l[0], y, 110, l[1], l[2], l[3], l[4], l[5], l[6]); y += 122; }
}
/** the route you drive: a sheet with every stop on it */
function route(ph, q, j, y0) {
  const x = q.x, H = ph.H, g = ph.game, now = g.haul.stop, h = 116 + j.stops.length * 74; x.save(); x.shadowColor = 'rgba(70,46,16,.32)'; x.shadowBlur = 9; x.shadowOffsetY = 3; q.rect(12, y0, W - 24, h, 5, '#fffaf0'); x.restore(); q.rect(12, y0, W - 24, 46, 5, INK); q.text('TODAY’S ROUTE', 26, y0 + 24, 19, '#fff', 'left', 900, BLOCK); q.text(`$${j.pay}`, W - 26, y0 + 24, 23, '#ffc21a', 'right', 900, BLOCK);
  j.stops.forEach((s, i) => { const y = y0 + 58 + i * 74, on = s === now, done = s.done >= s.boxes; if (on) q.rect(18, y - 4, W - 36, 68, 5, '#ffe9d2'); const hot = !done && q.btn('s' + i, 18, y - 4, W - 36, 68, () => { ph.mark(s.x, s.z, null); ph.marker.n = s.n; ph.go('map'); }); if (hot) q.rect(18, y - 4, W - 36, 68, 5, '#ffd8b0'); circle(q, 46, y + 29, 20, done ? '#c9bfa9' : TINT[i]); q.text(String(i + 1), 46, y + 31, 25, '#fff', 'center', 900, BLOCK); q.text(cut(q, s.n, 20, W - 140, 800), 80, y + 18, 20, done ? '#a99c86' : INK, 'left', 800, undefined, W - 140);
    for (let k = 0; k < s.boxes; k++) { const X = 80 + k * 30; q.rect(X, y + 34, 21, 21, 3, k < s.done ? '#3c9a55' : '#e6dac2'); if (k < s.done) lines(q, [[X + 5, y + 45], [X + 9, y + 50], [X + 17, y + 39]], '#fff', 3.4); } q.text(done ? 'signed for' : `${s.done} of ${s.boxes}`, 80 + s.boxes * 30 + 6, y + 45, 16, DIM, 'left', 700, TYPE); if (!done) lines(q, [[W - 40, y + 20], [W - 31, y + 29], [W - 40, y + 38]], DIM, 3.4); });
  const t = Math.max(0, j.quick - j.t), y = y0 + h - 40; q.rect(26, y - 4, W - 52, 1.5, 0, '#d9ccb2'); q.text(j.dents ? `${j.dents} ${j.dents === 1 ? 'dent' : 'dents'}: less pay` : t ? `Tip if done in ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : 'No hurry any more', W / 2, y + 17, 17, j.dents ? '#c23f00' : DIM, 'center', 800, TYPE);
  const by = Math.max(y0 + h + 16, H - 118), sure = ph.quit && g.time - ph.quit < 4, hot = q.btn('quit', 60, by, W - 120, 52, () => { if (ph.quit && g.time - ph.quit < 4) { ph.quit = 0; g.haul.quit(); } else ph.quit = g.time; }); q.rect(60, by, W - 120, 52, 5, sure ? '#c43f35' : hot ? '#3b342c' : INK); q.text(sure ? 'Tap again to quit' : 'Quit this route', W / 2, by + 27, 20, '#fff', 'center', 800);
}
/** the picture on the first page */
export function icon(q) { const x = q.x; q.rect(0, 0, 76, 76, 0, '#ffc21a'); x.fillStyle = INK; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 24 - 6, 76); x.lineTo(i * 24 + 6, 76); x.lineTo(i * 24 + 18, 60); x.lineTo(i * 24 + 6, 60); x.fill(); } x.save(); x.translate(38, 31); x.scale(1.16, 1.16); x.fillStyle = INK; x.beginPath(); x.roundRect(-20, -9, 40, 27, 5); x.fill(); x.strokeStyle = INK; x.lineWidth = 4.4; x.beginPath(); x.roundRect(-8, -17, 16, 12, 3); x.stroke(); x.fillStyle = '#ffc21a'; x.fillRect(-20, 2, 40, 2.6); x.fillRect(-4, -1, 8, 8); x.restore(); }
