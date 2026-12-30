// The boxing club at work: bags that hang on chains and take a punch, the little bag, a minute against the clock, and the wind you get from doing it.
import * as THREE from 'three';
import { Kit } from '../city/kit.js';
import { Screen } from '../ui/touch.js';
import { clamp } from '../core/spring.js';
import { Weights } from './weights.js';

const v = () => new THREE.Vector3(), [V, A, N, C, U] = Array.from({ length: 5 }, v), Q = new THREE.Quaternion(), KEY = 'district.gym', UP = .12, TOP = UP + 3.3, LONG = 60, GOAL = 45, G = 9.8;
const SAY = ['Hands up, chin down.', 'Breathe out when you hit.', 'Good. Again.', 'Turn your hip into it.', 'Don’t push it. Snap it.', 'Straight wrist.', 'Two, then three.'];
/** a big bag: chain, leather, tape round the middle */
function heavy(M, c) {
  const k = new Kit(0, 1e4), P = (r, y0, y1, col, caps = '', r2 = r) => k.tube('flat', [0, y0, 0], [0, y1, 0], r, r2, col, 22, caps); k.inside = 'gym'; k.tube('metal', [0, -.05, 0], [0, -.7, 0], .013, .013, '#aeb4b5', 6); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .4; k.tube('metal', [0, -.7, 0], [Math.cos(a) * .15, -1.27, Math.sin(a) * .15], .009, .009, '#aeb4b5', 5); }
  P(.176, -1.3, -1.24, '#26282a', '1', .15); P(.18, -1.42, -1.3, '#2e3133'); P(.184, -1.94, -1.42, c); P(.187, -2.1, -1.94, '#c9c3b2'); P(.185, -2.46, -2.1, c); P(.175, -2.52, -2.46, '#2e3133'); P(.14, -2.55, -2.52, '#26282a', '0', .175); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .4; k.box('flat', Math.cos(a) * .168 - .012, Math.cos(a) * .168 + .012, -1.42, -1.25, Math.sin(a) * .168 - .012, Math.sin(a) * .168 + .012, '#8d9294', 'xXYyzZ', true); } return k.meshes(M, M.in);
}
function little(M) { const k = new Kit(0, 1e4), R = [[.012, -.03], [.03, -.06], [.052, -.1], [.075, -.15], [.09, -.2], [.093, -.24], [.082, -.285], [.05, -.315], [.012, -.327]]; k.inside = 'gym'; k.tube('metal', [0, 0, 0], [0, -.04, 0], .016, .012, '#aeb4b5', 8); for (let i = 0; i + 1 < R.length; i++) k.tube('flat', [0, R[i + 1][1], 0], [0, R[i][1], 0], R[i + 1][0], R[i][0], i === 4 ? '#e6e1d2' : '#a8372c', 18, i === R.length - 2 ? '0' : ''); return k.meshes(M, M.in); }
export class Gym {
  constructor(game, hollis, M) {
    this.game = game; this.h = hollis; this.g = new THREE.Group(); hollis.parts.gym.add(this.g); this.state = 'idle'; this.t = 0; this.hits = this.points = this.top = this.last = 0; this.best = 0; this.rounds = 0; try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); this.best = +o.best || 0; this.rounds = +o.rounds || 0; } catch { /* a private window */ }
    const hang = (at, y, meshes, o) => { const g = new THREE.Group(); g.position.set(at[0], y, at[1]); for (const m of meshes) g.add(m); g.traverse(m => { m.matrixAutoUpdate = true; m.castShadow = false; }); this.g.add(g); return { g, at: new THREE.Vector3(at[0], y, at[1]), x: 0, z: 0, vx: 0, vz: 0, on: {}, ...o }; };
    const S = hollis.speed; this.bags = [...hollis.bags.map((p, i) => hang(p, TOP, heavy(M, ['#7a2a24', '#5d4a38', '#2f4452'][i]), { L: 1.9, a: 1.24, b: 2.55, r: .185, give: .34, damp: .55, snd: 'bag-hit' })), hang([S.x, S.z], S.y, little(M), { L: .2, a: .05, b: .33, r: .085, give: 1.1, damp: 2.4, snd: 'speed-hit', small: true })];
    const s = this.screen = new Screen(game, 1.16, .74, 900, q => this.draw(q), { reach: 3 }); s.mesh.position.set(...hollis.screenAt.p); s.mesh.rotation.y = hollis.screenAt.yaw; this.g.add(s.mesh); this.fit(); this.weights = new Weights(this, M);
  }
  /** every round you finish gives you a little more wind, up to half as much again */
  get level() { return Math.min(10, this.rounds); }
  fit() { this.game.stamina.fit = 1 + this.level * .05; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ best: this.best, rounds: this.rounds })); } catch { /* same */ } }
  reset() { this.best = this.rounds = 0; this.weights.reset(); this.state = 'idle'; this.fit(); this.save(); this.screen.dirty = true; }
  get coach() { return this.game.people.on.find(p => p.place.coach && p.up && p.shown); }
  // ---------- one minute
  start() { if (this.state === 'go' || this.state === 'ready') return; this.state = 'ready'; this.t = 3; this.beat = 4; this.hits = this.points = this.top = 0; this.screen.dirty = true; }
  finish() {
    const g = this.game, ok = this.points >= GOAL; this.state = 'done'; this.t = 0; this.new = this.points > this.best; if (this.new) this.best = this.points; const was = this.level; if (ok) this.rounds++; this.up = this.level > was; this.fit(); this.save(); g.sound.play('ring-bell', V.set(...this.h.bell), .7, 1, 2.4); g.hud.note(this.up ? 'You can run a little longer now' : ok ? `Good round: ${this.points}` : `${this.points}. ${GOAL} counts as a round`); const c = this.coach; if (c) g.talk.say(c, this.new ? 'That’s your best one yet.' : ok ? 'That’s a round. Drink some water.' : 'Come on, you’ve got more than that.');
  }
  // ---------- a frame
  update(dt) {
    const g = this.game; this.weights.keep(dt); if (!this.h.near || dt <= 0) { if (this.state === 'go' || this.state === 'ready') { this.state = 'idle'; this.screen.dirty = true; } return; }
    for (const b of this.bags) this.swing(b, dt); this.screen.update(); this.weights.lift(dt);
    if (this.state === 'ready') { this.t -= dt; const n = Math.ceil(this.t); if (n !== this.beat) { this.beat = n; this.screen.dirty = true; if (n > 0) g.sound.play('ring-tick', V.set(...this.h.bell), .28, 1.35, 2); } if (this.t <= 0) { this.state = 'go'; this.t = LONG; this.sec = LONG; g.sound.play('ring-bell', V.set(...this.h.bell), .7, 1, 2.4); this.sayT = 7; } }
    else if (this.state === 'go') { this.t -= dt; const n = Math.ceil(this.t); if (n !== this.sec) { this.sec = n; this.screen.dirty = true; if (n === 10) g.sound.play('ring-tick', V.set(...this.h.bell), .5, 1, 2.2); } if ((this.sayT -= dt) < 0) { this.sayT = 11 + Math.random() * 7; const c = this.coach; if (c) g.talk.say(c, SAY[Math.random() * SAY.length | 0]); } if (this.t <= 0) this.finish(); }
  }
  /** a weight on a chain, and both fists against it */
  swing(b, dt) {
    const g = this.game, T = g.people.touch.sides, n = Math.min(4, Math.max(1, Math.ceil(dt / .009))), h = dt / n; for (let i = 0; i < n; i++) { const w = G / b.L * (b.small ? 2 : 1); b.vx += (-w * b.x - b.damp * b.vx) * h; b.vz += (-w * b.z - b.damp * b.vz) * h; b.x += b.vx * h; b.z += b.vz * h; const l = Math.hypot(b.x, b.z), most = b.small ? 1.35 : .8; if (l > most) { b.x *= most / l; b.z *= most / l; const d = (b.vx * b.x + b.vz * b.z) / most; b.vx -= b.x / most * d * 1.45; b.vz -= b.z / most * d * 1.45; if (b.small && Math.abs(d) > 5 && g.time - (b.knock ?? 0) > .07) { b.knock = g.time; g.sound.play('speed-hit', b.at, clamp(Math.abs(d) * .02, .08, .3), 1.12, 1.2); } } }
    A.set(b.x, -Math.sqrt(Math.max(.02, 1 - b.x * b.x - b.z * b.z)), b.z).normalize();
    for (const s of ['left', 'right']) { const o = T[s], hand = g.hands[s]; if (!o.on || hand.held) { b.on[s] = false; continue; } let deep = 0, pt = null, al = 0; for (let k = 0; k < Math.min(o.n, 8); k++) { const p = o.pts[k]; V.subVectors(p.w, b.at); const a = V.dot(A); if (a < b.a - p.r || a > b.b + p.r) continue; V.addScaledVector(A, -a); const e = b.r + p.r - V.length(); if (e > deep) { deep = e; pt = p; al = a; N.copy(V).normalize(); } } if (!pt) { b.on[s] = false; continue; }
      U.set(b.vx, 0, b.vz).multiplyScalar(al); const into = -C.subVectors(pt.vel, U).dot(N); if (!b.on[s] && into > .45 && g.time - (b.when ?? 0) > .05) { b.when = g.time; const k = into * b.give / al; b.vx -= N.x * k; b.vz -= N.z * k; this.hit(b, into, V.copy(pt.w), hand); } b.on[s] = true;
      /* the bag gives way, and the hand stops at the leather */ const give = b.small ? .8 : .3; b.x -= N.x * deep * give / al; b.z -= N.z * deep * give / al; const rest = deep * (1 - give); if (o.shown.dot(N) < rest) o.shown.addScaledVector(N, rest - Math.max(0, o.shown.dot(N))); if (into > 0 && into < .45) { b.vx -= N.x * into * .5 / al; b.vz -= N.z * into * .5 / al; }
    }
    b.g.quaternion.setFromUnitVectors(U.set(0, -1, 0), A);
  }
  hit(b, w, at, hand) {
    const g = this.game, k = clamp(w / 6); g.sound.play(b.snd, at, b.small ? .3 + .4 * k : .22 + .78 * k, 1.1 - .2 * k, 1.4); hand.input.thump?.(clamp(.25 + k * .75), 30 + 55 * k); if (!b.small && w > 2.2) g.stamina.v = Math.max(0, g.stamina.v - .012 * k); this.last = w; if (w < 1) return; if (this.state === 'go') { this.hits++; this.points += b.small ? 1 : Math.max(1, Math.round(w * .7)); this.top = Math.max(this.top, w); } this.screen.dirty = true;
  }
  // ---------- the board on the wall
  draw(s) {
    const { W, H } = s, F = 'Arial Narrow, Roboto Condensed, sans-serif', cream = '#efe6cf', red = '#c8402f'; s.rect(0, 0, W, H, 0, '#16181a'); s.rect(16, 16, W - 32, H - 32, 10, '#1e2124'); s.rect(16, 16, W - 32, 74, 10, '#9b2f27'); s.text('HOLLIS BOXING CLUB', 44, 55, 42, cream, 'left', 900, F); s.text(`BEST ${this.best}`, W - 44, 55, 38, cream, 'right', 800, F);
    const stat = (x, k, n) => { s.text(String(n), x, 440, 92, cream, 'center', 900, F); s.text(k, x, 506, 27, '#9aa0a2', 'center', 700, F); };
    if (this.state === 'go' || this.state === 'ready') { const n = this.state === 'go' ? Math.max(0, this.sec) : Math.max(1, this.beat); s.text(this.state === 'go' ? `0:${String(n).padStart(2, '0')}`.replace('0:60', '1:00') : String(n), W / 2, 226, 220, this.state === 'go' && n <= 10 ? red : cream, 'center', 900, F); stat(W * .2, 'PUNCHES', this.hits); stat(W * .5, 'POINTS', this.points); s.rect(W * .68, 396, 220, 44, 8, '#0f1112'); const k = clamp(this.last / 8); s.rect(W * .68, 396, Math.max(10, 220 * k), 44, 8, k > .72 ? red : k > .4 ? '#d8a32c' : '#5a9a6a'); s.text('LAST PUNCH', W * .68 + 110, 506, 27, '#9aa0a2', 'center', 700, F); return; }
    if (this.state === 'done') { s.text(this.new ? 'NEW BEST' : this.points >= GOAL ? 'GOOD ROUND' : 'TIME', W / 2, 158, 76, this.new ? '#e0b13a' : cream, 'center', 900, F); stat(W * .2, 'PUNCHES', this.hits); stat(W * .5, 'POINTS', this.points); stat(W * .8, 'HARDEST', this.top.toFixed(1)); } else { s.text('ONE MINUTE ON THE BAGS', W / 2, 150, 58, cream, 'center', 900, F); s.text(`${GOAL} points make a round. Every round gives you more breath for running.`, W / 2, 214, 29, '#b9bfc0', 'center', 500, undefined, W - 90); s.text('BREATH', 60, 440, 34, '#9aa0a2', 'left', 800, F); for (let i = 0; i < 10; i++) s.rect(214 + i * 65, 418, 55, 44, 6, i < this.level ? '#5a9a6a' : '#2b2f32'); s.text(`${this.rounds} round${this.rounds === 1 ? '' : 's'} so far`, 60, 506, 28, '#9aa0a2', 'left', 600); }
    const hot = s.btn('go', W / 2 - 190, 262, 380, 96, () => this.start()); s.rect(W / 2 - 190, 262, 380, 96, 14, hot ? '#e05a45' : red); s.text(this.state === 'done' ? 'GO AGAIN' : 'START', W / 2, 312, 54, '#fff6e2', 'center', 900, F);
  }
}
