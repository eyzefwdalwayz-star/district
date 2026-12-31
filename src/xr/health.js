// What you can take. Being hit reddens the edge of your sight on the side it came from; leave the fight for a few seconds and it wears off. Run out and you wake up back at the start.
import { WAKE } from '../city/public.js';
import * as THREE from 'three';
import { clamp, ease, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
export class Health {
  constructor(game) {
    this.game = game; this.hp = 100; this.since = 99; this.red = 0; this.flash = 0; this.down = 0; this.beat = 0; this.speed = 0; this.last = new THREE.Vector3(); this.from = new THREE.Vector3(0, 0, -1);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, toneMapped: false, uniforms: { red: { value: 0 }, hit: { value: 0 }, dir: { value: new THREE.Vector3(0, 0, -1) }, dark: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform float red,hit,dark;uniform vec3 dir;varying vec3 p;void main(){vec3 d=normalize(p);float edge=1.0-smoothstep(0.62,0.93,-d.z);float side=clamp(dot(normalize(d.xy+1e-4),normalize(dir.xy+1e-4))*0.5+0.5,0.0,1.0);float a=edge*(red*0.42+hit*mix(0.12,0.85,side*side));vec3 c=mix(vec3(0.42,0.015,0.01),vec3(0.0),dark);gl_FragColor=vec4(c,max(clamp(a,0.0,0.85),dark));}' });
    this.veil = new THREE.Mesh(new THREE.SphereGeometry(.4, 24, 16), this.mat); this.veil.frustumCulled = false; this.veil.renderOrder = 990; this.veil.visible = false; game.scene.add(this.veil);
    const c = this.card = document.createElement('canvas'); c.width = 1024; c.height = 256; const t = this.cardT = new THREE.CanvasTexture(c); this.write('You went down', 'Getting back up'); t.colorSpace = THREE.SRGBColorSpace; this.word = new THREE.Mesh(new THREE.PlaneGeometry(.9, .225), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); this.word.renderOrder = 995; this.word.frustumCulled = false; this.word.visible = false; game.scene.add(this.word);
  }
  write(a, b) { const x = this.card.getContext('2d'); x.clearRect(0, 0, 1024, 256); x.textAlign = 'center'; x.fillStyle = '#f0eee9'; x.font = '700 92px system-ui, sans-serif'; x.fillText(a, 512, 120, 1000); x.fillStyle = '#9b9a96'; x.font = '500 46px system-ui, sans-serif'; x.fillText(b, 512, 200, 1000); this.cardT.needsUpdate = true; }
  /** the same dark, for another reason */
  taken(a, b, to) { if (this.down) return; this.to = to ?? null; this.ride = !!to; this.write(a, b); this.down = .001; this.other = true; for (const h of Object.values(this.game.hands)) h.drop?.(); }
  /** which part of you is within r of a point: head, body or nothing */
  touch(p, r) { const H = this.game.body.head; if (p.distanceTo(H) < .13 + r) return 'head'; V.copy(p).sub(H); const y = -V.y; return y > .1 && y < .8 && Math.hypot(V.x, V.z) < .15 + r ? 'body' : null; }
  /** does a bullet meet you, and how far along */
  cast(from, dir) { const H = this.game.body.head, seat = this.game.car.seated; let best = null; for (const [dy, r, z] of [[-.02, .115, 'head'], [-.24, .16, 'body'], [-.4, .165, 'body'], [-.58, .16, 'body'], ...(seat ? [] : [[-.82, .13, 'leg'], [-1.1, .11, 'leg']])]) { V.copy(H); V.y += dy; if (V.y < .05) continue; const t = V.sub(from).dot(dir); if (t < .2) continue; const d2 = V.lengthSq() - t * t; if (d2 < r * r && (!best || t < best.t)) best = { t, z }; } return best; }
  /** how close a bullet passes your ears */
  near(from, dir, far) { const t = V.copy(this.game.body.head).sub(from).dot(dir); return t < 0 || t > far ? 9 : V.addScaledVector(dir, -t).length(); }
  hurt(n, from, kind, player) {
    /* another player hits everybody equally hard */ if (this.down || settings.hurt === 'off' && !player) return; if (settings.hurt === 'half' && !player) n *= .5; const g = this.game; this.hp -= n; this.since = 0; this.flash = Math.min(1, this.flash + .35 + n * .02); this.from.copy(from); for (const h of Object.values(g.hands)) h.input.buzz(Math.min(1, .45 + n * .02), kind === 'shot' ? 90 : 60); if (kind === 'shot') g.sound.play('hit-body-big', g.body.head, .8, .9, 1); if (this.hp <= 0) this.fall();
  }
  fall() { this.held = false; this.write('You went down', this.game.range.hall ? 'Getting back up' : 'Taking you to Lakeshore General'); this.hp = 0; this.down = .001; this.game.law?.clear(); for (const h of Object.values(this.game.hands)) h.drop?.(); this.game.sound.play('fall-big', this.game.body.head, .8, .8, 1); }
  update(dt) {
    const g = this.game, H = g.body.head, u = this.mat.uniforms; V.copy(H).sub(this.last); this.last.copy(H); const sp = V.setY(0).length() / Math.max(dt, .004); this.speed += (Math.min(6, sp) - this.speed) * ease(5, dt); this.since += dt; if (!this.down && this.since > 4.5 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * 15); this.flash *= Math.exp(-2.2 * dt); const low = clamp(1 - this.hp / 70); this.red += (low - this.red) * ease(4, dt);
    if (low > .35 && !this.down) { this.beat += dt * (1.1 + low * .9); if (this.beat > 1) { this.beat -= 1; for (const h of Object.values(g.hands)) h.input.buzz(.16 + low * .16, 28); } } let dark = 0;
    if (this.down) { const t0 = this.down; this.down += dt; const t = this.down; dark = t < 3.4 ? smooth(0, .7, t) : 1 - smooth(3.4, 4.1, t); if (t0 < 1.6 && t >= 1.6) this.wake(); if (t > 4.2) { this.down = 0; this.ride = false; if (this.other) { this.other = false; this.write('You went down', 'Getting back up'); } } }
    const pulse = 1 + .18 * Math.sin(this.beat * 6.283); u.red.value = this.red * pulse; u.hit.value = this.flash; u.dark.value = dark; this.veil.visible = u.red.value > .01 || this.flash > .01 || dark > 0; if (this.veil.visible) { g.headM.decompose(this.veil.position, this.veil.quaternion, W); u.dir.value.copy(this.from).sub(H).applyQuaternion(Q.copy(this.veil.quaternion).invert()); if (u.dir.value.z > .3 * u.dir.value.length()) u.dir.value.y -= .3; } this.word.visible = dark > .9; if (this.word.visible) { this.word.position.set(-g.headM.elements[8], 0, -g.headM.elements[10]).normalize().multiplyScalar(1.6).add(H); this.word.lookAt(H); }
  }
  /** lit again: in the ward, or in the open cell after the police had you */
  wake() { const g = this.game, S = g.car.seat; if (this.to) { const f = this.to; this.to = null; f(); return; } g.garage.truck.bed.you = false; this.hp = 100; this.since = 99; this.flash = 0; this.red = 0; const [a, b, c, d] = g.range.hall ? [g.home[0] + .4, g.home[2] - .1, g.home[0] - 1.6, g.home[2] - 1.2] : WAKE[this.held ? 'cell' : 'bed']; this.held = false; S.stand(V.set(a, 0, b).clone(), W.set(c, 0, d).clone()); for (const p of g.people.on) p.foe.stop(25); }
}
