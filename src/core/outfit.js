// What you are wearing: a shirt, trousers, shoes. They come from the clothing store (src/shop/clothes.js), show on your own body, and what you take off goes into your bag.
import { GOODS, SHEET, cell, picture } from '../shop/goods.js';
import { dress } from '../xr/clothes-shader.js';

const KEY = 'district.wear', FIRST = { top: 'teeblack', legs: 'jeans', feet: 'lowwhite' };
export class Outfit {
  constructor(game) { this.game = game; this.on = { ...FIRST }; try { const o = JSON.parse(localStorage.getItem(KEY) ?? '{}'); for (const k in FIRST) if (GOODS[o[k]]?.w?.slot === k) this.on[k] = o[k]; } catch { /* a private window has no storage */ } this.seen = 0; this.show(); }
  get list() { return Object.values(this.on); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.on)); } catch { /* same */ } }
  show() { this.seen++; Outfit.on(this.game.avatar.mesh.material, this.list); }
  /** put these on a body: every id brings its colours */
  static on(mat, ids) { dress(mat, ids.map(id => GOODS[id].w), picture(), id => id && cell(id), ids, SHEET); }
  /** change into something; what you had on goes into the bag. Says if it worked */
  wear(id) { const q = GOODS[id], s = q.w.slot, old = this.on[s], bag = this.game.shops.bag; if (!bag.add(old)) { this.game.hud.note('Your bag is full'); return false; } this.on[s] = id; this.save(); this.show(); return true; }
  /** the thing in your hand */
  put(it, hand) {
    const g = this.game, at = hand.palm.clone(); if (it.of) { g.hud.note('Pay for it first'); g.sound.play('nope', at, .3); return; } if (!this.wear(it.what_)) { g.sound.play('nope', at, .35); return; }
    hand.held = null; hand.h = null; hand.start(); delete it.holds[hand.side]; it.remove(); this.felt(at, it.good); hand.input.buzz(.3, 40);
  }
  felt(at, q) { const g = this.game; g.sound.play('cloth', at, .8, q.w.slot === 'feet' ? .85 : 1, 1); g.hud.note(`You’re wearing: ${q.name}`); }
  reset() { this.on = { ...FIRST }; this.save(); this.show(); }
}
