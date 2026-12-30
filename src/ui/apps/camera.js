// The camera: black all round, the picture in the middle (src/ui/lens.js draws it), one white button.
import { W, circle } from './kit.js';
import { photo, write } from './stoop.js';

export const ink = '#fff';
const Y = 166, HH = 252;
export function icon(q) { const x = q.x, g = x.createLinearGradient(0, 0, 0, 76); g.addColorStop(0, '#e9ebef'); g.addColorStop(1, '#b9bec8'); q.rect(0, 0, 76, 76, 0, g); q.rect(12, 24, 52, 35, 8, '#23262c'); q.rect(27, 17, 22, 12, 4, '#23262c'); circle(q, 38, 41, 13, '#8c93a1'); circle(q, 38, 41, 10, '#10151f'); circle(q, 34.5, 37.5, 3, '#6f8fd0'); circle(q, 57, 30, 2.2, '#ffce3a'); }
export function draw(ph, q) {
  const x = q.x, H = ph.H; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (ph.shot) {
    photo(ph, q, ph.shot, 12, Y, W - 24, HH); q.text('Your photo', W / 2, 110, 24, '#fff', 'center', 700); const b = (id, X, w, s, c, k, f) => { const hot = q.btn(id, X, 480, w, 70, f); q.rect(X, 484, w, 62, 31, hot ? '#fff' : c); q.text(s, X + w / 2, 516, 23, hot ? '#111' : k, 'center', 700); }; b('again', 14, 142, 'Again', '#2a2a2e', '#fff', () => { ph.shot = null; }); b('post', 168, 178, 'Put on Stoop', '#b4452c', '#fff', () => write(ph, ph.shot.pic)); return;
  }
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.strokeRect(11, Y - 1, W - 22, HH + 2); if (!ph.game.lens.ready) q.text('One moment', W / 2, Y + HH / 2, 21, '#888', 'center', 600); q.text('PHOTO', W / 2, 474, 18, '#ffce3a', 'center', 800); const hot = q.btn('shoot', W / 2 - 60, 510, 120, 120, () => { const s = ph.game.lens.shoot(); if (!s) return; ph.shot = { pic: s }; ph.game.sound.play('camera-click', ph.root.position, .7, 1, 1); }); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(W / 2, 570, 48, 0, 7); x.stroke(); circle(q, W / 2, 570, hot ? 36 : 40, '#fff'); q.text('Point the back of the phone at it', W / 2, 676, 17, '#8b8b90', 'center', 500);
}
