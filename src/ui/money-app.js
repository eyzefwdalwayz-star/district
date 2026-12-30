// The money app on your phone: what you have in the bank and in your pocket, putting money in and taking it out, sending some to people near you, and where it all went.
import { SANS } from './touch.js';

const W = 360, INK = '#f3f1ea', DIM = '#98a2a8', CARD = '#1f272d', GREEN = '#2f8a5a', PLUS = '#74cf80', RED = '#e08070';
export const dollars = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const at = t => { const d = new Date(t), h = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); return d.toDateString() === new Date().toDateString() ? h : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const cap = s => s[0].toUpperCase() + s.slice(1), any = L => L[Math.random() * L.length | 0];
const THANKS = ['Wait, that’s from you? Thank you!', 'My phone just buzzed. You serious? Thanks!', 'Hey, you didn’t have to do that. Thank you.', 'For me? You’re all right, you know that?'], LITTLE = ['Uh. Thanks, I guess.', 'Is that a joke? Well. Thanks.'];

export class MoneyApp {
  constructor(phone) { this.ph = phone; this.game = phone.game; this.open(); }
  open() { this.view = 'home'; this.n = 0; this.to = null; this.no = null; }
  go(v) { this.view = v; this.n = 0; this.no = null; this.ph.screen.dirty = true; }
  /** what the picture depends on */
  get key() { const w = this.game.wallet; return [w.cash, w.bank, w.locked].join(); }
  near() { const H = this.game.body.head; return this.game.people.on.filter(p => p.shown && p.up && !p.cop && p.pos.distanceTo(H) < 9).sort((a, b) => a.pos.distanceTo(H) - b.pos.distanceTo(H)).slice(0, 6); }
  draw(q) { this[this.view](q); }
  // ---------- the first page
  home(q) {
    const w = this.game.wallet, x = q.x, ph = this.ph; ph.head(q, 'Money'); const g = x.createLinearGradient(14, 112, W - 14, 262); g.addColorStop(0, '#1f6d4c'); g.addColorStop(1, '#123c34'); x.beginPath(); x.roundRect(14, 112, W - 28, 150, 24); x.fillStyle = g; x.fill();
    x.save(); x.clip(); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 16; for (const r of [60, 100, 140]) { x.beginPath(); x.arc(W - 30, 268, r, 0, 7); x.stroke(); } x.restore(); q.text('Lake City Bank', 34, 142, 23, 'rgba(255,255,255,.86)', 'left', 700); q.rect(W - 78, 128, 40, 28, 6, '#d9b45a'); q.rect(W - 78, 140, 40, 3, 0, '#a98736'); q.rect(W - 60, 128, 3, 28, 0, '#a98736');
    q.text(dollars(w.bank), 34, 196, 48, '#fff', 'left', 800, SANS, W - 68); q.text(w.locked ? 'Locked while the police want you' : '•••• 4127', 34, 238, 20, w.locked ? '#ffc4b4' : 'rgba(255,255,255,.7)', 'left', 600, SANS, W - 68);
    q.rect(14, 274, W - 28, 58, 18, CARD); q.text('Cash on you', 34, 304, 24, DIM, 'left', 600); q.text(dollars(w.cash), W - 34, 304, 28, INK, 'right', 700, SANS, 170); const B = [['in', 'Put in'], ['out', 'Take out'], ['send', 'Send']]; B.forEach(([id, s], i) => ph.button(q, 'mo-' + id, 14 + i * 113, 344, 106, 62, s, i ? '#33414b' : GREEN, () => this.go(id), INK, 23));
    q.text('Latest', 26, 440, 24, DIM, 'left', 700); if (!w.log.length) q.text('Nothing yet', 26, 484, 25, DIM, 'left', 500); else { const hot = q.btn('mo-all', 200, 416, 160, 48, () => this.go('all')); q.text('See all', W - 24, 440, 24, hot ? '#fff' : '#f2b51d', 'right', 700); } w.log.slice(0, 5).forEach((e, i) => this.row(q, e, 484 + i * 51));
  }
  row(q, [s, n, t, k], y) { q.text(s, 26, y - 6, 24, INK, 'left', 600, SANS, 192); q.text(at(t) + (k === 'card' ? ' · from the bank' : ''), 26, y + 16, 17, DIM, 'left', 500); q.text((n > 0 && k !== 'move' ? '+' : '') + dollars(k === 'move' ? Math.abs(n) : n), W - 24, y, 25, k === 'move' ? DIM : n > 0 ? PLUS : INK, 'right', 700, SANS, 122); }
  // ---------- how much
  in(q) { this.pad(q, 'Put in the bank', this.game.wallet.cash, 'on you', 'Put in', n => this.game.wallet.move(n) && `${dollars(n)} is in the bank`); }
  out(q) { this.pad(q, 'Take out', this.game.wallet.bank, 'in the bank', 'Take out', n => this.game.wallet.move(-n) && `${dollars(n)} in your pocket`); }
  give(q) { const p = this.to, w = this.game.wallet; this.pad(q, `Send to ${cap(p.fig.look.name)}`, Math.max(w.bank, w.cash), 'to send', 'Send', n => p.up && p.shown && w.pay(n, `To ${cap(p.fig.look.name)}`, true) && this.sent(p, n), 'send'); }
  pad(q, title, max, where, verb, f, back = 'home') {
    const ph = this.ph, g = this.game, lock = g.wallet.locked; ph.head(q, title, () => this.go(back)); q.text(this.n === max ? dollars(this.n) : '$' + this.n.toLocaleString('en-US'), W / 2, 154, 64, this.n ? '#fff' : '#5e6970', 'center', 800, SANS, W - 40); q.text(lock ? 'Locked while the police want you' : this.no ?? `${dollars(max)} ${where}`, W / 2, 206, 23, lock || this.no ? RED : DIM, 'center', 600, SANS, W - 30);
    const set = n => { if (n > max) { this.no = `You only have ${dollars(max)}`; g.sound.play('nope', ph.root.position, .3); this.n = max; } else { this.no = null; this.n = n; } }; ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'All', '0', '⌫'].forEach((s, i) => { const X = 14 + i % 3 * 113, Y = 234 + (i / 3 | 0) * 92, hot = q.btn('k' + s, X, Y, 106, 84, () => s === 'All' ? set(max) : set(s === '⌫' ? Math.floor(this.n / 10) : Math.floor(this.n) * 10 + +s)); q.rect(X, Y, 106, 84, 20, hot ? '#3b4a54' : CARD); q.text(s, X + 53, Y + 44, i === 9 ? 30 : 40, INK, 'center', 600); });
    const go = this.n > 0 && !lock; ph.button(q, 'mo-ok', 14, 614, W - 28, 74, go ? `${verb} ${dollars(this.n)}` : verb, go ? GREEN : '#2a343b', () => { if (!go) return; const s = f(this.n); if (!s) { this.no = 'That did not work'; g.sound.play('nope', ph.root.position, .4); return; } this.said = s; this.go('done'); g.sound.play('job-done', ph.root.position, .4); }, go ? '#fff' : '#6d7980');
  }
  done(q) { const x = q.x; this.ph.head(q, 'Money', () => this.go('home')); x.beginPath(); x.arc(W / 2, 300, 74, 0, 7); x.fillStyle = GREEN; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(W / 2 - 32, 302); x.lineTo(W / 2 - 8, 327); x.lineTo(W / 2 + 36, 276); x.stroke(); this.ph.wrap(q, this.said, 29, W - 60, 700).forEach((l, i) => q.text(l, W / 2, 426 + i * 38, 29, INK, 'center', 700)); this.ph.button(q, 'mo-done', 90, 560, 180, 66, 'Done', '#33414b', () => this.go('home')); }
  // ---------- to somebody
  send(q) { const L = this.near(), H = this.game.body.head; this.ph.head(q, 'Send to', () => this.go('home')); if (!L.length) { q.text('Nobody is near you', W / 2, 320, 27, INK, 'center', 600); q.text('Walk up to somebody first', W / 2, 356, 22, DIM, 'center', 500); } L.forEach((p, i) => { const y = 116 + i * 94, n = cap(p.fig.look.name), hot = q.btn('to' + i, 12, y, W - 24, 86, () => { this.to = p; this.go('give'); }); q.rect(12, y, W - 24, 86, 20, hot ? '#2d383f' : CARD); this.ph.face(q, n, 58, y + 43, 28); q.text(n, 104, y + 44, 29, INK, 'left', 700); q.text(`${p.pos.distanceTo(H).toFixed(0)} m`, W - 32, y + 44, 22, DIM, 'right', 500); }); }
  /** their phone buzzes, and an old grudge is worth less than that */
  sent(p, n) { const g = this.game; g.sound.play('phone-in', p.fig.wp[1], .5, 1.1, 1.3); g.sound.play('phone-buzz', p.fig.wp[1], .3, 1, 1.2); if (n >= 10) { p.grudge = null; p.saw = null; } if (!p.nerve.scared && !p.nerve.mode) { p.wait = Math.max(p.wait, 2); if (!p.errand) p.turnTo = Math.atan2(p.pos.x - g.body.head.x, p.pos.z - g.body.head.z); g.talk.say(p, any(n < 5 ? LITTLE : THANKS), 3.4); } return `${dollars(n)} sent to ${cap(p.fig.look.name)}`; }
  // ---------- where it went
  all(q) {
    const w = this.game.wallet, x = q.x, D = w.week(), top = Math.max(20, ...D.map(d => Math.max(d.i, d.o))); this.ph.head(q, 'Activity', () => this.go('home')); q.rect(14, 112, W - 28, 216, 22, CARD); D.forEach((d, i) => { const X = 34 + i * 43; for (const [k, v, c] of [[0, d.i, PLUS], [1, d.o, '#d08a4a']]) { const h = Math.max(3, v / top * 100); q.rect(X + k * 16, 232 - h, 13, h, 4, v ? c : '#39444c'); } q.text(d.d, X + 14, 250, 18, i === 6 ? INK : DIM, 'center', 700); });
    const I = D.reduce((s, d) => s + d.i, 0), O = D.reduce((s, d) => s + d.o, 0); for (const [X, s, v, c] of [[34, 'In', I, PLUS], [190, 'Out', O, '#d08a4a']]) { x.beginPath(); x.arc(X + 7, 294, 7, 0, 7); x.fillStyle = c; x.fill(); q.text(s, X + 22, 282, 18, DIM, 'left', 600); q.text(dollars(v), X + 22, 306, 24, INK, 'left', 700, SANS, 120); } w.log.slice(0, 7).forEach((e, i) => this.row(q, e, 366 + i * 51));
  }
}
