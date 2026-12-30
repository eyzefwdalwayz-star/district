// The ball on the court by the river, and what happens when it goes through the ring.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { Screen } from '../ui/touch.js';

const V = new THREE.Vector3(), R = .121;
/** eight panels of orange rubber with small bumps */
function skin(kind) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); let s = 3; const r = () => (s = s * 16807 % 2147483647) / 2147483647; if (kind) { x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 256); for (let j = 0; j < 64; j++) for (let i = 0; i < 128; i++) { x.fillStyle = '#b4b4b4'; x.beginPath(); x.arc(i * 4 + (j & 1) * 2, j * 4 + 2, 1.15, 0, 7); x.fill(); } } else { x.fillStyle = '#c4602a'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 700; i++) { x.fillStyle = r() < .6 ? 'rgba(84,34,14,.09)' : 'rgba(255,186,120,.07)'; x.beginPath(); x.ellipse(r() * 512, r() * 256, 4 + r() * 22, 3 + r() * 10, 0, 0, 7); x.fill(); } }
  x.strokeStyle = kind ? '#202020' : '#1c1310'; x.lineWidth = 6; const l = f => { x.beginPath(); for (let i = 0; i <= 128; i++) x.lineTo(i * 4, f(i / 128)); x.stroke(); }; l(() => 128); for (const X of [0, 256, 512]) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, 256); x.stroke(); } for (const k of [-1, 1]) { x.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64 - .5) * Math.PI; x.lineTo(128 + k * Math.cos(a) * 62, 128 + Math.sin(a) * 118); } x.stroke(); x.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64 - .5) * Math.PI; x.lineTo(384 + k * Math.cos(a) * 62, 128 + Math.sin(a) * 118); } x.stroke(); }
  const t = new THREE.CanvasTexture(c); if (!kind) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function model(A) { if (A.models.ball) return 'ball'; const g = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.MeshStandardMaterial({ map: skin(0), bumpMap: skin(1), bumpScale: .6, roughness: .72 })); m.name = 'body'; m.castShadow = m.receiveShadow = true; g.add(m); A.models.ball = g; return 'ball'; }
