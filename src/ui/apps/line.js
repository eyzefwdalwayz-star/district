// On the phone with another player: who it is, how long already, and the two buttons that matter.
import { W, circle, face, handset } from './kit.js';
import { SANS } from '../touch.js';

export const ink = '#fff';
export function draw(ph, q) {
  const g = ph.game, C = g.chat, c = C.call, b = ph.bye, x = q.x, H = ph.H; if (!c && !b) { ph.app = 'calls'; ph.screen.dirty = true; return; } const n = (c ?? b).name, G = x.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#27465c'); G.addColorStop(.6, '#152530'); G.addColorStop(1, '#0a0e12'); x.fillStyle = G; x.fillRect(0, 0, W, H); face(q, ph, n + ' ', W / 2, 250, 84); q.text(n, W / 2, 380, 38, '#fff', 'center', 700, SANS, W - 40); const t = Math.floor(c?.t ?? 0);
  q.text(!c ? b.why : c.state === 'in' ? 'is calling you' : c.state === 'out' ? 'calling' + '.'.repeat(t % 4) : `${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, W / 2, 422, 23, 'rgba(255,255,255,.75)', 'center', 500); if (!c) return;
  if (c.state === 'on') q.text(c.mic ? c.mic : g.online.voice.on ? 'Your microphone is on' : 'Waiting for your microphone', W / 2, 470, 18, c.mic ? '#ffb0a3' : 'rgba(255,255,255,.55)', 'center', 500, SANS, W - 40);
  const key = (id, X, col, lite, s, down, f) => { const hot = q.btn(id, X - 55, H - 200, 110, 130, f); circle(q, X, H - 146, 45, hot ? lite : col); handset(q, X, H - (down ? 143 : 146), 1.25, '#fff', down); q.text(s, X, H - 80, 18, '#fff', 'center', 600); };
  if (c.state === 'in') { key('no', 92, '#ec3b30', '#ff6a5e', 'Not now', true, () => C.end()); key('yes', W - 92, '#34d264', '#5cf08a', 'Answer', false, () => C.answer()); } else key('end', W / 2, '#ec3b30', '#ff6a5e', 'Hang up', true, () => C.end());
}
