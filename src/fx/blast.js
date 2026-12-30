// What a grenade does when it goes off, and what a smoke can does when it opens.
import * as THREE from 'three';
import { clamp, smooth } from '../core/spring.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), A = v(), C = v(), D = v(), E = v(), rnd = (a, b) => a + Math.random() * (b - a), ball = o => o.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
export class Blast {
  constructor(game) { this.game = game; this.clouds = []; this.late = []; }
  /** nothing solid between two places? The car counts */
  clear(a, b) { D.subVectors(b, a); const l = D.length(); if (l < .05) return true; D.divideScalar(l); return !this.game.physics.cast(a, D, l - .05) && !this.game.garage.cast(a, D, l - .05); }
  /** it goes off */
  boom(at, from = null, theirs = false) {
    const g = this.game, y = g.range.heightAt(at.x, at.z), p = v().copy(at); p.y = Math.max(p.y, y + .12); if (!theirs) g.online?.blast('boom', p); this.show(p, y); g.sound.play('boom', p, 1.25, 1, 7, g.sound.out); this.people(p); if (p.z > 84 && !theirs) g.people.witness.report('blast', null, p); this.things(p);
    // bits of it fly everywhere
    const hits = []; for (let i = 0; i < 26; i++) { ball(E); E.y = Math.abs(E.y) * .8 - .12; E.normalize(); const h = g.physics.cast(p, E, 13), c = g.garage.cast(p, E, h?.t ?? 13) ?? h; if (c && c.t > .25) hits.push([c, E.clone()]); if (i < 9) g.garage.pierce(p, E, c?.t ?? 7); } hits.sort((a, b) => a[0].t - b[0].t).forEach(([h, d], i) => { this.late.push({ t: h.t / 260 + i * .004, h, d, loud: i < 7 }); });
    const H = g.body.head, d = H.distanceTo(p), open = this.clear(p, H) || this.clear(p, A.copy(H).setY(H.y - .5)); if (d < 8) { const k = clamp(1 - (d - 1) / 6.2) ** 1.5 * (open ? 1 : .12); if (k > .02) g.health.hurt(130 * k, p, 'blast'); for (const h of Object.values(g.hands)) h.input.buzz(clamp(1.2 - d / 9), 260); if (d < 6.5 && open) g.sound.deaf(clamp(1.2 - d / 6.5)); } else for (const h of Object.values(g.hands)) h.input.buzz(clamp(.5 - d / 50, 0, .5), 120);
  }
  show(p, y) {
    const F = this.game.fx, low = p.y - y < 1.1; F.puff({ p, life: .07, s0: 1.5, s1: 2.3, c: [1, .55, .2], glow: 2, kind: 1 }); F.puff({ p, life: .05, s0: .8, s1: 1.2, c: [1, .8, .5], glow: 3, kind: 1 });
    for (let i = 0; i < 13; i++) { ball(A); A.y = Math.abs(A.y) * .9; F.smoke(C.copy(p).addScaledVector(A, .15), D.copy(A).multiplyScalar(rnd(4, 11)), rnd(.4, .75), .3, rnd(.65, 1.1), .5, { c: [1.5, .74, .2], c2: [1.2, .27, .03], c3: [.12, .11, .1], drag: 8, g: -1.2 }); }
    for (let i = 0; i < 15; i++) { ball(A); A.y = Math.abs(A.y) * 1.1; F.smoke(C.copy(p).addScaledVector(A, .3), D.copy(A).multiplyScalar(rnd(3, 8.5)), rnd(1.5, 3), .3, rnd(.9, 1.6), .13, { c: [.2, .19, .18], drag: 4.6, g: -.32, curl: .3 }); }
    if (low) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rnd(-.2, .2); F.smoke(C.set(p.x, y + .08, p.z), D.set(Math.cos(a), rnd(.02, .2), Math.sin(a)).multiplyScalar(rnd(7, 12)), rnd(.8, 1.5), .12, rnd(.45, .8), .1, { c: [.5, .48, .46], drag: 5.5, g: .05 }); }
    for (let i = 0; i < 34; i++) { ball(A); A.y = Math.abs(A.y); D.copy(A).multiplyScalar(rnd(7, 24)); const hot = i < 18; F.puff({ p, v: D, dir: D, life: hot ? rnd(.25, .7) : rnd(.6, 1.2), s0: hot ? .008 : .011, c: hot ? [1, .62, .22] : [.13, .12, .11], glow: hot ? 4 : 1, solid: hot ? 0 : .95, kind: 3, g: 9, drag: hot ? 2.2 : 1.2 }); }
    F.lamp.position.copy(p).setY(p.y + .5); F.glow = 60; F.lit = 3; if (low) this.game.fire.scorch.add(p.x, y, p.z, rnd(.95, 1.2));
  }
  people(p) {
    const P = this.game.people; for (const q of P.on) {
      if (q.net || q.state === 'gone') continue; const f = q.fig, d = f.wp[1].distanceTo(p); if (d > 15) continue; const chest = f.wp[2], open = this.clear(p, chest) || this.clear(p, f.wp[0]) || this.clear(p, f.wp[3]), k = clamp(1 - (d - .7) / 6) * (open ? 1 : .15); q.jump = this.game.time; if (k < .1) { if (q.up) { q.startle(p, 1); (q.threatV ??= v()).copy(p); q.threat = q.threatV; if (d < 10 && !q.foe.on) q.nerve.run(); } continue; }
      const dir = E.subVectors(chest, p); dir.y = 0; const flat = dir.length(); if (flat < .05) dir.set(rnd(-1, 1), 0, rnd(-1, 1)); dir.normalize(); const alive0 = q.hp > 0; q.hp -= 175 * k ** 1.7 * (settings.tough ? .4 : 1); const dead = q.hp <= 0; for (const g of [...q.grips]) P.touch.release(g.o, true); (q.threatV ??= v()).copy(p); q.threat = q.threatV; q.pain = 1.3; q.fear = 1; q.lastHit = { z: 'chest', bone: 2, dir: dir.clone(), power: 1, t: this.game.time };
      // pieces that reach them leave their marks on the side that faced it
      if (open && k > .25) for (let i = 0; i < 1 + k * 3; i++) { const to = f.wp[[2, 1, 12, 13, 6, 7, 2][Math.random() * 7 | 0]]; D.copy(to).add(C.set(rnd(-.06, .06), rnd(-.06, .06), rnd(-.06, .06))).sub(p).normalize(); const h = f.cast(p, D, 9); if (h) { h.who = q; P.fx.wound(q, h, D.clone(), .3, 'arm'); if (i < 2) P.fx.hit(q, h, D.clone(), .35, 'arm'); } }
      if (alive0) P.voice.say(q, dead ? 'out' : k > .3 ? 'hurt' : 'oof', 1);
      if (k > .24 || q.state !== 'up') { if (q.state !== 'down') { q.shove.copy(dir).multiplyScalar(4 * k); q.fall(dead ? 'drop' : 'trip'); } q.rag.still = 0; q.t = Math.min(q.t, .4); q.floorT = Math.max(q.floorT ?? 0, 2.5 + 3 * k); const out = 2.2 + 6.6 * k, up = 1 + 3.6 * k; for (const part of q.rag.parts) { const b = part.b, h = clamp(1.25 - (b.translation().y - q.gy) * .45, .5, 1.25), l = b.linvel(); b.setLinvel({ x: l.x + dir.x * out * h + rnd(-.6, .6), y: l.y + up * h + rnd(-.3, .5), z: l.z + dir.z * out * h + rnd(-.6, .6) }, true); } q.rag.parts[0].b.setAngvel({ x: dir.z * rnd(1, 5) * k, y: rnd(-3, 3), z: -dir.x * rnd(1, 5) * k }, true); }
      else { q.shove.addScaledVector(dir, 5.5 * k); q.balance += 2.4 * k; q.startle(p, 1); for (const a of q.arms) q.arm(a, 'ears', rnd(1, 2.4), 13); q.nerve.after = q.foe.on ? 0 : rnd(.4, .9); }
      if (d < 1.6 && open) q.fig.U.uChar.value = Math.min(.6, q.fig.U.uChar.value + .4);
    }
  }
  things(p) {
    const g = this.game; for (const L of g.physics.loose) { if (!L.on) continue; const b = L.body, t = b.translation(); D.set(t.x - p.x, t.y - p.y + .15, t.z - p.z); const d = D.length(), k = clamp(1 - d / 6.5); if (k <= 0) continue; const m = b.mass(), w = 13 * k ** 1.5; D.divideScalar(d || 1); b.wakeUp(); b.applyImpulse({ x: D.x * m * w, y: (D.y * .6 + .45) * m * w, z: D.z * m * w }, true); b.applyTorqueImpulse({ x: rnd(-1, 1) * m * .02 * w, y: rnd(-1, 1) * m * .02 * w, z: rnd(-1, 1) * m * .02 * w }, true); if (k > .55) L.item?.shock?.(d); }
    g.garage.rock(p, at => this.clear(p, at)); g.range.lot.street.shock(p, 9, at => this.clear(p, at)); g.crates?.blast(p, at => this.clear(p, at));
  }
  /** a smoke can is open: a cloud that grows, stays and thins out */
  smoke(item) { const c = { item, p: v(), r: .3, t: 0, life: 21, puff: 0, loop: this.game.sound.loop('hiss', 1.2) }; this.clouds.push(c); return c; }
  /** can you not see from a to b for smoke? */
  hides(a, b) { for (const c of this.clouds) { if (c.r < 1) continue; D.subVectors(b, a); const l = D.length() || 1; D.divideScalar(l); const t = clamp(C.subVectors(c.p, a).dot(D), 0, l); C.copy(a).addScaledVector(D, t); C.y -= .5; const o = C.distanceTo(c.p); if (o < c.r * .72) return true; } return false; }
  update(dt) {
    for (let i = this.late.length; i--;) { const s = this.late[i]; if ((s.t -= dt) > 0) continue; this.late.splice(i, 1); const S = this.game.sound, h = s.h; if (s.loud) h.what?.hit?.(h, s.d, .35); else if (h.what?.kind) this.game.fx.impact(h, h.what.kind === 'can' ? 'steel' : h.what.kind); }
    for (let i = this.clouds.length; i--;) {
      const c = this.clouds[i]; c.t += dt; const on = c.t < c.life - 6 && !c.item.gone, k = smooth(0, 5, c.t) * smooth(0, 6, c.life - c.t); if (!on && c.loop) { c.loop.stop(); c.loop = null; } if (c.t > c.life) { this.clouds.splice(i, 1); continue; } if (on) { c.item.root.localToWorld(A.copy(c.item.at.fuse)); c.p.lerp(A, c.t < .1 ? 1 : 1 - Math.exp(-1.1 * dt)); c.loop?.set(.75 * smooth(0, .3, c.t) * smooth(0, 2, c.life - 6 - c.t), 1, A); } c.r = .4 + 2.3 * k;
      if (on && (c.puff -= dt) < 0) { c.puff = .1 + .09 * smooth(0, 6, c.t); const F = this.game.fx, a = rnd(0, 6.28), s = rnd(.5, 2.1), kk = rnd(.72, .84), thick = Math.min(1, .5 + c.t * .4); /* first a jet, then it rolls out over the floor */ E.set(0, 1, 0).applyQuaternion(c.item.root.quaternion); if (Math.random() < .55) F.smoke(A, D.copy(E).multiplyScalar(rnd(1, 2.6)).add(C.set(Math.cos(a) * .5, .5, Math.sin(a) * .5)), .9, .05, .5, .16, { c: [kk, kk, kk * 1.01], drag: 2.5, g: -.25, curl: .3 }); F.smoke(C.copy(A).add(D.set(Math.cos(a) * .2, .15, Math.sin(a) * .2)), D.set(Math.cos(a) * s, rnd(.3, 1.35), Math.sin(a) * s), rnd(4.6, 6.4), .25, rnd(1, 1.45), .2 * thick, { c: [kk, kk, kk * 1.01], drag: 1.15, g: -.015, curl: .22, keep: 1 }); }
    }
  }
  wipe() { for (const c of this.clouds) c.loop?.stop(); this.clouds.length = this.late.length = 0; }
}
