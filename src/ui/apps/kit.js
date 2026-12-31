// What all apps on the phone draw with. How an app looks (colours, shapes, buttons) is up to the app: they are meant to look like the work of different people.
import { clockText } from '../../core/clock.js';
import { SANS } from '../touch.js';

export const W = 360;
/** what time it is in the city */
export const clock = clockText;
export const dollars = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** how long ago, or the day */
export const when = t => Date.now() - t < 6e4 ? 'now' : Date.now() - t < 36e5 ? `${Math.floor((Date.now() - t) / 6e4)} min` : Date.now() - t < 864e5 ? `${Math.floor((Date.now() - t) / 36e5)} h` : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const COLOR = { 'Nora’s Diner': '#b5362f', 'Lakeshore Grocery': '#1f7a52', 'Foundry Body': '#cf6a2c', 'Lake City Cabs': '#e0a800', 'Second Shift': '#27555c', 'Hollis Freight': '#e2570f', 'Dee Marlow': '#35507e', 'Fitch': '#6a663c' };
/** which of the little map pictures stands for them */
const PICTURE = { 'Nora’s Diner': 3, 'Lakeshore Grocery': 2, 'Foundry Body': 8, 'Lake City Cabs': 4, 'Second Shift': 15, 'Hollis Freight': 13 };

export function wrap(q, s, k, w, wt = 500) { q.x.font = `${wt} ${k}px ${SANS}`; const L = ['']; for (const u of s.split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + u : u; if (q.x.measureText(t).width > w && L.at(-1)) L.push(u); else L[L.length - 1] = t; } return L; }
/** one line, cut off with dots */
export function cut(q, s, k, w, wt = 500) { const L = wrap(q, s, k, w, wt); return L.length > 1 ? L[0].replace(/[,.]$/, '') + '…' : L[0]; }
export function circle(q, x, y, r, c) { q.x.beginPath(); q.x.arc(x, y, r, 0, 7); q.x.fillStyle = c; q.x.fill(); }
/** a card that floats a little over what is below */
export function lift(q, x, y, w, h, r, c, k = 14, a = .28) { const z = q.x; z.save(); z.shadowColor = `rgba(0,0,0,${a})`; z.shadowBlur = k; z.shadowOffsetY = k * .25; q.rect(x, y, w, h, r, c); z.restore(); }
export function lines(q, P, col, w) { const x = q.x; x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }
/** the arrow that takes you back, with a wide place to touch */
export function back(q, col, f, y = 73) { const hot = q.btn('back', 0, y - 35, 96, 70, f); if (hot) { q.x.globalAlpha = .12; circle(q, 30, y, 28, col); q.x.globalAlpha = 1; } lines(q, [[36, y - 15], [21, y], [36, y + 15]], col, 5); }
/** the little pictures of the round map as plain white signs */
let signs = null;
function sign(ph) { if (signs) return signs; const s = ph.game.hud.pics, c = signs = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const w = Math.min(p[i], p[i + 1], p[i + 2]); p[i + 3] = Math.max(0, Math.min(255, (w - 150) * 2.9)) * p[i + 3] / 255; p[i] = p[i + 1] = p[i + 2] = 255; } x.putImageData(d, 0, 0); return c; }
/** somebody's picture: a shop has its sign, a person the first letter */
export function face(q, ph, n, X, Y, r) { const c = COLOR[n], i = PICTURE[n], x = q.x, g = x.createLinearGradient(X, Y - r, X, Y + r), H = [...n].reduce((a, k) => a * 31 + k.charCodeAt(0) >>> 0, 7) % 360; g.addColorStop(0, c ?? `hsl(${H} 42% 62%)`); g.addColorStop(1, c ?? `hsl(${H} 44% 42%)`); circle(q, X, Y, r, g); if (i) { const k = r * 1.12; x.drawImage(sign(ph), i % 4 * 128, (i >> 2) * 128, 128, 128, X - k, Y - k, 2 * k, 2 * k); } else q.text(n[0], X, Y + 1, r * 1.05, '#fff', 'center', 600); }
export function pic(q, ph, i, X, Y, r, t = 0) { const x = q.x; x.save(); x.translate(X, Y); if (t) x.rotate(t); x.drawImage(ph.game.hud.pics, i % 4 * 128, (i >> 2) * 128, 128, 128, -r, -r, 2 * r, 2 * r); x.restore(); }
/** the same picture as a pin on a bright map: a white rim instead of the black one */
export function pin(q, ph, i, X, Y, r) { const x = q.x; x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 1; circle(q, X, Y, r, '#fff'); x.restore(); x.save(); x.beginPath(); x.arc(X, Y, r * .86, 0, 7); x.clip(); const k = r * 1.08; x.drawImage(ph.game.hud.pics, i % 4 * 128, (i >> 2) * 128, 128, 128, X - k, Y - k, 2 * k, 2 * k); x.restore(); }
/** the handset, size 1 = 34 across; down = lying flat, to hang up */
export function handset(q, X, Y, k, col, down) { const x = q.x; x.save(); x.translate(X, Y); x.scale(k, k); if (down) { x.rotate(2.36); x.translate(3, -3); } x.strokeStyle = x.fillStyle = col; x.lineCap = 'butt'; x.lineWidth = 7.5; x.beginPath(); x.arc(11, -11, 21, 1.75, 2.96); x.stroke(); for (const [a, b] of [[-9.5, -7], [7, 9.5]]) { x.save(); x.translate(a, b); x.rotate(-.78); x.beginPath(); x.roundRect(-7, -5.5, 14, 11, 3.5); x.fill(); x.restore(); } x.restore(); }
/** the row at the very top and the bar at the bottom, in the ink of the app */
export function frame(ph, q, ink) {
  const H = ph.H; q.text(clock(), 26, 25, 21, ink, 'left', 700); for (let i = 0; i < 4; i++) q.rect(W - 92 + i * 8, 32 - 5 - i * 4, 5, 5 + i * 4, 1, ink); q.rect(W - 52, 16, 27, 15, 4, ink); q.rect(W - 24, 21, 3, 5, 1, ink); circle(q, W / 2, 22, 8, '#000');
  if (ph.app !== 'home') { const hot = q.btn('home', 80, H - 34, 200, 34, () => ph.go('home')); q.x.globalAlpha = hot ? 1 : .55; q.rect(W / 2 - 58, H - 15, 116, 6, 3, ink); q.x.globalAlpha = 1; }
}
