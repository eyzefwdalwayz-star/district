// Rep: how well known you are, what the next ranks open, and the switch that keeps you out of fights with other players. Looks like a poster on a wall at night: big numbers, gold on plum.
import { W, circle, wrap } from './kit.js';
import { OPENS } from '../../core/rank.js';

const BG = '#1c1026', GOLD = '#f7c548', PALE = '#f6ecff', DIM = '#a591b8', CARD = '#2c1a3b', BIG = 'Impact, "Arial Narrow Bold", "Roboto Condensed", "Arial Black", sans-serif', COND = '"Roboto Condensed", "Arial Narrow", Arial, sans-serif';
export const ink = PALE;
const star = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .44 : r; x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * k, Y + Math.sin(a) * k); } x.fill(); };
export function icon(q) { const x = q.x, g = x.createLinearGradient(0, 0, 76, 76); g.addColorStop(0, '#6a2f8a'); g.addColorStop(1, '#2a1238'); q.rect(0, 0, 76, 76, 0, g); star(x, 38, 40, 27, GOLD); star(x, 38, 40, 14, '#7d3aa0'); }
export function draw(ph, q) {
  const g = ph.game, r = g.rank, x = q.x, H = ph.H; let G = x.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#3a1c50'); G.addColorStop(.45, BG); G.addColorStop(1, '#120a19'); x.fillStyle = G; x.fillRect(0, 0, W, H); x.save(); x.globalAlpha = .07; for (let i = 0; i < 18; i++) { x.save(); x.translate(W / 2, 176); x.rotate(i * Math.PI / 9); x.fillStyle = GOLD; x.beginPath(); x.moveTo(0, 0); x.lineTo(-22, -420); x.lineTo(22, -420); x.fill(); x.restore(); } x.restore();
  q.text('REP', 20, 76, 40, GOLD, 'left', 400, BIG); x.lineCap = 'round'; const cy = 176; x.lineWidth = 13; x.strokeStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.arc(W / 2, cy, 82, 0, 7); x.stroke(); x.strokeStyle = GOLD; x.beginPath(); x.arc(W / 2, cy, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(.01, r.part)); x.stroke(); q.text('RANK', W / 2, cy - 42, 21, DIM, 'center', 700, COND); q.text(String(r.n), W / 2, cy + 14, 92, PALE, 'center', 400, BIG, 130); q.text(r.left ? `${r.left} points to rank ${r.n + 1}` : 'Nobody is above you', W / 2, 286, 20, DIM, 'center', 600, COND);
  // what comes next
  const L = OPENS.filter(o => o.n > r.n).slice(0, 3); let y = 310; if (!L.length) { q.rect(14, y, W - 28, 60, 10, CARD); q.text('Every shop sells you everything', W / 2, y + 31, 20, PALE, 'center', 700, COND); y += 70; }
  for (const [i, o] of L.entries()) { q.rect(14, y, W - 28, 64, 10, CARD); q.rect(14, y, 58, 64, 10, i ? '#432a57' : GOLD); q.text(String(o.n), 43, y + 34, 34, i ? DIM : BG, 'center', 400, BIG); const T = wrap(q, o.words().join(', '), 19, W - 118, 700).slice(0, 2); T.forEach((t, j) => q.text(t, 86, y + 33 + (j - (T.length - 1) / 2) * 23, 19, i ? DIM : PALE, 'left', 700, COND, W - 112)); y += 72; }
  q.text('Work, raids and hold-ups give points', W / 2, y + 13, 17, DIM, 'center', 600, COND);
  // peace
  y = H - 178; const on = r.peace, no = r.stuck, hot = q.btn('peace', 14, y, W - 28, 128, () => { r.calm(!r.peace); ph.screen.dirty = true; }); q.rect(14, y, W - 28, 128, 16, on ? hot ? '#2f8a6a' : '#23725a' : hot ? '#54294c' : '#42203d'); q.text(on ? 'PEACE' : 'OPEN TO FIGHTS', 32, y + 34, 30, '#fff', 'left', 400, BIG, 210); wrap(q, no ? no : on ? 'Players can’t hurt you, and you can’t hurt them.' : 'Players can hurt you, and you can hurt them.', 18, W - 66).slice(0, 2).forEach((t, i) => q.text(t, 32, y + 68 + i * 22, 18, 'rgba(255,255,255,.82)', 'left', 600, COND));
  const X = W - 88; q.rect(X, y + 18, 58, 32, 16, on ? '#8ff0c4' : 'rgba(255,255,255,.22)'); circle(q, X + (on ? 42 : 16), y + 34, 13, '#fff');
}
