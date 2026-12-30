// The telephone: black, with the people you know as pictures, the last calls behind the second tab, and a page of its own while you talk.
import { W, when, wrap, circle, face, handset, COLOR } from './kit.js';
import { SANS } from '../touch.js';
import { BOOK } from '../phone.js';

export const ink = '#fff';
const GREEN = '#34d264', DIM = '#8e8e96';
export function draw(ph, q) {
  const x = q.x, H = ph.H, tab = ph.tab ?? 0; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); q.text(tab ? 'Recents' : 'Contacts', 20, 88, 42, '#fff', 'left', 800);
  if (!tab) BOOK.forEach((c, i) => { const X = 12 + i % 2 * 172, y = 128 + (i >> 1) * 262, hot = q.btn('c' + i, X, y, 164, 252, () => ph.dial(c)); q.rect(X, y, 164, 252, 26, hot ? '#2b2b31' : '#161618'); face(q, ph, c.n, X + 82, y + 62, 46); const L = wrap(q, c.n, 22, 144, 700); L.slice(0, 2).forEach((l, k) => q.text(l, X + 82, y + 132 + k * 24 + (L.length < 2 ? 10 : 0), 22, '#fff', 'center', 700, SANS, 148)); q.text(c.what, X + 82, y + 183, 16.5, DIM, 'center', 500, SANS, 148); circle(q, X + 82, y + 221, 19, hot ? '#5cf08a' : GREEN); handset(q, X + 82, y + 221.5, .58, '#fff'); });
  else if (!ph.calls.length) q.text('You have not called anybody', W / 2, 360, 23, DIM, 'center', 500); else ph.calls.slice(0, 7).forEach(([n, t], i) => { const y = 122 + i * 76, c = BOOK.find(b => b.n === n), hot = q.btn('r' + i, 0, y, W, 75, () => c && ph.dial(c)); if (hot) q.rect(0, y, W, 75, 0, '#1d1d21'); face(q, ph, n, 44, y + 37, 25); q.text(n, 84, y + 27, 23, '#fff', 'left', 600, SANS, 186); q.text('Outgoing call', 84, y + 52, 17, DIM, 'left', 500); q.text(when(t), W - 18, y + 38, 18, DIM, 'right', 500); q.rect(84, y + 75, W - 84, 1, 0, '#26262b'); });
  q.rect(0, H - 118, W, 1, 0, '#26262b'); ['Contacts', 'Recents'].forEach((s, i) => { const X = i * W / 2, on = tab === i, hot = q.btn('t' + i, X, H - 116, W / 2, 80, () => { ph.tab = i; }), col = on ? GREEN : hot ? '#fff' : DIM, cx = X + W / 4, cy = H - 88; if (i) { x.strokeStyle = col; x.lineWidth = 3.4; x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.stroke(); x.beginPath(); x.moveTo(cx, cy - 7); x.lineTo(cx, cy + 1); x.lineTo(cx + 6, cy + 4); x.stroke(); } else { circle(q, cx, cy - 6, 7, col); x.fillStyle = col; x.beginPath(); x.arc(cx, cy + 14, 13, Math.PI, 0); x.fill(); } q.text(s, cx, H - 56, 17, col, 'center', 600); });
}
/** on the line */
export function talk(ph, q) {
  const c = ph.call, x = q.x, H = ph.H; if (!c) { ph.app = 'calls'; return draw(ph, q); } const col = COLOR[c.c.n] ?? '#4a5560', g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, col); g.addColorStop(.55, '#26221f'); g.addColorStop(1, '#0c0b0b'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalAlpha = .8; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; const said = !!c.say;
  if (!said) { const s = c.dots % 4; for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(255,255,255,${s > i ? .22 - i * .06 : .05})`; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, 270, 92 + i * 24, 0, 7); x.stroke(); } face(q, ph, c.c.n, W / 2, 270, 78); q.text(c.c.n, W / 2, 88, 34, '#fff', 'center', 700, SANS, W - 40); q.text('calling' + '.'.repeat(s), W / 2, 124, 22, 'rgba(255,255,255,.75)', 'center', 500); }
  else {
    face(q, ph, c.c.n, 50, 88, 30); q.text(c.c.n, 94, 76, 27, '#fff', 'left', 700, SANS, W - 112); const t = Math.floor(c.sec ?? 0); q.text(`${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, 94, 104, 20, 'rgba(255,255,255,.7)', 'left', 500);
    const L = wrap(q, '“' + c.say + '”', 24, W - 48, 600); L.forEach((l, i) => q.text(l, 24, 158 + i * 31, 24, '#fff', 'left', 600)); let y = 158 + L.length * 31 + 8; const n = Math.floor((H - 146 - y) / 60), P = c.opts.length > n ? n - 1 : n, row = (id, s, r, f) => { const hot = q.btn(id, 14, y, W - 28, 54, f); q.rect(14, y, W - 28, 54, 27, hot ? 'rgba(255,255,255,.38)' : 'rgba(255,255,255,.16)'); q.text(s, r ? 34 : W / 2, y + 28, 23, '#fff', r ? 'left' : 'center', 600, SANS, r ? 206 : 290); if (r) q.text(r, W - 34, y + 28, 22, '#ffe08a', 'right', 700); y += 60; }; for (const [s, f, r] of c.opts.slice(c.page * P, c.page * P + P)) row('o' + s, s, r, f); if (P < c.opts.length) row('more', 'More places', null, () => { c.page = (c.page + 1) % Math.ceil(c.opts.length / P); });
  }
  const hot = q.btn('end', W / 2 - 48, H - 132, 96, 92, () => ph.hang()); circle(q, W / 2, H - 86, 38, hot ? '#ff6a5e' : '#ec3b30'); handset(q, W / 2, H - 84, 1.12, '#fff', true);
}
