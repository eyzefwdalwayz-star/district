// The guns that are for sale and the ones that are yours. What hangs in the store belongs to the store: it is empty, it can be handled, and it is paid for on the screen on the counter.
// What you own stays with you: on your hips, on your back, in your hands. It is written down, so it is there again the next time you play.
import * as THREE from 'three';
import { PRICE } from './prices.js';
import { ATTACHMENTS } from '../weapons/defs.js';

const KEY = 'district.arms', SHOP = 'arms', V = new THREE.Vector3(), ARM = new Set(['weapon', 'melee', 'throw']), WORD = { lighter: 'Lighter' }, BACK = 20;
export class Armory {
  constructor(game) { this.game = game; this.on = !game.range.hall; this.gone = new Map(); this.t = 0; this.said = ''; }
  /** this one hangs in the store: nobody has paid for it, and there is nothing in it */
  shelf(it, id = it.id ?? it.kind) { if (!this.on || !PRICE[id]) return it; it.of = SHOP; it.price = PRICE[id]; if (it.kind === 'weapon') this.empty(it); return it; }
  empty(w) { w.chamber = null; if (w.mag) { w.mag.count = 0; w.mag.show(); } if (w.def.action === 'pump') { w.tube = 0; w.showSaddle?.(0); } if (w.wheelRounds) { w.wheelRounds.fill(null); w.showWheel(); } }
  name(it) { return it.def?.name ?? WORD[it.kind] ?? ATTACHMENTS[it.kind]?.name ?? it.id; }
  /** yours from now on */
  own(it) { const w = it.of === SHOP; it.of = null; it.yours = true; it.home = undefined; it.keep = undefined; if (w && it.kind === 'weapon' && !it.stolen) it.reload(); return it; }
  /** everything of the store's that is not in its place */
  unpaid() { const L = []; for (const i of this.game.items) if (i.of === SHOP && !i.gone && !i.parked?.wall && !i.weapon?.parked?.wall) L.push(i); return L; }
  // ---------- what you own
  mine(i) { return i.yours && !i.of && !i.gone && !i.vault && !i.taken && !i.weapon; }
  /** back to a free place on your body. false if there is none */
  fetch(it) { const b = this.game.body, s = b.spots.find(q => !q.item && q.kind === it.def?.holster); if (!s) return false; it.loosen?.(); b.hang(it, s); it.idle = 0; return true; }
  list() {
    const g = this.game, L = [], at = g.body.spots; for (const i of g.items) { if (!this.mine(i) || !(ARM.has(i.kind) || i.attachment)) continue; if (!i.held && !i.parked && g.nest?.kept?.has(i)) continue; const r = g.locker?.record(i); if (r) L.push({ ...r, s: at.indexOf(i.parked), x: i.stolen ? 1 : undefined }); } return L;
  }
  save() { const s = JSON.stringify(this.list()); if (s === this.said) return; this.said = s; try { localStorage.setItem(KEY, s); } catch { /* a private window */ } }
  /** what you had on you the last time. The very first time: one pistol, on your right hip */
  wake() {
    if (!this.on) return; let L = null; try { L = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing kept */ } if (!Array.isArray(L)) L = [{ k: 'weapon', id: 'pistol', n: 15, c: 'live', m: 0, s: 0 }]; this.give(L);
  }
  give(L) {
    const g = this.game, b = g.body, late = []; for (const r of L.slice(0, 24)) { if (!r || typeof r.k !== 'string') continue; const it = g.locker?.build(r); if (!it) continue; it.yours = true; if (r.x) it.stolen = true; const s = b.spots[r.s]; if (s && !s.item && s.kind === it.def?.holster) b.hang(it, s); else late.push(it); }
    /* what was in your hands and has no place on you lies at your feet */ const [x, y, z] = g.home; late.forEach((it, i) => { if (this.fetch(it)) return; it.root.position.set(x - .25 + i % 4 * .22, y + .12, z - .5 - (i >> 2) * .3); it.root.rotation.set(0, 0, Math.PI / 2); it.root.updateMatrixWorld(true); it.keep = 1e9; if (it.body) g.physics.put(it.body, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }); });
  }
  /** a new life */
  reset() { if (!this.on) return; const g = this.game; for (const i of [...g.items]) if (this.mine(i) && (ARM.has(i.kind) || i.attachment)) i.remove(); this.give([{ k: 'weapon', id: 'pistol', n: 15, c: 'live', m: 0, s: 0 }]); this.save(); }
  // ---------- all of it
  update(dt) {
    if (!this.on) return; const g = this.game; if (!this.awake) { if (!g.locker) return; this.awake = true; this.wake(); } for (const h of Object.values(g.hands)) { const i = h.held; if (i && !i.of && !i.yours && (ARM.has(i.kind) || i.attachment)) i.yours = true; }
    if ((this.t -= dt) > 0) return; this.t = 1; this.save();
    /* somebody pulls a pin or lights a rag before paying */ const s = g.shops.list[SHOP]; for (const i of this.unpaid()) if (i.lit || i.pin === false) g.shops.lost(s, [i]);
    /* a gap on the wall is filled again after a while */ for (const id in PRICE) { const q = g.spots[id]; if (!q || q.item) { this.gone.delete(id); continue; } if (this.unpaid().some(i => (i.kind === 'weapon' || i.kind === 'melee' ? i.id : i.kind) === id)) continue; const n = (this.gone.get(id) ?? 0) + 1; this.gone.set(id, n); if (n > BACK) { this.gone.delete(id); ATTACHMENTS[id] ? g.restock(id) : g.stock(id); } }
  }
  /** where it is sold, for the menu */
  where() { const g = this.game; g.phone?.mark(-52, 112.6, null); if (g.phone?.marker) g.phone.marker.n = 'Park Hill Arms'; g.hud.note('Park Hill Arms is on your map'); }
}
void V;
