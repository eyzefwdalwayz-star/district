// The one menu: pick a weapon, change the test, change the settings. Point and pull the trigger, or press it with a finger.
import * as THREE from 'three';
import { settings, set } from '../core/settings.js';
import { BagTab } from './bag-tab.js';
import { WEAPONS, ORDER, ATTACHMENTS, fitsWhat } from '../weapons/defs.js';
import { PRICE } from '../shop/prices.js';

const W = 1280, H = 860, SX = .92, SY = SX * H / W, V = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), INK = '#f2f0ea', DIM = '#9da3aa', HOT = '#ff6b2c', FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
const pct = v => Math.round(v * 100) + '%';
const ROWS = {
  People: [
    { k: 'people', t: 'How many', o: [[0, 'None'], [4, '4'], [8, '8']] }, { k: 'moving', t: 'Walking about', o: [[false, 'Off'], [true, 'On']] }, { k: 'tough', t: 'How much they can take', o: [[false, 'Normal'], [true, 'A lot']] },
    { k: 'fear', t: 'Afraid of a gun pointed at them', o: [[false, 'Off'], [true, 'On']] }, { k: 'foes', t: 'Who fights back', o: [['off', 'Nobody'], ['some', 'Some'], ['all', 'Everybody']] }, { k: 'law', t: 'Police', o: [[false, 'Off'], [true, 'On']] }, { k: 'traffic', t: 'Traffic', o: [[false, 'Off'], [true, 'On']] }, { k: 'time', t: 'Time of day', o: [['moves', 'Moves'], ['day', 'Always day'], ['night', 'Always night']] }, { k: 'sky', t: 'Weather', o: [['moves', 'Changes'], ['dry', 'Never rain']] }, { k: 'hurt', t: 'You can be hurt', o: [['off', 'Off'], ['half', 'Less'], ['full', 'Full']] }, { k: 'recover', t: 'Get up after a knock-down', o: [[false, 'Off'], [true, 'On']] }, { k: 'effects', t: 'Blood', o: [[0, 'Off'], [.5, 'Light'], [1, 'Realistic']] }, { t: 'Start fresh', act: 'resetPeople', o: [['reset', 'Reset people']] },
  ],
  Testing: [
    { k: 'ammo', t: 'Ammo', o: [['real', 'Real'], ['endless', 'Endless']] }, { k: 'recoil', t: 'Recoil', o: [[0, 'Off'], [.5, 'Half'], [1, 'Full']] }, { k: 'trace', t: 'Show where shots went', o: [[false, 'Off'], [true, 'On']] },
    { k: 'slow', t: 'Slow motion', o: [[false, 'Off'], [true, 'On']] }, { k: 'cleanup', t: 'Tidy dropped things away', o: [[false, 'Off'], [true, 'On']] }, { t: 'Holes and broken glass', act: 'reset', o: [['reset', 'Reset']] }, { t: 'Dropped weapons', act: 'rack', o: [['rack', 'Bring them back']] }, { t: 'Go to', act: 'toCar', o: [['shop', 'Shop'], ['home', 'Car'], ['truck', 'Pickup'], ['bike', 'Motorcycle'], ['street', 'Street']] }, { k: 'rivals', t: 'The other car', o: [['off', 'Off'], ['round', 'Drives'], ['hunt', 'Hunts']] },
  ],
  Settings: [
    { k: 'hold', t: 'Grip button', o: [['hold', 'Hold'], ['tap', 'Tap']] }, { k: 'turn', t: 'Turning', o: [['snap', 'Snap'], ['smooth', 'Smooth']] }, { k: 'turnAngle', t: 'Snap angle', o: [[30, '30°'], [45, '45°'], [90, '90°']] }, { k: 'speed', t: 'Walking speed', step: .2, min: 1, max: 3.4, f: v => v.toFixed(1) + ' m/s' },
    { k: 'gripAngle', t: 'Weapon angle in hand', step: 5, min: -30, max: 30, f: v => (v > 0 ? '+' : '') + v + '°' }, { k: 'volume', t: 'Volume', step: .1, min: 0, max: 1, f: pct }, { k: 'haptics', t: 'Vibration', step: .25, min: 0, max: 1, f: pct }, { k: 'hud', t: 'Map, clock and bars', o: [[false, 'Off'], [true, 'On']] }, { k: 'shadows', t: 'Shadows', o: [[false, 'Off'], [true, 'On']] }, { k: 'view', t: 'View distance', o: [[.7, 'Short'], [1, 'Normal'], [1.4, 'Far']] }, { t: 'Fit to your body', act: 'measure', o: [['go', 'Start'], ['reset', 'Reset']] }, { t: 'Start over with $0', act: 'startOver', o: [['over', 'Start over']] },
  ],
};
export class Panel {
  constructor(game) {
    this.game = game; const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    this.root = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(SX, SY), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); this.root.add(m); game.scene.add(this.root); this.open = true; this.tab = 'Weapons'; this.pick = 'pistol'; this.hits = []; this.hot = null; this.show = 1; this.dirty = true; this.bag = new BagTab(this);
    this.ray = new THREE.Mesh(new THREE.CylinderGeometry(.0014, .0014, 1, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthWrite: false })); this.dot = new THREE.Mesh(new THREE.CircleGeometry(.0055, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false })); this.dot.renderOrder = 9; for (const o of [this.ray, this.dot]) { o.visible = false; o.frustumCulled = false; game.scene.add(o); } this.poked = {};
  }
  place(p, look) { this.root.position.copy(p); D.copy(look).sub(p); D.y *= .5; this.root.quaternion.setFromUnitVectors(V.set(0, 0, 1), D.clone().setY(0).normalize()); this.root.rotateX(-Math.atan2(D.y, Math.hypot(D.x, D.z))); this.root.updateMatrixWorld(true); }
  toggle() { this.open = !this.open; if (this.open) { const b = this.game.body; this.place(V.copy(b.head).addScaledVector(b.fwd, .72).add(D.set(0, -.2, 0)).clone(), b.head.clone()); this.dirty = true; } this.game.sound.play('press', this.root.position, .4, this.open ? 1.1 : .9); }
  update(dt) {
    this.show += ((this.open ? 1 : 0) - this.show) * (1 - Math.exp(-18 * dt)); this.root.visible = this.show > .02; this.root.scale.setScalar(.6 + .4 * this.show); this.root.children[0].material.opacity = this.show; let hot = null, by = null, at = null; for (const h of Object.values(this.game.hands)) h.busy = false;
    if (this.open) for (const side of ['right', 'left']) {
      const h = this.game.hands[side], i = h.input; if (!i.on) continue; Q.copy(this.root.quaternion).invert(); const tip = this.local(h.model.jointWorld('index-finger-tip', V)), over = Math.abs(tip.x) < SX / 2 + .03 && Math.abs(tip.y) < SY / 2 + .03;
      if (!h.held && over && tip.z > -.06 && tip.z < .1) { h.busy = true; const b = this.at(tip.x, tip.y); if (tip.z < .012 && !this.poked[side]) { this.poked[side] = true; if (b) this.click(b, h); } else if (tip.z > .028) this.poked[side] = false; if (b && !hot) { hot = b; by = h; } continue; } this.poked[side] = false;
      if (h.held || h.near) continue; const o = this.local(V.copy(i.pos)), d = D.set(0, 0, -1).applyQuaternion(i.quat).applyQuaternion(Q); if (o.z < .05 || d.z > -.1) continue; const k = -o.z / d.z, x = o.x + d.x * k, y = o.y + d.y * k; if (Math.abs(x) > SX / 2 || Math.abs(y) > SY / 2 || k > 4) continue; const b = this.at(x, y); h.busy = true;
      if (!at || i.trigger.hit) { at = { x, y, h, k }; hot = b; by = h; } if (i.trigger.hit && b) this.click(b, h);
    }
    this.bag.update(); const id = hot?.id ?? null; if (id !== this.hot) { this.hot = id; this.dirty = true; if (id) by.input.buzz(.12, 8); }
    this.ray.visible = this.dot.visible = !!at; if (at) { this.ray.position.copy(at.h.input.pos); this.ray.quaternion.copy(at.h.input.quat); this.ray.scale.set(1, 1, at.k); this.dot.position.set(at.x, at.y, .002).applyMatrix4(this.root.matrixWorld); this.dot.quaternion.copy(this.root.quaternion); } if (this.dirty && this.root.visible) { this.dirty = false; this.draw(); }
  }
  local(p) { return this.root.worldToLocal(p.clone()); }
  at(x, y) { const u = (x / SX + .5) * W, v = (.5 - y / SY) * H; return this.hits.find(b => u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h); }
  click(b, hand) { this.game.sound.play('press', this.root.position, .5); hand?.input.buzz(.35, 14); b.f(); this.dirty = true; }
  // ---------- drawing
  rect(x, y, w, h, r, fill, line) { const c = this.x; c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 2; c.stroke(); } }
  text(s, x, y, size, col = INK, w = 500, al = 'left') { const c = this.x; c.font = `${w} ${size}px ${FONT}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  btn(id, s, x, y, w, h, on, f, size = 28) { const hot = this.hot === id; this.rect(x, y, w, h, 12, on ? HOT : hot ? '#454a51' : '#2c3035', hot && !on ? '#7b828a' : null); this.text(s, x + w / 2, y + h / 2 + 1, size, on ? '#17181a' : INK, on ? 650 : 500, 'center'); this.hits.push({ id, x, y, w, h, f }); }
  draw() {
    const c = this.x; this.hits = []; c.clearRect(0, 0, W, H); this.rect(2, 2, W - 4, H - 4, 30, 'rgba(24,26,29,.97)', '#3a3e44'); this.text('DISTRICT', 48, 62, 34, INK, 750);
    let x = 288; for (const t of ['Bag', 'Weapons', 'People', 'Testing', 'Settings']) { this.btn('tab' + t, t, x, 28, 162, 68, this.tab === t, () => { this.tab = t; }, 27); x += 172; } this.btn('close', '✕', W - 116, 28, 76, 68, false, () => this.toggle(), 30); c.fillStyle = '#3a3e44'; c.fillRect(48, 120, W - 96, 2);
    this.tab === 'Bag' ? this.bag.draw() : this.tab === 'Weapons' ? this.weapons() : this.rows(ROWS[this.tab]); this.tex.needsUpdate = true;
  }
  weapons() {
    ORDER.forEach((id, i) => { const y = 148 + i * 112, d = WEAPONS[id], on = this.pick === id, hot = this.hot === id; this.rect(48, y, 520, 98, 14, on ? '#3b3029' : hot ? '#3a3f45' : '#26292d', on ? HOT : null); this.text(d.name, 76, y + 36, 32, INK, 650); this.text(d.type, 76, y + 71, 24, DIM); this.hits.push({ id, x: 48, y, w: 520, h: 98, f: () => { this.pick = id; } }); });
    const d = WEAPONS[this.pick], X = 624; this.text(d.name, X, 182, 48, INK, 700); this.text(d.type, X, 230, 28, DIM); const acts = { auto: 'Reloads itself', pump: 'Pump after each shot', bolt: 'Work the bolt after each shot', revolver: 'Swing-out cylinder' }, L = [['Holds', d.cap + (d.action === 'pump' ? ' shells' : ' rounds')], ['Action', acts[d.action]], ['Fire modes', d.modes.map(m => ({ semi: 'Single', auto: 'Automatic', double: 'Double action', pump: 'Pump', bolt: 'Bolt' })[m]).join(', ')], ['Weight', d.mass.toFixed(1) + ' kg'], ['Fits', fitsWhat(this.pick).map(k => ATTACHMENTS[k].name.replace('3-9x scope', 'Scope')).join(', ') || 'No attachments']];
    let y = 300; for (const [a, b] of L) { this.text(a, X, y, 27, DIM); const c = this.x; c.font = `500 27px ${FONT}`; let line = '', n = 0; for (const w of b.split(' ')) { if (c.measureText(line + w).width > 400) { this.text(line.trim(), X + 190, y + n++ * 36, 27); line = ''; } line += w + ' '; } this.text(line.trim(), X + 190, y + n * 36, 27); y += 62 + n * 36; }
    if (this.game.armory.on) { const own = [...this.game.items].some(i => i.kind === 'weapon' && i.id === this.pick && i.yours && !i.of); const lk = this.game.rank?.lock(this.pick); this.text(own ? 'You own one' : '$' + PRICE[this.pick].toLocaleString('en-US') + (lk ? `  ·  from rank ${lk}` : ''), X, 672, 40, own ? '#7fd08c' : HOT, 700); this.btn('bring', 'Show me the gun store', X, 716, 608, 96, true, () => this.game.armory.where(), 34); } else this.btn('bring', 'Put it on the counter', X, 716, 608, 96, true, () => this.game.bring(this.pick), 34);
  }
  rows(R) {
    const step = Math.min(84, 700 / R.length), h = Math.min(70, step - 8); R.forEach((r, i) => { const y = 146 + i * step; this.text(r.t, 60, y + h / 2 + 1, 31); if (r.step) { const v = settings[r.k], go = n => () => set(r.k, Math.min(r.max, Math.max(r.min, Math.round((v + n * r.step) * 100) / 100))); this.btn(r.k + '-', '−', 800, y, 92, h, false, go(-1), 40); this.text(r.f(v), 996, y + h / 2 + 2, 30, INK, 600, 'center'); this.btn(r.k + '+', '+', 1100, y, 92, h, false, go(1), 38); }
      else { const w = r.act && r.o.length < 2 ? 392 : (392 - (r.o.length - 1) * 12) / r.o.length; r.o.forEach(([v, t], j) => this.btn((r.k ?? r.act) + j, t, 800 + j * (w + 12), y, w, h, r.k && settings[r.k] === v, () => r.act ? this.game[r.act](v) : set(r.k, v), 28)); } });
  }
}
