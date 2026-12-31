// The truck job: the pickup stands loaded in Hollis Yard. Drive it from stop to stop, lift the boxes out of the back and put them down on the spot painted on the ground.
import * as THREE from 'three';
import { Parcel, SIZES, TINT, badge } from './parcel.js';
import { far } from '../vehicle/roads.js';

const NAME = 'Hollis Freight', YARD = { x: 6, z: 86.5, n: 'Hollis Yard' }, V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E3 = new THREE.Euler(), rnd = (a, b) => a + Math.random() * (b - a), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** where boxes go: the middle of the spot, which way it lies, and what to call the place */
export const STOPS = [[-8.6, 113.35, 0, 'Lakeshore Grocery'], [3.9, 113.35, 0, 'Nora’s Diner'], [30.2, 113.35, 0, 'Lakeside Loan & Trade'], [-37.2, 113.35, 0, 'Second Shift'], [106.4, 112.1, 1, 'River Walk'], [64.2, 71, 1, 'Basin Court'], [64.2, 136, 1, 'Foundry Body & Paint'], [-59.7, 86, 1, 'Orchard Avenue'], [-61.5, 57, 1, 'Orchard Park'], [-18, 180, 0, 'Vine Street'], [40, 180, 0, 'Vine Street, east end'], [-59.8, 160, 1, 'Orchard Avenue, south'], [-24, 236.4, 0, 'Mercer Street'], [49.6, 236, 0, 'Mercer Motors'], [183, 252, 0, 'Eastbank Market'], [241.9, 292, 1, 'Meridian Avenue'], [196, 316, 0, 'Depot Street, Eastbank']].map(([x, z, side, n]) => ({ x, z, side, n }));
/** places in the back of the truck, the ones by the tailgate first */
const ROWS = [[-.385, 2.17], [.385, 2.17], [-.385, 1.73], [.385, 1.73], [-.385, 1.29], [.385, 1.29]], SPOT = [1.7, 1.15];
export const stopsAt = level => level >= 6 ? 4 : level >= 3 ? 3 : 2;

