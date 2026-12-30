// The car wash at work: a hose with a trigger, dirt that comes off where the water lands, your own car for six dollars, or somebody else's for money.
import * as THREE from 'three';
import { Kit } from '../city/kit.js';
import { Item } from '../weapons/item.js';
import { Screen } from '../ui/touch.js';
import { Notes } from './money.js';
import { Car } from '../vehicle/car.js';
import { Dirt } from '../vehicle/dirt.js';
import { repaint } from './workshop.js';
import { clamp, ease } from '../core/spring.js';

const v = () => new THREE.Vector3(), [V, W, D, A, B, C] = Array.from({ length: 6 }, v), Q = new THREE.Quaternion(), Y = v().set(0, 1, 0), Z = v().set(0, 0, 1), ONE = v().set(1, 1, 1), MUZZLE = v().set(0, .062, -.72), TAIL = v().set(0, -.075, .004), KEY = 'district.dirt', PRICE = 6, TIME = 120, PAY = 35, REST = 70, LONG = 6.6, rnd = (a, b) => a + Math.random() * (b - a);
const THEIRS = [['#c9c1ab', 'SOLANO'], ['#7a2f28', 'MERIDIAN'], ['#2f4a66', 'SOLANO'], ['#3f5147', 'MERIDIAN'], ['#b98a1c', 'SOLANO']];
/** the hose's end: a handle with a lever, a long pipe, a brass nozzle */
function lance(M) {
  const k = new Kit(0, 1e4), t = (a, b, r, s, c, n = 14, caps = '') => k.tube('flat', a, b, r, s, c, n, caps), b = (...q) => k.box('flat', ...q, 'xXYyzZ', true); k.inside = 'suds'; t([0, -.066, .004], [0, .044, 0], .0165, .0155, '#22282b', 16, '01'); for (let i = 0; i < 6; i++) t([0, -.05 + i * .014, .003], [0, -.046 + i * .014, .003], .0172, .0172, '#2f373b', 16, '01'); b(-.019, .019, .042, .088, -.085, .045, '#1f5f8a'); b(-.0195, .0195, .058, .064, -.08, .04, '#f2c23a'); b(-.006, .006, -.02, .042, -.05, -.043, '#f2c23a'); b(-.014, .014, .088, .094, -.06, .02, '#2a3236');
  t([0, .065, -.085], [0, .065, -.13], .016, .011, '#2a3236'); t([0, .065, -.13], [0, .063, -.62], .0085, .0085, '#b9c1c4', 12); t([0, .065, -.2], [0, .064, -.34], .0135, .0135, '#22282b', 14, '01'); t([0, .063, -.62], [0, .062, -.7], .0125, .0125, '#c08a35', 12, '01'); t([0, .062, -.7], [0, .062, -.72], .0125, .008, '#a87428', 12, '1'); t([0, -.066, .004], [0, -.09, .005], .0135, .0135, '#c08a35', 12, '01'); return k.meshes(M, M.in);
}
class Lance extends Item {
  constructor(game, job, bay, mats) { const m = game.assets.models; if (!m.lance) { const g = m.lance = new THREE.Group(); lance(mats).forEach((q, j) => { q.name = j ? 'l' + j : 'body'; g.add(q); }); } super(game, 'lance', 'lance'); this.job = job; this.bay = bay; this.def = {}; this.keep = 1e9; this.handle('main', game.assets.grips['good-bar'].main, { reach: .16 }); this.loose(.9, { shapes: [{ size: [.035, .16, .05] }, { size: [.03, .03, .7], pos: [0, .063, -.36] }], friction: .8, bounce: .05 }); this.body.kind = 'steel'; }
  onGrab(h) { this.game.sound.play('grab', h.palm, .5, .8); this.job.took(this.bay); }
  drop(a, w) { const h = this.bay.home; V.setFromMatrixPosition(h); if (V.distanceTo(this.root.position) < .45) { this.job.hang(this.bay); this.game.sound.play('hit-steel', V, .25, 1.3); return; } super.drop(a, w); }
}
export class Suds {
  constructor(game, at, mats) {
    this.game = game; this.at = at; const lot = game.range.lot; this.g = new THREE.Group(); lot.group.add(this.g); this.state = 'work'; this.t = 0; this.n = 0; const clear = o => new THREE.MeshBasicMaterial({ color: '#dff3fb', transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), cone = new THREE.CylinderGeometry(1, .07, 1, 14, 6, true); cone.translate(0, .5, 0); cone.rotateX(-Math.PI / 2); { const p = cone.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) c.set([1, 1, 1, 1 + p.getZ(i) * .72], i * 4); cone.setAttribute('color', new THREE.BufferAttribute(c, 4)); }
    this.bays = at.bays.map((q, i) => { const b = { i, ...q, left: 0, on: false }, s = b.board = new Screen(game, .56, .52, 560, z => this.draw(z, b), { reach: 1.5 }); s.mesh.position.set(...q.screen.p); s.mesh.rotation.y = q.screen.yaw; this.g.add(s.mesh); s.mesh.updateMatrixWorld(true);
      b.home = new THREE.Matrix4().compose(v().set(...q.hook.p), new THREE.Quaternion().setFromAxisAngle(Y, q.hook.yaw).multiply(new THREE.Quaternion().setFromAxisAngle(Z, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, i ? Math.PI / 2 : -Math.PI / 2)), ONE); b.lance = new Lance(game, this, b, mats); this.hang(b);
      const n = 26, m = 7, G = new THREE.BufferGeometry(), I = []; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * m * 3), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * m * 3), 3)); for (let j = 0; j + 1 < n; j++) for (let e = 0; e < m; e++) { const p = j * m + e, r = j * m + (e + 1) % m; I.push(p, r, p + m, r, r + m, p + m); } G.setIndex(I); b.hose = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ color: '#23282b', roughness: .7, side: THREE.DoubleSide })); b.hose.frustumCulled = false; this.g.add(b.hose); b.to = v().set(9e9, 0, 0);
      b.jet = [new THREE.Mesh(cone, clear({ vertexColors: true, opacity: .55 })), new THREE.Mesh(cone, clear({ vertexColors: true, opacity: .8 }))]; for (const j of b.jet) { j.visible = false; j.frustumCulled = false; j.renderOrder = 5; game.scene.add(j); } return b; }); this.g.updateMatrixWorld(true);
    // the car somebody left here
    const [paint, name] = THEIRS[0], p = this.spot = { x: at.bays[1].at[0], z: at.bays[1].at[1], yaw: Math.PI }, c = this.car = new Car(game, lot, { paint, name, at: { ...p } }); c.guest = true; game.garage.list.push(c); this.dirty(c).fill(.95);
    // and how dirty your own are
    this.kept = {}; try { this.kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { /* a private window */ } this.tick = 0;
  }
  dirty(c) { if (!c.dirt) { const m = c.coat ?? repaint(c, '#' + this.game.workshop.hue(c).getHexString()); c.dirt = new Dirt(c, m); } return c.dirt; }
  /** cars that are yours, by a name that stays the same */
  yours() { const g = this.game, L = [['home', g.garage.home]]; g.fleet?.mine.forEach((c, i) => L.push([`${i}${c.model}`, c])); return L; }
  save() { for (const [k, c] of this.yours()) if (c.dirt) this.kept[k] = Math.round(c.dirt.level * 100) / 100; try { localStorage.setItem(KEY, JSON.stringify(this.kept)); } catch { /* same */ } }
  get pay() { return this.game.work.pay(PAY); }
  hang(b) { b.lance.lost = 0; b.lance.park({ at: this.g, pose: b.home, item: null }); }
  took(b) { const g = this.game; if (this.said > g.time) return; this.said = g.time + 45; g.hud.note(b.i ? this.state === 'work' ? `Hose the dirt off. Pays $${this.pay}` : 'Nothing to wash right now' : b.left > 0 ? 'Pull the trigger' : `Pay $${PRICE} at the box first`); }
  /** the car that stands in a bay */
  in(b) { return this.game.garage.list.find(c => c.move.x > b.x[0] && c.move.x < b.x[1] && c.move.z > b.z[0] && c.move.z < b.z[1]) ?? null; }
  buy(b) { const g = this.game, at = b.board.mesh.position; if (b.left > 0) return; if (!g.wallet.can(PRICE)) { b.short = g.time + 2.5; g.sound.play('nope', at, .5); b.board.dirty = true; return; } g.wallet.pay(PRICE, 'Sparkle Bay'); g.sound.play('coins', at, .7, 1, 1.4); b.left = TIME; b.board.dirty = true; g.hud.note('Two minutes of water'); }
  // ---------- a frame
  update(dt) {
    const g = this.game, H = g.body.head, d = Math.hypot(H.x - 42, H.z - 258), near = d < 40; if ((this.tick += dt) > 2) { this.grime(this.tick); this.tick = 0; } this.work(dt, d); this.g.visible = near; for (const b of this.bays) {
      const l = b.lance; l.root.visible = near; if (b.left > 0) { const n = Math.ceil(b.left); b.left = Math.max(0, b.left - dt); if (Math.ceil(b.left) !== n) b.board.dirty = true; if (!b.left && near) { g.sound.play('nope', b.board.mesh.position, .4, .8); g.hud.note('The water stopped'); } } if (!near) { this.stop(b); if (!l.parked && !l.held) this.hang(b); continue; }
      if (d < 14) { const c = b.i ? this.car : this.in(b), k = `${c ? c.label : ''}${c?.dirt ? Math.round(c.dirt.level * 50) : ''}${this.state}${g.time < (b.short ?? 0)}${g.work.seen}`; if (k !== b.key) { b.key = k; b.board.dirty = true; } b.car = c; if (c && !b.i && c !== b.met) { b.met = c; if (!c.dirt && (c === g.garage.home || !c.guest)) this.dirty(c).fill(rnd(.45, .7)); } b.board.update(); }
      /* the hose is only so long */ A.set(...b.reel); B.copy(TAIL).applyMatrix4(l.root.matrixWorld); if (l.held && A.distanceTo(B) > LONG) { for (const s of ['left', 'right']) if (l.holds[s]) g.hands[s].drop(true); this.hang(b); g.sound.play('cloth', H, .5); g.hud.note('That is all the hose there is'); B.copy(TAIL).applyMatrix4(l.root.matrixWorld); } if (l.held) l.lost = 0; else if (!l.parked && (l.lost = (l.lost ?? 0) + dt) > 25) this.hang(b); if (B.distanceTo(b.to) > .002) this.rope(b, A, B);
      this.spray(b, dt);
    }
  }
  /** driving makes a car dirty: ten minutes of it and it needs a wash */
  grime(t) { const g = this.game; let any = false; for (const [k, c] of this.yours()) { if (!c.dirt) { const n = this.kept[k] ?? rnd(.3, .55); this.dirty(c).fill(clamp(n)); any = true; } if (c.speed > 2.5) c.dirt.more(t / 600); } if (any || (this.saveT = (this.saveT ?? 0) + t) > 20) { this.saveT = 0; this.save(); } void g; }
  rope(b, a, e) {
    b.to.copy(e); const P = b.hose.geometry.attributes.position, N = b.hose.geometry.attributes.normal, n = 26, m = 7, l = a.distanceTo(e), sag = clamp((LONG - l) * .3, .12, 1.7), at = (t, o) => { o.lerpVectors(a, e, t); o.y = Math.max(.026, o.y - sag * 4 * t * (1 - t)); return o; }; for (let j = 0; j < n; j++) { const t = j / (n - 1); at(t, V); at(Math.min(1, t + .02), D).sub(at(Math.max(0, t - .02), C)).normalize(); W.set(0, 1, 0).cross(D); if (W.lengthSq() < 1e-4) W.set(1, 0, 0); W.normalize(); C.crossVectors(D, W); for (let i = 0; i < m; i++) { const g = i / m * 6.2832, c = Math.cos(g), s = Math.sin(g), x = W.x * c + C.x * s, y = W.y * c + C.y * s, z = W.z * c + C.z * s; P.setXYZ(j * m + i, V.x + x * .0125, V.y + y * .0125, V.z + z * .0125); N.setXYZ(j * m + i, x, y, z); } } P.needsUpdate = N.needsUpdate = true;
  }
  stop(b) { b.on = false; for (const j of b.jet) j.visible = false; b.hiss?.stop(); b.hiss = null; }
  spray(b, dt) {
    const g = this.game, l = b.lance, h = l.hand('main'), want = !!h && h.input.trigger.v > .3, wet = b.i ? true : b.left > 0; if (h?.input.trigger.hit && !wet) { g.sound.play('nope', b.board.mesh.position, .4); g.hud.note(`Pay $${PRICE} at the box first`); } if (!want || !wet) { if (b.on) this.stop(b); return; } b.on = true; l.root.updateMatrixWorld(true); A.copy(MUZZLE).applyMatrix4(l.root.matrixWorld); D.set(0, -.02, -1).transformDirection(l.root.matrixWorld);
    if ((b.look = (b.look ?? 0) - dt) <= 0) { b.look = .045; const car = g.garage.cast(A, D, 4.6), wall = g.physics.cast(A, D, 4.6); b.far = Math.min(car?.t ?? 9, wall?.t ?? 9, 4.6); b.hit = b.far < 4.55; const c = car && (!wall || car.t <= wall.t + .05) ? car.car ?? g.garage.list.find(q => q.over(V.copy(A).addScaledVector(D, car.t))) : null; W.copy(A).addScaledVector(D, b.far); if (c) { this.dirty(c); c.dirt.wash(W, .16, .2 + b.far * .06); } this.soak(A, D, b.far); }
    b.reach = (b.reach ?? .3) + (b.far - (b.reach ?? .3)) * ease(22, dt); b.jet.forEach((j, i) => { j.visible = true; j.position.copy(A); j.quaternion.setFromUnitVectors(V.set(0, 0, -1), D).multiply(Q.setFromAxisAngle(Z, g.time * (i ? 23 : -17))); const w = (.035 + b.reach * .055) * (i ? .5 : 1) * rnd(.92, 1.08); j.scale.set(w, w, b.reach); j.updateMatrixWorld(true); }); h.input.buzz(.1, 30);
    if ((b.drop = (b.drop ?? 0) - dt) <= 0) { b.drop = .028; W.copy(A).addScaledVector(D, b.reach - .05); if (b.hit) { V.copy(D).multiplyScalar(-rnd(.4, 1.3)).add({ x: rnd(-.8, .8), y: rnd(.1, 1.1), z: rnd(-.8, .8) }); g.fx.puff({ p: W, v: V, life: rnd(.25, .5), s0: .05, s1: rnd(.2, .42), c: [.86, .93, .97], solid: .22, glow: .5, kind: 0, drag: 3.5, g: 1.6 }); } }
    b.hiss ??= g.sound.loop('hose', 1.4); b.hiss?.set(b.hit ? .62 : .42, b.hit ? 1 : 1.12, W.copy(A).addScaledVector(D, .3));
  }
  /** somebody in the way gets wet, and has something to say about it */
  soak(a, d, far) { const g = this.game; if (this.wet > g.time) return; for (const p of g.people.on) { if (!p.up || p.net) continue; V.set(p.pos.x - a.x, 0, p.pos.z - a.z); const t = V.dot(d), o = Math.hypot(V.x - d.x * t, V.z - d.z * t); if (t < .2 || t > far + .2 || o > .32 || g.talk.busy(p)) continue; this.wet = g.time + 5; g.talk.say(p, ['Hey! That’s cold!', 'What is wrong with you?', 'Not me! The car!', 'I just had this dry cleaned!'][Math.random() * 4 | 0]); p.people.voice.say(p, 'gasp', .7); return; } }
  // ---------- the job
  work(dt, d) {
    const g = this.game, c = this.car, s = c.move, there = Math.hypot(s.x - this.spot.x, s.z - this.spot.z) < 2.2; if (this.state === 'work') { if (!there) { this.state = 'gone'; this.t = 0; if (c.yours) g.hud.note('Somebody wanted that back clean'); } else if (c.dirt.level < .055) this.done(); return; }
    this.t += dt; if (this.t > REST && d > 34 && !c.yours && !c.net && Math.hypot(s.x - g.body.head.x, s.z - g.body.head.z) > 26) { /* that one was fetched, and here is the next */ const [paint, name] = THEIRS[++this.n % THEIRS.length]; c.home(); c.label = name; repaint(c, paint); c.dirt.fill(.95); this.state = 'work'; this.t = 0; }
  }
  done() { const g = this.game, b = this.bays[1]; this.car.dirt.fill(0); this.state = 'clean'; this.t = 0; b.board.dirty = true; g.work.done('suds', 14); g.sound.play('job-done', g.body.head, .45); const m = new Notes(g, '20'), [x, y, z] = b.shelf; m.worth = this.pay; m.why = 'Sparkle Bay'; m.keep = 900; m.lie(x, y, z, Math.PI / 2 + .1); g.sound.play('bills', m.root.position, .7, 1, 1.4); g.hud.note(`Spotless. $${m.worth} is on the shelf`); }
  draw(q, b) {
    const { W: w, H: h } = q, g = this.game, F = 'Arial Black, Arial, sans-serif', c = b.car, l = c?.dirt?.level ?? 0, clean = Math.round((1 - clamp((l - .05) / .8)) * 100), bar = (y, col) => { q.rect(40, y, w - 80, 34, 17, '#22343f'); q.rect(40, y, Math.max(34, (w - 80) * clean / 100), 34, 17, col); q.text(`${clean}% clean`, w / 2, y + 18, 24, '#fff', 'center', 800); }; q.rect(0, 0, w, h, 0, '#10202a'); q.rect(0, 0, w, 86, 0, b.i ? '#c9971f' : '#1f5f8a'); q.text(b.i ? 'HAND WASH' : 'WASH YOUR OWN', w / 2, 46, 40, '#fff', 'center', 900, F, w - 40);
    if (b.i) { const k = this.state; q.text(k === 'work' ? 'A customer’s car' : k === 'clean' ? 'All clean' : 'The car is gone', w / 2, 128, 34, '#dcebf2', 'center', 700); q.rect(70, 160, w - 140, 104, 14, k === 'work' ? '#1f7a45' : '#23323a'); q.text(k === 'work' ? `$${this.pay} CASH` : 'LATER', w / 2, 214, 56, '#fff', 'center', 900, F, w - 170); if (k === 'work') bar(292, '#2f9ad0'); q.text(k === 'work' ? 'Take the hose down. Get it all.' : 'Another one comes in soon.', w / 2, 372, 28, '#a9c0cc', 'center', 600, undefined, w - 50); q.text(`Your job level: ${g.work.level}`, w / 2, h - 60, 30, '#f2c23a', 'center', 800); return; }
    q.text(c ? c.label ?? 'MOTORCYCLE' : 'Drive in between the lines', w / 2, 128, 34, '#dcebf2', 'center', 700, undefined, w - 50); if (c) bar(156, '#2f9ad0'); if (b.left > 0) { const n = Math.ceil(b.left); q.text(`${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`, w / 2, 292, 130, '#7fe0ff', 'center', 900, 'Courier New, monospace'); q.text('The water is on. Pull the trigger.', w / 2, 392, 28, '#a9c0cc', 'center', 600, undefined, w - 50); return; } const no = g.time < (b.short ?? 0), hot = q.btn('go', 50, 222, w - 100, 128, () => this.buy(b)); q.rect(50, 222, w - 100, 128, 18, no ? '#8a2a20' : hot ? '#3fc06a' : '#2a9a50'); q.text(no ? 'NOT ENOUGH' : `START  $${PRICE}`, w / 2, 288, 54, '#fff', 'center', 900, F, w - 130); q.text('Two minutes of water', w / 2, 392, 28, '#a9c0cc', 'center', 600);
  }
  reset() { for (const b of this.bays) { b.left = 0; this.stop(b); b.board.dirty = true; } }
}
