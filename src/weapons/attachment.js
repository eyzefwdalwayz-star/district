// Sights, lights, grips and suppressors: each knows where it fits, clicks on when you hold it there and let go, and comes off with a pull.
import * as THREE from 'three';
import { Item } from './item.js';
import { ATTACHMENTS, fits } from './defs.js';
import { clamp, ease } from '../core/spring.js';
import { thaw } from './still.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1);
const SIDE = new THREE.Euler(0, 0, Math.PI / 2), NONE = new THREE.Euler(), HP = new THREE.Vector3(), HQ = new THREE.Quaternion(), NQ = new THREE.Quaternion();
export const mountPose = (w, mount, out = new THREE.Matrix4()) => out.compose(V.copy(mount === 'muzzle' ? w.at.muzzle : w.at['rail_' + mount]), Q.setFromEuler(mount === 'side' ? SIDE : NONE), ONE);
export class Attachment extends Item {
  constructor(game, kind) {
    super(game, kind, kind); this.def = ATTACHMENTS[kind]; this.attachment = true; this.weapon = null; this.lit = true;
    this.handle('main', game.assets.grips[kind].main, { reach: .075, bias: -.012, ok: () => !this.weapon || (this.weapon.held && kind !== 'foregrip') });
    if (kind === 'reddot') this.parts.lens.material = dotGlass(); if (kind === 'scope') this.lens = scopeGlass(this); this.loose({ scope: .6, suppressor: .45 }[kind] ?? .2);
  }
  attach(w, mount) { thaw(w); w.hung = 0; this.weapon = w; this.mount = mount; w.on[mount] = this; this.near = null; this.park({ at: w.root, pose: mountPose(w, mount) }); w.dirty = true; if (this.kind === 'foregrip') w.setGrip2(this); this.click('snap-on'); this.game.restock(this.kind); }
  detach() { const w = this.weapon; if (!w) return; delete w.on[this.mount]; w.dirty = true; this.weapon = null; if (this.kind === 'foregrip') w.setGrip2(null); this.click('snap-off'); this.unpark(); }
  click(name) { this.game.sound.play(name, V.setFromMatrixPosition(this.root.matrixWorld), .7); }
  /** while it is on a weapon, taking hold does nothing yet: it comes off after a 4 cm pull */
  grab(hand, h) { this.on = 0; if (this.weapon) { this.holds[hand.side] = h; this.from = hand.input.pos.clone().applyMatrix4(M.copy(this.weapon.root.matrixWorld).invert()); } else super.grab(hand, h); }
  letGo(hand) {
    delete this.holds[hand.side]; if (this.weapon || this.held) return; const n = this.near; this.near = null;
    if (n && !n.w.on[n.mount]) { hand.input.buzz(.55, 25); n.w.buzz(.35, 20); return this.attach(n.w, n.mount); }
    if (!this.game.shelve(this, hand.palm)) this.drop(hand.input.velocity(V), hand.input.spin(W));
  }
  update(dt) {
    const hand = this.holds.left ? this.game.hands.left : this.holds.right ? this.game.hands.right : null; if (!hand) return;
    if (this.weapon) { if (V.copy(hand.input.pos).applyMatrix4(M.copy(this.weapon.root.matrixWorld).invert()).distanceTo(this.from) < .04) return; this.detach(); hand.input.buzz(.4, 20); this.wait = .5; }
    this.wait = Math.max(0, (this.wait ?? 0) - dt); this.follow(hand); if (hand.input.trigger.hit && this.at.light) { this.lit = !this.lit; this.game.sound.play('switch', hand.palm, .5, 1.3); }
    const was = this.near; this.near = this.wait ? null : this.search(); if (!this.near) return; if (!was || was.w !== this.near.w || was.mount !== this.near.mount) { hand.input.buzz(.3, 14); this.on = 0; }
    this.on = Math.min(1, this.on + dt * 9); this.root.matrixWorld.decompose(HP, HQ, S); mountPose(this.near.w, this.near.mount, N).premultiply(this.near.w.root.matrixWorld).decompose(W, NQ, S); this.place(M.compose(HP.lerp(W, this.on), HQ.slerp(NQ, this.on), ONE));
  }
  /** the closest free mount it fits, if it is close enough */
  search() {
    let best = null, bd = this.near ? .085 : .06; this.root.matrixWorld.decompose(HP, HQ, S);
    for (const w of this.game.items) if (w.kind === 'weapon') for (const mount of this.def.fits) { if (!fits(this.kind, w.id, mount) || w.on[mount]) continue; mountPose(w, mount, N).premultiply(w.root.matrixWorld).decompose(W, NQ, S); const d = W.distanceTo(HP); if (d < bd && NQ.angleTo(HQ) < 1.7) { bd = d; best = { w, mount }; } } return best;
  }
}

