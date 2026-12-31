// A gun on whoever is at the register: hands go up, then they open the drawer and put what is in it on the counter, one sheaf after another.
import * as THREE from 'three';
import { Notes, bundle, money } from './money.js';
import { clamp } from '../core/spring.js';

const V = new THREE.Vector3(), any = l => l[Math.random() * l.length | 0], UP = .12;
/** each register: where it stands, which way the keeper is from it (k), which way the money is laid out (a), how high the counter is, what is in it */
export const TILLS = {
  store: { x: -9.14, z: 117.6, k: [1, 0], a: [0, -1], y: UP + 1, cash: ['20', '20', '10', '5'] },
  diner: { x: 4.22, z: 120.45, k: [0, 1], a: [-1, 0], y: UP + 1.03, near: -.14, cash: ['20', '10', '5'] },
  wear: { x: -36.44, z: 118.3, k: [1, 0], a: [0, -1], y: UP + 1, cash: ['20', '10', '10', '5'] },
  pawn: { x: 26.4, z: 122.7, k: [0, 1], a: [1, 0], y: UP + 1, cash: ['20', '20', '20', '10', '5'] },
  arms: { x: -47.3, z: 119.85, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '20', '20', '10'] },
  salon: { x: -6.35, z: 260.22, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '10', '10', '5'] },
  wash: { x: -30.85, z: 260.22, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '10', '10', '5', '5'] },
  motors: { x: 57.35, z: 221.25, k: [0, -1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '20', '20', '10', '10'] },
  bank: { x: 19.6, z: 229.72, k: [0, -1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '20', '20', '20', '10', '10'] },
  market: { x: 196.1, z: 265.64, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '10', '10', '5'] },
  general: { x: -126.2, z: 338.44, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '10', '10', '5', '5'] },
  gems: { x: 223.4, z: 122.52, k: [0, 1], a: [-1, 0], y: UP + 1, cash: ['20', '20', '20', '20', '20', '10'] },
  gas: { x: 102.55, z: 118.3, k: [0, -1], a: [-1, 0], y: UP + 1, cash: ['20', '10', '10', '5'] },
};
const SAYS = {
  store: { up: ['Whoa! Okay! Okay! Don’t shoot!', 'Please! I’ve got kids!'], open: ['The register. I’m opening it. See?', 'Just take the money, man.'], end: ['That’s everything! I swear!', 'That’s all there is! Take it!'], none: ['It’s empty! You got it all!'], slow: ['I’m going, I’m going!'] },
  diner: { up: ['Oh my God. Okay. Okay, hon.', 'Don’t hurt anybody. Please.'], open: ['I’ll open it. I’m opening it.', 'Here. Just stay calm.'], end: ['That’s all of it. Please go.', 'It’s a diner, hon. That’s all there is.'], none: ['There’s nothing left in it!'], slow: ['My hands are shaking, okay?'] },
  wear: { up: ['Okay! Okay. Please don’t.', 'Take it easy. My hands are up.'], open: ['I’m opening it. See? Slowly.', 'It was a slow day, I swear.'], end: ['That’s all of it. Please go.', 'That’s everything. Just leave the clothes.'], none: ['There’s nothing left. Look.'], slow: ['My hands are shaking, give me a second.'] },
  pawn: { up: ['Easy. Easy with that.', 'You’re robbing me? With my own wall behind you?'], open: ['Fine. Watch my hands.', 'You know I know your face, right?'], end: ['That’s it. Now get out of my shop.', 'You happy? That’s the drawer.'], none: ['You cleaned me out. What more do you want?'], slow: ['I’m doing it.'] },
  arms: { up: ['In here? You’re doing this in HERE?', 'Son, look at the wall behind you.'], open: ['Fine. The drawer. Slowly.', 'I’m opening it. Keep that finger straight.'], end: ['That’s the drawer. Now walk out.', 'That’s it. You were never good at this.'], none: ['Empty. Somebody was faster than you.'], slow: ['Don’t rush an old man.'] },
  salon: { up: ['Baby, no. Put that down.', 'Okay! Okay. My hands are up, honey.'], open: ['I’m opening it. I’m opening it.', 'It’s mostly fives. You know what a fade costs?'], end: ['That’s all of it. Go on now.', 'That’s it, honey. Get out of my shop.'], none: ['Drawer’s empty. So is your head.'], slow: ['Don’t rush me, I’ve got nails on.'] },
  wash: { up: ['Easy! It’s quarters. It’s mostly quarters.', 'Hands are up! Hands are up.'], open: ['Okay. Drawer’s open. Take it.', 'You know how heavy this is going to be?'], end: ['That’s everything. Please go.', 'That’s it. Take the lint too.'], none: ['It’s empty. You were here already.'], slow: ['It sticks! The drawer sticks!'] },
  motors: { up: ['Whoa, whoa! We can talk about the price!', 'Okay! Hands up, look, hands up!'], open: ['There’s not much. People pay by card.', 'The drawer. I’m going to the drawer.'], end: ['That’s every bill in here, I swear.', 'That’s it. Please don’t scratch the red one.'], none: ['It’s empty! Somebody beat you to it!'], slow: ['Easy. My hands are shaking.'] },
  bank: { up: ['Oh my. Okay. Hands up, see?', 'Please stay calm. I’m trying to.'], open: ['The drawer. Slowly. It’s all in order.', 'Small notes only. The rest is in the vault.'], end: ['That’s the whole drawer. The vault needs two people.', 'That’s it. Please go.'], none: ['Somebody was here before you.'], slow: ['I’m counting. Sorry. Habit.'] },
  market: { up: ['All right! They are up. Mind the lemons.', 'Take it easy, honey. Nobody here is a hero.'], open: ['It opens. It just takes its time.', 'Most of today was change, I warn you.'], end: ['There. That is the whole till.', 'That is all of it. Now go on.'], none: ['You are too late, it is empty.'], slow: ['I am going as fast as it lets me.'] },
  general: { up: ['Easy now. I am too old to be quick.', 'All right. They are up. My knees are not what they were.'], open: ['It sticks in the damp. Give it a second.', 'You could have asked for work, you know.'], end: ['That is every cent of it. Go on.', 'That is the lot. The eggs are extra.'], none: ['Empty as a church on Monday.'], slow: ['My hands shake on a good day.'] },
  gems: { up: ['All right. My hands are up. Mind the glass.', 'My father was robbed four times. He was calmer than you.'], open: ['The drawer. There. People pay by card, you know.', 'Slowly. I am opening it slowly.'], end: ['That is the drawer. Now leave.', 'That is all of it. Do not touch the pearls.'], none: ['Empty. You were already here.'], slow: ['It is an old drawer. Patience.'] },
  gas: { up: ['Okay! Okay! Don’t!', 'Not again. Please, not again.'], open: ['I only get tens and fives here. Look.', 'It’s opening. It sticks. Wait.'], end: ['That’s it. That’s the whole night.', 'There’s no more. Just go.'], none: ['Somebody already took it all!'], slow: ['Don’t point it at my face, okay?'] },
};
export class Holdup {
  constructor(shops, s, st) {
    this.shops = shops; this.game = shops.game; this.s = s; const t = this.t = TILLS[s.id]; this.p = s.keeper.p; this.p.desk = this; this.say_ = SAYS[s.id]; this.list = []; this.k = new THREE.Vector3(t.k[0], 0, t.k[1]); this.a = new THREE.Vector3(t.a[0], 0, t.a[1]); this.spot = V.clone().set(t.x, 0, t.z).addScaledVector(this.k, .7).addScaledVector(this.a, .15); this.long = Math.abs(t.k[0]) > .5 ? 0 : Math.PI / 2; this.out = 0; this.v = 0; this.goal = 0; this.drawer(st); this.fill(); this.reset();
  }
  /** the drawer of the register, with a tray for every kind of note */
  drawer(st) {
    const g = this.g = new THREE.Group(), t = this.t, m = new THREE.MeshStandardMaterial({ color: '#25282a', roughness: .6 }), inn = new THREE.MeshStandardMaterial({ color: '#3a3f42', roughness: .8 }), add = (w, h, d, x, y, z, k = m) => { const b = new THREE.Mesh(BOX, k); b.scale.set(w, h, d); b.position.set(x, y, z); b.receiveShadow = true; b.userData.k = k; g.add(b); return b; };
    add(.366, .074, .012, 0, .0575, .012); add(.34, .006, .25, 0, .025, -.12, inn); for (const x of [-.17, .17]) add(.006, .05, .25, x, .047, -.12, inn); for (let i = 1; i < 4; i++) add(.004, .038, .17, -.17 + i * .085, .044, -.09, inn); add(.34, .045, .004, 0, .046, -.176, inn); add(.34, .045, .004, 0, .046, -.244, inn);
    { const c = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0115, .0115, .0022, 14), new THREE.MeshStandardMaterial({ color: '#b9bcbd', roughness: .35, metalness: .7 }), 30), M = new THREE.Matrix4(), R = new THREE.Quaternion(); for (let i = 0; i < 30; i++) { R.setFromEuler(new THREE.Euler((i * 37 % 10 - 5) * .05, i, (i * 53 % 10 - 5) * .05)); M.compose(new THREE.Vector3(-.145 + (i * 61 % 30) * .01, .031 + (i % 3) * .0028, -.192 - (i * 17 % 9) * .0045), R, new THREE.Vector3(1, 1, 1)); c.setMatrixAt(i, M); } g.add(c); }
    this.tray = ['5', '10', '20'].map((n, i) => { const b = new THREE.Mesh(bundle(n), money()); b.rotation.set(-Math.PI / 2, 0, Math.PI / 2); b.position.set(-.1275 + i * .085, .032, -.09); b.scale.setScalar(.98); g.add(b); return { n, b }; });
    g.position.set(t.x, t.y, t.z).addScaledVector(this.k, .21); g.rotation.y = Math.atan2(this.k.x, this.k.z); this.base = g.position.clone(); g.visible = false; st.inner.add(g);
  }
  fill() { this.left = [...this.t.cash]; this.seen(); }
  seen() { for (const q of this.tray) q.b.visible = this.left.includes(q.n); }
  reset() { this.stage = 0; this.w = 0; this.hold = null; this.told = 0; this.pressed = false; this.off = 0; }
  /** they are in the middle of it: they do not run, and they do not relax */
  get busy() { return this.stage > 0 && this.stage < 5 && this.p.nerve.safe < 6; }
  /** this arm has something to do, so it is not in the air */
  works(a) { return a === this.arm; }
  say(k) { const l = this.say_[k]; if (l) { this.game.talk.say(this.p, any(l)); } }
  /** where the feet go while the hands are up. true = decided */
  walk(w) {
    const p = this.p; if (!this.busy) return false; const d = V.copy(this.spot).sub(p.pos).setY(0).length(); p.free = true; p.home_ = null; if (d > .14) { const path = d > 1.2 ? p.people.navAt(p.pos).route(p.pos, this.spot) : null; const to = path?.find(q => Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > .35) ?? this.spot; V.copy(to).sub(p.pos).setY(0); w.copy(V).multiplyScalar(Math.min(1.5, .3 + d * 1.5) / Math.max(.01, V.length())); } p.turnTo = Math.atan2(this.k.x, this.k.z); if (d > 1) p.turnTo = Math.atan2(-V.x, -V.z); return true;
  }
  /** where the i-th sheaf goes on the counter */
  slot(i, out) { const t = this.t; return out.set(t.x, t.y, t.z).addScaledVector(this.a, .31 + .096 * (i / 2 | 0)).addScaledVector(this.k, (t.near ?? .1) - .172 * (i % 2)); }
  open() { if (this.goal) return; this.goal = 1; this.v = 1.2; this.game.sound.play('drawer', this.base, .95, 1, 1.6); }
  close() { if (!this.goal) return; this.goal = 0; }
  update(dt, here) {
    const p = this.p, n = p.nerve, g = this.game; { const was = this.out; if (this.goal) { this.v += (22 * (1 - this.out) - 7 * this.v) * dt; } else this.v += (-14 * this.out - 6 * this.v) * dt; this.out = clamp(this.out + this.v * dt); if (this.out === 0 && was > 0) { this.v = 0; g.sound.play('drawer-shut', this.base, .7, 1, 1.4); } if (this.out === 1) this.v *= -.1; this.g.position.copy(this.base).addScaledVector(this.k, -.012 + this.out * .2); this.g.visible = here && this.out > .02; }
    const gun = p.up && n.mode === 'up' && here; if (!gun && this.stage) { this.letDown(); if (!p.up || n.mode !== 'up') { this.stage = 0; this.w = 0; } } if (!gun) { this.arm = null; this.self(here); return; }
    this.off = n.safe > .7 ? this.off + dt : 0; this.w += dt;
    if (!this.stage) { this.stage = 1; this.w = 0; this.pressed = false; this.say('up'); for (const o of p.people.on) if (o !== p && o.up && this.shops.inside(this.s, o.pos)) o.startle(p.pos, .6); this.shops.guard(this.s)?.crime('holdup'); this.game.law?.tip(p, 'holdup', 5); this.game.law?.did('holdup', null, p.pos); return; }
    if (this.off > 2.2 && !this.pressed) { /* you looked away: a hand goes under the counter */ this.pressed = true; this.press = .7; this.letDown(); } if (this.press > 0) { this.arm = p.arms[0]; (p.reachAt ??= new THREE.Vector3()).copy(this.spot).addScaledVector(this.k, -.42).setY(.78); if (this.arm.kind !== 'reach' || !this.arm.goal) p.arm(this.arm, 'reach', .6, 10); if ((this.press -= dt) <= 0) { this.arm = null; this.shops.guard(this.s)?.button(); } return; }
    const near = Math.hypot(p.pos.x - this.spot.x, p.pos.z - this.spot.z) < .3;
    if (this.stage === 1) { if (this.w > 1.5) { this.stage = 2; this.w = 0; this.i = 0; if (!this.left.length) { this.stage = 5; this.say('none'); } } return; } if (this.stage === 2) { if (near && this.w > .7) { this.say('open'); this.stage = 3; this.w = 0; } return; }
    if (this.off > .5) { /* nobody is pointing anything right now: they stop */ if (this.hold) return; this.arm = null; this.w = Math.min(this.w, .1); return; }
    if (this.stage === 3) { this.arm = p.arms[1]; if (this.w < .1 || this.arm.kind !== 'reach' || !this.arm.goal) { (p.reachAt ??= new THREE.Vector3()).copy(this.base).addScaledVector(this.k, .05).setY(this.t.y + .09); p.arm(this.arm, 'reach', 1, 8); } if (this.w > .55) { this.open(); } if (this.w > 1.15) { this.stage = 4; this.w = 0; this.step = 0; } return; }
    if (this.stage === 4) this.give();
  }
  /** one sheaf: into the drawer, out, onto the counter */
  give() {
    const p = this.p, g = this.game, a = this.arm = p.arms[1], at = p.reachAt ??= new THREE.Vector3(); if (!this.step) { if (!this.left.length) { this.stage = 5; this.arm = null; this.say('end'); this.s.robbed = true; g.rank?.add(25, 'Hold-up'); this.shops.guard(this.s)?.crime('took'); return; } this.step = 1; this.w = 0; this.kind = this.left[0]; at.copy(this.base).addScaledVector(this.k, .1).setY(this.t.y + .06).addScaledVector(this.a, .04); p.arm(a, 'reach', 1.4, 9); }
    if (this.step === 1 && this.w > .45) { this.left.shift(); this.seen(); this.hold = new Notes(g, this.kind); g.physics.take(this.hold.body); g.sound.play('bills', this.base, .75, 1, 1.2); this.step = 2; this.w = 0; this.slot(this.i, at).y += .03; p.arm(a, 'reach', 1.2, 7); }
    if (this.step === 2 && this.w > .55) { this.lay(); this.step = 0; this.w = 0; if (this.i === 2 && this.left.length > 1) this.say('slow'); }
  }
  lay() { const h = this.hold; if (!h) return; this.slot(this.i++, V); h.lie(V.x, V.y, V.z, this.long + (Math.random() - .5) * .35); this.hold = null; this.list.push(h); this.game.sound.play('bundle', h.root.position, .7, 1, 1.3); }
  /** whatever is in the hand falls onto the counter */
  letDown() { if (this.hold) { this.lay(); this.step = 0; } }
  /** what they carry sits in the fingers */
  carry() { const h = this.hold; if (!h || h.gone) return; const p = this.p, w = p.fig.wp[9], q = p.fig.wq[9]; V.set(0, -.1, 0).applyQuaternion(q).add(w); h.place(h.flat(V.x, V.y - .01, V.z, this.long)); }
  /** nobody is watching the register: pull the drawer open yourself and take what is there */
  self(here) {
    if (!here || this.goal || !this.left.length || this.s.keeper.up) return; for (const s of ['right', 'left']) { const h = this.game.hands[s]; if (h.held || h.near || !h.input.on || !h.input.grip.hit) continue; if (h.palmOf().distanceTo(V.copy(this.base).setY(this.t.y + .07)) > .24) continue; h.input.buzz(.5, 45); this.open(); this.spill = .45; return; }
  }
  /** after it is open: real sheaves lie in the tray */
  late(dt) { if (!(this.spill > 0) || (this.spill -= dt) > 0) return; const L = this.left; this.left = []; this.seen(); L.forEach((n, i) => { const x = new Notes(this.game, n), q = ['5', '10', '20'].indexOf(n), k = L.slice(0, i).filter(m => m === n).length; V.set(-.1275 + q * .085, .034 + k * .009, -.09); this.g.localToWorld(V); x.place(x.flat(V.x, V.y - .004, V.z, this.long)); this.game.physics.take(x.body); this.list.push(x); }); this.s.robbed = true; this.shops.guard(this.s)?.crime('took'); }
  /** a new day: full drawer, calm keeper */
  fresh() { this.reset(); this.goal = 0; this.out = 0; this.v = 0; this.fill(); this.list = []; this.s.robbed = false; }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
