// Work at the clothing store: take the broom from its hook, sweep the dirt off the floor, get paid in cash.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { geometry, material } from './goods.js';
import { SHAPES } from './shapes.js';
import { Notes } from './money.js';
import { Screen } from '../ui/touch.js';
import { clamp, ease, smooth } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1), rnd = (a, b) => a + Math.random() * (b - a);
const UP = .12, TIP = -.66, PAY = 25, SPOTS = 16, REST = 90, BACK = 60;

/** a broom you hold with one hand or two. Near the floor its bristles settle on it, flat, and bend with the stroke */
export class Broom extends Item {
  constructor(game, job) {
    const A = game.assets; if (!A.models.broom) { const g = new THREE.Group(); for (const [n, f] of [['body', 'broomstick'], ['brush', 'brush']]) { const m = new THREE.Mesh(geometry('broom', f), material()); m.name = n; m.castShadow = m.receiveShadow = true; g.add(m); } A.models.broom = g; }
    super(game, 'broom', 'broom'); this.job = job; this.def = {}; this.keep = 1e9; const G = A.grips['good-broom']; this.handle('main', G.main, { reach: .16 }); this.handle('low', G.low, { reach: .16 }); this.loose(SHAPES.broom.mass, { shapes: SHAPES.broom.solid, friction: .7, bounce: .1 }); this.body.kind = 'wood'; this.brush = this.parts.brush; this.brush.matrixAutoUpdate = false; this.tip = new THREE.Vector3(); this.was = new THREE.Vector3(); this.v = new THREE.Vector3(); this.bend = new THREE.Vector3(); this.on = 0; this.first = true;
  }
  onGrab() { this.first = true; this.job.took(); }
  update(dt) {
    const a = this.hand('main'), b = this.hand('low'), h = a ?? b; if (!h) { this.bend.multiplyScalar(1 - ease(9, dt)); this.shape(); this.on = 0; return; }
    this.follow(h); const r = this.root, k = this.handles[a ? 'main' : 'low'], P = V.copy(k.palm[h.side]).applyMatrix4(r.matrixWorld).clone(), dn = D.set(0, -1, 0).applyQuaternion(r.quaternion).clone(), side = X.set(1, 0, 0).applyQuaternion(r.quaternion).clone(); let len = k.palm[h.side].y - TIP;
    if (a && b) { /* the second hand says which way the stick points */ W.copy(b.palmOf()).sub(P); if (W.length() > .12) dn.copy(W).normalize(); }
    // the floor: the closer the bristles are, the more it decides
    const floor = this.game.range.lot.height(P.x + dn.x * len, P.z + dn.z * len), up = P.y - floor, gap = up + dn.y * len, w = 1 - smooth(.1, .34, gap); if (w > 0 && up > .2) { const want = -Math.min(1, up / len), hx = Math.hypot(dn.x, dn.z); if (dn.y < want || gap > 0) { const y = dn.y < want ? want : dn.y + (want - dn.y) * w, s = Math.sqrt(Math.max(0, 1 - y * y)); if (hx > .001) dn.set(dn.x / hx * s, y, dn.z / hx * s); else dn.set(Z.set(0, 0, 1).applyQuaternion(r.quaternion).x * s, y, Z.z * s); } }
    /* flat on the floor: the block level, across the stick */ const lean = Math.hypot(dn.x, dn.z); side.addScaledVector(dn, -side.dot(dn)).normalize(); if (w > 0) { W.crossVectors(Y, dn); if (W.lengthSq() > 1e-5) { W.normalize(); if (W.dot(side) < 0) W.negate(); side.lerp(W, w * clamp(lean / .22)).addScaledVector(dn, -side.dot(dn)).normalize(); } }
    const yy = W.copy(dn).negate(), zz = Z.crossVectors(side, yy).normalize(); M.makeBasis(side, yy, zz); Q.setFromRotationMatrix(M); r.quaternion.copy(Q); r.position.copy(P).sub(V.copy(k.palm[h.side]).applyQuaternion(Q)); r.updateMatrixWorld(true);
    this.tip.set(0, TIP, 0).applyMatrix4(r.matrixWorld); if (this.first) { this.first = false; this.was.copy(this.tip); } this.v.lerp(W.subVectors(this.tip, this.was).divideScalar(Math.max(dt, .002)), ease(30, dt)); this.was.copy(this.tip); const touch = this.tip.y - floor < .045; this.on = touch ? this.on + dt : 0;
    /* the bristles trail behind the block */ W.copy(this.v).applyQuaternion(Q.invert()); this.bend.lerp(D.set(touch ? clamp(-W.x * .16, -.5, .5) : 0, touch ? .1 : 0, touch ? clamp(-W.z * .3, -.85, .85) : 0), ease(18, dt)); this.shape(); if (touch) this.job.stroke(this, dt);
  }
  /** the bristles pushed over: more the further down */
  shape() { const [x, p, z] = [this.bend.x, this.bend.y, this.bend.z], y = -.566; this.brush.matrix.set(1, -x, 0, x * y, 0, 1 - p, 0, p * y, 0, -z, 1, z * y, 0, 0, 0, 1); this.brush.matrixWorldNeedsUpdate = true; }
  letGo(hand) { if (Object.keys(this.holds).length === 1) { delete this.holds[hand.side]; if (this.job.hang(hand.palm)) return; this.holds[hand.side] = this.handles.main; } super.letGo(hand); }
  knock() { return false; }
}
/** four kinds of dirt, painted: dust, muddy shoes, thread and lint, bits of paper and leaves */
function dirt() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'); let s = 77; const R = () => (s = s * 16807 % 2147483647) / 2147483647, blob = (X, Y0, r, a, col) => { const g = x.createRadialGradient(X, Y0, 0, X, Y0, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(X - r, Y0 - r, 2 * r, 2 * r); }, near = k => { const a = R() * 6.28, r = Math.pow(R(), .7) * k; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i < 4; i++) { const cx = i * 256 + 128; x.save(); x.beginPath(); x.rect(i * 256 + 3, 3, 250, 250); x.clip();
    for (let k = 0; k < 26; k++) { const [a, b] = near(78); blob(cx + a, 128 + b, 18 + R() * 30, .1 + R() * .12, i === 1 ? '62,46,32' : '92,82,68'); } for (let k = 0; k < 420; k++) { const [a, b] = near(108), q = .5 + R() * 1.9; x.fillStyle = `rgba(${['58,50,42', '112,100,84', '40,34,30', '146,132,110'][R() * 4 | 0]},${.4 + R() * .5})`; x.beginPath(); x.ellipse(cx + a, 128 + b, q, q * (.5 + R() * .5), R() * 3, 0, 7); x.fill(); }
    if (i === 1) for (const [ox, oy, t] of [[-34, 22, -.3], [36, -26, -.2]]) { x.save(); x.translate(cx + ox, 128 + oy); x.rotate(t); x.fillStyle = 'rgba(56,40,26,.72)'; for (let k = 0; k < 9; k++) { const w = k < 6 ? 21 - Math.abs(k - 2.4) * 2.6 : 14; x.beginPath(); x.roundRect(-w + R() * 3, -58 + k * 12 + (k > 5 ? 8 : 0), 2 * w - R() * 6, 7, 3); x.fill(); } x.restore(); }
    if (i === 2) for (let k = 0; k < 26; k++) { const [a, b] = near(92); x.strokeStyle = ['#a5302a', '#22406a', '#e8e2d0', '#2f6a48', '#3a3632', '#d0a030'][R() * 6 | 0]; x.lineWidth = 1.1 + R(); x.beginPath(); x.moveTo(cx + a, 128 + b); x.bezierCurveTo(cx + a + R() * 50 - 25, 128 + b + R() * 50 - 25, cx + a + R() * 50 - 25, 128 + b + R() * 50 - 25, cx + a + R() * 44 - 22, 128 + b + R() * 44 - 22); x.stroke(); }
    if (i === 3) for (let k = 0; k < 15; k++) { const [a, b] = near(86); x.save(); x.translate(cx + a, 128 + b); x.rotate(R() * 6); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 4; x.shadowOffsetY = 2; if (R() < .5) { x.fillStyle = ['#e9e4d6', '#d8cfb6', '#cfd6d8'][R() * 3 | 0]; x.beginPath(); x.moveTo(-9, -6); x.lineTo(7 + R() * 5, -8); x.lineTo(10, 5); x.lineTo(-3, 9); x.lineTo(-11, 3); x.fill(); } else { x.fillStyle = ['#8a5a24', '#a5702c', '#6b4a20'][R() * 3 | 0]; x.beginPath(); x.moveTo(-13, 0); x.quadraticCurveTo(0, -11, 13, 0); x.quadraticCurveTo(0, 10, -13, 0); x.fill(); x.strokeStyle = 'rgba(40,24,8,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-15, 0); x.lineTo(13, 0); x.stroke(); } x.restore(); }
    x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class Sweep {
  constructor(shops, s, at) {
    this.shops = shops; this.game = shops.game; this.s = s; this.at = at; const g = this.game, st = g.range.lot.street; this.list = []; this.state = 'dirty'; this.t = 0; this.far = 0; this.said = 0;
    // the hook, the broom on it
    this.hook = { wall: true, at: st.inner, pose: new THREE.Matrix4().compose(V.set(at.hook[0], at.hook[1] + .69, at.hook[2]), Q.setFromAxisAngle(Y, at.yaw), ONE), item: null }; this.broom = new Broom(g, this); this.broom.park(this.hook); this.broom.brush.updateMatrixWorld(true);
    // the dirt: one drawing for all of it
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = new THREE.MeshStandardMaterial({ map: dirt(), transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.how = new THREE.InstancedBufferAttribute(new Float32Array(SPOTS * 2), 2); q.setAttribute('how', this.how); mat.onBeforeCompile = p => { p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 how;varying float vLeft;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+how.x)*0.25,uv.y);vLeft=how.y;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLeft;').replace('#include <map_fragment>', '#include <map_fragment>\n{float n=fract(sin(dot(floor(vMapUv*vec2(420.0,105.0)),vec2(12.9898,78.233)))*43758.5453);diffuseColor.a*=smoothstep(0.0,0.5,vLeft*1.5-n*0.5);}'); };
    this.mesh = new THREE.InstancedMesh(q, mat, SPOTS); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.count = 0; this.mesh.renderOrder = 1; st.inner.add(this.mesh);
    const c = this.sign = new Screen(g, .42, .56, 480, x => this.draw(x), { glow: false }); c.mesh.position.set(...at.sign.p); c.mesh.rotation.y = at.sign.yaw; st.inner.add(c.mesh); c.mesh.updateMatrixWorld(true); this.mess();
  }
  get pay() { return this.game.work.pay(PAY); }
  get left() { return this.list.filter(d => d.a > 0).length; }
  /** new dirt, on places you can walk to */
  mess() {
    const [x0, x1, z0, z1] = this.at.room, L = []; for (let i = 0; i < 500 && L.length < SPOTS; i++) { V.set(rnd(x0 + .5, x1 - .4), 0, rnd(z0 + 1.2, z1 - .5)); const r = i < 300 ? 1.05 : .8; if (L.some(q => Math.hypot(q.x - V.x, q.z - V.z) < r) || !this.game.range.free(V, .3)) continue; L.push({ x: V.x, z: V.z, r: rnd(.62, .95), yaw: rnd(0, 6.28), k: L.length % 4, a: 1, dx: 0, dz: 0 }); } this.list = L; this.all = L.length; this.show();
  }
  show() { this.list.forEach((d, i) => { M.compose(V.set(d.x + d.dx, UP + .0125 + i * .0004, d.z + d.dz), Q.setFromAxisAngle(Y, d.yaw), W.setScalar(d.r * (1 + (1 - d.a) * .25))); this.mesh.setMatrixAt(i, M); this.how.setXY(i, d.k, Math.max(0, d.a)); }); this.mesh.count = this.list.length; this.mesh.instanceMatrix.needsUpdate = this.how.needsUpdate = true; }
  took() { const g = this.game, b = this.broom; g.sound.play('grab', b.root.position, .5, .8, 1); if (this.state === 'dirty' && this.said < g.time) { this.said = g.time + 40; g.hud.note(`Sweep the whole floor. Pays $${this.pay}`); } }
  /** the bristles are on the floor and move */
  stroke(b, dt) {
    const g = this.game, fast = Math.hypot(b.v.x, b.v.z), v = Math.min(2.2, fast); if (v < .2 || fast > 7) { this.run = 0; return; } const inn = this.shops.inside(this.s, b.tip); D.set(b.v.x, 0, b.v.z).divideScalar(fast); if (!this.dir || D.dot(this.dir) < .1) { this.dir = (this.dir ?? new THREE.Vector3()).copy(D); this.run = 0; } else this.dir.lerp(D, .2).normalize(); if (!this.run) { const h = b.hand('main') ?? b.hand('low'); g.sound.play('sweep', b.tip, clamp(.25 + v * .3, 0, .95), clamp(.86 + v * .1, .8, 1.2), 1); h?.input.buzz(clamp(.08 + v * .08, 0, .3), 60); } this.run = (this.run ?? 0) + v * dt; if (this.run > .62) this.run = 0;
    if ((this.dustT = (this.dustT ?? 0) - v * dt) < 0) { this.dustT = .16; g.fx.puff({ p: V.copy(b.tip).setY(b.tip.y + .03).addScaledVector(D, .06).clone(), v: W.copy(D).multiplyScalar(.25 + v * .3).setY(.14).clone(), life: rnd(.5, 1), s0: .03, s1: rnd(.12, .24), c: [.5, .45, .38], glow: .1, solid: .1, kind: 0, drag: 3.2, curl: .15 }); }
    if (!inn || this.state !== 'dirty') return; X.set(1, 0, 0).applyQuaternion(b.root.quaternion).setY(0).normalize(); let hit = false; for (const d of this.list) { if (d.a <= 0) continue; const dx = d.x + d.dx - b.tip.x, dz = d.z + d.dz - b.tip.z, u = Math.abs(dx * X.x + dz * X.z), w = Math.abs(dx * X.z - dz * X.x); if (Math.hypot(Math.max(0, u - .16), w) > d.r * .36 + .05) continue; hit = true; d.a -= v * dt * .6; const m = Math.min(.2, Math.hypot(d.dx, d.dz)); d.dx += D.x * v * dt * .3 * (1 - m * 4); d.dz += D.z * v * dt * .3 * (1 - m * 4); if (d.a <= .12) { d.a = 0; this.gone(d, b); } } if (hit) this.show();
  }
  gone(d, b) {
    const g = this.game, n = this.left; for (let i = 0; i < 4; i++) g.fx.puff({ p: V.set(d.x + d.dx, UP + .04, d.z + d.dz).clone(), v: W.set(rnd(-.4, .4), rnd(.1, .3), rnd(-.4, .4)).addScaledVector(this.dir, .5).clone(), life: rnd(.6, 1.1), s0: .05, s1: rnd(.2, .34), c: [.5, .45, .38], glow: .14, solid: .14, kind: 0, drag: 3, curl: .2 }); this.sign.dirty = true; const h = b.hand('main') ?? b.hand('low'); h?.input.buzz(.4, 40); if (n) { if (n === (this.all >> 1)) g.hud.note('Halfway there'); else if (n <= 3) g.hud.note(n === 1 ? 'One more spot' : `${n} spots left`); return; } this.finish();
  }
  finish() {
    const g = this.game, k = this.s.keeper; this.state = 'clean'; this.t = 0; this.sign.dirty = true; if (!k?.up || this.shops.guard(this.s)?.shut) { g.hud.note('Nobody is here to pay you'); return; } const n = this.pay, m = this.cash = new Notes(g, '20'), [x, y, z] = this.at.lay; m.worth = n; m.why = this.s.name; m.keep = 900; k.say('swept'); g.sound.play('job-done', g.body.head, .45); g.work.done('sweep', 12);
    const p = k.p; (p.reachAt ??= new THREE.Vector3()).set(x + .15, y + .1, z); p.arm(p.arms[1], 'reach', 1.1, 7); m.lie(x, y + .002, z, 1.2); g.sound.play('bills', m.root.position, .7, 1, 1.4); g.hud.note(`$${n} is on the counter`);
  }
  draw(q) {
    const { W: w, H: h } = q, x = q.x, k = this.game.work; x.fillStyle = '#f1e9d3'; x.fillRect(0, 0, w, h); x.strokeStyle = '#27555c'; x.lineWidth = 9; x.strokeRect(13, 13, w - 26, h - 26); const F = 'Georgia, serif'; q.text('HELP WANTED', w / 2, 74, 56, '#27555c', 'center', 900, F, w - 60); q.text('sweep the floor', w / 2, 128, 38, '#4a4238', 'center', 'italic 700', F); q.rect(70, 164, w - 140, 112, 8, '#27555c'); q.text(`$${this.pay} CASH`, w / 2, 222, 70, '#f4e6b8', 'center', 900, F, w - 170);
    const n = this.left, a = this.all || 1, clean = this.state !== 'dirty'; q.text(clean ? 'All clean. Come back later.' : `${a - n} of ${a} spots done`, w / 2, 322, 31, '#2a2520', 'center', 700, F); q.rect(56, 350, w - 112, 26, 13, '#d5c9a8'); if (n < a) q.rect(56, 350, Math.max(26, (w - 112) * (1 - n / a)), 26, 13, '#a5302a'); q.rect(56, 414, w - 112, 3, 0, '#c9bb96'); q.text(`Your job level: ${k.level}`, w / 2, 454, 36, '#27555c', 'center', 900, F); q.rect(56, 482, w - 112, 18, 9, '#d5c9a8'); if (k.part > .02) q.rect(56, 482, Math.max(18, (w - 112) * k.part), 18, 9, '#27555c'); q.text(k.most ? `The best there is: ${k.extra}% more pay` : 'Each level pays 10% more on every job', w / 2, 536, 23, '#5a5145', 'center', 600, F, w - 70); q.text('The broom is on the hook. It stays here.', w / 2, 586, 22, '#8a7f6a', 'center', 'italic 600', F, w - 70);
  }
  update(dt) {
    const g = this.game, H = g.body.head, b = this.broom, d = Math.hypot(H.x - this.at.hook[0], H.z - this.at.hook[2]), here = this.shops.inside(this.s, H); this.mesh.visible = d < 13 && H.y < 3.4; if (this.wk !== g.work.seen) { this.wk = g.work.seen; this.sign.dirty = true; } if (d < 9) this.sign.update();
    // the broom belongs to the shop
    if (!b.parked) { const out = !this.shops.inside(this.s, b.root.position); if (b.held) { this.lost = 0; if (out) { for (const s of ['left', 'right']) if (b.holds[s]) g.hands[s].drop(true); b.park(this.hook); g.sound.play('nope', H, .3); g.hud.note('The broom stays in the shop'); } } else if (out || (this.lost = (this.lost ?? 0) + dt) > (here ? 25 : 6)) { this.lost = 0; b.park(this.hook); } }
    // it does not stay clean
    if (this.state === 'clean') { if ((this.t += dt) > REST && (!here || this.t > REST * 2)) { this.mess(); for (const q of this.list) q.a = 0; this.state = 'back'; this.t = 0; this.sign.dirty = true; } } else if (this.state === 'back') { this.t += dt; let all = true; this.list.forEach((q, i) => { q.a = clamp(this.t / BACK * SPOTS - i); if (q.a < 1) all = false; }); if ((this.shown = (this.shown ?? 0) + dt) > .25 || all) { this.shown = 0; this.show(); } if (all) { this.state = 'dirty'; this.sign.dirty = true; } }
  }
  /** let go of near its hook */
  hang(palm) { const b = this.broom; if (Math.hypot(palm.x - this.at.hook[0], palm.z - this.at.hook[2]) > .5) return false; b.park(this.hook); this.game.sound.play('hit-wood', palm, .3, 1.5, 1); return true; }
  reset() { if (!this.broom.held) this.broom.park(this.hook); this.state = 'dirty'; this.mess(); this.sign.dirty = true; }
}
