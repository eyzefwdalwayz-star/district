// Fire: flames that stand on the ground, on a rag or on somebody, all drawn in one go; patches of burning fuel; and what fire does to people.
import * as THREE from 'three';
import { clamp, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), A = v(), C = v(), D = v(), UP = v().set(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), MAX = 72, BONES = [2, 2, 1, 12, 13, 4, 5, 3];
export class Fire {
  constructor(game) {
    this.game = game; this.pools = []; this.torches = new Set(); this.n = 0; this.air = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); for (const x of [this.a, this.b]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.instanceCount = 0;
    // iA: foot of the flame, half its width   iB: height, its own number, how strong, how far it leans
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, nz: { value: noise() } },
      vertexShader: 'attribute vec4 iA,iB;varying vec2 u;varying vec2 s;void main(){vec3 c=cameraPosition-iA.xyz;vec3 r=normalize(vec3(c.z,0.0,-c.x)+1e-5);float y=position.y;vec3 p=iA.xyz+r*(position.x*iA.w+iB.w*y*y*iB.x)+vec3(0.0,(y*1.06-0.06)*iB.x,0.0);/* a little toward you, so it does not cut into what it burns on */p+=normalize(c)*iA.w*0.35;u=vec2(position.x,y);s=iB.yz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);}',
      fragmentShader: `uniform float t;uniform sampler2D nz;varying vec2 u;varying vec2 s;void main(){float y=u.y,k=s.x*7.31;float sway=texture2D(nz,vec2(k,y*0.12-t*0.23)).r-0.5;float x=u.x+sway*0.9*y;
float a=texture2D(nz,vec2(x*0.21+k,y*0.20-t*0.36-k*3.0)).r,b=texture2D(nz,vec2(x*0.47+k*2.0,y*0.42-t*0.71)).r,c1=texture2D(nz,vec2(x*0.9-k,y*0.8-t*1.05)).r,n=a*0.5+b*0.33+c1*0.17;
/* full at the foot, torn into tongues further up */float e=1.0-x*x*(0.95+1.5*y)-y*0.98;float v=e*0.92+(n-0.5)*(0.7+2.5*y)-0.03;v*=0.35+0.65*s.y;v-=0.35*(1.0-s.y);float f=smoothstep(0.03,0.32,v)*(1.0-smoothstep(0.35,1.0,length(vec2(u.x*1.05,max(0.0,0.34-y)/0.34))-(n-0.5)*0.5))*smoothstep(1.0,0.82,y)*smoothstep(1.0,0.75,abs(u.x));if(f<0.006)discard;
float h=clamp(v*0.95-y*0.12+(n-0.5)*0.5,0.0,1.0);vec3 c=mix(vec3(0.42,0.025,0.003),vec3(0.95,0.15,0.012),smoothstep(0.03,0.26,h));c=mix(c,vec3(1.0,0.40,0.05),smoothstep(0.24,0.52,h));c=mix(c,vec3(1.0,0.74,0.24),smoothstep(0.52,0.92,h));gl_FragColor=vec4(c*f,f*mix(0.55,0.86,smoothstep(0.1,0.5,h)));
#include <colorspace_fragment>
}` });
    const m = this.mesh = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; game.scene.add(m); this.scorch = scorches(game.scene);
  }
  /** one flame for this frame */
  flame(p, w, h, id, k = 1, lean = 0) { if (this.n >= MAX || k < .02) return; const i = this.n++ * 4; this.a.array.set([p.x, p.y, p.z, w], i); this.b.array.set([h, id, k, lean], i); }
  /** burning fuel over the ground */
  spill(p, r = 1.5, life = 13, n = 15) {
    const R = this.game.range, y = R.heightAt(p.x, p.z), F = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(-.3, .3), d = Math.sqrt((i + .4) / n) * r * rnd(.85, 1.1), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; A.set(x, y + .3, z); C.set(p.x, y + .3, p.z); D.subVectors(A, C); const l = D.length(); /* walls stop it */ if (l > .1 && this.game.physics.cast(C, D.divideScalar(l), l)) continue; F.push({ p: v().set(x, R.heightAt(x, z) + .01, z), w: rnd(.36, .54) * (1.12 - .3 * d / r), h: rnd(.62, 1.15) * (1.2 - .6 * d / r), id: Math.random(), at: d * .16, end: rnd(.72, 1) }); }
    const o = { p: v().set(p.x, y, p.z), r, life, t: 0, F, loop: this.game.sound.loop('fire', 1.6) }; if (this.pools.length > 2) this.end(this.pools.shift()); this.pools.push(o); this.scorch.add(p.x, y, p.z, r * 1.25); this.game.sound.play('ignite', o.p, 1, 1, 2.4); this.scare(o.p, r + 2.2); return o;
  }
  end(o) { o.loop?.stop(); }
  scare(p, r) { for (const q of this.game.people.on) { const d = q.pos.distanceTo(p); if (d < r && q.up && !q.grips.length) { q.startle(A.copy(p).setY(1).clone(), .95); (q.threatV ??= v()).copy(p); q.threat = q.threatV; q.foe.stop?.(3); q.nerve.run(); } } }
  /** is there fire at this place? */
  at(p, more = 0) { for (const o of this.pools) if (o.t < o.life - 1 && Math.abs(p.y - o.p.y) < .6 && Math.hypot(p.x - o.p.x, p.z - o.p.z) < Math.min(1, o.t * 5) * o.r * .92 + more) return o; return null; }
  /** somebody catches fire */
  light(q, k = 1) { if (q.net) return; if (q.burn) { q.burn.left = Math.max(q.burn.left, 3 * k); return; } q.burn = { t: 0, left: rnd(5, 7) * k, cry: 0, id: Math.random(), fall: rnd(2.4, 4.6), loop: this.game.sound.loop('fire', .7) }; this.game.sound.play('ignite', q.fig.wp[1], .55, 1.3, 1.4); q.foe.stop?.(9); }
  quench(q) { if (!q.burn) return; q.burn.loop?.stop(); q.burn = null; }
  burning(q, dt) {
    const b = q.burn, f = q.fig, V = this.game.people.voice; if (q.state === 'gone') return this.quench(q); b.t += dt; b.left -= dt; if (b.left <= 0) return this.quench(q); const k = smooth(0, .8, b.t) * smooth(0, 1.4, b.left), low = q.state === 'down'; b.loop?.set(.5 * k, 1.15, f.wp[1]);
    for (const [i, n] of BONES.entries()) { const kk = k * (i < 6 || k > .8 ? 1 : .5); C.set(Math.sin(i * 2.1) * .07, (i % 3 - 1) * .06, Math.cos(i * 1.7) * .07).applyQuaternion(f.wq[n]).add(f.wp[n]); C.y -= .1; if (low) C.y = Math.max(C.y, q.gy); A.copy(q.vel ?? UP).multiplyScalar(-.05); this.flame(C, (i < 3 ? .25 : .16) * (.6 + .4 * kk), (low ? .46 : .6) * (.5 + .5 * kk) * (i < 3 ? 1.15 : .8), (b.id + i * .137) % 1, kk); }
    const char = f.U.uChar; char.value = Math.min(.85, char.value + dt * .13 * k); if (Math.random() < dt * 9 * k) this.game.fx.smoke(C.copy(f.wp[2]).add(A.set(rnd(-.15, .15), .35, rnd(-.15, .15))), A.set(rnd(-.2, .2), 1.1, rnd(-.2, .2)), 1.6, .1, .5, .13, { c: [.12, .115, .11], g: -.35 });
    if (q.hp > 0) { q.hp -= dt * 9.5 * k * (settings.tough ? .4 : 1); q.pain = 1; if ((b.cry -= dt) < 0) { b.cry = rnd(.9, 1.7); V.say(q, 'hurt', 1); } if (q.hp <= 0) { V.say(q, 'out', 1); if (q.up) q.fall('crumple'); return; } }
    if (q.up) { q.fear = 1; q.nerve.hide = false; if (b.t > .25 && q.nerve.mode !== 'flee') { (q.threatV ??= v()).copy(q.pos).add(A.set(rnd(-1, 1), 0, rnd(-1, 1))); q.threat = q.threatV; q.nerve.run(); } for (const a of q.arms) if (!a.goal || a.kind !== 'ears' && a.kind !== 'guard') q.arm(a, Math.random() < .5 ? 'ears' : 'guard', rnd(.3, .7), 13); q.sp.ty.v += rnd(-1, 1) * dt * 60; q.sp.tz.v += rnd(-1, 1) * dt * 40; if (b.t > b.fall) { q.fall('trip'); b.left = Math.min(b.left, 2.6); } }
    else if (low && q.hp > 0 && Math.random() < dt * 5) { /* rolling to put it out */ const P = q.rag.parts[Math.random() * 3 | 0]; q.rag.still = 0; P.b.applyTorqueImpulse(A.set(rnd(-1, 1), 0, rnd(-1, 1)).multiplyScalar(2.2), true); }
  }
  update(dt, real) {
    const G = this.game, P = G.people.on; this.n = 0; if (dt > 0) this.mat.uniforms.t.value = (this.mat.uniforms.t.value + dt) % 600; let glow = 0; C.set(0, 0, 0); const lit = D.set(0, 0, 0);
    for (let i = this.pools.length; i--;) { const o = this.pools[i]; o.t += dt; if (o.t > o.life) { this.end(o); this.pools.splice(i, 1); continue; } const all = smooth(0, 1.8, o.life - o.t); for (const f of o.F) { const k = smooth(f.at, f.at + .3, o.t) * smooth(0, 2.2, o.life * f.end - o.t); this.flame(f.p, f.w * (.6 + .4 * k), f.h * (.35 + .65 * k) * (1 + .5 * Math.exp(-o.t * 2.5)), f.id, k); } o.loop?.set(.9 * all, 1, o.p); const w = 2.6 * all * o.r / 1.5; glow += w; lit.addScaledVector(o.p, w); lit.y += .7 * w; if (Math.random() < dt * 7 * all) G.fx.smoke(A.copy(o.p).add(C.set(rnd(-.7, .7) * o.r, .7, rnd(-.7, .7) * o.r)), C.set(rnd(-.15, .15), .9, rnd(-.15, .15)), 2.2, .16, .8, .1, { c: [.1, .097, .094], g: -.3 }); if (Math.random() < dt * 8 * all) G.fx.puff({ p: A.copy(o.p).add(C.set(rnd(-.8, .8) * o.r, .3, rnd(-.8, .8) * o.r)), v: C.set(rnd(-.4, .4), rnd(.8, 2), rnd(-.4, .4)), dir: C, life: rnd(.5, 1.3), s0: .004, c: [1, .5, .12], glow: 3, kind: 3, g: -.4, drag: .6 }); }
    if (dt > 0) for (const q of P) { if (q.net) continue; if (q.burn) { this.burning(q, dt); const w = .9; if (q.burn) { glow += w; lit.addScaledVector(q.fig.wp[1], w); } } else if (q.state !== 'gone' && this.at(q.state === 'down' ? A.copy(q.fig.wp[1]).setY(q.gy) : A.copy(q.pos).setY(q.gy))) { q.heat = (q.heat ?? 0) + dt; if (q.heat > .35) { q.heat = 0; this.light(q); } } }
    for (const t of this.torches) { this.flame(t.p, t.w, t.h, t.id, t.k ?? 1, t.lean ?? 0); const w = t.glow ?? .12; glow += w; lit.addScaledVector(t.p, w); }
    /* one lamp for everything that glows: a shot has it for a moment, otherwise the fire */ const L = G.fx.lamp, t = this.mat.uniforms.t.value, want = Math.min(6, glow * 1.6) * (.86 + .1 * Math.sin(t * 11) + .08 * Math.sin(t * 23 + 1)); if (glow > .01 && !G.fx.lit && L.intensity < want) { L.position.copy(lit.divideScalar(glow)); L.intensity = want; }
    // and you: standing in it hurts
    const H = G.body.head; this.air -= real; if (this.air < 0 && !G.car.seated) { const o = this.pools.length && this.at(A.set(H.x, G.range.heightAt(H.x, H.z), H.z), .12); if (o) { this.air = .4; G.health.hurt(7, o.p, 'fire'); } }
    const g = this.mesh.geometry; g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const x of [this.a, this.b]) { x.clearUpdateRanges(); x.addUpdateRange(0, this.n * 4); x.needsUpdate = true; } this.scorch.fade(dt);
  }
  clear() { for (const o of this.pools) this.end(o); this.pools.length = 0; for (const q of this.game.people.on) this.quench(q); this.scorch.clear(); }
}
/** black marks on the ground where something burned or blew up */
function scorches(scene) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), I = x.createImageData(256, 256), n = noise(true); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const u = (i - 128) / 128, w = (j - 128) / 128, a = Math.atan2(w, u), r = Math.hypot(u, w), e = n(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) * .5 + n(u * 7 + 20, w * 7 + 20) * .28, o = (j * 256 + i) * 4; I.data[o] = 16; I.data[o + 1] = 14; I.data[o + 2] = 12; I.data[o + 3] = 255 * .8 * clamp((.62 + e * .5 - r) * 2.4) * clamp(1.05 - r) ** .4 * (.7 + .3 * n(u * 22 + 40, w * 22 + 40)); } x.putImageData(I, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const N = 10, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), N); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; scene.add(m); let k = 0; const M = new THREE.Matrix4();
  return { mesh: m, add(px, py, pz, r) { m.setMatrixAt(k, M.makeRotationY(Math.random() * 6.28).scale(A.set(r, 1, r)).setPosition(px, py + .006 + k * .0004, pz)); k = (k + 1) % N; m.count = Math.max(m.count, k || N); m.instanceMatrix.needsUpdate = true; }, fade() {}, clear() { m.count = k = 0; } };
}
let nt = null;
function noise(fn) {
  let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, G = Float32Array.from({ length: 256 }, R), sm = t => t * t * (3 - 2 * t), val = (u, w, p) => { const i = Math.floor(u), j = Math.floor(w), a = sm(u - i), b = sm(w - j), g = (q, s) => G[((q % p + p) % p) + ((s % p + p) % p) * 16]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; if (fn) return (u, w) => val(u, w, 16); if (nt) return nt;
  const S = 128, d = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = i / S, w = j / S, n = val(u * 4, w * 4, 4) * .5 + val(u * 8, w * 8, 8) * .3 + val(u * 16, w * 16, 16) * .2, o = (j * S + i) * 4; d[o] = d[o + 1] = d[o + 2] = clamp((n - .5) * 1.7 + .5) * 255; d[o + 3] = 255; } nt = new THREE.DataTexture(d, S, S); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = THREE.LinearFilter; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.needsUpdate = true; return nt;
}
