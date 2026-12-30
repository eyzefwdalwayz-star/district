// Weights at the boxing club: four pairs of dumbbells and a bar you hold with both hands. Every time you lift one all the way it counts; ten make a set, and sets make your fists hit harder.
import * as THREE from 'three';
import { Kit } from '../city/kit.js';
import { Item } from '../weapons/item.js';
import { Screen } from '../ui/touch.js';
import { clamp } from '../core/spring.js';

const v = () => new THREE.Vector3(), [V, A, B, X, Y, Z] = Array.from({ length: 6 }, v), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), ONE = v().set(1, 1, 1), KEY = 'district.weights', TOP = 10, SET = 10, D = .29, POUNDS = [10, 20, 30, 40];
const need = l => 30 + l * 20;                                    // points for the next level; a set gives as many as the weight has pounds, half as many for the bar
/** a six-sided dumbbell. The handle runs up and down */
function bell(M, i) { const k = new Kit(0, 1e4), r = .043 + i * .0085, l = .05 + i * .014, a = .068, G = '#26282b', E = '#34373a'; k.inside = 'gym'; k.tube('flat', [0, -a, 0], [0, a, 0], .0155, .0155, '#b9bec0', 14); for (const s of [-1, 1]) { const y = (q, e = 0) => [0, s * (a + q) + 0 * e, 0], t = (p, q, r0, r1, c, caps = '') => s > 0 ? k.tube('flat', y(p), y(q), r0, r1, c, 6, caps) : k.tube('flat', y(q), y(p), r1, r0, c, 6, caps.replace('1', '2').replace('0', '1').replace('2', '0')); t(0, .008, r * .8, r, E, '0'); t(.008, l - .008, r, r, G); t(l - .008, l, r, r * .8, E, '1'); const p = y(l + .0008); k.tube('flat', s > 0 ? y(l) : p, s > 0 ? p : y(l), r * .5, r * .5, ['#d8a33a', '#3f7ac0', '#4a9a5a', '#c23a2f'][i], 16, s > 0 ? '1' : '0'); } return k.meshes(M, M.in); }
/** the long bar, a red and a black plate at each end */
function bar(M) { const k = new Kit(0, 1e4), t = (a, b, r, c, n = 22, caps = '01') => k.tube('flat', [0, a, 0], [0, b, 0], r, r, c, n, caps); k.inside = 'gym'; t(-.66, .66, .0145, '#c4c9ca', 14); for (const s of [-1, 1]) { const q = (a, b, ...o) => t(Math.min(s * a, s * b), Math.max(s * a, s * b), ...o); q(.66, .9, .024, '#aeb4b6', 16); q(.655, .67, .036, '#8d9294', 18); q(.672, .712, .2, '#a8322a', 30); q(.714, .744, .15, '#26282b', 26); q(.746, .77, .034, '#d8a33a', 16); q(.668, .672, .075, '#c4c9ca', 20); q(.744, .7455, .07, '#c4c9ca', 20); for (const [a, b] of [[.18, .4]]) q(a, b, .0153, '#8f9698', 14, ''); } return k.meshes(M, M.in); }
class Dumbbell extends Item {
  constructor(game, W, i, n, mats) { const id = 'bell' + i, m = game.assets.models; if (!m[id]) { const g = m[id] = new THREE.Group(); bell(mats, i).forEach((q, j) => { q.name = j ? 'b' + j : 'body'; g.add(q); }); } super(game, 'dumbbell', id); this.W = W; this.lb = POUNDS[i]; this.def = {}; this.keep = 1e9; this.handle('main', game.assets.grips['good-bar'].main, { reach: .13 }); this.loose(2 + i, { shapes: [{ size: [.09 + i * .015, .24 + i * .02, .09 + i * .015] }], friction: .9, bounce: .02 }); this.body.kind = 'steel'; this.up = {}; void n; }
  onGrab(h) { this.game.sound.play('grab', h.palm, .5, .7); this.up[h.side] = false; this.W.took(); }
  drop(a, w) { if (!this.W.put(this)) super.drop(a.multiplyScalar(.55), w); }
  knock(s) { const g = this.game; if (g.time < (this.hush ?? 0)) return true; this.hush = g.time + .12; g.sound.play('bag-hit', this.root.position, clamp(.15 + s * .12), .62, 1.5); if (s > 1.2) g.sound.play('hit-steel', this.root.position, clamp(s * .06), .6, 1.3); return true; }
}
class Barbell extends Item {
  constructor(game, W, mats) {
    const m = game.assets.models; if (!m.barbell) { const g = m.barbell = new THREE.Group(); bar(mats).forEach((q, j) => { q.name = j ? 'b' + j : 'body'; g.add(q); }); } super(game, 'barbell', 'barbell'); this.W = W; this.lb = 95; this.def = {}; this.keep = 1e9; const G = game.assets.grips['good-bar'].main;
    /* the left hand on one side, the right hand on the other, thumbs to the middle: the right one is turned round */ for (const s of ['left', 'right']) { const h = this.handle(s, G, { reach: .2, ok: q => q === s }), T = new THREE.Matrix4().makeTranslation(0, s === 'left' ? -D : D, 0); if (s === 'right') T.multiply(N.makeRotationZ(Math.PI)); for (const q of ['left', 'right']) { h.m[q].premultiply(T); h.palm[q].applyMatrix4(T); h.frame[q].premultiply(T); } }
    this.loose(9, { shapes: [{ size: [.03, 1.7, .03] }, { size: [.27, .09, .27], pos: [0, .7, 0] }, { size: [.27, .09, .27], pos: [0, -.7, 0] }], friction: 1, bounce: .02 }); this.body.kind = 'steel'; this.up = false;
  }
  onGrab(h) { this.game.sound.play('grab', h.palm, .5, .7); this.up = false; this.W.took(); if (!this.both) this.game.hud.note('Hold it with both hands'); }
  get both() { return this.holds.left && this.holds.right; }
  drop(a, w) { if (!this.W.put(this)) super.drop(a.multiplyScalar(.4), w); }
  knock(s) { return Dumbbell.prototype.knock.call(this, s * 1.4); }
  /** it looks the same from both sides, so its left end is always the one on your left */
  face() { const b = this.game.body, r = this.root; if (Math.abs(r.position.x - b.head.x) + Math.abs(r.position.z - b.head.z) > 3) return; V.setFromMatrixColumn(r.matrixWorld, 1); if (V.x * Math.cos(b.yaw) - V.z * Math.sin(b.yaw) > -.15) return; r.quaternion.multiply(Q.set(1, 0, 0, 0)); r.updateMatrixWorld(true); if (!this.parked) this.body.body.setRotation(r.quaternion, true); }
  update() {
    if (!this.held) { this.face(); return; } if (!this.both) { this.follow(this.game.hands[this.holds.left ? 'left' : 'right']); return; } const O = {}; X.set(0, 0, 0); for (const s of ['left', 'right']) { const h = this.holds[s]; M.copy(this.game.hands[s].input.matrix).multiply(N.copy(h.frame[s]).invert()); (O[s] = s === 'left' ? A : B).set(0, s === 'left' ? -D : D, 0).applyMatrix4(M); X.add(V.setFromMatrixColumn(M, 0)); }
    Y.subVectors(B, A); if (Y.length() < .1) return; Y.normalize(); X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < .01) X.setFromMatrixColumn(this.root.matrixWorld, 0).addScaledVector(Y, -X.dot(Y)); X.normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(V.addVectors(A, B).multiplyScalar(.5)); this.place(M);
  }
}
export class Weights {
  constructor(gym, mats) {
    this.gym = gym; const g = this.game = gym.game, h = gym.h; this.h = h; this.level = 0; this.points = this.sets = 0; this.reps = 0; try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); this.level = clamp(o.level | 0, 0, TOP); this.points = +o.points || 0; this.sets = o.sets | 0; } catch { /* a private window */ }
    /* where everything belongs: dumbbells lie across the two rails, the bar on its hooks */ Q.setFromAxisAngle(V.set(0, 1, 0), h.rack.yaw).multiply(new THREE.Quaternion().setFromAxisAngle(V.set(1, 0, 0), Math.PI / 2)); this.all = []; for (let i = 0; i < 4; i++) for (const n of [0, 1]) { const d = new Dumbbell(g, this, i, n, mats), p = h.rack.at(i); p[1] += .043 + i * .0085; const s = (n - .5) * (.13 + i * .02), c = Math.cos(h.rack.yaw), q = Math.sin(h.rack.yaw); d.home = new THREE.Matrix4().compose(V.set(p[0] + c * s, p[1], p[2] - q * s), Q, ONE); this.all.push(d); }
    const b = this.bar = new Barbell(g, this, mats); b.home = new THREE.Matrix4().compose(V.set(...h.bar), Q.setFromAxisAngle(A.set(0, 0, 1), -Math.PI / 2), ONE); this.all.push(b); for (const d of this.all) this.back(d); const s = this.screen = new Screen(g, .92, .6, 760, q => this.draw(q), { reach: 2 }); s.mesh.position.set(...h.rack.board.p); s.mesh.rotation.y = h.rack.board.yaw; gym.g.add(s.mesh); s.mesh.updateMatrixWorld(true);
  }
  /** how much harder a fist lands */
  get power() { return 1 + this.level * .04; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ level: this.level, points: this.points, sets: this.sets })); } catch { /* same */ } }
  reset() { this.level = this.points = this.sets = this.reps = 0; for (const d of this.all) if (!d.held && !d.parked) this.back(d); this.save(); this.screen.dirty = true; }
  back(d) { d.lost = 0; d.park({ at: this.gym.g, pose: d.home, item: null }); }
  took() { const g = this.game; if (this.said > g.time) return; this.said = g.time + 90; g.hud.note('Lift it all the way up and down. Ten makes a set'); }
  /** let go of near its place it goes back there */
  put(d) { V.setFromMatrixPosition(d.home); const e = V.distanceTo(d.root.position); if (e > (d === this.bar ? .3 : .32) || d.held) return false; this.back(d); this.game.sound.play('hit-steel', V, .4, .55, 1.3); return true; }
  /** they belong to the club */
  keep(dt) { const g = this.game, near = this.h.near; for (const d of this.all) { d.root.visible = near || d.held; if (d.parked) continue; const p = d.root.position, [a, b, c, e] = [-18, -4, 27, 40], out = p.x < a || p.x > b || p.z < c || p.z > e; if (d.held && out) { for (const s of ['left', 'right']) if (d.holds[s]) g.hands[s].drop(true); this.back(d); g.sound.play('nope', g.body.head, .3); g.hud.note('The weights stay in the gym'); } else if (!d.held && (d.lost = (d.lost ?? 0) + dt) > (out || !near ? 1.5 : 45)) this.back(d); else if (d.held) d.lost = 0; } }
  // ---------- counting
  lift(dt) {
    const g = this.game, H = g.body.head; if (this.flash > 0 && (this.flash -= dt) <= 0) this.screen.dirty = true; for (const s of ['left', 'right']) { const h = g.hands[s], d = h.held; if (d?.kind !== 'dumbbell') continue; const y = h.palm.y - H.y; if (y < -.5) d.up[s] = true; else if (y > -.27 && d.up[s]) { d.up[s] = false; this.rep(d.lb, d, [h]); } }
    const b = this.bar; if (b.both) { const y = b.root.position.y - H.y; if (y < -.22) b.up = true; else if (y > .16 && b.up) { b.up = false; this.rep(b.lb, b, [g.hands.left, g.hands.right]); } } this.screen.update();
  }
  rep(lb, d, hands) {
    const g = this.game, S = g.stamina; if (S.v < .06) { g.hud.note('Catch your breath'); g.sound.play('nope', g.body.head, .2); return; } S.v = Math.max(0, S.v - (.02 + lb * .0007)); S.rest = 1.2; if (g.time - (this.when ?? -99) > 25) { this.reps = 0; this.sum = 0; } this.when = g.time; this.reps++; this.sum = (this.sum ?? 0) + (d === this.bar ? lb * .6 : lb); this.flash = .3; this.screen.dirty = true; for (const h of hands) h.input.buzz(.35 + lb * .003, 40); g.sound.play('hit-steel', d.root.position, .14, 1.25 + this.reps * .03, 1);
    if (this.reps < SET) return; const p = Math.round(this.sum / SET); this.reps = 0; this.sum = 0; this.sets++; let up = false; if (this.level < TOP) { this.points += p; while (this.level < TOP && this.points >= need(this.level)) { this.points -= need(this.level); this.level++; up = true; } if (this.level >= TOP) this.points = 0; } this.save(); g.sound.play('ring-bell', V.set(...this.h.bell), .5, 1.15, 2.2); g.hud.note(up ? `Stronger: your punches hit ${this.level * 4}% harder` : `A set of ten. ${this.level < TOP ? `${need(this.level) - this.points} points to go` : 'As strong as it gets'}`); const c = this.gym.coach; if (c) g.talk.say(c, up ? 'Look at that. You’re filling out.' : ['Good set. Shake it out.', 'Nice and slow. That’s it.', 'Again. Same weight.'][this.sets % 3]);
  }
  draw(q) {
    const { W: w, H: h } = q, F = 'Arial Narrow, Roboto Condensed, sans-serif', cream = '#efe6cf', L = this.level; q.rect(0, 0, w, h, 0, '#16181a'); q.rect(14, 14, w - 28, 68, 10, '#2f4f7a'); q.text('THE IRON', 40, 50, 42, cream, 'left', 900, F); q.text(`${this.sets} SET${this.sets === 1 ? '' : 'S'} DONE`, w - 40, 50, 32, cream, 'right', 800, F); q.text(String(this.reps), 130, 212, 170, this.flash > 0 ? '#7fe08a' : cream, 'center', 900, F); q.text(`OF ${SET}`, 130, 318, 34, '#9aa0a2', 'center', 800, F);
    q.text('PUNCHES HIT', 270, 134, 32, '#9aa0a2', 'left', 800, F); q.text(L ? `${L * 4}% HARDER` : 'AS HARD AS EVER', 270, 184, 54, '#e0b13a', 'left', 900, F, w - 310); for (let i = 0; i < TOP; i++) q.rect(270 + i * 45, 226, 38, 40, 5, i < L ? '#5a9a6a' : '#2b2f32'); if (L < TOP) { q.rect(270, 284, 443, 14, 7, '#2b2f32'); const k = this.points / need(L); if (k > .04) q.rect(270, 284, 443 * k, 14, 7, '#e0b13a'); q.text(`${need(L) - this.points} points to the next one`, 270, 328, 28, '#c9cdcc', 'left', 700, F); } else q.text('There is nothing left to lift', 270, 320, 28, '#c9cdcc', 'left', 700, F);
    q.rect(40, 372, w - 80, 2, 0, '#2f3437'); q.text('A set of ten gives as many points as the weight has pounds.', w / 2, 406, 27, '#b9bfc0', 'center', 600, F, w - 60); q.text('Curl the dumbbells. Push the bar over your head.', w / 2, 444, 27, '#b9bfc0', 'center', 600, F, w - 60); void h;
  }
}

