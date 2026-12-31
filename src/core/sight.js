// How far away each kind of thing is drawn, and how it comes and goes. All of it in one place, in metres and seconds. The setting "View distance" stretches or shrinks the lot.
import * as THREE from 'three'; import { settings } from './settings.js';

export const SIGHT = {
  room: { far: 72, fade: .6 },      /* what is inside a shop, through its window */
  parked: { far: 150, fade: .5 },   /* cars at the curb; fade is also how long a change to a lighter shape takes */
  car: { far: 165, soft: 16, fade: .3 }, /* cars that drive: over the last metres they thin out */
  door: { far: 92 }, sign: { far: 64 }, fine: 1, /* small parts of the city: 1 = until they are smaller than half a dot */
};
export const reach = kind => SIGHT[kind].far * (settings.view || 1);

/** is somebody in front of the window of a shop, near enough to see in? room: x0 x1 z0 z1, side: where the window is */
export function through(room, side, H, far = reach('room')) {
  const [a, b, c, d] = room, x = (a + b) / 2, z = (c + d) / 2; if (Math.hypot(H.x - x, H.z - z) > far) return false; return side.includes('S') && H.z < c + .5 || side.includes('N') && H.z > d - .5 || side.includes('W') && H.x < a + .5 || side.includes('E') && H.x > b - .5;
}

/** The same material, but it can be there only in part: a fine pattern of dots that fills up. Nothing is see-through, so nothing has to be sorted and nothing shines through twice */
const made = new WeakMap(), DOTS = 'fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))))';
export function fading(m) {
  let c = made.get(m); if (c) return c; made.set(m, c = m.clone()); const own = m.onBeforeCompile, key = m.customProgramCacheKey(), seen = c.seen = { value: 1 };
  c.onBeforeCompile = (s, r) => { own.call(m, s, r); s.uniforms.uSeen = seen; s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uSeen;\nvoid main() {\n  if (${DOTS} >= uSeen) discard;`); }; c.customProgramCacheKey = () => key + '|dots'; return c;
}
/** the same for things that are drawn many at a time: each has its own share, in the attribute aSeen */
export function dotted(m) { const own = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { own.call(m, s, r); s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aSeen; varying float vSeen;\nvoid main() {\n  vSeen = aSeen;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vSeen;\nvoid main() {\n  if (vSeen < .999 && ${DOTS} >= vSeen) discard;`); }; m.customProgramCacheKey = () => key + '|many dots'; return m; }

/** rooms: a mesh that is switched on some way off fills up instead of being there at once */
export class Fades {
  constructor(list, shown) { this.list = list; this.shown = shown; this.on = new Set(); for (const l of list) { l.was = false; const m = l.m, before = m.onBeforeRender; m.onBeforeRender = (...a) => { before(...a); if (m.material.seen) m.material.seen.value = m.userData.dots; }; } }
  update(dt, H, jump) {
    for (const l of this.list) { const m = l.m, s = !l.gone && this.shown(m); if (s === l.was) continue; l.was = s; if (s && !jump && l.ball && Math.hypot(l.ball.center.x - H.x, l.ball.center.z - H.z) > l.ball.radius + 4 && m.material.isMeshStandardMaterial && !m.material.transparent) { m.userData.solid ??= m.material; m.userData.dots = 0; m.material = fading(m.userData.solid); this.on.add(l); } else if (this.on.has(l)) this.stop(l); }
    for (const l of this.on) { const u = l.m.userData; u.dots += dt / SIGHT.room.fade; if (u.dots >= 1) this.stop(l); }
  }
  /** the dotted twins are made ready one at a time, long before the first is needed */
  warm(game) { this.todo ??= [...new Set([...this.list.map(l => l.m.userData.solid ?? l.m.material).filter(m => m.isMeshStandardMaterial && !m.transparent), ...game.garage.list.map(c => c.far?.material).filter(m => m && !m.seen)])]; const m = this.todo.pop(); if (m) game.renderer.compile(this.probe ??= new THREE.Mesh(new THREE.BufferGeometry(), m), game.camera, game.scene), this.probe.material = fading(m), game.renderer.compile(this.probe, game.camera, game.scene); }
  stop(l) { l.m.material = l.m.userData.solid; l.m.userData.dots = undefined; this.on.delete(l); }
}
