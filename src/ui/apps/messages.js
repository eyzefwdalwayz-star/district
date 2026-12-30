// Messages: white and plain. One line for everybody who wrote to you, and the talk itself in bubbles, theirs on the left, yours on the right.
import { W, when, wrap, circle, back, face } from './kit.js';
import { SANS } from '../touch.js';

export const ink = '#111';
const BLUE = '#1f7cf5', GREY = '#8a8d94', BUBBLE = '#e8e9ed';
export function draw(ph, q) {
  const x = q.x; x.fillStyle = '#fff'; x.fillRect(0, 0, W, ph.H); q.text('Messages', 20, 88, 42, '#111', 'left', 800); const L = []; for (const m of ph.msgs) if (!L.some(o => o.from === m.from)) L.push(m);
  if (!L.length) { q.text('No messages yet', W / 2, 360, 25, GREY, 'center', 500); return; }
  L.slice(0, 6).forEach((m, i) => { const y = 124 + i * 100, hot = q.btn('m' + i, 0, y, W, 99, () => ph.read(m)), n = ph.msgs.some(o => o.from === m.from && !o.read); if (hot) q.rect(0, y, W, 99, 0, '#eef4fe'); if (n) circle(q, 13, y + 49, 6.5, BLUE); face(q, ph, m.from, 56, y + 49, 31); q.text(m.from, 100, y + 24, 23, '#111', 'left', 700, SANS, 178); q.text(when(m.at), W - 16, y + 24, 18, GREY, 'right', 500); const T = wrap(q, m.mine && !m.done ? 'You: ' + m.mine : m.done ?? m.text, 20, 236); T.slice(0, 2).forEach((l, k) => q.text(k && T.length > 2 ? l + '…' : l, 100, y + 52 + k * 24, 20, GREY, 'left', 500, SANS, 246)); q.rect(100, y + 99, W - 100, 1, 0, '#e4e5e9'); });
}
/** the whole talk with one of them, newest at the bottom, and what you can answer */
export function letter(ph, q) {
  const x = q.x, m = ph.open; x.fillStyle = '#fff'; x.fillRect(0, 0, W, ph.H); if (!m) return ph.go('messages'); const acts = m.acts && m.open() ? m.acts : null, end = acts ? ph.H - 122 : ph.H - 48;
  // from the bottom up, as far as there is room
  const B = []; for (const o of ph.msgs.filter(o => o.from === m.from)) { if (o.done) B.push([o.done, 0]); if (o.mine) B.push([o.mine, 1]); if (o.acts && !o.open()) B.push(['Never mind, somebody else took it.', 0]); B.push([o.text, 0, o.at]); } let y = end; x.save(); x.beginPath(); x.rect(0, 146, W, end - 140); x.clip();
  B.forEach(([s, me, t], i) => { if (y < 150) return; const L = wrap(q, s, 23, 232), w = Math.max(...L.map(l => q.x.measureText(l).width)) + 34, h = L.length * 29 + 20, X = me ? W - 14 - w : 14; y -= h; q.rect(X, y, w, h, 22, me ? BLUE : BUBBLE); if (i === 0 || B[i - 1][1] !== me) { x.fillStyle = me ? BLUE : BUBBLE; x.beginPath(); const e = me ? X + w : X, d = me ? 1 : -1; x.moveTo(e - d * 20, y + h - 14); x.lineTo(e - d * 1, y + h - 18); x.quadraticCurveTo(e, y + h - 2, e + d * 8, y + h); x.quadraticCurveTo(e - d * 8, y + h + 1, e - d * 20, y + h - 4); x.fill(); } L.forEach((l, k) => q.text(l, X + 17, y + 25 + k * 29, 23, me ? '#fff' : '#111', 'left', 500)); y -= 9; if (t) { q.text(when(t), W / 2, y - 12, 17, GREY, 'center', 600); y -= 34; } }); x.restore();
  // who it is
  q.rect(0, 0, W, 144, 0, '#f6f6f8'); q.rect(0, 143, W, 1, 0, '#d9dade'); face(q, ph, m.from, W / 2, 76, 29); q.text(m.from, W / 2, 124, 19, '#111', 'center', 600, SANS, 260); back(q, BLUE, () => ph.go('messages'), 76);
  if (!acts) return; q.rect(0, ph.H - 112, W, 1, 0, '#e4e5e9'); acts.forEach(([s, f], i) => { const w = (W - 36) / 2, X = 12 + i * (w + 12), hot = q.btn('a' + i, X, ph.H - 104, w, 66, () => { m.acts = null; m.mine = s; m.done = f() || null; ph.save(); ph.game.sound.play('phone-out', ph.root.position, .4); }); q.rect(X, ph.H - 98, w, 54, 27, BLUE); if (i || hot) q.rect(X + 2, ph.H - 96, w - 4, 50, 25, hot ? '#dbe9ff' : '#fff'); q.text(s, X + w / 2, ph.H - 70, 23, i || hot ? BLUE : '#fff', 'center', 700, SANS, w - 20); });
}
