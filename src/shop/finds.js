// What there is to find: the places nobody tells you about (city/hideouts.js), a safe in each, and twelve old tram tokens all over the city. What you found stays found.
import * as THREE from 'three';
import { Screen } from '../ui/touch.js';
import { Safe } from './safe.js';
import { HIDEOUTS } from '../city/hideouts.js';
import { PLACES } from '../city/places.js';

const KEY = 'district.finds', V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), DAY = 20 * 3600e3, PRIZE = 1500, HAND = '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive';
/** tokens out in the open: on things you walk past. The other six are in the hideouts */
const OUT = [[-68, .125, 57.2], [97.1, .125, 97.4], [-29.05, .05, 41.7], [58.9, .15, 63.6], [-9.5, .15, 197.2], [18.1, .03, 124.9]];
export class Finds {
  constructor(game) {
    this.game = game; const h = this.h = game.range.lot.street.hideouts; if (!h) return; this.got = { place: [], token: [], safe: {} }; try { const k = JSON.parse(localStorage.getItem(KEY) ?? '{}'); if (Array.isArray(k.place)) this.got.place = k.place.filter(id => HIDEOUTS.some(q => q.id === id)); if (Array.isArray(k.token)) this.got.token = k.token.filter(Number.isInteger); if (k.safe && typeof k.safe === 'object') this.got.safe = k.safe; } catch { /* nothing kept */ }
    this.tokens = [...HIDEOUTS.flatMap(q => h.at[q.id].tokens), ...OUT].map(([x, y, z], i) => ({ i, p: new THREE.Vector3(x, y + .004, z), yaw: i * 2.4 })); this.coins(); this.boxes = HIDEOUTS.map(q => this.box(q, h.at[q.id])); for (const id of this.got.place) this.pin(id);
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.got)); } catch { /* full */ } }
  reset() { if (!this.h) return; for (let i = PLACES.length - 1; i >= 0; i--) if (PLACES[i][0] === 20) PLACES.splice(i, 1); this.got = { place: [], token: [], safe: {} }; this.save(); this.lay(); for (const b of this.boxes) b.fill(); }
  pin(id) { const q = HIDEOUTS.find(h => h.id === id); if (!PLACES.some(p => p[3] === q.name)) PLACES.push([20, ...q.pin, q.name, ...q.door]); }
  // ---------- the safe in each: its numbers are on a note somewhere about the place, elsewhere every time
  box(q, at) {
    const g = this.game, me = this, st = g.range.lot.street, group = new THREE.Group(), paper = new THREE.Group(); st.group.add(group, paper); const guard = { game: g, s: { id: q.id }, st, code: '', known: false, hint: 'The numbers are on a note somewhere near', crime() { me.got.safe[q.id] = Date.now(); me.save(); g.sound.play('job-done', g.body.head, .4); } }, safe = new Safe(guard, at.safe, group);
    const note = new Screen(g, .1, .1, 160, s => { s.rect(0, 0, 160, 160, 0, '#efe6c8'); s.rect(70, 6, 20, 20, 10, '#a5302a'); s.x.save(); s.x.translate(80, 74); s.x.rotate(.05); s.text({ yard: 'the box', boat: 'don’t forget', print: 'paper money', cold: 'keep it cold' }[q.id], 0, -10, 25, '#2b3a6b', 'center', 600, HAND, 140); s.text(safe.code, 0, 44, 54, '#2b3a6b', 'center', 700, HAND, 146); s.x.restore(); }, { glow: false }); paper.add(note.mesh); group.visible = paper.visible = false;
    const b = { q, at, group, paper, safe, guard, note, fill() { safe.reset(); guard.known = false; let i; do i = Math.random() * at.notes.length | 0; while (i === b.where && at.notes.length > 1); b.where = i; const n = at.notes[i]; note.mesh.position.set(...n.p); note.mesh.rotation.set(0, n.yaw, 0); note.mesh.rotateZ((i % 2 ? -1 : 1) * .07); note.mesh.updateMatrixWorld(true); note.dirty = true; const t = me.got.safe[q.id]; if (t && Date.now() - t < DAY) { safe.open = true; safe.swing = 1.95; safe.g.rotation.y = safe.yaw - 1.95; safe.pad.dirty = true; note.mesh.visible = false; } else note.mesh.visible = true; } }; b.fill(); return b;
  }
  read(b) { const m = b.note.mesh, e = this.game.headM.elements; if (b.guard.known || !m.visible || b.safe.open) return; m.getWorldPosition(V).sub(this.game.body.head); const d = V.length(); if (d < 1.6 && -(V.x * e[8] + V.y * e[9] + V.z * e[10]) > d * .82) { b.guard.known = true; this.game.hud.note('Safe code: ' + b.safe.code); } }
  // ---------- tokens
  coins() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#c99a3e'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#7a5520'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); x.fillStyle = '#7a5520'; x.textAlign = 'center'; x.font = '900 29px Georgia, serif'; for (const [s, d] of [['LAKE CITY TRAM', 1], ['GOOD FOR ONE FARE', -1]]) [...s].forEach((l, i) => { const a = (i - (s.length - 1) / 2) * .205 * d; x.save(); x.translate(128, 128); x.rotate(a); x.fillText(l, 0, d > 0 ? -82 : 101); x.restore(); }); x.beginPath(); x.roundRect(72, 92, 112, 62, 10); x.fill(); x.fillStyle = '#c99a3e'; for (let i = 0; i < 4; i++) x.fillRect(81 + i * 25, 101, 19, 23); x.fillRect(72, 136, 112, 5); x.fillStyle = '#7a5520'; for (const a of [98, 158]) { x.beginPath(); x.arc(a, 160, 11, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.CylinderGeometry(.024, .024, .004, 28); { const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(n.getY(i)) < .5) u.setXY(i, .5, .02); } const m = this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: t, metalness: .75, roughness: .32, emissive: '#5a3c10', emissiveIntensity: .35 }), this.tokens.length); m.frustumCulled = false; this.game.scene.add(m); this.lay();
  }
  lay() { for (const c of this.tokens) { const on = !this.got.token.includes(c.i); c.on = on; this.mesh.setMatrixAt(c.i, M.compose(c.p, Q.setFromEuler(E.set(0, c.yaw, 0)), S.setScalar(on ? 1 : 0))); } this.mesh.instanceMatrix.needsUpdate = true; }
  take(c, h) {
    const g = this.game; this.got.token.push(c.i); this.save(); this.lay(); const n = this.got.token.length, N = this.tokens.length; h.input.buzz(.5, 45); g.sound.play('coins', c.p, .8, 1, 1); if (n < N) { g.wallet.add(25, false, 'An old tram token'); g.hud.note(`Tram token ${n} of ${N}  ·  +$25`); } else { g.wallet.add(PRIZE, false, 'All the tram tokens'); g.sound.play('job-done', g.body.head, .6); g.hud.note(`All ${N} tokens  ·  +$${PRIZE.toLocaleString('en-US')}`); }
  }
  update(dt) {
    const g = this.game, H = g.body.head; if (!this.h) return; let near = false;
    for (const b of this.boxes) { const [a, c, d, e] = b.q.room, by = H.x > a - 8 && H.x < c + 8 && H.z > d - 8 && H.z < e + 8; b.paper.visible = by; b.group.visible = by && b.safe.g.getWorldPosition(V).distanceTo(H) < 5.5; if (!by) continue; b.note.update(); const [i, j, k, l] = b.q.in, inn = H.x > i && H.x < j && H.z > k && H.z < l; b.safe.update(dt, inn); if (!inn) continue; this.read(b); if (!this.got.place.includes(b.q.id)) { this.got.place.push(b.q.id); this.save(); this.pin(b.q.id); const n = this.got.place.length; g.wallet.add(100, false, 'Found ' + b.q.name); g.sound.play('job-done', H, .5); g.hud.note(`Hidden place ${n} of ${HIDEOUTS.length}  ·  +$100`); } }
    for (const c of this.tokens) { if (!c.on) continue; if (Math.hypot(c.p.x - H.x, c.p.z - H.z) > 26) continue; near = true; for (const h of Object.values(g.hands)) if (!h.held && h.input.on && h.input.grip.hit && h.palm.distanceTo(c.p) < .13) { this.take(c, h); break; } } this.mesh.visible = near;
  }
}
