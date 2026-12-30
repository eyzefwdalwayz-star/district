// A kitchen that works: things lie where you put them, stack, brown, burn, melt and get turned over. Used at the diner (src/shop/grill.js) and at home (src/shop/stove.js).
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { geometry, material } from './goods.js';
import { SHAPES } from './shapes.js';
import { Food, FOOD, Shape, flat, foot, own, coarse, skin, weld, paint } from './food.js';
import { clamp, ease, smooth } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), P0 = new THREE.Vector3(), I = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const upOf = (o, out = W) => out.set(0, 1, 0).applyQuaternion(o.root.quaternion), yawOf = o => { V.set(0, 0, 1).applyQuaternion(o.root.quaternion); return Math.atan2(V.x, V.z); };
/** what can carry something else, and what may lie on it */
const CARRY = ['bottom', 'patty', 'cheese', 'bacon', 'fried'], TOP = ['patty', 'cheese', 'bacon', 'fried', 'lid'];

/** the turner, the pan, the basket, a plate: things to hold that food lies on */
class Tool extends Item {
  constructor(kit, id, home) {
    const g = kit.game, n = 'tool-' + id, A = g.assets; if (!A.models[n]) { const r = new THREE.Group(), m = new THREE.Mesh(geometry(id), material(false, id === 'pan' ? .5 : id === 'plate' ? .25 : .38)); m.name = 'body'; m.castShadow = m.receiveShadow = true; r.add(m); A.models[n] = r; }
    super(g, 'tool', n); this.id = id; this.kit = kit; this.def = {}; this.keep = 1e9; this.home = home; const s = SHAPES[id]; this.size = s.size; this.handle('main', A.grips['good-' + id].main, { reach: .13, bias: id === 'plate' ? .035 : .01 }); this.loose(s.mass, { shapes: s.solid, friction: .7, bounce: .12 }); this.body.kind = id === 'plate' ? 'wood' : 'steel'; this.v = new THREE.Vector3(); this.was = new THREE.Vector3(); kit.tools.add(this); if (home) this.rest(home);
  }
  /** at m, in the world, until somebody takes it */
  rest(m, spot = null) { this.park({ at: this.game.scene, pose: m.clone(), reach: .13, item: null }); this.spot = spot; this.lost = 0; }
  onGrab() { this.spot = null; this.fresh = true; this.lost = 0; this.oil = false; }
  letGo(hand) { if (Object.keys(this.holds).length === 1) { delete this.holds[hand.side]; if (this.kit.put(this)) return; this.holds[hand.side] = this.handles.main; } super.letGo(hand); }
  /** held level: a wrist may lean a good way before food slides, and turning it right over still turns it over. A plate always stays level */
  steady(h) {
    const r = this.root, H = this.holds[h.side], p = this.palmAt(H, h.side, P0); if (this.id === 'plate') { V.set(0, 0, 1).applyQuaternion(this.game.camera.getWorldQuaternion(Q)); r.quaternion.setFromAxisAngle(Y, Math.atan2(V.x, V.z)); }
    else { upOf(this, W); const t = Math.acos(clamp(W.y, -1, 1)), f = this.id === 'turner' ? Math.PI * smooth(1.08, 1.98, t) : t < 1.05 ? 0 : (t - 1.05) * Math.PI / (Math.PI - 1.05); V.crossVectors(W, Y); if (V.lengthSq() < 1e-6) return; r.quaternion.premultiply(Q.setFromAxisAngle(V.normalize(), t - f)); } r.updateMatrixWorld(true); r.position.add(p).sub(this.palmAt(H, h.side, V)); r.updateMatrixWorld(true);
  }
  update(dt) { const h = this.hand('main'); if (!h) return; this.follow(h); this.steady(h); const p = this.root.position; if (this.fresh) { this.fresh = false; this.was.copy(p); this.v.set(0, 0, 0); } this.v.lerp(V.subVectors(p, this.was).divideScalar(Math.max(dt, .002)), ease(28, dt)); this.was.copy(p); this.use?.(dt, h); }
  shift(y) { this.root.position.y += y; this.root.updateMatrixWorld(true); }
  knock() { return false; }
  remove() { this.kit.tools.delete(this); super.remove(); }
}
export class Turner extends Tool {
  constructor(kit, home) { super(kit, 'turner', home); this.load = null; this.surf = { item: this, blade: true }; }
  use(dt, h) {
    const k = this.kit, b = V.set(0, .002, -.045).applyMatrix4(this.root.matrixWorld).clone(), n = upOf(this).y, s = k.under(b, .09); if (s && b.y < s.top + .001) { this.shift(s.top + .001 - b.y); b.y = s.top + .001; }
    if (this.load && (this.load.gone || this.load.held)) this.load = null; if (this.off && ((this.offT -= dt) < 0 || this.off.gone)) this.off = null;
    const f = this.load; if (f) { if (n > .8) (this.at0 ??= new THREE.Vector3()).copy(b); this.tilt = n < .7 ? (this.tilt ?? 0) + dt : 0; if (n < -.2 || this.tilt > .5 || h.input.trigger.hit) { this.load = null; this.off = f; this.offT = .8; if (n < -.2 && this.at0 && this.at0.distanceTo(f.root.position) < .45) { /* back down where it was scooped up from the air, not where the wrist swung it */ f.root.position.set(this.at0.x, Math.max(this.at0.y - .05, f.root.position.y - .1), this.at0.z); f.root.updateMatrixWorld(true); } if (!k.land(f, true)) { k.lift(f); f.drop(this.v.clone().multiplyScalar(.6)); } h.input.buzz(.25, 25); } return; }
    if (n < .6) return; let best = null, d = .06; for (const q of k.foods) { if (!q.on || q.on.blade || q.held || q === this.off || q.on.fry) continue; const p = q.root.position, y = p.y - foot(q, upOf(q).y); if (Math.abs(b.y - y) > .03) continue; const e = Math.hypot(p.x - b.x, (p.z - b.z)); if (e < d) { d = e; best = q; } } if (!best) return;
    const up = upOf(best).y > 0 ? 1 : -1, yaw = yawOf(best) - yawOf(this); k.rest(best, this.surf, null, flat(best, 0, .0018, -.045, yaw, up)); this.load = best; this.tilt = 0; this.game.sound.play('turner', b, .55, 1, 1.1); h.input.buzz(.3, 30);
  }
}
export class Pan extends Tool {
  constructor(kit, home) { super(kit, 'pan', home); this.h = 0; this.surf = { item: this, r: .1, y: .0055, heat: () => this.h }; }
  use(dt, h) {
    const k = this.kit, n = upOf(this).y; if (n < .45) k.spill(this); this.top = Math.max((this.top ?? 0) - dt * 4, this.v.y); if (this.top > .9 && this.v.y < this.top - .55 && n > .75 && !(this.flew > 0)) { this.top = 0; this.flew = .7; let any = false; for (const f of k.foods) if (f.on === this.surf && !f.down) { f.toss = 0; any = true; } if (any) { h.input.buzz(.4, 40); this.game.sound.play('turner', this.root.position, .35, .8, 1); } } this.flew = Math.max(0, (this.flew ?? 0) - dt);
  }
  /** a pan stays hot for a while */
  warm(dt) { const on = this.spot?.on?.() ? 1 : 0; this.h += (on - this.h) * ease(on ? .55 : .16, dt); if (!on && this.h < .02) this.h = 0; }
}
export class Basket extends Tool {
  constructor(kit, home, well) { super(kit, 'basket', home); this.well = well; this.spot = well; this.oil = true; this.surf = { item: this, x: .035, z: .06, y: .003, fry: true, heat: () => this.oil ? 1 : 0 }; }
  use(dt, h) { const k = this.kit; if (upOf(this).y < .3) k.spill(this); const p = this.root.position, was = this.oil; let w = null; for (const q of k.wells) if (Math.hypot(p.x - q.x, p.z - q.z) < .1 && p.y < q.y + .12) w = q; if (w && p.y < w.y) this.shift(w.y - p.y); this.oil = !!w && p.y < w.y + .045; if (was !== this.oil) { this.game.sound.play(this.oil ? 'sear' : 'basket', p, .4, .85, 1); h.input.buzz(.2, 25); } }
}
export class Plate extends Tool { constructor(kit, home) { super(kit, 'plate', home); this.surf = { item: this, r: .082, y: -.0055, dish: true }; } use(dt, h) { if (h.input.trigger.hit && this.kit.dish(this).length) this.kit.spill(this); } }