export class Ball extends Item {
  constructor(game, court) { super(game, 'ball', model(game.assets)); this.id = 'ball'; this.def = {}; this.court = court; this.keep = 1e9; this.handle('main', game.assets.grips['good-ball'].main, { reach: .16 }); this.loose(.55, { shapes: [{ ball: R }], friction: .75, bounce: .8 }); this.body.kind = 'ball'; }
  /** it knows how hard it lands */
  knock(v) { const g = this.game; if (g.time < (this.hush ?? 0)) return true; this.hush = g.time + .09; const b = this.body.body.translation(), h = this.court.hoop, ring = Math.abs(b.y - h.y) < .2 && Math.hypot(b.x - h.x, b.z - h.z) < .42; g.sound.play(ring ? 'rim' : 'ball', b, Math.min(1, .1 + v * .13), 1.05 - Math.min(.12, v * .012), 2); return true; }
  /** a push from the wrist: a little more than the arm gives it, so that the ring is in reach */
  drop(v, w) { const l = v.length(); if (l > 1.8) { v.multiplyScalar(1.34); if (v.y > 0) v.y += .5; w.copy(V.set(v.z, 0, -v.x)).multiplyScalar(-1.6); this.court.thrown(this); this.court.help(this.root.position, v); } super.drop(v, w); }
  onGrab(hand) { this.game.sound.play('grab', hand.palm, .3, .9); this.court.told ||= (this.game.hud.note('Throw it at the ring'), true); }
}
export class Hoop {
  constructor(game, hoop) { this.game = game; this.hoop = hoop; this.row = 0; this.best = this.top = 0; try { this.best = +(localStorage.getItem('district.hoops') ?? 0) || 0; this.top = +(localStorage.getItem('district.clock') ?? 0) || 0; } catch { /* a private window has no storage */ } if (hoop.board) { const s = this.board = new Screen(game, 1.26, .99, 760, q => this.draw(q), { reach: 3 }); s.mesh.position.set(...hoop.board.p); s.mesh.rotation.y = hoop.board.yaw; game.range.lot.group.add(s.mesh); s.mesh.updateMatrixWorld(true); } this.was = 9; this.from = 0; this.lost = 0; }
  thrown() { const H = this.game.body.head, h = this.hoop; this.from = Math.hypot(H.x - h.x, H.z - h.z); this.live = true; this.t = 0; }
  /** a throw that was nearly right gets most of the way to right: hands without a ball in them cannot feel its weight */
  help(p, v) { const h = this.hoop, x = h.x - p.x, z = h.z - p.z, d = Math.hypot(x, z), g = 9.81; if (d < .5 || d > 13) return; const s = Math.hypot(v.x, v.z), up = h.y + .06 - p.y; let vy = v.y; /* it has to come down through the ring, not reach it from below */ const need = Math.sqrt(2 * g * Math.max(.1, up + .45 + d * .05)); if (vy < need * .72 || s < .3) return; vy = Math.max(vy, need); const t = (vy + Math.sqrt(vy * vy - 2 * g * up)) / g, want = d / t * Math.exp(.06 * t), off = (v.x * x + v.z * z) / (s * d); if (off < .955 || s / want > 1.5 || s / want < .6) return; const k = .8 * (1 - Math.min(1, Math.abs(s / want - 1) * 1.6)) + .12; v.x += (x / d * want - v.x) * k; v.z += (z / d * want - v.z) * k; v.y += (vy * Math.exp(.03 * t) - v.y) * k; }
  put() { const b = this.ball ??= new Ball(this.game, this); b.root.position.set(this.hoop.ball[0], .15 + R + .01, this.hoop.ball[1]); b.root.quaternion.set(.3, .5, .1, .8).normalize(); b.root.updateMatrixWorld(true); this.game.physics.put(b.body); this.lost = 0; }
  update(dt) {
    const g = this.game, H = g.body.head, [mx, mz] = this.hoop.mid, away = Math.hypot(H.x - mx, H.z - mz), near = away < 46; if (this.board) this.clock(dt, away); if (near && !this.ball) this.put(); const b = this.ball; if (!b) return; const p = b.root.position, h = this.hoop; b.root.visible = Math.hypot(H.x - p.x, H.z - p.z) < 60; if (b.held) { this.was = 9; return; }
    // it rolled away: another one lies on the court when nobody is looking
    this.lost = p.y < -1 || Math.hypot(p.x - mx, p.z - mz) > 15 ? this.lost + dt : 0; if (this.lost > 12 && Math.hypot(H.x - p.x, H.z - p.z) > 6 || p.y < -4) this.put(); if (!b.body.on || dt <= 0) return;
    const over = p.y - h.y, d = Math.hypot(p.x - h.x, p.z - h.z), v = b.body.body.linvel(); if (this.was > 0 && over <= 0 && this.was < .6 && d < h.r - .02 && v.y < 0) this.in(b); this.was = over; if (over < 0 && over > -.45 && d < .22) { const k = Math.exp(-5 * dt); b.body.body.setLinvel({ x: v.x * k, y: Math.max(v.y, -3.4), z: v.z * k }, true); }
    if (this.live && (this.t += dt) > .5 && p.y < .16 + R + .06) { this.live = false; if (this.row) { this.row = 0; } }
  }
  in(b) {
    const g = this.game, three = this.from > 6.3; g.sound.play('net', b.root.position, .95, 1, 2.2); if (!this.live) return; this.live = false; this.row++; if (this.on > 0) { this.points += three ? 3 : 2; this.board.dirty = true; g.sound.play('ding', b.root.position, .5, 1.2, 2); g.hud.note(three ? 'Three' : 'Two'); return; } g.hud.note(this.row > 1 ? `${this.row} in a row` : three ? 'Three points' : 'Two points'); if (this.row > this.best) { this.best = this.row; try { localStorage.setItem('district.hoops', String(this.best)); } catch { /* same */ } if (this.row > 2) g.hud.note(`${this.row} in a row, your best yet`); }
    // whoever stands around likes that
    if (three || this.row > 2) { const p = g.people.on.find(q => q.up && !q.net && !q.nerve.scared && !q.foe.on && Math.hypot(q.pos.x - this.hoop.mid[0], q.pos.z - this.hoop.mid[1]) < 14); if (p && !g.talk.busy(p)) g.talk.say(p, ['Oh! From there?', 'Okay, okay. I see you.', 'Money!', 'Do that again!'][Math.random() * 4 | 0]); }
  }
  // ---------- a minute against the clock
  start() { const g = this.game; if (this.on > 0) return; this.on = 63; this.points = 0; this.sec = 99; this.fresh = false; if (this.ball && !this.ball.held) this.put(); g.hud.note('Get ready'); this.board.dirty = true; }
  clock(dt, away) {
    const g = this.game, s = this.board; s.mesh.visible = away < 32; if (away < 12) s.update(); if (!(this.on > 0)) return; if (away > 16) { this.on = 0; g.hud.note('You left the court'); s.dirty = true; return; } this.on -= dt; const n = Math.ceil(this.on), at = s.mesh.position; if (n !== this.sec) { this.sec = n; s.dirty = true; if (n > 60 || n < 6 && n > 0) g.sound.play('ring-tick', at, .4, n > 60 ? 1.3 : 1, 2.4); if (n === 60) { g.sound.play('ring-bell', at, .7, 1.1, 2.6); this.points = 0; } }
    if (this.on <= 0) { this.on = 0; g.sound.play('ring-bell', at, .75, .95, 2.6); this.fresh = this.points > this.top; this.done = true; if (this.fresh) { this.top = this.points; try { localStorage.setItem('district.clock', String(this.top)); } catch { /* same */ } } g.hud.note(this.fresh ? `${this.points} points, your best yet` : `Time. ${this.points} points`); }
  }
  draw(q) {
    const { W: w, H: h } = q, F = 'Arial Narrow, Roboto Condensed, sans-serif', run = this.on > 0, lit = '#ffb13a'; q.rect(0, 0, w, h, 0, '#15181a'); q.rect(14, 14, w - 28, 82, 10, '#b5622c'); q.text('ORCHARD PARK  ·  HALF COURT', w / 2, 57, 44, '#fff1d8', 'center', 900, F, w - 70); const box = (x, l, n, c) => { q.rect(x, 128, w / 2 - 50, 226, 14, '#0b0d0e'); q.text(String(n), x + (w / 2 - 50) / 2, 236, 170, c, 'center', 900, 'Courier New, monospace'); q.text(l, x + (w / 2 - 50) / 2, 384, 32, '#a9b0b2', 'center', 800, F); };
    const n = Math.max(0, this.sec > 60 ? this.sec - 60 : this.sec); box(34, run && this.sec > 60 ? 'READY' : 'TIME', run ? n : 60, run && this.sec > 60 ? '#7fe08a' : lit); box(w / 2 + 16, 'POINTS', this.points ?? 0, lit); if (run) { q.text('Two from inside the line, three from behind it', w / 2, h - 80, 32, '#e6e0d0', 'center', 700, F, w - 60); return; } q.text(this.fresh ? 'NEW BEST' : `BEST ${this.top}`, 40, h - 74, 46, this.fresh ? '#7fe08a' : '#e6e0d0', 'left', 900, F); const hot = q.btn('go', w - 370, h - 130, 330, 100, () => this.start()); q.rect(w - 370, h - 130, 330, 100, 16, hot ? '#e8834a' : '#b5622c'); q.text(this.done ? 'GO AGAIN' : 'START', w - 205, h - 77, 52, '#fff6e2', 'center', 900, F);
  }
}