// ---------- glass
const EYE = 'vec3 e=-(transpose(mat3(viewMatrix))*viewMatrix[3].xyz);vE=transpose(mat3(modelMatrix))*(e-modelMatrix[3].xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);';
/** a dot that stays on the target wherever your eye is: drawn along the sight's own direction, infinitely far away */
let dot = null; const dotGlass = () => dot ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, vertexShader: `varying vec3 vP;varying vec3 vE;void main(){vP=position;${EYE}}`,
  fragmentShader: `varying vec3 vP;varying vec3 vE;void main(){vec3 d=normalize(vP-vE);float on=step(0.0,-d.z);vec2 a=d.xy/max(-d.z,0.2);float r=length(a),w=max(fwidth(r),0.0002);float c=(1.0-smoothstep(0.0016,0.0016+w*1.5,r))*on,g=exp(-r*r/0.00004)*0.22*on;gl_FragColor=vec4(vec3(0.012,0.021,0.027)+vec3(1.0,0.10,0.04)*(c*1.3+g),0.07+c*0.9);
#include <colorspace_fragment>
}` });
let rt = null; const cam = new THREE.PerspectiveCamera(5, 1, .75, 90);
function scopeGlass(a) {
  rt ??= new THREE.WebGLRenderTarget(640, 640, { samples: 4, type: THREE.HalfFloatType });
  const m = new THREE.Mesh(new THREE.CircleGeometry(.0224, 40), new THREE.ShaderMaterial({ uniforms: { map: { value: rt.texture }, on: { value: 0 } }, vertexShader: `varying vec2 vP;varying vec3 vE;void main(){vP=position.xy/0.0224;${EYE}}`,
    fragmentShader: `uniform sampler2D map;uniform float on;varying vec2 vP;varying vec3 vE;void main(){float r=length(vP);/* your eye has to be behind it: off to the side a shadow creeps in */float eye=(1.0-smoothstep(0.8,1.05,length(vP+vE.xy/0.016)*0.85))*(1.0-smoothstep(0.93,0.985,r))*on;
vec3 c=texture2D(map,vP*0.5+0.5).rgb;vec2 q=abs(vP);float w=max(fwidth(vP.x),0.0008);float thin=1.0-smoothstep(0.0022,0.0022+w,min(q.x,q.y)),thick=max((1.0-smoothstep(0.012,0.012+w,q.x))*step(0.42,q.y),(1.0-smoothstep(0.012,0.012+w,q.y))*step(0.42,q.x)),tick=0.0;
for(int i=1;i<4;i++){float o=float(i)*0.105;tick=max(tick,(1.0-smoothstep(0.003,0.003+w,abs(q.x-o)))*step(q.y,0.016));tick=max(tick,(1.0-smoothstep(0.003,0.003+w,abs(vP.y+o)))*step(q.x,0.016));}
c=mix(c,vec3(0.004),max(thin,max(thick,tick))*0.95);c=mix(c,vec3(1.4,0.12,0.03),1.0-smoothstep(0.007,0.007+w,r));vec3 g=vec3(0.004,0.006,0.01)+vec3(0.03,0.05,0.08)*pow(clamp(1.0-r,0.0,1.0),2.0)*(1.0-on);gl_FragColor=vec4(mix(g,c,eye),1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); m.position.copy(a.at.glass); m.frustumCulled = false; a.root.add(m); return m;
}
/** draws what the scope sees, only while your head is close behind it */
export function scopeView(game, renderer, scene) {
  let s = null, near = .34; for (const it of game.items) if (it.lens) { it.lens.material.uniforms.on.value = 0; it.lens.getWorldPosition(V); S.copy(game.body.head).sub(V); const d = S.length(); if (d < near && W.set(0, 0, 1).transformDirection(it.root.matrixWorld).dot(S) > 0) { near = d; s = it; } } if (!s) return;
  s.lens.material.uniforms.on.value = clamp((.34 - near) / .08); s.root.matrixWorld.decompose(V, Q, S); cam.position.copy(s.at.sight).applyMatrix4(s.root.matrixWorld); cam.quaternion.copy(Q); cam.fov = 2 * Math.atan(.25 / game.zoom) * 57.2958; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const xr = renderer.xr.enabled, auto = renderer.shadowMap.autoUpdate, t = renderer.getRenderTarget(); renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; s.lens.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(t); s.lens.visible = true; renderer.xr.enabled = xr; renderer.shadowMap.autoUpdate = auto;
}
/** the one lamp and the laser lines */
export class Lights {
  constructor(game) {
    this.game = game; const l = this.spot = new THREE.SpotLight('#fff3df', 0, 26, .3, .55, 1.4); game.scene.add(l, l.target); const add = { transparent: true, depthWrite: false };
    this.lasers = [0, 1].map(() => { const line = new THREE.Mesh(new THREE.CylinderGeometry(.0009, .0009, 1, 5, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ ...add, color: '#ff2a18', opacity: .2, blending: THREE.AdditiveBlending })), d = new THREE.Mesh(new THREE.CircleGeometry(1, 18), new THREE.MeshBasicMaterial({ ...add, color: new THREE.Color(3, .25, .12), polygonOffset: true, polygonOffsetFactor: -6 })); line.frustumCulled = d.frustumCulled = line.visible = d.visible = false; game.scene.add(line, d); return { line, d }; });
  }
  update(dt) {
    let lamp = null, n = 0; for (const it of this.game.items) { if (!it.at.light) continue; const w = it.weapon; if (!(w ? w.held && w.lamp : it.held && it.lit)) continue; if (it.kind === 'flashlight') lamp ??= it; else if (n < 2) this.beam(this.lasers[n++], it); }
    for (; n < 2; n++) this.lasers[n].line.visible = this.lasers[n].d.visible = false; const l = this.spot; this.lit = !!lamp; l.intensity += ((lamp ? 90 : 0) - l.intensity) * ease(30, dt); if (lamp) { l.position.copy(lamp.at.light).applyMatrix4(lamp.root.matrixWorld); l.target.position.copy(lamp.at.light).add(V.set(0, 0, -5)).applyMatrix4(lamp.root.matrixWorld); l.target.updateMatrixWorld(); }
  }
  beam(o, it) { V.copy(it.at.light).applyMatrix4(it.root.matrixWorld); W.set(0, 0, -1).transformDirection(it.root.matrixWorld); const h = this.game.physics.cast(V, W, 80, it.weapon?.what ?? it.what), L = h ? h.t : 80; o.line.visible = true; o.line.position.copy(V); it.root.getWorldQuaternion(o.line.quaternion); o.line.scale.set(1, 1, L); o.d.visible = !!h; if (h) { o.d.position.copy(h.point).addScaledVector(h.normal, .002); o.d.quaternion.setFromUnitVectors(S.set(0, 0, 1), h.normal); o.d.scale.setScalar(.0035 + L * .00045); } }
}
