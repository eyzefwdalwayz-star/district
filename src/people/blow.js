// How a person takes a hand: a punch, a slap, a push, being held. Bullets are in person.js; nothing here ever kills anybody.
import * as THREE from 'three';
import { B } from './figure.js';
import { clamp, ease } from '../core/spring.js';
import { settings } from '../core/settings.js';

const v = () => new THREE.Vector3(), [A, C, L, R] = [v(), v(), v(), v()], Y = v().set(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a);
export const ZONE = ['pelvis', 'belly', 'chest', 'head', 'arm', 'arm', 'arm', 'arm', 'hand', 'hand', 'thigh', 'thigh', 'shin', 'shin', 'foot', 'foot'];
//             how much it stuns, takes their breath, costs balance, moves them, hurts
const TAKE = { head: [1, 0, .5, .75, 9], chest: [.1, .42, .46, 1.15, 4], belly: [.08, 1, .3, .8, 6], pelvis: [0, .35, .34, .8, 4], arm: [0, 0, .14, .4, 1.5], hand: [0, 0, .05, .15, 1], thigh: [0, 0, .34, .35, 3], shin: [0, 0, .4, .25, 3], foot: [0, 0, .2, .1, 2] };
/** 1 = an average grown-up. A big person takes more to move, to stun and to throw */
export const weight = p => p.rag.kg / 78;

// what is harder than a fist: how it breaks a leg's hold, and how hard it must land on a head to end it there and then
const HARD = { bat: { leg: 1.05, out: .62 }, bar: { leg: 1.15, out: .58 }, gun: { leg: .5, out: 1.15 }, brick: { leg: .8, out: .55 }, bottle: { leg: .35, out: .8 }, butt: { leg: .3, out: 9 } };
/** turns a push at a point into what the springs of the body do with it: bend, twist and tip, each by its own lever */
export function jolt(p, h, dir, k, hard) {
  const s = p.sp, rest = p.look.rest; L.copy(dir).applyAxisAngle(Y, -p.yaw); const z = ZONE[h.bone];
  if (z === 'head') { R.copy(h.rest).sub(rest[B.head]); R.z -= .02; if (hard) { R.y += .05; R.z -= .07; R.x *= .6; } /* the jaw is a longer lever than the middle of the head */ const c = k * (hard ? 200 : 78), put = (q, v, m) => hard ? q.hit(clamp(v, -m, m), 2.6) : q.v += v; put(s.hx, (R.y * L.z - R.z * L.y) * c, 23); put(s.hy, (R.z * L.x - R.x * L.z) * c * (hard ? 1.7 : 1.15), 30); put(s.hz, (R.x * L.y - R.y * L.x) * c * .8, 14); const b = hard ? 1.35 : 1; s.tx.v += (L.z * k * 3.4 + Math.max(0, L.y) * k * 1.6) * b; s.ty.v += (R.z * L.x - R.x * L.z) * k * 16 * b; s.tz.v -= L.x * k * 2.8 * b; s.dip.v += k * .35; return; }
  if (z === 'arm' || z === 'hand') { const r = h.bone % 2 ? 'R' : 'L', sd = r === 'R' ? 1 : -1; s['a' + r].v -= L.z * k * 6; s['o' + r].v += L.x * sd * k * 5; s['e' + r].v += k * 3; s.ty.v -= sd * L.z * k * 2.4; s.tz.v -= L.x * k * 1.4; return; }
  R.copy(h.rest).sub(rest[B.pelvis]); const low = z === 'belly' || z === 'pelvis'; if (low && L.z > .3) { /* folds round it */ if (hard) s.tx.hit(-k * 7 * L.z, 1.9); else s.tx.v -= k * 7.5 * L.z; s.hx.v -= k * 3; s.oz.v += k * 1.5; s.dip.v += k * .75; } else { s.tx.v += clamp(R.y * L.z - R.z * L.y, -.5, .5) * k * 15; s.hx.v -= L.z * k * 3.2; s.oz.v += L.z * k * .55; s.dip.v += k * .3; }
  s.ty.v += clamp(R.z * L.x - R.x * L.z, -.3, .3) * k * 42; s.tz.v -= L.x * k * (low ? 2 : 4.2); s.hz.v += L.x * k * 2.4; s.ox.v += L.x * k * .6;
}

