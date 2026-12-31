// The bank job: two to four players, each with a part to play. The vault has two handles, too far apart for one person, and turns only while two different people hold them.
// Everybody in the room sees the same vault and the same bags. Whoever started it keeps the plan; when that one leaves, the next number goes on with it.
import * as THREE from 'three';
import { Fixture } from '../vehicle/fixtures.js';
import { Good, place } from './good.js';
import { VAULT, HANDLES, BAGS } from '../city/bank.js';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), PI = Math.PI, KEY = 'district.heist', REST = 25 * 60, PLAN = 20 * 60, RUN = 12 * 60, TURN = 2.2, EACH = 350, BANK = { x: 19.8, z: 229 };
/** the parts there are to play, and what each is good for */
export const ROLES = [
  { id: 'pick', n: 'Lockpicker', what: 'Side door: one pin less, and a free pick', c: '#3fa7d6' },
  { id: 'look', n: 'Lookout', what: 'Half a minute more before the police know', c: '#e2a72e' },
  { id: 'drive', n: 'Driver', what: 'You all lose the police faster', c: '#d8574a' },
  { id: 'carry', n: 'Muscle', what: 'Runs with a bag as if it weighed nothing', c: '#58a868' }];
/** where the bags have to go: a tarp behind the shed in Hollis Yard */
export const DROP = { x: 6, z: 21, r: 2.3 };
const int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b, mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

class Lever extends Fixture {
  constructor(job, i, parent) { super(job.game, 'gate', 'pull', parent, .15); this.job = job; this.i = i; this.root.position.set(0, .2, .1); this.root.rotation.y = PI / 2; this.handle('out', job.game.assets.grips.pull.main, { ok: () => !job.open && !job.game.car.seated }); job.game.items.add(this); }
  onGrab(hand) { this.by = hand; this.job.pulled(this.i); }
  onLetGo() { if (!Object.keys(this.holds).length) this.by = null; }
}