export class Haul {
  constructor(game) { this.game = game; this.job = null; this.offer = null; this.mats = []; this.tex = null; }
  get truck() { return this.game.garage.truck; }
  // ---------- what there is to do
  /** a route: stops that lie on the way, one or two boxes for each */
  plan() {
    const n = stopsAt(this.game.work.level), left = STOPS.filter(s => !this.last?.includes(s)), pick = []; let at = YARD, m = 0; while (pick.length < n) { const L = left.filter(s => !pick.includes(s)).map(s => [far(at, s), s]).filter(e => e[0] > 24).sort((a, b) => a[0] - b[0]), e = L[Math.min(L.length - 1, Math.random() * 3.4 | 0)]; m += e[0]; pick.push(e[1]); at = e[1]; }
    const stops = pick.map((s, i) => ({ ...s, i, src: s, boxes: Math.random() < .55 ? 2 : 1, done: 0 })); while (stops.reduce((a, s) => a + s.boxes, 0) > ROWS.length) stops.find(s => s.boxes > 1).boxes--; const boxes = stops.reduce((a, s) => a + s.boxes, 0); return { stops, boxes, m, base: Math.round(8 + stops.length * 9 + boxes * 4 + m * .07), quick: 50 + stops.length * 55 + m * .4 };
  }
  /** the route on offer. It stays the same until somebody drives it, or you are good enough for a longer one */
  get route() { if (!this.offer || this.offer.stops.length !== stopsAt(this.game.work.level)) this.offer = this.plan(); return this.offer; }
  pay(r = this.job ?? this.route) { return this.game.work.pay(r.base); }
  /** why not, in a few words; empty if you can start */
  get why() { const g = this.game, t = this.truck; if (this.job) return 'You are on it'; if (g.events.job) return 'Finish your delivery first'; if (g.law?.stars) return 'Not with the police after you'; if (t.yours || t.bed.you || t.seated) return 'Get out of the truck first'; if (t.crew.some(Boolean)) return 'Somebody is in the truck'; return ''; }
  accept() {
    const g = this.game, t = this.truck; if (this.why) return false; const r = this.route; this.offer = null; this.last = r.stops.map(s => s.src); const j = this.job = { ...r, pay: this.pay(r), t: 0, list: [], left: r.boxes, dents: 0 }, H = g.body.head, load = () => {
      if (this.job !== j) return; if (t.root.position.distanceTo(H) > 16) { t.home(); t.place(0); t.place(0); } let k = 0; for (const s of [...j.stops].reverse()) for (let i = 0; i < s.boxes; i++) j.list.push({ n: s.i, size: ['S', 'M', 'M', 'L'][Math.random() * 4 | 0] }); /* the last stop is loaded first, at the front */ const rows = ROWS.slice(0, j.list.length).reverse(); j.list = j.list.map(q => { const p = new Parcel(g, q.size, q.n, this); p.loosen(); this.inBed(p, rows[k++]); return p; }); t.bed.load = j.list.length; for (const s of j.stops) this.paint(s); this.guide(); };
    /* nobody sees the boxes appear */ const near = Math.min(t.root.position.distanceTo(H), Math.hypot(H.x + 2.75, H.z - 12.5)) < 48; if (near && !g.health.down) g.garage.home.seat.blink(load); else load(); g.sound.play('job-done', H, .4, 1.1); g.hud.note(t.root.position.distanceTo(H) > 16 ? 'The truck is loaded, in Hollis Yard' : 'The truck is loaded'); return true;
  }
  quit() { const j = this.job; if (!j) return; this.end(); this.game.hud.note('Route cancelled'); }
  reset() { if (this.job) this.end(); this.offer = this.last = null; }
  end() { const j = this.job; this.job = null; this.truck.bed.load = 0; for (const p of j.list) if (!p.gone) { if (p.set) p.fade = 30; else p.remove(); } this.old = j.list.filter(p => !p.gone); for (const m of this.mats) m.visible = false; if (j.mark && this.game.phone.marker?.n === j.mark) this.game.phone.marker = null; this.away = true; }
  // ---------- in the truck and out of it
  inBed(p, [x, z]) { const h = p.size[1], r = this.game; void r; p.row = [x, z]; Q.setFromEuler(E3.set(0, (Math.sin(x * 91 + z * 57) * .5) * .09, 0)); p.park({ at: this.truck.root, pose: new THREE.Matrix4().compose(V.set(x, this.truck.spec.bed.floor + h / 2 + .002, z), Q, S.set(1, 1, 1)), item: null }); p.shadow(true); }
  took(p) { const g = this.game, j = this.job; if (p.row) { p.row = null; this.truck.bed.load = j ? j.list.filter(q => q.parked).length : 0; } if (j && !p.told) { p.told = true; const s = j.stops[p.n]; if (flat(this.truck.root.position, s) < 30) g.hud.note(`Put it on the spot by the door`); else g.hud.note(`Number ${p.n + 1} goes to ${s.n}`); } }
  /** let go over the back of the truck: it goes to the nearest free place */
  stow(p) { if (!this.job) return false; const t = this.truck; V.copy(p.root.position).applyMatrix4(t.inv); if (Math.abs(V.x) > .95 || V.z < .7 || V.z > 2.75 || V.y < .6 || V.y > 1.95) return false; const L = ROWS.filter(r => !this.job.list.some(q => q.parked && q.row === r)).sort((a, b) => Math.hypot(a[0] - V.x, a[1] - V.z) - Math.hypot(b[0] - V.x, b[1] - V.z)); if (!L.length) return false; p.dir = null; this.inBed(p, L[0]); t.bed.load = this.job.list.filter(q => q.parked).length; this.game.sound.play('box-down', p.root.getWorldPosition(W), .75, 1.2 - p.size[3] * .04, 1.5); return true; }
  dented(p) { const j = this.job; if (!j) return; j.dents++; this.game.hud.note(p.dents > 1 ? 'That box is falling apart' : 'Careful, that dented the box'); }
  // ---------- the spots on the ground
  paint(s) {
    const g = this.game; if (!this.tex) { const c = document.createElement('canvas'); c.width = 1024; c.height = 176 * 4; const x = c.getContext('2d'); this.tex = new THREE.CanvasTexture(c); for (let n = 0; n < 4; n++) { const o = document.createElement('canvas'); o.width = 512; o.height = 346; const q = o.getContext('2d'); q.strokeStyle = '#f3b51e'; q.lineWidth = 20; q.setLineDash([62, 30]); q.lineDashOffset = 31; q.strokeRect(16, 16, 480, 314); q.fillStyle = '#f3b51e'; q.font = '900 44px "Arial Black", Arial, sans-serif'; q.textAlign = 'center'; q.fillText('DELIVERY', 256, 296); badge(q, n, 256, 150, 88); /* worn by feet */ q.globalCompositeOperation = 'destination-out'; let k = 5 + n; const R = () => (k = k * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { q.fillStyle = `rgba(0,0,0,${R() * .5})`; q.fillRect(R() * 512, R() * 346, 1 + R() * 5, 1 + R() * 3); } x.drawImage(o, n % 2 * 512, (n >> 1) * 352 + 3, 512, 346); } this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.matMat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, depthWrite: false, roughness: .9, emissive: '#ffffff', emissiveMap: this.tex, emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); }
    let m = this.mats[s.i]; if (!m) { const q = new THREE.PlaneGeometry(...SPOT).rotateX(-Math.PI / 2), u = q.attributes.uv, n = s.i; for (let i = 0; i < 4; i++) u.setXY(i, (n % 2 + u.getX(i)) / 2, 1 - ((n >> 1) + 1 - u.getY(i)) / 2); m = this.mats[s.i] = new THREE.Mesh(q, this.matMat); m.renderOrder = 2; g.scene.add(m); } m.position.set(s.x, g.range.heightAt(s.x, s.z) + .008, s.z); m.rotation.y = s.side ? (s.x > 0 && s.x < 100 ? -Math.PI / 2 : s.x < 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI; m.updateMatrixWorld(true); s.y = m.position.y; m.visible = true;
  }
  over(p, s) { const [a, b] = s.side ? [SPOT[1], SPOT[0]] : SPOT, o = p.root.position; return Math.abs(o.x - s.x) < a / 2 + .12 && Math.abs(o.z - s.z) < b / 2 + .12 && o.y - s.y < .95; }
  // ---------- on the way
  get stop() { return this.job?.stops.find(s => s.done < s.boxes); }
  /** where to go next */
  goal() { const j = this.job; if (!j) return null; const t = this.truck, H = this.game.body.head, held = j.list.find(p => p.held); if (held) return j.stops[held.n]; const lost = j.list.find(p => !p.parked && !p.set && !p.gone); if (lost) return lost.root.position; const s = this.stop; if (!s) return null; return t.yours || t.seated ? s : t.root.position; void H; }
  marks() { const j = this.job; if (!j) return []; const L = [], p = this.goal(), s = this.stop; if (s && p !== s) L.push([13, s.x, s.z, .016, true]); if (p) L.push([p === this.truck.root.position ? 4 : 13, p.x, p.z, .0195, true]); return L; }
  /** the phone's marker shows the way */
  guide() { const g = this.game, j = this.job, s = this.stop, in_ = this.truck.yours || this.truck.seated, to = in_ ? s : flat(this.truck.root.position, g.body.head) > 25 ? { ...YARD, ...(flat(this.truck.root.position, YARD) > 40 ? { x: this.truck.root.position.x, z: this.truck.root.position.z, n: 'The truck' } : {}) } : null; if (!to || j.mark === to.n && g.phone.marker) return; if (g.phone.marker && g.phone.marker.n !== j.mark) return; j.mark = to.n; g.phone.mark(to.x, to.z, null); g.phone.marker.n = to.n; }
  /** a line for the first page of the phone */
  get card() { const j = this.job, s = this.stop; if (!j || !s) return null; const d = j.list.filter(p => p.set).length; return [NAME, `Stop ${s.i + 1}: ${s.n}`, `${d} of ${j.boxes} boxes delivered. Pays $${j.pay}`, 'jobs', 13]; }
  update(dt) {
    if (!(dt > 0)) return; const g = this.game, j = this.job, t = this.truck, H = g.body.head;
    if (this.old) { for (const p of this.old) if (!p.gone && (p.fade -= dt) < 0 && flat(p.root.position, H) > 16) p.remove(); this.old = this.old.filter(p => !p.gone); if (!this.old.length) this.old = null; }
    if (!j) { /* somebody brings the truck back when you are gone */ if (this.away && !t.yours && !t.seated && !t.bed.you && !t.crew.some(Boolean) && flat(t.root.position, H) > 75) { this.away = false; if (flat(t.root.position, { x: -2.75, z: 12.5 }) > 6 && Math.hypot(H.x + 2.75, H.z - 12.5) > 50) t.home(); } return; }
    if (!j.list.length) return; j.t += dt; if ((this.gt = (this.gt ?? 0) - dt) < 0) { this.gt = 1; const now = t.yours || t.seated; if (now !== this.wasIn) { this.wasIn = now; if (now) { const s = this.stop; g.hud.note(`Next stop: ${s.n}`); } } this.guide(); }
    /* the tailgate comes down when you walk round the back of it */ V.copy(H).applyMatrix4(t.inv); t.bed.serve = !t.seated && t.speed < .3 && t.bed.load > 0 && V.z > .6 && V.z < 4.6 && Math.abs(V.x) < 2.3;
    for (const p of j.list) {
      if (p.set || p.parked) continue; if (p.root.position.y < -3) { p.loosen(); this.inBed(p, ROWS.find(r => !j.list.some(q => q.parked && q.row === r))); t.bed.load++; continue; } if (p.held) { p.still = 0; continue; } const b = p.body.body, v = b.linvel(), s = j.stops[p.n]; p.still = Math.hypot(v.x, v.y, v.z) < .12 ? (p.still ?? 0) + dt : 0; if (p.still < .3) continue;
      if (this.over(p, s)) { p.set = true; s.done++; j.left--; g.sound.play('paper', p.root.position, .7, 1.1); if (s.done < s.boxes) { g.hud.note(`${s.done} of ${s.boxes} here`); g.sound.play('ding', H, .3, 1.2); } else this.signed(s); if (!this.job) return; } else if (!p.wrong) { const o = j.stops.find(q => q !== s && this.over(p, q)); if (o) { p.wrong = true; g.hud.note(`This one is for number ${p.n + 1}: ${s.n}`); } }
    }
  }
  /** everything for this place is there */
  signed(s) {
    const g = this.game, j = this.job; this.mats[s.i].visible = false; const p = g.events.near(0, 9, s)[0]; if (p && flat(p.pos, g.body.head) < 10) { g.events.face(p); g.talk.say(p, ['Right on time.', 'Is that ours? Great, thanks!', 'Oh good, the boxes are here.'][Math.random() * 3 | 0]); } for (const q of j.list) if (q.n === s.i) q.fade = 60; const n = this.stop; if (n) { g.sound.play('job-done', g.body.head, .35, 1.12); g.hud.note(`Signed for. Next: ${n.n}`); if (j.mark && g.phone.marker?.n === j.mark) g.phone.marker = null; j.mark = null; return; }
    const quick = j.t < j.quick, cut = Math.min(.45, j.dents * .08), tip = quick && !j.dents ? Math.round(j.pay * .2) : 0, pay = Math.round(j.pay * (1 - cut)) + tip; this.end(); g.wallet.add(pay, false, NAME); g.sound.play('job-done', g.body.head, .5); g.sound.play('bills', g.body.head, .85); g.hud.note(tip ? `+$${pay}, with $${tip} for being quick` : `+$${pay}`); g.work.done('truck', 6 + j.stops.length * 8 + j.boxes * 2);
    g.phone.message(NAME, `All ${j.boxes} boxes signed for. $${pay} in cash${cut ? `. I took $${Math.round(j.pay * cut)} off for the dents` : quick ? ', and that was quick' : ''}. Leave the truck where it is, we’ll fetch it.`);
  }
}
export { NAME as FREIGHT, YARD, TINT, SIZES };
