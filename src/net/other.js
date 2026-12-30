// Another player, as you see them. They have the body of a person of this city, so bullets, fists, blades and cars meet them the way they meet anybody else;
// but nothing in here decides for them: where they stand, look and reach comes from their own headset, and what a hit does to them is decided there.
import * as THREE from 'three';
import { Person } from '../people/person.js';
import { B } from '../people/figure.js';
import { jolt, ZONE } from '../people/blow.js';
import { gripMatrix } from '../xr/frames.js';
import { mountPose } from '../weapons/attachment.js';
import { known } from '../shop/good.js';
import { GOODS } from '../shop/goods.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), [A, C, D, E, F, P] = Array.from({ length: 6 }, v), [Q, Q2, Q3] = [q(), q(), q()], M = new THREE.Matrix4(), N = new THREE.Matrix4(), X = v(), Y = v().set(0, 1, 0), Z = v(), ONE = v().set(1, 1, 1), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), no = () => {};
/** the hand's root points its fingers along -z with the thumb side up; the hand of a figure hangs down along -y. s: -1 left, 1 right */
const TURN = [-1, 1].map(s => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v().set(0, s, 0), v().set(0, 0, 1), v().set(s, 0, 0))));
/** nobody thinks for them */
const calm = p => ({ p, mode: null, scared: false, after: 0, reach: 0, hide: false, fists: false, bold: 1, update: no, steer: no, hit: no, reset: no, shot: no, run: no, drop: no, struck: no, touched: no, grabbed: no, freed: no, safe: no, wrestle: no, jerk: no, js: 0, go: no });