/** a fist (or an open hand, or something held in it). h = { bone, point, normal, rest }, k = 0..1.2 how hard, from = where the player's head is */
export function strike(p, h, dir, k, kind, from) {
  if (p.net) return p.struck(h, dir, k, kind);
  const z = ZONE[h.bone], [stun, air, tip, move, harm] = TAKE[z], m = weight(p), soft = settings.tough ? .5 : 1, awake = p.hp > 0 && !p.asleep, now = p.game.time, slap = kind === 'slap', hard = HARD[kind]; p.threat = (p.threatV ??= v()).copy(from); p.lastHit = { z, bone: h.bone, dir: dir.clone(), power: k, t: now, kind }; if (k > .12 && awake) p.people.witness.report(hard ? 'armed' : 'punch', p);
  const J = k * 30, shove = () => { p.push = { h: { bone: h.bone, point: h.point.clone() }, dir: dir.clone(), J }; };
  if (p.state === 'gone') return; if (p.state === 'down') { p.rag.push(h.bone, h.point, dir, J); for (const P of p.rag.parts) if (P.b.isSleeping()) P.b.wakeUp(); p.rag.still = 0; if (awake && k > .25) { p.people.voice.say(p, 'oof', .4 + .4 * k); p.pain = Math.min(1.4, p.pain + .3 * k); p.floorT = Math.max(p.floorT, p.t + 1.2); if (z === 'head' && rattle(p, k ** 1.4 * soft) && k > .5) sleep(p); } return; }
  p.pain = Math.min(1.4, p.pain + .1 + .38 * k * (slap ? .5 : 1)); p.hp = Math.max(Math.min(p.hp, 12), p.hp - k * harm * soft); p.blink = -.001; if (z === 'head') p.wince = now + .25 + .3 * k;
  if (p.state === 'ride') { p.aboard.struck(z, k, dir); if (z === 'head' && awake && k > .2 && rattle(p, k ** 1.35 * soft * (kind === 'fist' || slap ? 1 : 1.8)) && k > .4) p.aboard.fell('drop'); return; }
  if (p.state !== 'up') { if (k > .28) { shove(); p.people.voice.say(p, 'oof', .5 + .4 * k); p.fall(p.state === 'kneel' ? 'slump' : 'trip'); } return; }
  jolt(p, h, dir, k * (slap ? .62 : 1) / Math.sqrt(m), true); const f = move * k * 1.35 / m; p.shove.x += dir.x * f; p.shove.z += dir.z * f; if (p.shove.length() > 2.6) p.shove.setLength(2.6); p.balance += k * tip * .62 * rnd(.85, 1.15) / Math.sqrt(m); p.shift = 0; p.fear = Math.max(p.fear, .7);
  if (hard && k * hard.leg > .36 && (z === 'thigh' || z === 'shin' || z === 'foot' || z === 'pelvis' && k > 1)) { p.people.voice.say(p, 'hurt', clamp(.4 + k * .6)); p.react(h, z, dir, k, now); p.carry(h, z, dir, k * hard.leg * .8); p.nerve.struck(k); return; }
  if (h.bone >= B.hipL) { const sd = h.bone % 2 ? 1 : -1; p.limp = clamp(p.limp + sd * .3 * k, -.8, .8); }
  // across the jaw is worst
  const jaw = z === 'head' && h.rest.y < p.look.rest[B.head].y + .19 ? 1.2 : 1; p.winded += k ** 1.25 * air * .74 / Math.sqrt(m) * soft; if (rattle(p, (k * (slap ? .35 : 1)) ** 1.35 * stun * jaw * soft * rnd(.88, 1.12)) && k > .5 && !slap || hard && z === 'head' && k > hard.out * rnd(.9, 1.15) * Math.sqrt(m) / soft) { shove(); return knockOut(p); }
  // a light one often gets no sound out of them at all
  if (hard && k > .55) p.people.voice.say(p, 'hurt', clamp(.45 + k * .5)); else if (z === 'belly' || z === 'chest' && k > .6) p.people.voice.say(p, 'effort', clamp(.35 + k * .7)); else if (k > .3) p.people.voice.say(p, 'oof', clamp(.3 + k * .75)); else if (Math.random() < .4) p.people.voice.say(p, Math.random() < .5 ? 'gasp' : 'oof', .4);
  if (p.winded >= 1) { p.winded = .3; p.react(h, 'belly', dir, k, now); p.away = null; p.state = 'kneel'; p.t = 0; p.hold = rnd(1.7, 3); p.hunch = 1; p.crouch = 0; p.vel.set(0, 0, 0); for (const a of p.arms) if (!a.goal) p.arm(a, 'knee', 3, 5, .3); return; }
  if (k > .24) { p.react(h, z, dir, k, now); for (const a of p.arms) a.until = Math.min(a.until, now + rnd(.5, .9) + k * 1.1); p.hunch *= .4 + .5 * k; p.crouch *= .5; p.away = null; } p.nerve.struck(k);
}
/** Punishment to the head adds up over the whole fight and wears off slowly. One blow leaves them reeling, never out cold; gives back whether they have had all they can take */
function rattle(p, by) { const m = weight(p) ** .7; p.daze = Math.min(.96, p.daze + by * .6 / m); p.beat += by / m; return p.beat >= p.chin; }
/** lights out: nothing holds them up, and it takes a while to come back */
export function knockOut(p) { if (p.net) return; p.people.witness.report('out', p); p.people.voice.say(p, 'out', .55); p.fall('drop'); p.hurtAt = null; sleep(p); }
function sleep(p) { p.asleep = rnd(3.2, 5.6); p.floorT = p.t + p.asleep + 1.2; p.daze = .55; p.beat = p.chin * .5; }