export class Heist {
  constructor(game) {
    this.game = game; this.st = game.range.lot.street; this.crew = null; this.a = 0; this.want = 0; this.hold = [null, null]; this.lift = [0, 0]; this.bags = []; this.fresh_(); this.build(); try { this.until = +(localStorage.getItem(KEY) ?? 0) || 0; } catch { this.until = 0; } if (this.until > Date.now() + REST * 1000) this.until = 0;
  }
  fresh_() { this.phase = ''; this.t = 0; this.fuse = 0; this.took = BAGS.map(() => 0); this.put = 0; this.turn = 0; this.open = false; this.asked = null; }
  get o() { return this.game.online; }
  get me() { return this.o?.on ? this.o.line.me : 0; }
  get lead() { return this.crew ? this.crew[0][0] : 0; }
  get in() { return !!this.crew?.some(([id]) => id === this.me); }
  get role() { const m = this.crew?.find(([id]) => id === this.me); return m ? ROLES[m[1]].id : ''; }
  has(r) { return this.in && this.crew.some(([, k]) => ROLES[k].id === r); }
  get pot() { return this.put * EACH; }
  name(id) { return id === this.me ? 'You' : this.o?.players.get(id)?.name ?? 'Somebody'; }
  get wait() { return Math.max(0, (this.until - Date.now()) / 1000); }
  /** why there is no job to be had right now, or '' */
  get why() { return !this.o?.on ? 'needs an online room' : !this.o.players.size ? 'needs one more player' : this.crew && !this.in ? 'a crew is on it' : this.wait ? `again in ${Math.ceil(this.wait / 60)} min` : ''; }
  say(...m) { if (this.o?.on) this.o.send(['j', ...m]); }
  // ---------- the things in the bank and in the yard
  build() {
    const g = this.game, S = (c, m = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .42, ...m }), steel = S('#9aa3a7', { metalness: .55 }), dark = S('#3c4447', { metalness: .4 }), brass = S('#c9a24a', { metalness: .7, roughness: .3 }), red = S('#b03426'), w = VAULT.z1 - VAULT.z0, h = VAULT.h, box = (p, x0, x1, y0, y1, z0, z1, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.receiveShadow = true; p.add(b); return b; }, rod = (p, r, l, x, y, z, ax, m, n = 18) => { const q = new THREE.CylinderGeometry(r, r, l, n); if (ax === 'x') q.rotateZ(PI / 2); if (ax === 'z') q.rotateX(PI / 2); const b = new THREE.Mesh(q, m); b.position.set(x, y, z); p.add(b); return b; };
    const G = this.g = new THREE.Group(); this.st.group.add(G);
    // the door: hinged at the near end, thick as a mattress, a wheel in the middle and bolts all along the edge
    const d = this.slab = new THREE.Group(); d.position.set(VAULT.x + .03, VAULT.y, VAULT.z0); G.add(d); box(d, -.01, .1, .012, h - .012, .02, w - .012, steel); box(d, -.2, -.01, .04, h - .05, .07, w - .06, dark); box(d, .1, .115, .1, h - .1, .1, w - .09, S('#87908f', { metalness: .5 })); for (const y of [.3, .75, 1.2, 1.65, 1.95]) { rod(d, .032, .1, -.1, y, w - .05, 'z', steel); for (const z of [.17, w - .16]) rod(d, .022, .012, .118, y, z, 'x', brass, 10); } for (const y of [.35, 1.75]) rod(d, .05, .3, .05, y, .005, 'y', dark);
    const wh = this.wheel = new THREE.Group(); wh.position.set(.19, 1.12, w / 2); d.add(wh); rod(wh, .05, .16, -.03, 0, 0, 'x', brass); const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .015, 10, 36).rotateY(PI / 2), brass); wh.add(ring); for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .19, 8).translate(0, .095, 0), brass); s.rotation.x = i * 1.2566; wh.add(s); }
    rod(d, .085, .02, .125, 1.6, w / 2, 'x', dark, 28); rod(d, .06, .03, .135, 1.6, w / 2, 'x', S('#d8d4c6'), 28); box(d, .15, .153, 1.63, 1.655, w / 2 - .004, w / 2 + .004, red);
    { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 512, 128); x.strokeStyle = '#4a3512'; x.lineWidth = 5; x.strokeRect(9, 9, 494, 110); x.fillStyle = '#33240b'; x.textAlign = 'center'; x.font = '700 50px Georgia, serif'; x.fillText('LAKE CITY BANK', 256, 62); x.font = '600 25px Georgia, serif'; x.fillText('two handles, two people', 256, 98); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(.6, .15), S('#ffffff', { map: t })); m.position.set(.1175, .55, w / 2); m.rotation.y = PI / 2; d.add(m); }
    const sol = g.range.solid('steel', 1); this.body = g.physics.box([VAULT.x - .05, VAULT.y + h / 2, (VAULT.z0 + VAULT.z1) / 2], [.24, h, w], sol); this.stop = [9e3, 9e3, 9e3, 9e3]; g.range.solidAreas.push(this.stop); this.leaf = g.physics.box([0, -50, 0], [.24, h, w], sol);
    // the two handles
    this.levers = HANDLES.map((q, i) => { const b = new THREE.Group(); b.position.set(...q.p); b.rotation.y = q.yaw; G.add(b); rod(b, .05, .09, 0, 0, .1, 'x', dark); const p = new THREE.Group(); p.position.set(0, 0, .1); b.add(p); box(p, -.075, -.055, -.02, .215, -.012, .012, steel); box(p, .055, .075, -.02, .215, -.012, .012, steel); const L = new Lever(this, i, p); L.root.position.set(0, .2, 0); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.018, 14, 10), new THREE.MeshStandardMaterial({ color: '#3a1512', emissive: '#ff3a22', emissiveIntensity: 0, roughness: .3 })); lamp.position.set(0, .268, .035); b.add(lamp); return { b, p, L, lamp }; });
    // the tarp in the yard: blue, a brick on each corner
    const Y = this.yard = new THREE.Group(); Y.position.set(DROP.x, g.range.heightAt(DROP.x, DROP.z), DROP.z); Y.visible = false; this.st.group.add(Y); const pl = new THREE.PlaneGeometry(3.1, 2.3, 26, 20).rotateX(-PI / 2), P = pl.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), e = Math.max(Math.abs(x) / 1.55, Math.abs(z) / 1.15); P.setY(i, .014 + (1 - e ** 8) * (.012 + .012 * Math.sin(x * 5.3 + z * 2.1) + .01 * Math.sin(z * 8.7 - x * 3))); } pl.computeVertexNormals(); const tarp = new THREE.Mesh(pl, S('#2d6a93', { roughness: .7, side: THREE.DoubleSide })); tarp.receiveShadow = true; Y.add(tarp); for (const [x, z, a] of [[-1.35, -.98, .3], [1.38, -.95, -.5], [-1.32, .97, 1.1], [1.34, .99, .1]]) { const b = box(Y, -.1, .1, .02, .085, -.05, .05, S('#8a4632', { roughness: .9 })); b.position.set(x, .055, z); b.rotation.y = a; b.castShadow = true; }
    this.pile = []; this.put_(0);
  }
  /** the door stands at this angle */
  put_(a) {
    const d = this.slab, w = VAULT.z1 - VAULT.z0, h = VAULT.h; this.a = a; d.rotation.y = a; const shut = a < .06, y = VAULT.y + h / 2; this.body.setTranslation(shut ? { x: VAULT.x - .05, y, z: VAULT.z0 + w / 2 } : { x: 0, y: -50, z: 0 }); const cx = d.position.x + Math.sin(a) * w / 2 + .05 * Math.cos(a), cz = VAULT.z0 + Math.cos(a) * w / 2 - .05 * Math.sin(a); this.leaf.setTranslation(shut ? { x: 0, y: -60, z: 0 } : { x: cx, y, z: cz }); this.leaf.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
    if (shut) this.stop.splice(0, 4, VAULT.x - .3, VAULT.x + .16, VAULT.z0, VAULT.z1); else { const x1 = d.position.x + Math.sin(a) * w, z1 = VAULT.z0 + Math.cos(a) * w; this.stop.splice(0, 4, Math.min(d.position.x, x1), Math.max(d.position.x, x1), Math.min(VAULT.z0, z1) - .1, Math.max(VAULT.z0, z1) - (a > 1 ? .02 : 0)); }
    const s = this.st.south ?? this.st.parts?.south; if (s) s.vault = a; this.st.vault = a;
  }
  // ---------- the crew
  /** you have an idea */
  start() { if (this.why || this.crew) return; this.fresh_(); this.crew = [[this.me, 0]]; this.phase = 'plan'; this.asked = new Set(); this.say('ask'); this.tell(); this.game.hud.note('Asked everybody in the room'); }
  /** the lead says who does what and how far it is */
  tell(to) { if (this.lead !== this.me || !this.o?.on) return; this.o.send(['j', 'crew', this.crew, this.phase, Math.round(this.t), this.open ? 1 : 0, this.took.map(n => n ? 1 : 0), this.put, Math.max(0, Math.round(this.fuse))], to); this.said = this.game.time; this.draw(); }
  /** which part you want */
  pick(k) { if (!this.in || this.phase !== 'plan') return; if (this.lead === this.me) this.give(this.me, k); else this.say('want', k); }
  give(id, k) { const m = this.crew?.find(q => q[0] === id); if (!m || this.phase !== 'plan' || !int(k, 0, 3) || this.crew.some(q => q[1] === k)) return; m[1] = k; this.tell(); }
  next() { const m = this.crew?.find(q => q[0] === this.me); if (!m) return; for (let i = 1; i < 4; i++) { const k = (m[1] + i) % 4; if (!this.crew.some(q => q[1] === k)) return this.pick(k); } }
  go() { if (this.lead !== this.me || this.phase !== 'plan' || this.crew.length < 2) return; this.phase = 'go'; this.t = 0; this.tell(); this.began(); }
  began() { if (!this.in) return; const g = this.game; g.hud.title('The bank job', ROLES[this.crew.find(q => q[0] === this.me)[1]].n); g.sound.play('radio', g.body.head, .35, 1, 1); if (this.role === 'pick') { g.shops.bag.add('pick'); g.hud.note('A lock pick is in your bag'); } g.phone.mark(26.8, 236.2, null); g.phone.marker.n = 'Lake City Bank'; }
  out() { if (!this.in) return; if (this.lead === this.me && (this.phase === 'plan' || this.crew.length === 1)) { this.say('end', 0); this.end(0); return; } this.say('out'); this.left(this.me); this.crew = this.crew ? this.crew : null; }
  /** somebody is not part of it any more */
  left(id) {
    if (!this.crew) return; const was = this.in, had = this.crew.some(q => q[0] === id), old = this.lead; if (!had) return; const n = this.name(id); this.crew = this.crew.filter(q => q[0] !== id).sort((a, b) => old === id ? a[0] - b[0] : 0); if (was && id !== this.me) this.game.hud.note(`${n} is out of the job`); if (id === this.me) this.drop();
    if (!this.crew.length) { this.end(0); return; } if (this.lead === this.me) { if (this.crew.length < 2 && !this.open && this.phase === 'go') { this.say('end', 0); this.game.hud.note('A vault needs two people'); this.end(0); return; } this.tell(); } this.draw();
  }
  split() { if (this.lead !== this.me || !this.put) return; this.say('end', this.put); this.end(this.put); }
  end(n) {
    const g = this.game, was = this.in && this.phase === 'go', k = this.crew?.length || 1, open = this.open; if (was && n) { const each = Math.floor(n * EACH / k); g.wallet.add(each, false, 'The bank job'); g.sound.play('job-done', g.body.head, .7, 1, 1); g.hud.title(`$${each.toLocaleString('en-US')} each`, n === BAGS.length ? 'Clean sweep' : 'Good enough'); g.rank?.add(20 + n * 10, 'Bank job'); } else if (was) g.hud.note('The bank job is off');
    if (this.in && g.phone.marker?.n && /^(Lake City Bank|The tarp)$/.test(g.phone.marker.n)) g.phone.marker = null; this.drop(); this.crew = null; this.fresh_(); this.hold = [null, null]; if (open) { this.until = Date.now() + REST * 1000; try { localStorage.setItem(KEY, String(this.until)); } catch { /* same */ } } this.draw();
  }
  /** the bags are of no use to you now */
  drop() { for (const it of [...this.game.items]) if (it.what_ === 'loot' && !it.gone) it.remove(); this.bags.length = 0; }
  reset() { if (this.in) this.out(); this.until = 0; try { localStorage.removeItem(KEY); } catch { /* same */ } }
  draw() { const p = this.game.phone; if (p) p.screen.dirty = true; }
  // ---------- what the others say
  hello(id) { if (this.crew && this.lead === this.me) { if (this.phase === 'plan') this.o.send(['j', 'ask'], id); this.tell(id); } else if (!this.crew && this.wait && ![...this.o.players.keys()].some(k => k < this.me && k !== id)) this.o.send(['j', 'rest', Math.round(this.wait)], id); }
  gone(id) { this.hold = this.hold.map(h => h?.id === id ? null : h); this.left(id); }
  got(p, m) {
    const [, k, a] = m, id = p.id, g = this.game;
    if (k === 'ask') { if (this.crew || this.heard?.[id] > g.time) return; (this.heard ??= {})[id] = g.time + 60; g.phone.message(p.name, 'I know a bank with two handles and one guard. The guard is a mint dish. You in?', { acts: [['I’m in', () => { if (!this.crew || this.phase !== 'plan' || this.lead !== id) return 'Too late'; this.say('in'); return 'You said yes'; }], ['No', () => 'You said no']] }); }
    else if (k === 'in') { if (this.lead !== this.me || this.phase !== 'plan' || this.crew.length >= 4 || this.crew.some(q => q[0] === id)) return; const f = [0, 1, 2, 3].find(r => !this.crew.some(q => q[1] === r)); this.crew.push([id, f]); g.hud.note(`${p.name} is in`); g.sound.play('phone-in', g.body.head, .4); this.tell(); }
    else if (k === 'want') { if (this.lead === this.me) this.give(id, a); }
    else if (k === 'out') this.left(id);
    else if (k === 'crew') this.plan(id, m);
    else if (k === 'hold') { if (int(a, 0, 1) && this.crew?.some(q => q[0] === id)) this.hold[a] = m[3] ? { id, t: g.time } : null; }
    else if (k === 'open') { if (this.lead === id) this.swing(); }
    else if (k === 'took') { if (!int(a, 0, BAGS.length - 1) || !this.open || !this.crew?.some(q => q[0] === id)) return; if (this.took[a] === this.me && this.me < id) return; if (this.took[a] === this.me) { const it = [...g.items].find(q => q.bag_ === a); if (it) { it.remove(); g.hud.note(`${p.name} was faster`); } } this.took[a] = id; this.bags[a]?.remove(); this.bags[a] = null; }
    else if (k === 'put') { if (!this.open || !this.crew?.some(q => q[0] === id) || this.put >= this.took.filter(Boolean).length) return; this.landed(p.name); }
    else if (k === 'end') { if (this.lead === id && int(a, 0, BAGS.length)) this.end(Math.min(a, this.put)); }
    else if (k === 'rest') { if (!this.crew && int(a, 1, REST)) this.until = Math.max(this.until, Date.now() + a * 1000); }
  }
  plan(id, [, , c, phase, t, open, took, put, fuse]) {
    if (!Array.isArray(c) || !c.length || c.length > 4 || !c.every(q => Array.isArray(q) && int(q[0], 1, 1e6) && int(q[1], 0, 3)) || c[0][0] !== id || !/^(plan|go)$/.test(phase) || new Set(c.map(q => q[0])).size !== c.length || new Set(c.map(q => q[1])).size !== c.length) return;
    if (this.crew && this.lead !== id && this.o.players.has(this.lead)) { /* two ideas at once: the lower number's counts */ if (this.lead < id || this.lead === this.me && this.phase === 'go') return; } if (this.crew && this.lead === this.me && id > this.me && this.crew.length > 0 && !c.some(q => q[0] === this.me)) return;
    const was = this.phase, wasIn = this.in; this.crew = c.map(q => [q[0], q[1]]); this.phase = phase; if (int(t, 0, 1e5)) this.t = t; if (this.in && !wasIn) this.game.hud.note('You are in. Pick your part in the Shift app'); if (phase === 'go' && was !== 'go') this.began(); if (int(put, 0, BAGS.length)) this.put = Math.max(this.put, put);
    if (open && !this.open) { this.swing(true); if (Array.isArray(took)) took.slice(0, BAGS.length).forEach((n, i) => { if (n) { this.took[i] ||= id; this.bags[i]?.remove(); this.bags[i] = null; } }); if (int(fuse, 0, 200)) this.fuse = fuse; } this.draw();
  }
  // ---------- in the bank
  pulled(i) { const g = this.game; if (this.open) return; if (!this.in || this.phase !== 'go') { g.hud.note(this.wait ? 'Nothing left in there today' : 'Two people, both handles, at the same time'); } else if (!this.levers[1 - i].held_) g.hud.note('Hold it. Somebody has to hold the other one'); g.sound.play('lever', this.levers[i].b.position, .7, .9, 1.2); }
  swing(quiet) {
    if (this.open) return; const g = this.game; this.open = true; this.want = 1.92; this.t = 0; this.turn = 0; this.fuse = this.crew.some(q => ROLES[q[1]].id === 'look') ? 90 : 60; if (!quiet) { V.set(VAULT.x + .2, 1.4, VAULT.z0 + .7); g.sound.play('vault-open', V, 1, 1, 2.4); if (this.in) for (const h of Object.values(g.hands)) if (h.held instanceof Lever) h.input.buzz(1, 220); }
    BAGS.forEach((b, i) => { if (this.took[i]) return; const it = new Good(g, 'loot'); it.bag_ = i; it.keep = 1e9; place(it, b.x, b.y, b.z, b.yaw - PI / 2); it.home = undefined; const ok = it.handles.main.ok; it.handles.main.ok = s => this.in && this.phase === 'go' && (!ok || ok(s)); this.bags[i] = it; }); if (this.in && !quiet) g.hud.note(`The bank calls the police in ${this.fuse} seconds`); if (this.lead === this.me) this.tell();
  }
  /** a bag lies on the tarp */
  landed(who) { this.put++; const g = this.game; if (this.in) { g.hud.note(`${who} brought a bag. ${this.put} of ${BAGS.length}`); g.sound.play('bag-hit', V.set(DROP.x, .4, DROP.z), .8, 1, 1.4); } if (this.put >= BAGS.length && this.lead === this.me) this.split(); this.draw(); }
  /** the line on your view and on the first page of the phone */
  get goal() {
    if (!this.in) return null; const top = 'Bank job', L = this.game.law?.stars, g = this.game; if (this.phase === 'plan') return { top, text: this.lead === this.me ? this.crew.length > 1 ? 'Start when you are ready' : 'Waiting for the others' : 'Pick your part', hint: 'Shift app on your phone' };
    if (!this.open) { const inn = g.shops.inside(g.shops.list.bank, g.body.head), n = this.hold.filter(h => h).length; return { top, text: inn ? n === 1 ? 'Now the other handle' : 'Hold both handles' : 'Get into the bank', hint: inn ? 'Behind the counter. Two people, same time' : 'Side door on the car lot, or the front', at: inn ? undefined : { x: 26.8, z: 224 } }; }
    const own = [...g.items].some(q => q.what_ === 'loot' && q.mine_ && !q.gone), f = this.fuse > 0, left = this.took.filter(n => !n).length; if (own || !left) return { top: f ? `Police in ${Math.ceil(this.fuse)}` : top, text: L ? 'Lose the police first' : 'Bags to the tarp', hint: `${this.put} of ${BAGS.length} there. ${mmss(Math.max(0, RUN - this.t))} left`, at: DROP }; return { top: f ? `Police in ${Math.ceil(this.fuse)}` : top, text: `Grab the bags: ${left} left`, hint: 'Trunk of a car holds three', at: { x: 17, z: 224.5 } };
  }
  get card() { const o = this.goal; return o ? [o.top, o.text, o.hint, 'jobs', 27] : null; }
  marks() { if (!this.in || this.phase !== 'go') return []; return this.open ? [[27, DROP.x, DROP.z, .021, true]] : [[27, BANK.x, BANK.z, .021, true]]; }
  // ----------
  update(dt) {
    const g = this.game, H = g.body.head, near = Math.abs(H.x - 20) < 26 && Math.abs(H.z - 228) < 30, on = this.o?.on; this.g.visible = near && Math.hypot(H.x - 22, H.z - 225) < 24; if (this.crew && !on) { this.end(0); }
    // handles: down while they are held, and everybody hears about it
    this.levers.forEach((l, i) => { const L = l.L, h = L.by; if (h && h.palmOf().distanceTo(L.root.getWorldPosition(V)) > .34) h.drop(); const mine = !!L.by; if (mine !== !!l.held_ || mine && g.time - (l.said ?? 0) > .5) { l.held_ = mine; l.said = g.time; if (this.in) { this.hold[i] = mine ? { id: this.me, t: g.time } : this.hold[i]?.id === this.me ? null : this.hold[i]; this.say('hold', i, mine ? 1 : 0); } } const q = this.hold[i]; if (q && g.time - q.t > 1.6) this.hold[i] = null; const down = mine || !!this.hold[i]; this.lift[i] += ((down ? 1 : 0) - this.lift[i]) * ease(7, dt); l.p.rotation.x = this.lift[i] * 1.25; l.lamp.material.emissiveIntensity = this.open ? .9 : down ? 1.6 : 0; l.lamp.material.emissive.set(this.open || this.hold[0] && this.hold[1] ? '#3aff7a' : '#ff3a22'); });
    if (this.crew && this.phase === 'go' && !this.open) { const [a, b] = this.hold; if (a && b && a.id !== b.id) { this.turn += dt; this.wheel.rotation.x += dt * 2.6; if (near && (this.click = (this.click ?? 0) - dt) < 0) { this.click = .22; g.sound.play('tumbler', this.wheel.getWorldPosition(V), .8, .8, 1.4); for (const h of Object.values(g.hands)) if (h.held instanceof Lever) h.input.buzz(.35, 40); } if (this.turn > TURN && this.lead === this.me) { this.say('open'); this.swing(); } } else this.turn = Math.max(0, this.turn - dt * 2); }
    // the door
    if (!this.open && this.want && !(H.x < VAULT.x + 1.6 && H.x > 14 && H.z > 222 && H.z < 227.5)) this.want = 0; if (Math.abs(this.want - this.a) > .001) { const s = Math.sign(this.want - this.a), v = .62 * clamp(Math.abs(this.want - this.a) * 2.5, .12, 1); this.put_(this.want > this.a ? Math.min(this.want, this.a + s * v * dt) : Math.max(this.want, this.a + s * v * 1.6 * dt)); if (!this.want && this.a < .002) { this.put_(0); g.sound.play('vault-open', V.set(VAULT.x, 1.3, 224.6), .5, 1.2, 1.6); } }
    // the bags
    for (let i = 0; i < this.bags.length; i++) { const it = this.bags[i]; if (!it) continue; if (it.held) { this.bags[i] = null; it.mine = it.mine_ = true; it.keep = 900; this.took[i] = this.me; this.say('took', i); g.sound.play('zip', it.root.position, .5, .8, 1); if (this.lead === this.me) this.said = 0; } }
    this.yard.visible = this.in && this.phase === 'go' && this.open && Math.hypot(H.x - DROP.x, H.z - DROP.z) < 90 || this.put > 0 && Math.hypot(H.x - DROP.x, H.z - DROP.z) < 60; for (let i = 0; i < BAGS.length; i++) { let m = this.pile[i]; if (i < this.put && !m && this.yard.visible) { const t = new Good(g, 'loot'), b = t.parts.body; m = new THREE.Mesh(b.geometry, b.material); t.remove(); m.castShadow = m.receiveShadow = true; m.position.set([-.85, -.32, .22, .8, -.55, .1][i], .2 + .045, [.1, -.12, .15, -.08, .62, .7][i]); m.rotation.y = [.1, -.15, .2, -.05, 1.4, 1.75][i]; this.yard.add(m); this.pile[i] = m; } if (m) m.visible = i < this.put; }
    if (!this.crew) return; this.t += dt;
    if (this.in && this.phase === 'go') {
      if (this.open) { if (this.fuse > 0 && (this.fuse -= dt) <= 0) { this.fuse = 0; const G = g.shops.guards.bank, c = V.set(BANK.x, 0, BANK.z).clone(); if (G && !G.ringing) { G.armed = true; G.ring(); } if (Math.hypot(H.x - c.x, H.z - c.z) < 70 || [...g.items].some(q => q.mine_ && q.what_ === 'loot')) g.law?.know('heist', c, false); }
        for (const it of [...g.items]) { if (it.what_ !== 'loot' || it.gone || it.held || it.vault || this.bags.includes(it)) continue; it.mine_ ??= !!it.mine; const p = it.root.position; if (Math.hypot(p.x - DROP.x, p.z - DROP.z) > DROP.r) continue; if (g.law?.stars) { if (g.time > (this.hush ?? 0)) { this.hush = g.time + 8; g.hud.note('Lose the police first'); } continue; } it.remove(); if (this.put < BAGS.length) { this.say('put'); this.landed('You'); if (!this.crew) return; } } }
      if (this.has('drive') && g.law?.mode === 'search') g.law.t += dt * .7;
    }
    if (this.lead !== this.me) return; if (g.time - (this.said ?? 0) > 5) this.tell(); if (this.t > (this.phase === 'plan' ? PLAN : this.open ? RUN : PLAN)) { this.say('end', this.put); this.end(this.put); }
  }
  /** how much a bag slows this one down: 1 is not at all */
  get drag() { if (!this.in || this.role === 'carry') return 1; let n = 0; for (const s of ['left', 'right']) if (this.game.hands[s].held?.what_ === 'loot') n++; return n ? n > 1 ? .72 : .84 : 1; }
}
