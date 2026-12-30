// Fits the game to you: how tall you are (or that you sit), how long your arms are, where you want your holsters. Three short steps, on a card in front of you.
import * as THREE from 'three';
import { settings, set } from '../core/settings.js';
import { ease, clamp } from '../core/spring.js';

const W = 760, H = 560, V = new THREE.Vector3(), U = new THREE.Vector3(), M = new THREE.Matrix4(), HOLD = 1.3, FREE = ['eye', 'lift', 'arm', 'hipx', 'hipy', 'hipz', 'backx', 'backy', 'backz'], ZERO = { eye: 0, lift: 0, arm: 1, hipx: .205, hipy: .03, hipz: .03, backx: .2, backy: 0, backz: .15 };
const STEPS = [
  ['How tall are you?', 'Stand or sit up straight. Look ahead,', 'arms straight out to the sides.', 'Hold both triggers'],
  ['Your holster', 'Put a hand on your hip, where you', 'want your side arm.', 'Pull that trigger'],
  ['Your back', 'Reach over your shoulder, as if you', 'grab something on your back.', 'Pull that trigger'],
];
export class Fit {
  constructor(game) {
    this.game = game; this.on = false; this.step = 0; const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); const t = this.t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62 * H / W), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false })); m.renderOrder = 996; m.frustumCulled = false; m.visible = false; game.scene.add(m);
  }
  /** VR starts: sit or stand as you did last time, and measure if that was never done */
  enter() { this.base = null; this.raise(settings.lift); clearTimeout(this.soon); if (!settings.fitted && !window.testing) this.soon = setTimeout(() => { if (this.game.renderer.xr.isPresenting && !settings.fitted) { if (this.game.panel.open) this.game.panel.toggle(); this.start(); } }, 2500); }
  /** lifts the whole view, for playing in a chair */
  raise(y) { const x = this.game.renderer.xr; if (!x.isPresenting) return; this.base ??= x.getReferenceSpace(); if (this.base) x.setReferenceSpace(y ? this.base.getOffsetReferenceSpace(new XRRigidTransform({ x: 0, y: -y, z: 0, w: 1 })) : this.base); for (const h of Object.values(this.game.hands)) h.input.forgetMotion(); }
  start() { this.on = true; this.step = 0; this.t0 = 0; this.k = 0; this.fresh = true; this.dirty = true; this.game.sound.play('press', this.game.body.head, .5, 1.1); }
  stop() { this.on = false; this.mesh.visible = false; set('fitted', true); }
  reset() { this.game.fit.raise(0); for (const k of FREE) set(k, ZERO[k]); this.game.avatar.tall = 1.62; this.game.hud.note('Back to how it was'); }
  next() { const g = this.game; this.step++; this.k = 0; this.dirty = true; g.sound.play(this.step > 2 ? 'job-done' : 'snap-on', g.body.head, .6); for (const h of Object.values(g.hands)) h.input.buzz(.6, 60); if (this.step > 2) this.end = 2.2; }
  /** eyes and arms */
  height() {
    const g = this.game, L = g.hands.left, R = g.hands.right, eye = g.headL.elements[13] - settings.lift; if (!(eye > .4 && eye < 2.3)) return; const sit = eye < 1.28, lift = sit ? 1.62 - eye : 0, tall = clamp(eye + lift, 1.28, 2.05), s = tall / 1.752;
    const span = V.setFromMatrixPosition(L.model.root.matrixWorld).distanceTo(U.setFromMatrixPosition(R.model.root.matrixWorld)), sh = Math.abs(g.avatar.k.shR.userData.p0.x) * s * .92, arm = (span / 2 - sh) / (.562 * s * .985); set('lift', Math.round(lift * 1000) / 1000); set('eye', tall); if (arm > .75 && arm < 1.35) set('arm', clamp(arm, .86, 1.2)); g.avatar.tall = tall; this.raise(settings.lift); this.sat = sit;
  }
  place(h) { const g = this.game, r = x => Math.round(x * 1000) / 1000; if (this.step === 1) { V.copy(h.palm); g.body.belt.worldToLocal(V); if (Math.abs(V.x) > .7 || V.y > .4 || V.y < -.45) return this.no('Closer to your hip'); set('hipx', r(clamp(Math.abs(V.x), .185, .27))); set('hipy', r(clamp(V.y, -.1, .13))); set('hipz', r(clamp(V.z, -.09, .13))); } else { V.copy(h.palm); g.body.back.worldToLocal(V); if (V.y < -.35 || V.z < -.22) return this.no('Further back, over your shoulder'); set('backx', r(clamp(Math.abs(V.x), .1, .26))); set('backy', r(clamp(V.y, -.08, .14))); set('backz', r(clamp(V.z, .14, .19))); } this.next(); }
  no(s) { this.say = s; this.dirty = true; this.game.sound.play('nope', this.game.body.head, .4); }
  update(dt) {
    if (!this.on) return; const g = this.game, b = g.body, m = this.mesh; V.copy(b.head).addScaledVector(b.fwd, .95); V.y -= .1; if (this.fresh) { m.position.copy(V); this.fresh = false; } else m.position.lerp(V, ease(5, dt)); m.lookAt(b.head); m.visible = true; const L = g.hands.left.input, R = g.hands.right.input;
    if (L.b.hit || R.b.hit) { g.sound.play('press', b.head, .4, .9); if (this.step < 3) this.next(); else this.stop(); if (this.step > 2) this.end = .8; return void this.draw(); }
    if (this.step === 0) { const was = this.k; this.k = L.trigger.down && R.trigger.down ? this.k + dt / HOLD : 0; if (this.k >= 1) { this.height(); this.next(); } else if (Math.floor(this.k * 24) !== Math.floor(was * 24)) { this.dirty = true; for (const i of [L, R]) i.buzz(.1 + this.k * .3, 14); } } else if (this.step < 3) { for (const h of Object.values(g.hands)) if (h.input.on && h.input.trigger.hit && !h.held) { this.say = ''; this.place(h); break; } } else if ((this.end -= dt) < 0) return this.stop();
    if (this.dirty) this.draw();
  }
  draw() {
    this.dirty = false; const x = this.x, q = STEPS[this.step], f = 'system-ui, "Segoe UI", Roboto, sans-serif', t = (s, y, z, c, w = 600) => { x.font = `${w} ${z}px ${f}`; x.fillStyle = c; x.fillText(s, W / 2, y); }; x.clearRect(0, 0, W, H); x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 36); x.fillStyle = 'rgba(22,24,27,.94)'; x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 3; i++) { x.beginPath(); x.roundRect(W / 2 - 126 + i * 86, 40, 80, 9, 4); x.fillStyle = i < this.step ? '#58c26a' : i === this.step ? '#ffb03a' : '#444a51'; x.fill(); }
    if (!q) { t('All set', 230, 76, '#ffffff', 800); t(this.sat ? 'You play sitting down. Your view is raised.' : 'You can do this again in Settings.', 330, 32, '#c3c9cf', 500); this.t.needsUpdate = true; return; }
    t(q[0], 118, 60, '#ffffff', 800); t(q[1], 200, 35, '#d5dadf', 500); t(q[2], 248, 35, '#d5dadf', 500); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#8d959d'; x.lineWidth = 11; const L = (...p) => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(W / 2 + a, b) : x.moveTo(W / 2 + a, b)); x.stroke(); }; x.beginPath(); x.arc(W / 2, 306, 17, 0, 7); x.stroke(); L([0, 326], [0, 392]); L([-22, 432], [0, 392], [22, 432]);
    const dot = (a, b) => { x.beginPath(); x.arc(W / 2 + a, b, 13, 0, 7); x.fillStyle = '#ffb03a'; x.fill(); }; if (this.step === 0) { L([-86, 338], [86, 338]); dot(-92, 338); dot(92, 338); } else if (this.step === 1) { L([-34, 380], [-24, 352], [0, 338], [32, 352], [24, 388]); dot(20, 392); } else { L([-34, 380], [-24, 352], [0, 338], [36, 322], [24, 292]); dot(20, 318); }
    x.beginPath(); x.roundRect(150, 446, W - 300, 58, 29); x.fillStyle = '#3a3f45'; x.fill(); if (this.k > 0) { x.save(); x.clip(); x.fillStyle = '#58c26a'; x.fillRect(150, 446, (W - 300) * Math.min(1, this.k), 58); x.restore(); } t(this.say || q[3], 476, 32, this.say ? '#ff9a7a' : '#ffffff', 700); t('B or Y: skip this step', 528, 24, '#8d959d', 500); this.t.needsUpdate = true;
  }
}