export class Kitchen {
  constructor(game) { this.game = game; this.foods = new Set(); this.tools = new Set(); this.surfaces = []; this.wells = []; this.burners = []; this.bins = []; this.offers = {}; for (const s of ['left', 'right']) this.offers[s] = { pouch: true, shelf: true, side: s, reach: .1, p: new THREE.Vector3(), point: out => out.copy(this.offers[s].p), ok: () => true, take: h => this.pick(this.offers[s].b, h) }; this.smoke = 0; }
  // ---------- taking things out of trays
  offer(hand) { let b = null, d = .11; for (const q of this.bins) { if (q.ok && !q.ok()) continue; const e = Math.max(0, Math.abs(hand.palm.x - q.x) - q.w) + Math.max(0, Math.abs(hand.palm.z - q.z) - q.d), h = hand.palm.y - q.y, k = Math.hypot(e, h > 0 ? Math.max(0, h - .05) : h); if (k < d) { d = k; b = q; } } if (!b) return null; const o = this.offers[hand.side]; o.b = b; o.d = d; o.p.set(b.x, b.y, b.z); o.grips = this.game.assets.grips['good-' + (FOOD[b.id]?.grip ?? b.id)].main; return o; }
  pick(b, hand) { const g = this.game; if ([...this.foods].length > 34 || b.id === 'plate' && [...this.tools].filter(t => t.id === 'plate').length > 7) { g.hud.note('Use up what you have first'); return null; } const it = b.id === 'plate' ? new Plate(this) : this.make(b.id); it.place(M.makeTranslation(hand.palm.x, hand.palm.y, hand.palm.z)); if (b.id === 'plate') g.sound.play('plate', hand.palm, .3, 1.1, 1); this.took?.(b.id); return it; }
  make(id, o) { const f = new Food(this.game, id, this, o); this.foods.add(f); return f; }
  // ---------- lying down
  lift(f) { if (f.down) f.down.up = null; f.down = f.on = null; f.inn = false; f.toss = undefined; f.t = 1; }
  /** f lies on a surface, or on another piece of food. m: where, seen from what carries it */
  rest(f, on, down, m) { this.lift(f); f.on = on; f.down = down; if (down) down.up = f; f.rel.copy(m); f.p0.copy(f.root.position); f.q0.copy(f.root.quaternion); f.t = 0; f.inn = true; if (f.body.on) this.game.physics.take(f.body); }
  base(f) { return f.down ? f.down.root.matrixWorld : f.on?.item ? f.on.item.root.matrixWorld : I; }
  /** the hard surface below a point: { top, s } */
  under(p, up = .2) { let best = null; for (const s of this.surfaces) if (p.x > s.x0 - .02 && p.x < s.x1 + .02 && p.z > s.z0 - .02 && p.z < s.z1 + .02 && p.y > s.y - up && (!best || s.y > best.top)) best = { top: s.y, s }; for (const t of this.tools) { const s = t.surf; if (!s || s.blade || t.held && t !== this.over) continue; V.copy(p).applyMatrix4(N.copy(t.root.matrixWorld).invert()); if (this.inn(s, V, 0) && V.y > s.y - .04 && V.y < .3) { const y = W.set(V.x, s.y, V.z).applyMatrix4(t.root.matrixWorld).y; if (!best || y > best.top) best = { top: y, s }; } } return best; }
  inn(s, p, m) { return s.r ? Math.hypot(p.x, p.z) < s.r + m : Math.abs(p.x) < s.x + .03 + m && Math.abs(p.z) < s.z + .04 + m; }
  /** let go of near something to lie on? */
  land(f, soft) {
    const g = this.game, p = f.root.position, two = f.f.sides > 1 || f.id === 'fried' || f.id === 'cheese', up = two && upOf(f).y < 0 ? -1 : 1, yaw = yawOf(f), y = p.y - foot(f, up);
    // on top of something
    if (TOP.includes(f.id)) { let to = null, d = .062; for (const q of this.foods) { if (q === f || q.up || !q.on && !q.down || q.held || !CARRY.includes(q.id) || q.id === 'bacon' && f.id === 'patty') continue; let r = q; while (r.down) r = r.down; if (!r.on || r.on.blade || r === f || r.on.heat?.() > 0 && f.id !== 'cheese' && r.id !== 'bottom' || r.on.fry) continue; const c = q.root.position, e = Math.hypot(c.x - p.x, c.z - p.z), h = y - c.y; if (e < d && h > -.03 && h < .17) { d = e; to = q; } }
      if (to) { const u = upOf(to).y > 0 ? 1 : -1, top = to.f.h - foot(to, u) - (f.id === 'cheese' ? .0008 : 0), at = V.copy(p).sub(to.root.position), k = Math.min(1, .012 / Math.max(.001, Math.hypot(at.x, at.z))); M.copy(flat(f, to.root.position.x + at.x * k, to.root.position.y + top, to.root.position.z + at.z * k, f.id === 'bacon' ? yaw : yawOf(f), up)).premultiply(N.copy(to.root.matrixWorld).invert()); this.rest(f, null, to, M); if (f.id === 'lid') { let r = f; while (r.down) r = r.down; if (r.id === 'bottom') f.close = r; } g.sound.play('food-down', p, .3, 1.1, 1); return true; } }
    let s = null, best = -1e9, L = null; for (const q of this.surfaces) if (p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1 && y > q.y - .06 && y < q.y + .2 && q.y > best) { best = q.y; s = q; } for (const t of this.tools) { const q = t.surf; if (!q || q.blade || upOf(t).y < .8) continue; V.copy(p).applyMatrix4(N.copy(t.root.matrixWorld).invert()); if (!this.inn(q, V, .02) || V.y < q.y - .06 || V.y > q.y + .26) continue; const h = t.root.position.y + q.y; if (h > best - .02) { best = h; s = q; L = V.clone(); } } if (!s) return false;
    if (s.fry && f.id !== 'fries') { g.hud.note('Only fries go in there'); return false; }
    if (f.id === 'bun' && !(s.heat?.() > 0)) return this.split(f, s, L, yaw);
    /* not into what lies there already */ const c = s.item ? { x: L.x, z: L.z } : { x: p.x, z: p.z }; for (let i = 0; i < 4; i++) for (const q of this.foods) { if (q === f || q.on !== s || q.down) continue; const e = q.rel.elements, dx = c.x - e[12], dz = c.z - e[14], l = Math.hypot(dx, dz) || .001, need = (Math.min(f.f.r, .055) + Math.min(q.f.r, .055)) * (f.id === 'bacon' && q.id === 'bacon' ? .36 : f.id === 'bacon' || q.id === 'bacon' ? .72 : .95); if (l < need) { c.x += dx / l * (need - l); c.z += dz / l * (need - l); } }
    if (s.r) { const l = Math.hypot(c.x, c.z), m = Math.max(.004, s.r - Math.min(f.f.r, .056) * (s.dish ? .55 : .85)); if (l > m) { c.x *= m / l; c.z *= m / l; } } else if (s.item) { c.x = clamp(c.x, -s.x * .4, s.x * .4); c.z = clamp(c.z, -s.z, s.z); } else { c.x = clamp(c.x, s.x0 + .04, s.x1 - .04); c.z = clamp(c.z, s.z0 + .04, s.z1 - .04); }
    const yy = s.item ? yaw - yawOf(s.item) : yaw; this.rest(f, s, null, flat(f, c.x, s.y, c.z, yy, up)); const hot = s.heat?.() ?? 0; if (hot > .3 && f.f.sec) g.sound.play('sear', p, .6 * hot, 1, 1.1); else g.sound.play('food-down', p, .4, 1, 1); if (!soft) this.laid?.(f, s); return true;
  }
  split(f, s, L, yaw) { const g = this.game, p = f.root.position.clone(), b = this.make('bottom'), l = this.make('lid'); b.root.position.copy(p); l.root.position.copy(p).y += .02; for (const q of [b, l]) { q.root.updateMatrixWorld(true); g.physics.take(q.body); } f.remove(); this.land(b, true); l.root.position.set(p.x + Math.cos(yaw) * .118, p.y + .02, p.z - Math.sin(yaw) * .118); l.root.updateMatrixWorld(true); if (!this.land(l, true)) { l.root.position.copy(p); l.root.updateMatrixWorld(true); l.drop(); } void s; void L; return true; }
  /** the lid is on: from now on it is one burger */
  close(f) {
    const r = f.close, L = []; f.close = null; if (r.gone || f.gone) return; for (let q = r; q; q = q.up) L.push(q); if (L.at(-1) !== f) return; const mid = L.filter(q => q !== r && q !== f); if (!mid.some(q => q.id === 'patty')) return; let h = 0; const inv = new THREE.Matrix4().copy(r.root.matrixWorld).invert(), parts = L.map(q => { q.mesh.updateMatrix(); h += q.f.h; return [q.mesh.geometry, new THREE.Matrix4().multiplyMatrices(inv, q.root.matrixWorld).multiply(q.mesh.matrix)]; }); h -= .004 * L.length; const k = h / 2, down = new THREE.Matrix4().makeTranslation(0, foot(r, 1) - k, 0); for (const q of parts) q[1].premultiply(down);
    const g = weld(parts), b = new Food(this.game, 'burger', this, { g }); this.foods.add(b); b.has = mid.map(q => q.id); const hot = mid.filter(q => q.f.sec); b.qq = hot.reduce((a, q) => a + q.q, 0) / (hot.length || 1); b.rare = mid.some(q => q.raw); b.f0 = k; b.f = { ...FOOD.burger, h }; b.size[1] = h; const on = r.on, m = r.rel.clone(), up = new THREE.Matrix4().makeTranslation(0, k - foot(r, 1), 0); b.place(M.copy(r.root.matrixWorld).multiply(up)); this.rest(b, on, null, m.multiply(up)); b.t = 1; for (const q of [...L].reverse()) { q.up = null; q.remove(); } this.game.sound.play('food-down', b.root.position, .35, .9, 1);
  }
  crack(e, h) {
    const g = this.game, p = e.root.position; const s = this.under(p, .02); if (!s || !(s.s.heat && s.top > p.y - .45)) { g.hud.note('Hold the egg over the heat'); return; } if (s.s.heat() < .2 && !s.s.item) return; const f = this.make('fried'); f.root.position.set(p.x, s.top + .03, p.z); f.root.updateMatrixWorld(true); g.physics.take(f.body); g.sound.play('egg-crack', p, .7, 1, 1); h.input.buzz(.4, 45); if (!this.land(f, true)) { f.remove(); return; } f.grow = 0; e.remove();
  }
  /** everything slides out */
  spill(t) { for (const f of [...this.foods]) if (f.on === t.surf && !f.down && !(f.toss >= 0)) { const r = t.surf.r; t.surf.r = -1; const x = t.surf.x; t.surf.x = -9; upOf(f); /* a plate close by catches it */ for (const o of this.tools) if (o.id === 'plate' && !o.held && Math.hypot(o.root.position.x - f.root.position.x, o.root.position.z - f.root.position.z) < .17 && o.root.position.y < f.root.position.y + .05) { f.root.position.x = o.root.position.x; f.root.position.z = o.root.position.z; break; } const ok = this.under(f.root.position, .02); if (ok && f.root.position.y - ok.top < .35) { f.root.position.y = ok.top + .05; f.root.quaternion.setFromAxisAngle(Y, yawOf(f)); f.root.updateMatrixWorld(true); } const l = ok && this.land(f, true); t.surf.r = r; t.surf.x = x; if (!l) { this.lift(f); f.drop(t.v.clone().multiplyScalar(.5)); } } }
  /** a tool let go of: on its burner, in its well, on the table */
  put(t) {
    const p = t.root.position, g = this.game; if (t.id === 'basket') { let w = null, d = .22; for (const q of this.wells) { if ([...this.tools].some(o => o !== t && o.spot === q)) continue; const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d && Math.abs(p.y - q.y) < .3) { d = e; w = q; } } if (!w) return false; t.rest(this.at(w.x, w.y, w.z, w.yaw), w); t.oil = true; g.sound.play('basket', p, .5, 1, 1.1); return true; }
    if (t.id === 'pan') { let b = null, d = .16; for (const q of this.burners) { if ([...this.tools].some(o => o !== t && o.spot === q)) continue; const e = Math.hypot(p.x - q.x, p.z - q.z); if (e < d && Math.abs(p.y - q.y) < .16) { d = e; b = q; } } if (b) { t.rest(this.at(b.x, b.y, b.z, b.yaw), b); g.sound.play('pan-down', p, .55, 1, 1.2); return true; } }
    if (upOf(t).y < .3) return false; const L = t.id === 'plate' ? 0 : t.id === 'pan' ? 0 : -.045; V.set(0, 0, L).applyMatrix4(t.root.matrixWorld); let s = null; for (const q of this.surfaces) if (V.x > q.x0 && V.x < q.x1 && V.z > q.z0 && V.z < q.z1 && V.y > q.y - .08 && V.y < q.y + .16 && (!s || q.y > s.y)) s = q; if (!s) return false; const low = t.id === 'plate' ? .012 : .0004, yaw = yawOf(t); if (t.id === 'plate') { p.x = clamp(p.x, s.x0 + .06, s.x1 - .06); p.z = clamp(p.z, s.z0 + .06, s.z1 - .06); } t.rest(this.at(p.x, s.y + low, p.z, yaw)); g.sound.play(t.id === 'plate' ? 'plate' : t.id === 'pan' ? 'pan-down' : 'turner', p, .45, 1, 1.1); if (t.id === 'plate') this.served?.(t, s); return true;
  }
  at(x, y, z, yaw) { return new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromAxisAngle(Y, yaw), ONE); }
  // ---------- every frame
  step(dt) {
    const g = this.game; for (const t of this.tools) { t.warm?.(dt); if (t.held || t.parked) t.lost = 0; else if ((t.lost += dt) > 7) { if (t.home) { this.empty(t); t.rest(t.home, t.id === 'basket' ? t.well : t.first ?? null); if (t.id === 'basket') t.oil = true; } else { this.empty(t); t.remove(); } } }
    let n = 0, wet = 0, fry = 0; const at = this.mid ??= new THREE.Vector3(); for (const f of [...this.foods]) if (!f.down) this.follow(f, dt); this.smoke -= dt; const puff = this.smoke < 0; if (puff) this.smoke = .13; const hot = [];
    for (const f of this.foods) { if (f.gone || !f.on || f.held || f.toss >= 0) { if (f.id === 'cheese' && f.down && f.down.id === 'patty') this.soften(f, dt); continue; } const h = f.on.heat?.() ?? 0; if (h < .05 || !f.f.sec) continue; const was = f.sideDown; f.heat(dt * h); void was; hot.push(f); const l = Math.max(.25, 1 - Math.max(f.a, f.b) * .3) * h; if (f.on.fry) fry += l; else wet += l; if (!n++) at.copy(f.root.position); else at.lerp(f.root.position, .5); }
    if (puff && hot.length) { const f = hot[Math.random() * hot.length | 0], l = Math.max(f.a, f.b), burnt = smooth(1.35, 1.8, l), p = V.copy(f.root.position).add(W.set((Math.random() - .5) * .07, .012, (Math.random() - .5) * .07)).clone(); g.fx.smoke(p, W.set((Math.random() - .5) * .06, .24 + Math.random() * .16, (Math.random() - .5) * .06).clone(), .8 + Math.random() * .6, .012, .06 + burnt * .1, .035 + burnt * .2, burnt > .3 ? { c: [.3, .29, .28] } : {}); }
    this.voice('sizzle', wet, at, .3); this.voice('fryer', fry, at, .34);
  }
  voice(name, k, at, g) { const L = this.loops ??= {}; if (k > .02) { L[name] ??= this.game.sound.loop(name, .9); L[name]?.set(g * Math.min(1, .45 + k * .3), 1, at); } else if (L[name]) { L[name].stop(); L[name] = null; } }
  hush() { for (const n of ['sizzle', 'fryer']) this.voice(n, 0); }
  soften(f, dt) { let r = f; while (r.down) r = r.down; const h = r.on?.heat?.() ?? 0; if (h > .1 && f.melt < 1 && (f.melt += dt / 5 * h) >= 1) { f.mesh.geometry.dispose(); f.mesh.geometry = own('melt'); } }
  follow(f, dt) {
    if (f.gone) return; if (f.on || f.down) { const m = M.multiplyMatrices(this.base(f), f.rel); if (f.t < 1) { f.t = Math.min(1, f.t + dt / .12); m.decompose(V, Q, S); const k = f.t * f.t * (3 - 2 * f.t); V.lerpVectors(f.p0, V, k); Q.slerpQuaternions(f.q0, Q.clone(), k); m.compose(V, Q, ONE); if (f.t >= 1 && f.close) f.ready = true; }
      if (f.toss >= 0) { f.toss += dt / .56; const t = Math.min(1, f.toss); m.decompose(V, Q, S); V.y += 1.15 * t * (1 - t); Q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, Math.PI * smooth(.05, .95, t))); m.compose(V, Q, ONE); if (t >= 1) { f.toss = undefined; const e = f.rel.elements, up = e[5] > 0 ? -1 : 1, yaw = Math.atan2(e[8], e[10]); f.rel.copy(flat(f, e[12], f.on.y, e[14], yaw, f.f.sides > 1 || f.id === 'fried' ? up : 1)); f.p0.copy(V); f.q0.copy(Q); if (f.on.heat?.() > .3) this.game.sound.play('sear', V, .55, 1.05, 1.1); else this.game.sound.play('food-down', V, .4); } }
      f.place(m); } if (f.grow < 1) { f.grow = Math.min(1, f.grow + dt / .45); const k = .35 + .65 * (1 - (1 - f.grow) ** 2); f.mesh.scale.set(k, .6 + .4 * f.grow, k); f.mesh.updateMatrix(); } if (f.up) { if (f.up.held || f.up.gone) f.up = null; else this.follow(f.up, dt); } if (f.ready) { f.ready = false; this.close(f); }
  }
  /** what lies on a plate, whole things only */
  dish(t) { return [...this.foods].filter(f => f.on === t.surf && !f.down); }
  empty(t) { for (const f of this.dish(t)) { let q = f; const L = []; while (q) { L.push(q); q = q.up; } for (const o of L.reverse()) o.remove(); } }
  clear() { for (const f of [...this.foods]) if (!f.held) { f.up = null; f.remove(); } for (const t of [...this.tools]) if (!t.held) { if (t.home) { t.rest(t.home, t.first ?? t.well ?? null); } else t.remove(); } this.hush(); }
}
/** trays of raw food, as one piece: list of { id, x, y, z, w, d } with y the bottom of the tray */
export function trays(list) {
  const L = [], box = new Shape(), add = (id, x, y, z, yaw = 0, over) => L.push([coarse(id), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(over ?? 0, yaw, 0)), ONE)]); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const { id, x, y, z, w, d } of list) { const H = id === 'egg' ? .022 : id === 'bun' ? .02 : .035, t = .003, tag = id === 'egg' ? 'pulp' : 'steel', in_ = id === 'egg' ? 'pulp' : 'well'; box.box(x - w, x + w, y, y + .003, z - d, z + d, in_); for (const q of [-1, 1]) { box.box(x + q * w - t, x + q * w + t, y, y + H, z - d, z + d, tag); box.box(x - w, x + w, y, y + H, z + q * d - t, z + q * d + t, tag); }
    if (id === 'patty') for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) add('patty', x + (i - .5) * Math.min(.108, w), y + .012 + k * .0175, z + (R() - .5) * .012, R() * 6); if (id === 'cheese') for (let k = 0; k < 9; k++) add('cheese', x + (R() - .5) * .006, y + .003 + k * .0035, z + (R() - .5) * .006, (R() - .5) * .16); if (id === 'bacon') for (let k = 0; k < 6; k++) add('bacon', x + (k % 3 - 1) * .032, y + .006 + (k / 3 | 0) * .009, z, (R() - .5) * .1 + (d < .085 ? 1.57 : 0)); if (id === 'egg') for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (i + k < 4) add('egg', x + (i - 1) * .052, y + .034, z + (k - 1) * .05, R() * 6, (R() - .5) * .2); if (id === 'bun') for (let i = 0; i < 2; i++) add('bun', x + (i - .5) * .112, y + .027, z + (R() - .5) * .01, R() * 6); if (id === 'fries') for (let k = 0; k < 3; k++) add('fries', x + (k - 1) * .035, y + .004 + (k % 2) * .014, z + (R() - .5) * .02, R() * 6); }
  L.push([box.geometry(), new THREE.Matrix4()]); const g = weld(L); paint(g, 0, 0); const m = new THREE.Mesh(g, skin()); m.castShadow = m.receiveShadow = true; m.name = 'trays'; return m;
}
/** a stack of plates to take from */
export function stack(n, x, y, z) { const m = new THREE.InstancedMesh(geometry('plate'), material(false, .25), n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(x, y + .012 + i * .0085, z)); m.receiveShadow = true; m.frustumCulled = false; return m; }