/** a push that goes on for as long as the hand does. into = which way, by = how much faster the hand is than the body, both m/s. Gives back how much it moved them */
export function press(p, h, into, by, dt, from) {
  if (p.net) return 0; /* nobody moves another player */
  const m = weight(p), z = ZONE[h.bone]; if (by <= 0) return 0; if (p.state === 'down') { const P = p.rag, kg = Math.min(9, P.kg * .06); P.push(h.bone, h.point, into, Math.min(by, 2.4) * kg * ease(16, dt)); if (by > .3) for (const q of P.parts) if (q.b.isSleeping()) q.b.wakeUp(); return 0; }
  const limb = z === 'arm' || z === 'hand' ? .4 : z === 'thigh' || z === 'shin' || z === 'foot' ? .5 : z === 'head' ? .65 : 1, add = Math.min(by, 4.5) * ease(4.3 * limb / m ** 1.4, dt); if (add < 1e-5) return 0;
  if (p.state !== 'up') { /* a hand that helps does not knock anybody over */ if (by < 1.6) return 0; p.pushed += add; if (p.pushed > .85) { p.pushed = 0; p.push = { h: { bone: h.bone, point: h.point.clone() }, dir: into.clone(), J: 16 }; p.fall(p.state === 'kneel' ? 'slump' : 'trip'); p.people.voice.say(p, 'effort', .6); } return add; }
  p.shove.x += into.x * add; p.shove.z += into.z * add; if (p.shove.length() > 3.1) p.shove.setLength(3.1); const high = clamp((h.rest.y - p.look.rest[0].y) / .4, .25, 1.15); p.balance += Math.max(0, add - .25 * dt) * .6 * high; jolt(p, h, into, add * .62); p.pushed += add; p.threat = (p.threatV ??= v()).copy(from); return add;
}

