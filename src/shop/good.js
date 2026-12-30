// Something you bought, or have not bought yet, in your hand: eat it, drink it, put it away, put it back.
import * as THREE from 'three';
import { Item } from '../weapons/item.js';
import { GOODS, SHEET, geometry, material, SIZE } from './goods.js';
import { bundle, money } from './money.js';
import { SHAPES } from './shapes.js';
import { clamp } from '../core/spring.js';

let dye, gleam;
/** bills a dye pack went off in */
const dyed = () => dye ??= (() => { const m = money().clone(); m.color.set('#c98a8e'); return m; })(), shiny = () => gleam ??= (() => { const m = material().clone(); m.metalness = .72; m.roughness = .3; m.envMapIntensity = 1.25; return m; })();
const V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4();
/** make the model of one thing known to the game, once */
export function known(game, id) { const n = 'good-' + id, A = game.assets; if (!A.models[n]) { const g = new THREE.Group(), q = GOODS[id], m = q.cash ? new THREE.Mesh(bundle('strap'), dyed()) : new THREE.Mesh(geometry(id), q.shine ? shiny() : material(false, q.w && .93)); m.name = 'body'; m.castShadow = m.receiveShadow = true; g.add(m); A.models[n] = g; } return n; }
export class Good extends Item {
  constructor(game, id, o = {}) {
    super(game, 'good', known(game, id)); const q = this.good = GOODS[id], f = SHAPES[q.form]; this.id = 'good-' + id; this.what_ = id; this.def = {}; this.bites = 0; this.of = o.of ?? null; /* the shop it still belongs to */ this.handle('main', game.assets.grips['good-' + q.form].main, { reach: .1 }); this.loose(f.mass, { shapes: f.solid, friction: .75, bounce: .12 }); this.body.kind = /can|pop|tin/.test(q.form) ? 'can' : 'soft'; this.size = SIZE(id); this.keep = 240; this.need = q.kind === 'health' ? 1 : q.kind === 'meal' ? 4 : 3;
  }
  get price() { return this.good.price; }
  /** the end you eat from */
  mouth(out) { return this.root.localToWorld(out.set(0, this.size[1] * (this.good.form === 'dog' || this.good.form === 'pie' ? 0 : .3), this.good.form === 'dog' ? this.size[2] * .4 : 0)); }
  letGo(hand) { const g = this.game; if (Object.keys(this.holds).length === 1 && g.shops.putBack(this, hand)) return; super.letGo(hand); }
  update(dt) {
    if (this.dock && this.held) { this.place(this.dock); return; } super.update(); if (this.idle > 0 && !this.held) return; const h = this.hand('main'), g = this.game; if (!h) return; this.wait = Math.max(0, (this.wait ?? 0) - dt);
    if (h.input.a.hit && this.what_ !== 'sack') { g.shops.stow(this, h); return; } if (this.good.w) { if (h.input.trigger.hit) g.outfit.put(this, h); return; } if (this.good.kind === 'health') { if (h.input.trigger.hit) this.use(h); return; } if (!this.good.heal && !this.good.air && !this.good.boost) return;
    const e = g.headM.elements; V.copy(g.body.head).add(W.set(-e[8] * .09 - e[4] * .075, -e[9] * .09 - e[5] * .075, -e[10] * .09 - e[6] * .075)); const at = this.mouth(new THREE.Vector3()), d = at.distanceTo(V); if (d < .15 && !this.wait) this.bite(h, V);
  }
  bite(h, at) {
    const g = this.game, q = this.good, drink = q.kind === 'drink' || q.drink; if (!this.bites) { if (this.of) g.shops.eaten(this); if (q.form === 'pop') { g.sound.play('tab', at, .7, 1, 1); this.wait = .45; this.bites = .01; return; } if (/bag|bar|box|pack/.test(q.form)) { g.sound.play('paper', at, .7, 1.1, 1); this.wait = .4; this.bites = .01; return; } }
    this.bites = Math.floor(this.bites) + 1; this.wait = drink ? .62 : .8; g.sound.play(drink ? 'gulp' : 'eat', at, .75, 1, 1); h.input.buzz(.3, 30); if (SHAPES[q.form].food || /fruit|banana/.test(q.form)) { if (!drink) this.dent(at); } if (this.bites >= this.need) this.finish(h);
  }
  /** a mouthful is gone: the skin is pushed in to the inside of a ball, and shows what is inside */
  dent(at) {
    const m = this.parts.body; if (!this.own) { m.geometry = m.geometry.clone(); this.own = true; } const G = m.geometry, P = G.attributes.position, U = G.attributes.uv, u0 = U.getX(0), n = 8, cu = Math.floor(u0 * n) / n, cv = Math.floor(U.getY(0) * SHEET[1]) / SHEET[1], r = clamp(Math.max(...this.size) * .3, .018, .03), q = m.worldToLocal(at.clone()), c = new THREE.Vector3(), d = new THREE.Vector3(); let best = 1e9; for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i); const l = d.distanceTo(q); if (l < best) { best = l; c.copy(d); } } const inw = c.clone().negate().setY(0); if (this.good.form === 'dog') inw.x = 0; if (this.good.form === 'pie') inw.set(0, 0, -1); if (inw.length() < 1e-3) inw.set(0, -1, 0); inw.normalize(); const cc = c.clone().addScaledVector(inw, r * .15);
    for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).sub(cc); const l2 = d.lengthSq(); if (l2 > r * r) continue; const b = d.dot(inw), t = -b + Math.sqrt(Math.max(0, b * b - l2 + r * r)); P.setXYZ(i, P.getX(i) + inw.x * t, P.getY(i) + inw.y * t, P.getZ(i) + inw.z * t); U.setXY(i, cu + .875 / n, cv + .047 / SHEET[1]); } P.needsUpdate = U.needsUpdate = true; G.computeVertexNormals();
  }
  use(h) { if (this.of) this.game.shops.eaten(this); this.game.sound.play('paper', h.palm, .8, .9, 1); this.finish(h); }
  finish(h) { const g = this.game, q = this.good; g.health.hp = Math.min(100, g.health.hp + (q.heal ?? 0)); if (q.air) g.stamina.v = clamp(g.stamina.v + q.air); if (q.boost) g.stamina.boost = Math.min(240, g.stamina.boost + q.boost); h?.input.buzz(.5, 60); this.remove(); }
  knock() { return false; }
  remove() { if (this.own) this.parts.body.geometry.dispose(); super.remove(); }
}
/** the bag they put your shopping in */
export class Sack extends Good { constructor(game, list) { super(game, 'sack'); this.list = list; } letGo(hand) { Item.prototype.letGo.call(this, hand); } update(dt) { Item.prototype.update.call(this); void dt; const h = this.hand('main'); if (h && (h.input.a.hit || h.input.trigger.hit)) this.game.shops.unpack(this, h); } }
export const place = (it, x, y, z, yaw = 0) => { it.place(M.makeRotationY(yaw).setPosition(x, y + it.size[1] / 2, z)); it.game.physics.put(it.body); };
