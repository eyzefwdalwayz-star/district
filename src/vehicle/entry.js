// Getting in and out with one button. Next to a vehicle: A or X, the door swings open, you are in the seat, the door shuts.
// In the seat: the same button brakes, opens the door and puts you on your feet. Doing it by hand still works.
import * as THREE from 'three';
import { clamp, ease } from '../core/spring.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), W_ = 640, H_ = 128, FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
export class Entry {
  constructor(game, garage) {
    this.game = game; this.garage = garage; this.way = null; this.show = 0; const c = this.c = document.createElement('canvas'); c.width = W_; c.height = H_; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sign = new THREE.Mesh(new THREE.PlaneGeometry(.525, .105), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); this.sign.renderOrder = 60; this.sign.visible = false; game.scene.add(this.sign);
  }
  /** a hand whose A or X does nothing else right now */
  hands(seated) { const H = this.game.hands; return [H.right, H.left].filter(h => h.input.on && (h.held ? h.held.car : seated || !h.busy)); }
  /** the vehicle you could get into from here, and which part of it */
  reach() {
    const H = this.game.body.head; let best = null, d = .95; for (const c of this.garage.list) { if (c.seat.job || c.speed > 1.6) continue; V.copy(H).applyMatrix4(c.place_); const [x, z] = c.half, e = Math.hypot(Math.max(0, Math.abs(V.x) - x), Math.max(0, Math.abs(V.z) - z)); if (e < d && Math.abs(H.y - c.root.position.y) < 2.6) { d = e; best = c; this.bed = !!c.bed?.near(V); this.side = V.x < 0 ? 'L' : 'R'; } } return best;
  }
  /** what the button would do there */
  word(c, h) { const no = this.game.fleet?.why(c); if (no) return no; const taken = c.crew[0]; if (c.net) return this.along(c) ? h + '|Ride along' : ''; if (c.fallen) return c.lift ? '' : h + '|Pick it up'; if (this.bed) return h + '|Ride in the back'; return taken ? (taken.hp <= 0 ? 'Pull the driver out' : '') : h + (c.doors ? '|Get in' : '|Get on'); }
  /** another player drives, and the seat beside them is free */
  along(c) { return !!c.doors && !c.crew[1] && !c.net?.cop; }
  update(dt) {
    const g = this.game, me = this.garage.list.find(c => c.seated), deck = this.garage.deck, w = this.way; let c = null, word = ''; if (g.health.down) { this.way = null; this.sign.visible = false; return; }
    if (w) { w.t += dt; if (w.out ? this.leave(w) : this.enter(w)) this.way = null; }
    else if (me || deck) { const c = me ?? deck.car, h = !c.seat.job && this.hands(true).find(h => h.input.a.hit); if (h) { h.input.buzz(.4, 25); if (deck) deck.leaving = !deck.leaving; else this.way = { c, out: true, t: 0, stopped: false }; } }
    else if ((c = this.reach())) { const F = this.hands(false); word = F.length ? this.word(c, F[0].side === 'right' ? 'A' : 'X') : ''; if (word.includes('|')) { const h = F.find(h => h.input.a.hit); if (h) { h.input.buzz(.4, 25); this.start(c, this.bed); word = ''; } } }
    this.hint(c, word, dt);
  }
  start(c, bed = false) { if (this.game.fleet?.why(c)) return; c.unlock?.(); if (c.net) { if (this.way || c.seat.job || !this.along(c)) return; this.way = { c, t: 0, s: 'R', along: true }; c.doors.R.swing(1); return; } if (this.way || c.seat.job || c.crew[0] && !bed) return; if (c.fallen) return c.raise(); if (bed) return c.bed.climb(); this.way = { c, t: 0, s: this.side ?? 'L' }; c.doors?.[this.way.s].swing(1); }
  enter(w) { const c = w.c; if (c.doors && w.t < .3) return false; if (!w.sat && w.along && (!c.net || !this.along(c) || c.speed > 2.5)) { c.doors.R.swing(0); return true; } if (!w.sat) { w.sat = true; c.seat.sit(w.along ? 1 : 0); } if (w.t < .62) return false; for (const s in c.doors) c.doors[s].swing(0); return true; }
  leave(w) {
    const c = w.c, H = Object.values(this.game.hands); if (!c.seated && !w.gone) return true;
    if (!w.stopped) { if (w.t > .15 && (H.some(h => h.input.trigger.hit && h.side === 'right') || this.hands(true).some(h => h.input.a.hit))) { c.dash.say('Driving on'); return true; } if (c.speed > .7) { if (w.t > .1 && !w.said) { w.said = true; if (c.seat.side) this.game.hud.note('You get out as soon as the car stops'); else c.dash.say(c.doors ? 'Stopping to get out' : 'Stopping'); } return false; } w.stopped = true; w.t = 0; const at = c.seat.way(c.seat.side ? 1 : -1); if (!at) { c.dash.say('No room to get out here'); return true; } w.s = at.s < 0 ? 'L' : 'R'; c.doors?.[w.s].swing(1); }
    if (!w.gone) { if (w.t > (c.doors ? .28 : .1)) { w.gone = true; w.t = 0; c.seat.leave(w.s === 'L' ? -1 : 1); } return false; }
    if (w.t < .5) return false; for (const s in c.doors) c.doors[s].swing(0); return true;
  }
  /** the way out has begun: feet off the gas */
  holds(c) { const w = this.way; return w?.out && w.c === c && !c.seat.side ? (c.speed > .5 ? 1 : .09) : 0; }
  // ---------- the little sign at the door
  hint(c, word, dt) {
    if (word && word !== this.said) { this.said = word; this.draw(word); } this.show += ((word ? 1 : 0) - this.show) * ease(12, dt); const m = this.sign; m.visible = this.show > .03; if (!m.visible) return; if (word) { this.car = c; this.on = this.bed; } c = this.car; if (!c) return;
    const H = this.game.body.head; V.copy(H).applyMatrix4(c.inv); if (this.on) W.set(0, .92, c.half[1]).applyMatrix4(c.root.matrixWorld); else if (c.doors) W.setFromMatrixPosition(c.doors[V.x < 0 ? 'L' : 'R'].nodes.out.matrixWorld); else W.copy(c.at.dial).applyMatrix4(c.root.matrixWorld);
    V.copy(H).sub(W); const l = V.length() || 1; W.addScaledVector(V, .16 / l); W.y += .17; m.position.copy(W); V.copy(H).sub(W); m.rotation.set(-Math.atan2(V.y, Math.hypot(V.x, V.z)), Math.atan2(V.x, V.z), 0, 'YXZ'); m.scale.setScalar(clamp(l * .85, .6, 1.5) * (.85 + .15 * this.show)); m.material.opacity = this.show;
  }
  draw(word) {
    const x = this.c.getContext('2d'), [k, t] = word.includes('|') ? word.split('|') : ['', word]; x.clearRect(0, 0, W_, H_); x.font = `650 54px ${FONT}`; const w = x.measureText(t).width + (k ? 104 : 0) + 64, x0 = (W_ - w) / 2; x.fillStyle = 'rgba(14,16,19,.86)'; x.beginPath(); x.roundRect(x0, 14, w, 100, 50); x.fill(); x.textBaseline = 'middle'; x.textAlign = 'left';
    if (k) { x.fillStyle = '#ff6b2c'; x.beginPath(); x.arc(x0 + 54, 64, 34, 0, 7); x.fill(); x.fillStyle = '#14100d'; x.textAlign = 'center'; x.font = `800 46px ${FONT}`; x.fillText(k, x0 + 54, 67); x.font = `650 54px ${FONT}`; x.textAlign = 'left'; } x.fillStyle = '#eef0ec'; x.fillText(t, x0 + (k ? 104 : 32), 66); this.tex.needsUpdate = true;
  }
}