/** somebody has hold of them. d = from the spot that is held to where the hand wants it */
export function pull(p, g, d, dt, speed) {
  const m = weight(p), n = p.grips.length, leg = g.bone >= B.hipL; if (leg) { if (Math.hypot(d.x, d.z) > .16 || d.y > .12) { p.push = { h: { bone: g.bone, point: g.now.clone() }, dir: A.copy(d).normalize().clone(), J: 12 }; p.fall('trip'); p.people.voice.say(p, 'gasp', .7); } return; }
  const flat = Math.hypot(d.x, d.z), want = Math.min(3.2, Math.max(0, flat - .015) * 9), e = ease((8.5 + 16 * Math.min(1, Math.max(0, flat - .08) / .15)) / m, dt); /* the further the cloth is stretched, the less they can stand against it */ C.set(d.x, 0, d.z); if (flat > 1e-4) C.multiplyScalar(want / flat); p.shove.x += (C.x - p.shove.x - p.vel.x) * e; p.shove.z += (C.z - p.shove.z - p.vel.z) * e;
  A.copy(d).clampLength(0, .3); const z = ZONE[g.bone]; jolt(p, { bone: z === 'arm' || z === 'hand' ? B.chest : g.bone, rest: z === 'arm' || z === 'hand' ? p.look.rest[B.shL + g.bone % 2] : g.rest }, A, dt * (z === 'head' ? 26 : 34) / Math.sqrt(m)); if (d.y < -.05 && z !== 'arm' && z !== 'hand') p.sp.dip.v += Math.min(.3, -d.y) * dt * 26 / m;
  // a hard yank takes their feet away
  if (speed > 1.7 && flat > .09) p.balance += dt * (speed - 1.2) * 2.3 * (n > 1 ? 1.25 : 1) / m;
}

/** a hand comes at their face and they see it: head back, eyes shut, sometimes the arms come up in time */
export function flinch(p, from, k) { if (p.net) return;
  const now = p.game.time; if (!p.up || now < (p.ducked ?? 0) || p.asleep || p.daze > .6) return; p.ducked = now + rnd(1, 1.9); A.subVectors(from, p.pos); if (Math.abs(Math.atan2(Math.sin(Math.atan2(-A.x, -A.z) - p.yaw), Math.cos(Math.atan2(-A.x, -A.z) - p.yaw))) > 1.25) return; const s = p.sp; s.hx.v += 2 * k; s.tx.v += 1 * k; s.shug.v += 1.4 * k; s.oz.v += .25 * k; if (Math.random() < .5) { const sd = Math.random() < .5 ? 1 : -1; s.hz.v += sd * 2.4; s.tz.v += sd * 1.6; } p.blink = -.001; p.wince = now + .25; p.threat = (p.threatV ??= v()).copy(from); p.fear = Math.max(p.fear, .5); if (Math.random() < .3 + .3 * p.nerve.bold) for (const a of p.arms) if (!a.grip) p.arm(a, 'box', rnd(.7, 1.3), 15, rnd(0, .05));
}
/** what a dazed head does to a body that still stands */
export function sway(p, dt) { const d = p.daze - .3; if (d <= 0 || !p.up) return; const t = p.game.time * 2.3 + p.phase, s = p.sp; s.tz.v += Math.sin(t) * d * 11 * dt; s.tx.v += Math.sin(t * .73 + 1) * d * 9 * dt; s.hz.v += Math.sin(t * 1.21 + 2) * d * 26 * dt; s.hx.v -= d * 13 * dt; s.dip.v += d * (.7 + .5 * Math.sin(t * .9)) * dt * 3; p.shove.x += Math.sin(t * .6) * d * dt * 1.5; p.shove.z += Math.cos(t * .47) * d * dt * 1.5; }
