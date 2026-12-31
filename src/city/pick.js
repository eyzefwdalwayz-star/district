// Picking a lock. Put the pick in the keyhole: it stays there, and your hand moves it. In and out finds the next pin, up lifts it.
// When a pin stands on the line the trigger sets it. Pull at the wrong height and the lock slips; three slips break the pick.
import * as THREE from 'three';
import { Screen } from '../ui/touch.js';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), M = new THREE.Matrix4(), T = new THREE.Matrix4();
/** metres your hand moves: from pin to pin, the highest a pin goes, how far off the line still counts, how far away you let go of it */
export const STEP = .013, HIGH = .034, NEAR = .0034, FAR = .19;
const ROD = .066, PX = 540, PY = 340, LINE = 146, FLOOR = 252, UPM = 2250, SLIPS = 3;
export class Picking {
  constructor(game, street) {
    this.game = game; this.street = street; this.on = null; const b = this.board = new Screen(game, .27, .17, PX, q => this.draw(q)); b.mesh.visible = false; b.mesh.name = 'lock-view'; game.scene.add(b.mesh);
  }
  /** the free end of a pick in the hand */
  tip(it, out) { return it.root.localToWorld(out.set(0, 0, -.1)); }
  update(dt) {
    const g = this.game; if (this.on) { this.work(dt); return; }
    for (const s of ['right', 'left']) {
      const h = g.hands[s], it = h.held; if (it?.what_ !== 'pick') continue; this.tip(it, V);
      for (const d of this.street.doors) { if (!d.staff || !d.locked || Math.abs(d.a) > .1) continue; const l = d.keyhole(W).distanceTo(V); if (l > .6 || d.side(g.body.head) > 0) continue; if (l < .075) { this.start(d, h, it); return; } if (g.time > (this.told ?? 0)) { this.told = g.time + 9; g.hud.note('Put the pick in the keyhole'); } }
    }
  }
  start(d, h, it) {
    const g = this.game, n = Math.max(2, (d.pins ?? 4) - (g.heist?.role === 'pick' && d === this.game.shops.guards.bank?.at.door ? 1 : 0)), L = Array.from({ length: n }, () => ({ need: .009 + Math.random() * .019, lift: 0, set: false })); this.on = { d, h, it, base: h.input.pos.clone(), n: d.outward(new THREE.Vector3()), at: d.keyhole(new THREE.Vector3()), pins: L, k: 0, raw: 0, up: 0, hit: false, turn: 0, done: false, shake: 0 }; it.strain ??= 0;
    const o = this.on, m = this.board.mesh; m.position.copy(o.at).addScaledVector(V.set(d.dir[0], 0, d.dir[1]), -.075).addScaledVector(o.n, .05); m.position.y += .2; m.rotation.set(-.2, Math.atan2(o.n.x, o.n.z), 0, 'YXZ'); m.visible = true; this.stale = true; g.sound.play('key', o.at, .7, .8, 1.2); h.input.buzz(.5, 30); if (!this.taught) { this.taught = true; g.hud.note('Lift a pin to the line, pull the trigger'); } this.pose(); this.paint();
  }
  stop() { const o = this.on; if (!o) return; o.it.dock = null; this.on = null; this.board.mesh.visible = false; }
  work(dt) {
    const g = this.game, o = this.on, { h, it, d } = o, i = h.input; if (it.gone || h.held !== it || !d.locked && !o.done || g.health.down) { this.stop(); return; }
    if (o.done) { o.turn = Math.min(1, o.turn + dt / .4); this.pose(); this.paint(); if (o.turn >= 1) { d.unlock(); this.stop(); g.hud.note('Unlocked. Nobody heard a thing'); } return; }
    V.subVectors(i.pos, o.base); if (V.length() > FAR || W.subVectors(g.body.head, o.at).length() > 1.6) { this.stop(); g.sound.play('key', o.at, .5, .7, 1); return; }
    o.raw = clamp(-V.dot(o.n) / STEP, -.4, o.pins.length - .6); if (Math.abs(o.raw - o.k) > .6) { o.k = Math.round(clamp(o.raw, 0, o.pins.length - 1)); g.sound.play('dial', o.at, .85, 1.1, .9); i.buzz(.2, 10); }
    o.up = clamp(V.y, 0, HIGH); o.pins.forEach((p, q) => { if (p.set) p.lift = p.need; else if (q === o.k) p.lift = o.up; else p.lift += (0 - p.lift) * ease(22, dt); });
    const p = o.pins[o.k], hit = !p.set && Math.abs(p.lift - p.need) < NEAR; if (hit && !o.hit) { i.buzz(.85, 28); g.sound.play('tumbler', o.at, .4, 1.5, .9); } o.hit = hit; o.shake = Math.max(0, o.shake - dt * 3);
    if (i.trigger.hit && !p.set) {
      if (hit) { p.set = true; o.hit = false; i.buzz(1, 45); g.sound.play('tumbler', o.at, .9, 1.05, 1.1); if (o.pins.every(q => q.set)) { o.done = true; g.sound.play('lock', o.at, .8, .85, 1.2); i.buzz(1, 160); } }
      else if (p.lift > .004) { o.shake = 1; i.buzz(1, 130); g.sound.play('locked', o.at, .45, 1.35, 1); const L = o.pins.filter(q => q.set); if (L.length) L[Math.floor(Math.random() * L.length)].set = false; if (++it.strain >= SLIPS) { this.snap(); return; } }
    }
    this.pose(); this.paint();
  }
  snap() { const g = this.game, o = this.on; this.stop(); g.sound.play('cam-break', o.at, .6, 1.9, 1.2); g.fx.impact({ point: o.at.clone(), normal: o.n.clone() }, 'steel'); o.it.remove(); const n = g.shops.bag.list.find(s => s.id === 'pick')?.n ?? 0; g.hud.note(n ? `The pick snapped. ${n} left in your bag` : 'The pick snapped. That was your last one'); }
  /** the pick in the keyhole; the hand holding it goes with it */
  pose() {
    const o = this.on, d = o.shake * .05 * Math.sin(this.game.time * 70); X.crossVectors(Y.set(0, 1, 0), o.n).normalize(); M.makeBasis(X, Y, o.n); T.makeRotationX(clamp(o.up / HIGH) * .1).multiply(new THREE.Matrix4().makeRotationZ(-o.turn * 1.4 + d)); M.multiply(T); W.copy(o.at).addScaledVector(o.n, .1 - .02 - clamp(o.raw / Math.max(1, o.pins.length - 1)) * (ROD - .032)); M.setPosition(W); (o.it.dock ??= new THREE.Matrix4()).copy(M);
  }
  paint() { const b = this.board; b.hits = []; this.draw(b); b.t.needsUpdate = true; }
  // ---------- the lock, cut open
  draw(q) {
    const o = this.on, x = q.x; if (!o) return; const n = o.pins.length, gap = 330 / (n - 1), at = i => 128 + i * gap, Z = Math.sin(o.shake * 40) * o.shake * 5; x.save(); x.fillStyle = '#15181a'; x.fillRect(0, 0, PX, PY); x.translate(Z, 0);
    const br = x.createLinearGradient(0, 24, 0, 312); br.addColorStop(0, '#b9954a'); br.addColorStop(.42, '#d9b866'); br.addColorStop(.43, '#c7a350'); br.addColorStop(1, '#8c6c30'); q.rect(66, 22, 440, 268, 14, br); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.stroke(); q.rect(66, FLOOR - 4, 440, 32, 0, '#1c1a16'); q.rect(20, FLOOR - 4, 60, 32, 0, '#1c1a16');
    o.pins.forEach((p, i) => {
      const X0 = at(i), lift = p.lift * UPM, len = FLOOR - LINE - p.need * UPM, by = FLOOR - lift, ty = by - len, live = i === o.k, good = p.set || live && o.hit; q.rect(X0 - 19, 36, 38, FLOOR - 36, 4, '#2a251b');
      /* spring */ const s0 = 40, s1 = ty - 40; x.strokeStyle = '#d7dcde'; x.lineWidth = 3; x.beginPath(); for (let k = 0; k <= 10; k++) { const y = s0 + (s1 - s0) * k / 10; x.lineTo(X0 + (k % 2 ? 12 : -12), y); } x.stroke();
      /* the pin on top, and the one the pick lifts */ q.rect(X0 - 15, ty - 40, 30, 39, 4, '#aeb6ba'); q.rect(X0 - 15, ty - 40, 9, 39, 3, '#dfe5e7'); q.rect(X0 - 15, ty, 30, len, 5, good ? '#3fae62' : live ? '#e8722e' : '#b0522a'); q.rect(X0 - 15, ty, 9, len, 4, good ? '#86e0a0' : live ? '#ffae74' : '#d3805a');
    });
    /* the line everything has to meet */ x.setLineDash([12, 8]); x.strokeStyle = o.pins[o.k].set || o.hit ? '#9dffb8' : '#fff6d8'; x.lineWidth = 4; x.beginPath(); x.moveTo(74, LINE); x.lineTo(498, LINE); x.stroke(); x.setLineDash([]);
    /* the pick */ const px = 128 + clamp(o.raw, 0, n - 1) * gap, tip = FLOOR - Math.max(0, o.pins[o.k].set ? 0 : o.up * UPM) + 3; x.strokeStyle = '#0c0d0e'; x.lineWidth = 15; x.lineCap = x.lineJoin = 'round'; const way = () => { x.beginPath(); x.moveTo(0, 268); x.lineTo(Math.max(40, px - 44), 268); x.quadraticCurveTo(px - 12, 268, px, tip); x.stroke(); }; way(); x.strokeStyle = '#e9eef0'; x.lineWidth = 8; way(); x.restore();
    /* how much the pick can still take */ for (let i = 0; i < SLIPS; i++) q.rect(66 + i * 46, 306, 38, 12, 6, i < SLIPS - (o.it.strain ?? 0) ? '#e9eef0' : '#4a2420'); q.text(`${o.pins.filter(p => p.set).length} of ${n}`, 506, 313, 28, '#f2f0ea', 'right', 700);
  }
}