export class Other extends Person {
  constructor(people, look, slot, tone) {
    super(people, look, slot, { x: 0, z: 0, yaw: 0, zone: 'net', stay: true, look: tone }); this.net = true; this.called = this.duty = true; this.tone = tone; this.nerve = calm(this); Object.assign(this.foe, { provoke: () => false, start: no, stop: no, update: no, hurt: no, fell: no, rose: no }); this.rag.owner = this; this.aboard.mind = () => { this.aboard.hands = 0; this.aboard.arms(); }; this.paid = true; this.gait.ground = p => this.under(p);
    this.now = { h: v(), hq: q(), foot: 0, yaw: 0, hand: [{ p: v(), q: q(), on: false, fist: 0 }, { p: v(), q: q(), on: false, fist: 0 }] }; this.buf = []; this.off = v(); this.reachW = [0, 0]; this.wrists = [v(), v()]; this.things = [null, null]; this.out = new Map(); this.label(); this.shown = false; this.fig.mesh.visible = false;
  }
  // ---------- coming and going
  come(id, name) { this.id = id; this.name = name; this.buf.length = 0; this.skew = null; this.first = true; this.mute = false; this.loud = 0; this.down_ = false; this.car_ = null; this.write(name); }
  go() { this.unseat(); this.shown = false; this.fig.mesh.visible = false; this.tag.visible = false; for (const i of [0, 1]) this.hold(i, 0); this.dispose(); }
  reset() { super.reset(); this.paid = true; }
  // ---------- what comes in
  /** one moment of theirs. t = their clock in ms */
  heard(t, s, now) { const d = now - t; this.skew = this.skew == null || d < this.skew ? d : this.skew + Math.min(40, d - this.skew) * .02; const b = this.buf; if (b.length && t <= b.at(-1).t) return; b.push({ t, s }); if (b.length > 24) b.shift(); this.lastAt = now; }
  /** where they were a tenth of a second ago: between two moments that are already here */
  sample(now) {
    const b = this.buf, o = this.now; if (!b.length) return false; const t = now - this.skew - (this.direct ? 95 : 140); while (b.length > 2 && b[1].t <= t) b.shift(); const a = b[0], c = b[1] ?? a, u = c === a ? 0 : clamp((t - a.t) / (c.t - a.t), 0, 1.25), s = a.s, e = c.s, mix = (i, out) => out.set(s[i] + (e[i] - s[i]) * u, s[i + 1] + (e[i + 1] - s[i + 1]) * u, s[i + 2] + (e[i + 2] - s[i + 2]) * u), turn = (x, y, i, out) => out.set(x[i], x[i + 1], x[i + 2], x[i + 3]).normalize().slerp(Q.set(y[i], y[i + 1], y[i + 2], y[i + 3]).normalize(), Math.min(1, u));
    const jump = (e[0] - s[0]) ** 2 + (e[2] - s[2]) ** 2 > 9 && !(s[13] && e[13]); if (jump) { if (u > .5) { b.shift(); return this.sample(now); } } const k = jump ? s : null; if (k) o.h.set(s[0], s[1], s[2]); else mix(0, o.h); turn(s, e, 3, o.hq); o.foot = s[7] + (e[7] - s[7]) * Math.min(1, u); o.yaw = s[8] + wrap(e[8] - s[8]) * Math.min(1, u);
    for (const i of [0, 1]) { const x = s[9 + i], y = e[9 + i], h = o.hand[i]; h.on = !!(x && y); if (!h.on) continue; for (const [n, j] of [['x', 0], ['y', 1], ['z', 2]]) h.p[n] = x[j] + (y[j] - x[j]) * u; turn(x, y, 3, h.q); h.fist = x[7]; h.id = x[8]; h.on_ = x[9]; }
    o.flags = s[11]; o.stand = s[12]; const ca = s[13], cb = e[13]; o.car = ca || null; if (ca && cb && ca[0] === cb[0] && Math.hypot(ca[1] - cb[1], ca[3] - cb[3]) < 14) { o.car = ca.map((x, i) => i === 0 || i > 9 ? x : i > 3 && i < 7 ? x + wrap(cb[i] - x) * u : x + (cb[i] - x) * u); } return true;
  }
  under(p) { const g = this.people.ground(p), f = this.now.foot; return Math.abs(g - f) > .3 ? f : g; }
  // ---------- a frame
  update(dt) {
    const now = performance.now(), o = this.now, g = this.game; if (!this.shown || !this.sample(now)) return; this.t += dt; this.dt = dt; const down = !!(o.flags & 1); if (this.first) { this.first = false; this.appear(); }
    if (down && this.state !== 'down') { if (this.state === 'ride') this.unseat(true); this.hp = 60; this.asleep = 9; this.fall('crumple'); this.drops(); } else if (!down && this.state === 'down') this.appear();
    this.pain = this.fear = this.balance = this.daze = 0; this.hp = 60; const car = !down && o.car && g.online.car(o.car[0], this); if (car && this.car_ !== car) { this.unseat(); this.car_ = car; if (!car.seated) { this.restart(); this.aboard.sit(car, 0); } } else if (!car && this.car_) this.unseat();
    if (this.state === 'down') { this.asleep = 9; this.floorT = 1e9; this.hurtAt = null; this.t = Math.min(this.t, 8); this.lie(dt); if (this.state !== 'down') this.state = 'down'; this.stand(false); }
    else if (this.state === 'ride') { this.aboard.quit = 9; this.aboard.update(dt); this.look_(); this.fig.draw(); this.stand(false); }
    else { this.walk(dt); this.pose(dt); this.body(dt); this.fig.draw(); this.stand(true); }
    if (this.fadeIn) { this.fadeIn = Math.max(0, this.fadeIn - dt / .5); this.fig.U.uFade.value = 1 - this.fadeIn; } this.mouth = this.loud > .02 ? .08 + Math.min(.32, this.loud * 1.6) : 0; this.expression(dt); this.fists(dt); for (const i of [0, 1]) this.carry_(i); this.remember(); this.over(dt);
  }
  /** suddenly somewhere else: they have just come in, got up at home, or taken a cab */
  appear() { const o = this.now; this.off.set(0, 0, 0); this.place.x = o.h.x; this.place.z = o.h.z; this.place.yaw = o.yaw; const b = this.buf.slice(); this.reset(); this.buf = b; this.gy = o.foot; this.gait.place(this.pos, this.yaw); this.fadeIn = 1; this.asleep = 0; }
  walk(dt) {
    const o = this.now; X.set(o.h.x + this.off.x, 0, o.h.z + this.off.z); D.subVectors(X, this.pos); D.y = 0; if (D.length() > 2.5) return this.appear(); A.copy(D).divideScalar(Math.max(dt, .004)).clampLength(0, 9); this.vel.lerp(A, ease(14, dt)); this.pos.copy(X); if (this.vel.length() < .06) this.vel.set(0, 0, 0);
    this.sp.dip.v = clamp(this.sp.dip.v, -3, 3); this.spin = wrap(o.yaw - this.yaw) / Math.max(dt, .004); this.yaw = this.turnTo = o.yaw; this.speed = this.vel.length(); this.gait.update(dt, this.pos, this.vel, this.yaw, {}); this.acc ??= v(); this.acc.lerp(D.copy(this.vel).sub(this.lastV ??= v()).divideScalar(Math.max(dt, .004)), ease(5, dt)); this.lastV.copy(this.vel); this.gy += (o.foot - this.gy) * ease(12, dt);
    /* crouching: how far under their full height the eyes are */ const low = clamp((o.stand - (o.h.y - o.foot)) / .5, 0, 1.55); this.foe.duck = low < .1 ? 0 : low;
  }
  /** the head looks where they look */
  look_() { this.fig.setWorld(B.head, this.now.hq); }
  /** head and arms are theirs, to the centimetre; the rest of the body follows */
  body(dt) {
    const f = this.fig, o = this.now; this.look_(); f.solve(B.head + 1, B.shR + 1); const R = this.look.rest[B.head]; f.toWorld(B.head, E.set(0, R.y + .12, R.z - .085), F); /* between the eyes */ const k = ease(5, dt); this.off.x = clamp(this.off.x + (o.h.x - F.x) * k, -.5, .5); this.off.z = clamp(this.off.z + (o.h.z - F.z) * k, -.5, .5);
    for (const i of [0, 1]) {
      const h = o.hand[i], sh = B.shL + i, el = B.elL + i, ha = B.haL + i, sd = i ? 1 : -1, w = this.reachW[i] += ((h.on ? 1 : 0) - this.reachW[i]) * ease(9, dt); if (w < .02) continue; f.joint(sh); f.joint(el); f.joint(ha); const q0 = [Q.copy(f.q[sh]).clone(), f.q[el].clone(), f.q[ha].clone()]; if (h.on) this.wrists[i].copy(h.p); P.copy(this.wrists[i]).add(F);
      C.copy(this.wrists[i]).applyAxisAngle(Y, -this.yaw); const dn = clamp(-C.y / .6); Z.set(sd * (.6 - .2 * dn), -1 + .9 * dn, .3 + .7 * dn).normalize().applyAxisAngle(Y, this.yaw + .45 * sd * clamp(C.x * sd, -.4, .4)); this.bend(sh, el, ha, P, Z, 1, this.armA, this.armB);
      // the turn of the wrist is mostly a turn of the forearm
      Q3.copy(h.q).multiply(TURN[i]); D.subVectors(f.wp[ha], f.wp[el]).normalize(); A.set(-sd, 0, 0).applyQuaternion(f.wq[el]); C.set(-sd, 0, 0).applyQuaternion(Q3); C.addScaledVector(D, -C.dot(D)); if (C.lengthSq() > .05) { const t = Math.atan2(E.crossVectors(A, C).dot(D), A.dot(C)), was = this['tw' + i] ?? t, to = was + clamp(wrap(t - was), -14 * dt, 14 * dt); this['tw' + i] = wrap(to); f.setWorld(el, Q.setFromAxisAngle(D, clamp(this['tw' + i], -2, 2) * .65).multiply(Q2.copy(f.wq[el]))); f.joint(ha); } f.setWorld(ha, Q3);
      if (w < .98) { f.q[sh].copy(q0[0].slerp(f.q[sh], w)); f.q[el].copy(q0[1].slerp(f.q[el], w)); f.q[ha].copy(q0[2].slerp(f.q[ha], w)); f.joint(sh); f.joint(el); f.joint(ha); }
    }
  }
  fists(dt) { const u = this.fig.U.uHand.value, e = ease(18, dt), up = this.state !== 'down'; this.now.hand.forEach((h, i) => { const has = up && !!h.id || this.state === 'ride', a = up && h.on && !has ? h.fist : 0, b = has ? 1 : 0; if (i) { u.z += (a - u.z) * e; u.w += (b - u.w) * e; } else { u.x += (a - u.x) * e; u.y += (b - u.y) * e; } }); }
  // ---------- what they hold
  make(id, on) {
    const g = this.game, good = id.startsWith('good-'); if (good && !GOODS[id.slice(5)] || !good && !g.assets.models[id]) return null; const grip = g.assets.grips[good ? known(g, id.slice(5)) : id]?.main; if (!grip) return null; const m = g.assets.make(good ? known(g, id.slice(5)) : id); if (on) for (const k in on) { const n = on[k]; if (!g.assets.models[n] || !/^(muzzle|top|side|under)$/.test(k)) continue; const a = g.assets.make(n).root; mountPose(m, k, M).decompose(a.position, a.quaternion, a.scale); m.root.add(a); }
    m.root.traverse(o => { if (o.isMesh) o.castShadow = false; o.frustumCulled = false; }); m.root.matrixAutoUpdate = false; g.scene.add(m.root); return { id, key: id + JSON.stringify(on ?? 0), m, inv: ['left', 'right'].map(s => gripMatrix(grip, s).invert()) };
  }
  hold(i, id, on) { const t = this.things[i]; if ((t?.key ?? 0) === (id ? id + JSON.stringify(on || 0) : 0)) return; if (t) { t.m.root.removeFromParent(); this.things[i] = null; } if (id && typeof id === 'string') this.things[i] = this.make(id, on || null) ?? { key: id + JSON.stringify(on || 0), m: { root: new THREE.Group() }, none: true }; }
  carry_(i) { const h = this.now.hand[i], f = this.fig, on = this.state === 'up' && h.on; this.hold(i, on ? h.id : 0, h.on_); const t = this.things[i]; if (!t || t.none) return; t.m.root.visible = this.fig.mesh.visible; M.compose(f.wp[B.haL + i], h.q, ONE).multiply(t.inv[i]); t.m.root.matrix.copy(M); t.m.root.matrixWorldNeedsUpdate = true; }
  drops() { for (const i of [0, 1]) this.hold(i, 0); }
  // ---------- in a car
  unseat(quiet) { const c = this.car_; if (!c) return; this.car_ = null; this.game.online.freed(c, this); if (this.state === 'ride') { this.aboard.reset(); if (c.crew[0] === this) c.crew[0] = null; this.state = 'up'; if (!quiet) this.appear(); } }
  // ---------- being hit. You see it at once; what it does to them, their own headset works out
  /** h = { bone, point, normal, rest } */
  hit(h, dir, power, from) { const z = ZONE[h.bone]; if (this.state === 'gone') return; this.people.fx.wound(this, h, dir, power, z); this.people.fx.hit(this, h, dir, power, z); if (!h.blade) this.people.voice.thud(h.point, power, z); if (this.state === 'up') jolt(this, h, dir, power * .5); else if (this.state === 'down') this.rag.push(h.bone, h.point, dir, power * 9); if (h.blade) this.tell('cut', z, h.blade.k, dir); else if (this.game.byMe) this.tell('shot', z, power, dir); }
  struck(h, dir, k, kind) { if (this.state === 'up') jolt(this, h, dir, k * .8, true); this.tell(kind === 'slap' || kind === 'fist' ? 'punch' : kind === 'blade' ? 'cut' : 'blow', ZONE[h.bone], k, dir); }
  tell(kind, z, k, dir) { this.game.online?.hurt(this, kind, z, k, dir); }
  startle() {} getUp() {} vanish() {} nurse() {} sit() {}
  // ---------- the name over their head
  label() { const c = document.createElement('canvas'); c.width = 512; c.height = 96; this.tagC = c; this.tagT = new THREE.CanvasTexture(c); this.tagT.colorSpace = THREE.SRGBColorSpace; this.tag = new THREE.Mesh(new THREE.PlaneGeometry(1, 96 / 512), new THREE.MeshBasicMaterial({ map: this.tagT, transparent: true, depthWrite: false, toneMapped: false })); this.tag.visible = false; this.tag.renderOrder = 5; this.game.scene.add(this.tag); }
  write(name, on = false) { const x = this.tagC.getContext('2d'); x.clearRect(0, 0, 512, 96); x.font = '700 50px system-ui, "Segoe UI", Roboto, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = Math.min(400, x.measureText(name).width), c = 256 + (on ? 22 : 0); x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = 'rgba(8,10,14,.8)'; x.strokeText(name, c, 50, 400); x.fillStyle = '#eaf3ff'; x.fillText(name, c, 50, 400); if (on) { x.strokeStyle = 'rgba(8,10,14,.8)'; const X0 = c - w / 2 - 44; for (const [col, k] of [['rgba(8,10,14,.8)', 14], ['#6ee7a0', 6]]) { x.strokeStyle = col; x.lineWidth = k; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const h = [9, 18, 12][i]; x.beginPath(); x.moveTo(X0 + i * 13, 50 - h); x.lineTo(X0 + i * 13, 50 + h); x.stroke(); } } } this.tagT.needsUpdate = true; this.tagOn = on; }
  over() { const m = this.tag, w = this.fig.wp[B.head], H = this.game.body.head, d = w.distanceTo(H), talk = this.loud > .02; m.visible = d < 40 && this.state !== 'down' && this.shown; if (!m.visible) return; if (talk !== !!this.tagOn && (this.tagWait = (this.tagWait ?? 0) + 1) > (talk ? 2 : 25)) { this.tagWait = 0; this.write(this.name, talk); } const s = clamp(.34 + d * .055, .4, 1.6); m.scale.setScalar(s); m.position.set(w.x, w.y + this.look.top - this.look.rest[B.head].y + .06 + s * .08, w.z); m.lookAt(H); m.material.opacity = clamp((40 - d) / 8); }
}
