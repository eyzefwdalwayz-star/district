// The safe at home. Let go of something inside it and it stays there, today and the next time you play. Guns keep their magazine, their rounds and what is mounted on them.
import * as THREE from 'three';
import { Screen } from '../ui/touch.js';
import { Good } from './good.js';
import { Notes } from './money.js';
import { GOODS } from './goods.js';
import { Weapon } from '../weapons/weapon.js';
import { Melee, MELEE } from '../weapons/melee.js';
import { Attachment } from '../weapons/attachment.js';
import { Charge, Molotov } from '../weapons/throwables.js';
import { ATTACHMENTS, WEAPONS, fits } from '../weapons/defs.js';
import { ease } from '../core/spring.js';

const KEY = 'district.safe', V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), B = new THREE.Box3();
/** outside measures. x along the front, z out of it */
const WD = .92, HT = 1.62, DP = .55, IN = { x0: -.41, x1: .41, y0: .09, y1: 1.24, z0: -.22, z1: .215 }, MID = -.09;
/** where things go: long ones stand on the left, the rest on four shelves on the right */
const PLACES = [...[-.35, -.25, -.155].map(x => ({ long: true, x, y: IN.y0, z: -.02 })), ...[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => ({ x: -.02 + c * .122, y: .1 + r * .285, z: -.02, w: .118, h: .265 })))];
const rest = n => Math.max(0, Math.min(1e6, Math.floor(+n || 0)));
export class Locker {
  constructor(game, parent) {
    this.game = game; this.g = new THREE.Group(); parent.add(this.g); this.g.visible = false; this.cash = 0; this.open = false; this.a = 0; this.v = 0; this.saved = []; try { const d = JSON.parse(localStorage.getItem(KEY) ?? '{}'); this.cash = rest(d.cash); if (Array.isArray(d.items)) this.saved = d.items.filter(r => r && typeof r.k === 'string'); } catch { /* nothing kept, or no storage */ }
    game.locker = this; this.spots = PLACES.map((p, i) => ({ ...p, i, at: null, pose: new THREE.Matrix4(), item: null, rec: null })); this.shelf = new THREE.Group(); this.g.add(this.shelf); for (const s of this.spots) s.at = this.shelf; this.body();
  }
  body() {
    const std = o => new THREE.MeshStandardMaterial({ roughness: .5, ...o }), paint = std({ color: '#2f3d46', metalness: .25 }), dark = std({ color: '#1c2226', roughness: .8 }), steel = std({ color: '#c4c8ca', roughness: .3, metalness: .75 }), felt = std({ color: '#4a2430', roughness: .95 }), gold = std({ color: '#c9a44c', roughness: .35, metalness: .6 }), box = (p, x0, x1, y0, y1, z0, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); q.receiveShadow = true; p.add(q); return q; }, tube = (p, r, l, x, y, z, ax, m) => { const g = new THREE.CylinderGeometry(r, r, l, 18); if (ax === 'x') g.rotateZ(Math.PI / 2); if (ax === 'z') g.rotateX(Math.PI / 2); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); p.add(q); return q; };
    const g = this.g, w = WD / 2, f = DP / 2, D = f - .055; box(g, -w, w, .02, .08, -f, D, paint); box(g, -w, -w + .04, .08, HT, -f, D, paint); box(g, w - .04, w, .08, HT, -f, D, paint); box(g, -w + .04, w - .04, .08, HT, -f, -f + .04, paint); box(g, -w + .04, w - .04, 1.25, HT, -f + .04, D, paint); box(g, -w - .01, w + .01, HT, HT + .025, -f, f - .03, dark); for (const x of [-w + .08, w - .08]) for (const z of [-f + .08, f - .14]) tube(g, .035, .03, x, .012, z, 'y', dark);
    // inside: felt, a divider, shelves, a rail for barrels, a lamp
    const I = this.shelf; box(I, IN.x0 - .008, IN.x1 + .008, IN.y0, IN.y1, -f + .04, -f + .048, felt); box(I, IN.x0 - .01, IN.x0 - .002, IN.y0, IN.y1, -f + .048, D, felt); box(I, IN.x1 + .002, IN.x1 + .01, IN.y0, IN.y1, -f + .048, D, felt); box(I, IN.x0, IN.x1, .08, .09, -f + .048, D, felt); box(I, MID - .008, MID + .004, .09, 1.245, -f + .048, D - .02, felt); for (let r = 1; r < 4; r++) { const y = .1 + r * .285; box(I, MID + .004, IN.x1 + .002, y - .016, y - .002, -f + .048, D - .02, felt); box(I, MID + .004, IN.x1 + .002, y - .017, y - .001, D - .02, D - .014, gold); } box(I, IN.x0, MID - .008, .9, .925, -f + .048, -f + .08, gold); { const q = box(I, IN.x0 + .1, IN.x1 - .1, 1.238, 1.248, D - .07, D - .04, new THREE.MeshBasicMaterial({ color: '#fff0d0' })); q.receiveShadow = false; }
    // the door: hinged on the left
    const d = this.door = new THREE.Group(); d.position.set(-w + .02, 0, D); g.add(d); const L = WD - .04; box(d, 0, L, .085, 1.245, .004, .05, paint); box(d, .05, L - .05, .13, 1.2, .05, .055, dark); box(d, .058, L - .058, .138, 1.192, .055, .058, paint); for (const [a, b, c, e] of [[.08, L - .08, .16, .165], [.08, L - .08, 1.165, 1.17], [.08, .085, .16, 1.17], [L - .085, L - .08, .16, 1.17]]) box(d, a, b, c, e, .058, .06, gold); box(d, .05, L - .05, .13, 1.2, -.014, .004, felt); for (const y of [.3, .66, 1.02]) tube(d, .013, .05, L - .02, y, -.004, 'x', steel); for (const y of [.25, 1.08]) tube(d, .017, .12, -.006, y, .034, 'y', steel);
    const h = this.wheel = new THREE.Group(); h.position.set(L * .62, .68, .06); d.add(h); tube(h, .03, .05, 0, 0, .025, 'z', steel); for (let i = 0; i < 5; i++) { const a = i * 1.2566, q = tube(h, .0085, .13, Math.cos(a) * .065, Math.sin(a) * .065, .042, 'y', steel); q.rotation.z = a - Math.PI / 2; const k = new THREE.Mesh(new THREE.SphereGeometry(.0145, 14, 10), steel); k.position.set(Math.cos(a) * .132, Math.sin(a) * .132, .042); h.add(k); }
    // money shows as bundles on the top shelf of the wall behind the wheel
    this.pile = new THREE.Group(); this.shelf.add(this.pile); const s = this.scr = new Screen(this.game, .8, .27, 800, q => this.draw(q), { reach: 1.4 }); s.mesh.position.set(0, 1.44, D + .008); g.add(s.mesh); box(g, -.412, .412, 1.293, 1.587, D, D + .005, steel); this.show();
  }
  /** where it is now. on: can it be seen */
  stand(x, y, z, yaw, on) { const g = this.g; if (g.visible !== on) { g.visible = on; if (!on) this.shut(true); } if (g.position.x === x && g.position.y === y && g.position.z === z) return; this.shut(true); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrixWorld(true); }
  // ---------- what is in it
  /** what has to be remembered of a thing, or null if it can't go in here */
  record(it) {
    if (it.kind === 'weapon' && WEAPONS[it.id]) { const on = {}; for (const m in it.on) if (it.on[m]) on[m] = it.on[m].kind; return { k: 'weapon', id: it.id, n: it.mag ? it.mag.count : it.def.well ? -1 : it.tube ?? 0, r: it.wheelRounds ? it.wheelRounds.map(q => q === 'live' ? 1 : q ? 2 : 0) : undefined, c: it.chamber, m: it.mode, on }; }
    if (it.kind === 'melee' && MELEE[it.id]) return { k: 'melee', id: it.id }; if (it.kind === 'mag' && !it.weapon) return { k: 'mag', id: it.for, n: it.count }; if (it.attachment && !it.weapon) return { k: 'part', id: it.kind }; if (it.kind === 'cash') return { k: 'cash', id: it.id.slice(5), w: it.own ? it.worth : undefined };
    if (it instanceof Good && it.what_ !== 'sack' && !it.bites && GOODS[it.what_]) return { k: 'good', id: it.what_, of: it.of ?? undefined }; if (it.kind === 'throw' && !it.lit && it.pin !== false && it.lever !== false) return { k: 'throw', id: it.id }; return null;
  }
  /** the thing itself, from what was remembered */
  build(r) {
    const g = this.game; try {
      if (r.k === 'weapon' && WEAPONS[r.id]) { const w = new Weapon(g, r.id), n = rest(r.n); if (r.n === -1) { const q = w.mag; w.mag = null; if (q) { q.weapon = null; q.remove(); } } else if (w.mag) { w.mag.count = Math.min(w.mag.cap, n); w.mag.show(); } else if (w.def.action === 'pump') w.tube = Math.min(w.def.cap, n); if (Array.isArray(r.r) && w.wheelRounds) { r.r.slice(0, w.wheelRounds.length).forEach((q, i) => { w.wheelRounds[i] = q === 1 ? 'live' : q === 2 ? 'spent' : null; }); w.showWheel(); } w.chamber = r.c === 'live' || r.c === 'spent' ? r.c : null; w.mode = rest(r.m) % w.def.modes.length; for (const m in r.on ?? {}) if (ATTACHMENTS[r.on[m]] && fits(r.on[m], r.id, m)) { const a = new Attachment(g, r.on[m]); a.click = () => {}; a.attach(w, m); delete a.click; } return w; }
      if (r.k === 'melee' && MELEE[r.id]) return new Melee(g, r.id); if (r.k === 'mag' && WEAPONS[r.id]?.well) { const m = g.newMag(r.id); m.count = Math.min(m.cap, rest(r.n)); m.show(); return m; } if (r.k === 'part' && ATTACHMENTS[r.id]) return new Attachment(g, r.id); if (r.k === 'cash') return /^(5|10|20|strap|gold)$/.test(r.id) ? new Notes(g, r.id, Number.isFinite(r.w) && r.w > 0 ? Math.min(1e5, Math.round(r.w * 100) / 100) : undefined) : null; if (r.k === 'good' && GOODS[r.id] && (r.id !== 'loot' || g.heist?.open)) return new Good(g, r.id, r.of ? { of: r.of } : {}); if (r.k === 'throw') return r.id === 'molotov' ? new Molotov(g) : new Charge(g, r.id);
    } catch (e) { console.warn('safe:', r.id, e.message); } return null;
  }
  long(it) { return it.kind === 'weapon' ? !/pistol|revolver/.test(it.id) : it.kind === 'melee' && it.id !== 'knife'; }
  /** how it lies or stands in its place: the middle of its box over the middle of the place, its lowest point on the shelf */
  fit(it, s) {
    const long = s.long, up = it.kind === 'melee' ? 0 : Math.PI / 2; if (long) E.set(up, 0, 0, 'YXZ'); else if (it.kind === 'weapon') E.set(-Math.PI / 2, 0, 0); else if (it.kind === 'mag') E.set(0, 0, 0); else if (it.kind === 'melee') E.set(0, 0, 0); else if (it.kind === 'cash') E.set(-Math.PI / 2, 0, Math.PI / 2); else E.set(0, 0, 0); Q.setFromEuler(E);
    const root = it.root, p = root.parent; it.loosen(); root.position.set(0, 0, 0); root.quaternion.copy(Q); root.updateMatrixWorld(true); B.makeEmpty(); root.traverseVisible(o => { if (o.isMesh && o.geometry.attributes.position) { o.geometry.computeBoundingBox(); B.union(new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); B.getCenter(V); B.getSize(W); void p;
    const z = Math.min(IN.z1 - .03 - W.z / 2, Math.max(IN.z0 + .01 + W.z / 2, s.z)); let k = 1; if (!long && (W.x > s.w * 1.9 || W.y > s.h)) k = 1; s.pose.compose(S.set(s.x - V.x, s.y - B.min.y + .001, z - V.z), Q, new THREE.Vector3(k, k, k)); return W;
  }
  put(it, s, quiet) { s.rec = this.record(it); this.fit(it, s); it.vault = true; it.home = undefined; it.flying = false; it.keep = 1e9; it.park(s); if (!quiet) { this.game.sound.play(s.long ? 'drop-rifle' : 'holster', it.root.getWorldPosition(V), .55, 1, 1.2); this.save(); } }
  inside(p) { this.g.worldToLocal(V.copy(p)); return this.g.visible && this.a > 1 && V.x > IN.x0 - .06 && V.x < IN.x1 + .06 && V.y > IN.y0 - .08 && V.y < IN.y1 + .05 && V.z > IN.z0 - .1 && V.z < IN.z1 + .16; }
  /** a thing is let go of: does it stay in here? */
  keep(it) {
    if (!this.g.visible || this.a < 1 || it.vault || it.what_ === 'loot') return false; const c = it.at?.grip ? W.copy(it.at.grip).applyMatrix4(it.root.matrixWorld) : it.root.getWorldPosition(W); if (!this.inside(c) && !this.inside(it.root.getWorldPosition(W))) return false; const q = V.clone(), r = this.record(it); if (!r) return false; const long = this.long(it), free = this.spots.filter(s => !s.item && !!s.long === long).sort((a, b) => Math.hypot(a.x - q.x, a.y + .1 - q.y) - Math.hypot(b.x - q.x, b.y + .1 - q.y))[0]; if (!free) { this.game.hud.note(long ? 'No room for another long one' : 'The shelves are full'); return false; }
    this.put(it, free); return true;
  }
  /** what was kept from before comes back the first time the door opens */
  fill() { if (!this.saved) return; const L = this.saved; this.saved = null; for (const r of L) { const it = this.build(r); if (!it) continue; const s = this.spots[r.at] && !this.spots[r.at].item && !!this.spots[r.at].long === this.long(it) ? this.spots[r.at] : this.spots.find(q => !q.item && !!q.long === this.long(it)); if (s) this.put(it, s, true); else it.remove(); } this.scr.dirty = true; }
  count() { return this.saved ? this.saved.length : this.spots.filter(s => s.item).length; }
  save() { const items = this.saved ?? this.spots.filter(s => s.item && s.rec).map(s => ({ ...s.rec, at: s.i })); try { localStorage.setItem(KEY, JSON.stringify({ cash: this.cash, items })); } catch { /* a private window */ } this.scr.dirty = true; }
  reset() { this.fill(); for (const s of this.spots) { s.item?.remove(); s.item = null; s.rec = null; } this.cash = 0; this.show(); this.save(); }
  /** the bundles you see */
  show() { const n = Math.min(12, Math.ceil(this.cash / 100)); for (const c of [...this.pile.children]) this.pile.remove(c); if (!n) return; const m = this.note ??= (() => { const t = new Notes(this.game, 'strap'), q = new THREE.Mesh(t.parts.body.geometry, t.parts.body.material); t.remove(); return q; })(); for (let i = 0; i < n; i++) { const c = m.clone(); c.rotation.set(-Math.PI / 2, 0, (i * 37 % 5 - 2) * .05 + Math.PI / 2); c.position.set(-.36 + (i % 3) * .08, 1.0 + .0127 * Math.floor(i / 3) + .008, -.17); this.pile.add(c); } }
  move(n) { const g = this.game, w = g.wallet; n = n > 0 ? Math.min(n, Math.floor(w.cash)) : -Math.min(-n, this.cash); if (!n) { g.sound.play('nope', this.scr.mesh.getWorldPosition(V), .4); g.hud.note(this.cash ? 'You have no cash on you' : 'No money in the safe'); return; } this.cash += n; w.add(-n, true, n > 0 ? 'Into your safe' : 'Out of your safe'); g.sound.play('bills', this.scr.mesh.getWorldPosition(V), .8, 1, 1.2); this.show(); this.save(); }
  // ---------- the door
  turn() { const g = this.game; if (this.foreign) { g.sound.play('nope', this.scr.mesh.getWorldPosition(V), .5); g.hud.note(`This is ${this.foreign}’s safe`); return; } if (this.open) return this.shut(); this.fill(); this.open = true; for (const s of this.spots) if (s.item) g.items.add(s.item); this.shelf.visible = true; g.sound.play('safe-open', this.g.getWorldPosition(V), .9, 1, 1.6); this.scr.dirty = true; }
  shut(now) { if (this.open && !now) this.game.sound.play('door-shut', this.g.getWorldPosition(V), .5, .7, 1.4); this.open = false; if (now) { this.a = this.v = 0; this.close(); } this.scr.dirty = true; }
  /** behind the closed door nothing can be touched, and nothing is drawn */
  close() { this.door.rotation.y = 0; this.wheel.rotation.z = 0; this.shelf.visible = false; for (const s of this.spots) if (s.item) this.game.items.delete(s.item); this.save(); }
  update(dt, inn) {
    let left = 0; for (const s of this.spots) if (s.rec && !s.item) { s.rec = null; left = 1; } if (left) this.save(); for (const h of Object.values(this.game.hands)) if (h.held?.vault && !h.held.parked) { h.held.vault = false; h.held.keep = 400; }
    const was = this.a, want = this.open ? 1.95 : 0; if (was !== want) { this.v += ((want - was) * (this.open ? 10 : 26) - this.v * (this.open ? 4.4 : 9)) * dt; this.a = was + this.v * dt; if (Math.abs(want - this.a) < .004 && Math.abs(this.v) < .05 || !this.open && this.a <= 0) { this.a = want; this.v = 0; if (!want) { this.close(); this.game.sound.play('lock', this.g.getWorldPosition(V), .5, .8, 1.2); } } this.door.rotation.y = -this.a; this.wheel.rotation.z += ((this.open ? 2.5 : 0) - this.wheel.rotation.z) * ease(6, dt); }
    if (inn) this.scr.update();
  }
  draw(s) {
    if (this.foreign) { s.rect(0, 0, s.W, s.H, 0, '#12181b'); s.text('LOCKED', s.W / 2, s.H / 2 - 22, 74, '#e2705a', 'center', 800); s.text(`${this.foreign}’s safe`, s.W / 2, s.H / 2 + 52, 32, '#9fb0b6', 'center', 700); return; }
    const w = s.W, h = s.H, c = Math.floor(this.game.wallet.cash), key = (id, x, y, a, b, t, col, f, on = true) => { const hot = on && s.btn(id, x, y, a, b, f); s.rect(x, y, a, b, 12, hot ? '#f4f6f5' : on ? col : '#252c30'); s.text(t, x + a / 2, y + b / 2 + 2, 28, hot ? '#14181a' : on ? '#ffffff' : '#6a7478', 'center', 800); }; s.rect(0, 0, w, h, 0, '#12181b'); s.text('MY SAFE', 26, 42, 38, '#ead9a6', 'left', 800); s.text(`${this.count()} of ${this.spots.length} places used`, 26, 84, 25, '#9fb0b6', 'left', 600); key('door', 26, 116, 236, 130, this.open ? 'CLOSE' : 'OPEN', this.open ? '#7a3a34' : '#2f8a52', () => this.turn());
    s.rect(286, 18, 2, h - 36, 0, '#2c363b'); s.text(`$${this.cash.toLocaleString('en-US')}`, 312, 48, 50, '#8fe0a4', 'left', 800); s.text(`on you: $${c.toLocaleString('en-US')}`, w - 24, 48, 25, '#9fb0b6', 'right', 600); s.text('IN', 312, 124, 24, '#9fb0b6', 'left', 800); s.text('OUT', 312, 206, 24, '#9fb0b6', 'left', 800);
    [['$50', 50], ['$200', 200], ['ALL', 1e9]].forEach(([t, n], i) => { key('i' + i, 376 + i * 136, 90, 126, 68, t, '#3a4b54', () => this.move(n), c > 0); key('o' + i, 376 + i * 136, 172, 126, 68, t, '#3a4b54', () => this.move(-n), this.cash > 0); });
  }
}
