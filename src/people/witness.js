// Everybody else who was there. A punch, a shot, a car over the kerb: people close by see or hear it, each in their own time, and do something about it. They remember you for a while, and somebody looks after whoever is on the ground.
import * as THREE from 'three';
import { settings } from '../core/settings.js';
import { clamp } from '../core/spring.js';

const v = () => new THREE.Vector3(), [A, D] = [v(), v()], rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
//             how bad it is, how far away it is noticed
const WHAT = { punch: [.36, 12], grab: [.46, 10], aim: [.62, 14], out: [.72, 14], armed: [.74, 14], car: [.85, 22], blood: [1, 20], shot: [.95, 34], blast: [1, 45], gun: [.16, 6] };
const SAY = {
  back: ['Hey! What are you doing?', 'Whoa, whoa! Easy!', 'Leave them alone!', 'What is wrong with you?', 'Hey! Knock it off!', 'Okay, okay. I don’t want trouble.'], run: ['Somebody help!', 'Oh my God!', 'Get away from me!', 'Run!'], shot: ['They’re shooting!', 'Get down!', 'Oh my God, run!'], fight: ['Try that with me!', 'Hey! Pick on me!', 'That’s enough! Come here!'], shop: ['Not in my shop! Out!', 'Hey! Take it outside!', 'What are you doing? Stop it!'], hide: ['Please, just go!', 'Don’t hurt me!'], again: ['Stay away from me.', 'I saw what you did.', 'You. Keep walking.', 'I don’t want any trouble with you.'], gun: ['Whoa. Easy with that thing.', 'Is that a gun?', 'Put that away, will you?'], help: ['Hey. Hey, you okay?', 'Take it easy. Don’t move.', 'Can you hear me?'], gone: ['Oh no. No, no.', 'Somebody get help!'],
};
export class Witness {
  constructor(people) { this.people = people; this.game = people.game; this.said = {}; this.last = new Map(); this.seen = 0; this.t = 0; this.care = null; this.calm = 9; }
  line(p, k, chance = 1) { const g = this.game; if (Math.random() > chance || g.time < (this.quiet ?? 0) || g.talk.busy(p)) return; const l = SAY[k].filter(s => s !== this.said[k]); this.said[k] = l[Math.random() * l.length | 0]; this.quiet = g.time + 1.1; g.talk.say(p, this.said[k]); }
  /** nothing in between, and not behind them unless it is close enough to hear */
  sees(p, at, hear = 4) { const h = p.fig.wp[3]; A.subVectors(at, h); const l = A.length(); if (l > hear && Math.abs(wrap(Math.atan2(-A.x, -A.z) - p.yaw - p.sp.hy.x)) > 1.35) return false; return l < .6 || !this.game.physics.cast(h.clone(), A.divideScalar(l).clone(), Math.max(.1, l - .45)); }
  /** somebody who is not already busy with something worse */
  free(p) { return !p.net && p.up && p.gy !== undefined && !p.grips.length && !p.nerve.scared && !p.foe.on && !p.desk?.busy && !(p.asleep > 0) && p.hp > 40 && !p.cop && !this.people.crew.includes(p); }
  /** the player did something. who = to whom, or null; at = where */
  report(kind, who, at = who?.fig.wp[2]) {
    const g = this.game, now = g.time; if (g.range.hall || !at || g.online?.turf.deep) return; /* it was not you */ const [bad, far] = WHAT[kind], old = this.last.get(who ?? kind); if (old && now - old.t < 1.4 && bad <= old.bad) return; this.last.set(who ?? kind, { t: now, bad }); if (this.last.size > 40) this.last.clear(); this.calm = 0; g.law?.did(kind, who, at); if (who && kind !== 'aim') (this.down ??= new Set()).add(who);
    const loud = kind === 'shot' || kind === 'blast'; for (const p of this.people.on) { if (p === who || !this.free(p)) continue; const d = p.fig.wp[2].distanceTo(at); if (d > far || Math.abs(p.fig.wp[3].y - at.y) > (loud ? 4 : 2.6)) continue; if (!(loud && d < 18) && !this.sees(p, at, loud ? 99 : kind === 'aim' ? 2 : 4.5)) continue; const s = p.saw; if (!s || s.bad < bad) p.saw = { kind, bad, who, d, t: s ? Math.min(s.t, .2) : rnd(.12, .4) + d * .018 + .12 * p.nerve.bold }; }
  }
  react(p) {
    const { kind, bad, who, d } = p.saw, g = this.game, n = p.nerve, now = g.time; p.saw = null; if (!this.free(p)) return; if (p.den) { g.raid.noticed(p, kind, who); return; } const m = p.grudge && now < p.grudge.until ? p.grudge : { n: 0 }; p.grudge = { n: Math.min(4, m.n + bad), until: now + 75, told: now + 6 }; this.seen++; g.law?.tip(p, kind); (p.threatV ??= v()).copy(g.body.head); p.threat = p.threatV; p.errand = null; p.lookT = 0; p.wait = Math.max(p.wait, 1.5); if (kind === 'gun') { p.turnTo = n.angle(); if (n.mode !== 'shy') this.shy(p, 2.6); this.line(p, 'gun', .8); return; }
    const total = bad + m.n * .16, loud = kind === 'shot' || kind === 'blast'; p.sp.shug.v += .8 + total; p.sp.dip.v += .3 * total; p.sp.hx.v -= .8; p.fear = Math.max(p.fear, Math.min(1, total)); if (total > .5 || Math.random() < .5) p.people.voice.say(p, 'gasp', clamp(.35 + total * .5));
    if (p.desk || p.place.stay) { if (total > .85 && settings.fear) { n.hide = true; n.go('cower'); this.line(p, 'hide', .8); } else { this.shy(p, 4); this.line(p, 'shop'); } return; }
    // somebody with the nerve for it steps in; with a gun going off only the boldest
    if (d < 9 && p.foe.role && !this.people.on.some(q => q !== who && q.foe.on) && n.bold > (loud || kind === 'blood' ? .8 : .42) && p.foe.provoke(.5 + .35 * n.bold)) { if (bad < .7 && p.foe.kind !== 'fists') { p.foe.kind = 'fists'; p.foe.go('near'); } this.line(p, 'fight'); return; }
    if (settings.fear && total * (1.35 - .75 * n.bold) > .55) { if (n.run()) { this.line(p, loud ? 'shot' : 'run', .6); return; } n.hide = loud; n.go('cower'); this.line(p, 'hide', .5); return; } this.shy(p, 4 + 3 * total); this.line(p, 'back', who || total > .4 ? .9 : .5);
  }
  /** keeps an eye on you and some room in between, hands in front */
  shy(p, sec) { const n = p.nerve; n.go('shy'); n.until = sec; p.away = null; p.shift = 0; p.free = true; p.home_ = null; }
  back(p, dt) {
    const n = p.nerve, H = this.game.body.head; (p.threatV ??= v()).copy(H); p.threat = p.threatV; p.lookT = Math.min(p.lookT, 0); p.fear = Math.max(p.fear, .4); const d = Math.hypot(H.x - p.pos.x, H.z - p.pos.z); if (d < 3.4 && n.t > .2) for (const a of p.arms) { if (a.grip || a.kind === 'wound' && a.goal || a.kind === 'phone' && a.goal) continue; if (a.kind !== 'guard' || !a.goal) p.arm(a, 'guard', 1, 6, rnd(0, .15)); a.until = this.game.time + .4; }
    if (d < 1.5 && n.t > 1 && !p.desk && (p.grudge?.n ?? 0) > .5 && settings.fear && Math.random() < dt * 1.5 && n.run()) return this.line(p, 'run', .7); if (n.t > n.until && (d > 3 || n.t > n.until + 5)) { n.go('watch'); n.drop(); }
  }
  /** back away from you, and round what is behind */
  steer(p, w) { const n = p.nerve; p.turnTo = n.angle(); if (p.desk || p.place.stay) return; A.copy(p.pos).sub(p.threat).setY(0); const d = A.length(), keep = 3 + Math.min(1.6, p.grudge?.n ?? 0); if (d < keep && d > .05 && n.t > .25) { const s = Math.min(1.5, (keep - d) * 1.3 + .25) * (1 - .5 * Math.abs(p.limp)) / d; w.copy(A).multiplyScalar(s); const k = .3 * (n.bold > .5 ? 1 : -1); w.x += A.z * s * k; w.z -= A.x * s * k; } }
  update(dt) {
    const g = this.game; this.calm += dt; for (const p of this.people.on) if (p.saw && (p.saw.t -= dt) <= 0) this.react(p); if ((this.t -= dt) > 0 || g.range.hall) return; this.t = .3; const H = g.body.head, now = g.time;
    /* a gun in your hand in the street, or your face again */ const gun = H.z > 84 && !g.car?.seated && ['right', 'left'].some(s => g.hands[s].held?.kind === 'weapon' && !g.hands[s].held.of); for (const p of this.people.on) { if (p.desk || p.place.stay || !this.free(p) || p.nerve.mode || p.errand || p.saw || p.den) continue; const d = Math.hypot(H.x - p.pos.x, H.z - p.pos.z), m = p.grudge; if (m && now < m.until && now > m.told && d < 3 && m.n > .3 && this.sees(p, H, 1.6)) { m.told = now + 9; this.shy(p, 3); this.line(p, 'again'); } else if (gun && d < 5.5 && now > (p.eyed ?? 0) && this.sees(p, H, 1)) { p.eyed = now + 45; p.saw = { kind: 'gun', bad: .1, who: null, d, t: rnd(.2, .6) }; } }
    this.tend(H);
  }
  /** when it is over somebody goes and looks after whoever is down */
  tend(H) {
    const g = this.game, now = g.time, c = this.care; if (c) { if (c.who.state === 'gone' || !c.by.shown || !this.free(c.by) || H.distanceTo(c.who.fig.wp[0]) < 2.4 || !c.at && !c.by.errand || c.who.up) this.leave(); else if (c.at) { if (c.who.hp <= 0) c.who.t = Math.min(c.who.t, 8); const p = c.by; p.wait = 1; p.turnTo = Math.atan2(p.pos.x - c.who.fig.wp[2].x, p.pos.z - c.who.fig.wp[2].z); (p.reachAt ??= v()).copy(c.who.fig.wp[2]).setY(c.who.fig.wp[2].y + .16); p.crouch = 1; p.hunch = .8; p.pain = Math.max(p.pain, .6); if (p.arms[1].kind !== 'reach' || !p.arms[1].goal) p.arm(p.arms[1], 'reach', 1, 5); p.arms[1].until = now + .8; if (now > c.at + 5) this.leave(); } return; }
    if (this.calm < 2 || !this.down?.size) return; for (const w of this.down) { if (w.state === 'gone' || w.up || !w.shown) { this.down.delete(w); continue; } if (w.state !== 'down' || H.distanceTo(w.fig.wp[0]) < 3.6) continue; let by = null, best = 16; for (const p of this.people.on) { if (p === w || p.den || !this.free(p) || p.desk || p.place.stay || p.errand || p.nerve.mode === 'shy' && H.distanceTo(w.fig.wp[0]) < 7 || Math.abs(p.gy - w.gy) > .6) continue; const d = p.pos.distanceTo(w.pos); if (d < best) { best = d; by = p; } } if (!by) continue; this.down.delete(w); const k = this.care = { who: w, by, at: 0 }; D.subVectors(by.pos, w.fig.wp[2]).setY(0).normalize(); const to = v().copy(w.fig.wp[2]).addScaledVector(D, .62).setY(0); by.nerve.mode = null; by.nerve.drop(); w.floorT = Math.max(w.floorT, w.t + 12); by.errand = { t: 0, near: .2, to: () => to, done: () => { k.at = g.time; k.calm = by.pain; (by.reachAt ??= v()).copy(w.fig.wp[2]); by.arm(by.arms[1], 'reach', 2, 5); this.line(by, w.hp > 0 ? 'help' : 'gone'); if (w.hp > 0) w.floorT = Math.min(w.floorT, w.t + 3.5); }, off: () => { if (this.care === k) this.care = null; } }; return; }
  }
  leave() { const c = this.care, p = c.by; this.care = null; if (p.errand) { const e = p.errand; p.errand = null; e.off(); } if (!c.at) return; p.crouch = p.hunch = 0; p.pain = c.calm ?? 0; if (p.arms[1].kind === 'reach') p.arms[1].goal = 0; p.wait = 1.5; }
}
