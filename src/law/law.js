// What the police know, and what they do about it. A crime only counts once somebody sees it: an officer at once, anybody else after a phone call you can still stop, an alarm by itself.
// Known crimes make the level, 1 to 5: 1 a fine and a talk, 2 something serious, 3 somebody was hurt with a weapon, 4 somebody is dead, 5 the police are dying. Small things done often stay small.
// They come from far off: one car without a siren for a small thing, faster and with more of them the worse it is. While an officer sees you they chase; lose them and they search a circle around the last place, until they give up.
import { hidden } from '../city/country.js';
import * as THREE from 'three';
import { Patrol } from './patrol.js';
import { settings, onSetting } from '../core/settings.js';
import { clamp } from '../core/spring.js';

const v = () => new THREE.Vector3(), [A, C] = [v(), v()], rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0], KEY = 'district.law';
/** how bad each thing is by itself, and what the news says */
const CRIME = {
  heist: [3.2, 'bank robbery'],
  theft: [1, 'theft'], punch: [1, 'assault'], grab: [1, 'assault'], out: [1, 'assault'], gun: [1, 'carrying a gun'], known: [1, 'you are on a tape'], ram: [2, 'ramming a police car'], aim: [2, 'threatening with a gun'], armed: [2, 'assault with a weapon'], car: [2, 'running somebody over'], alarm: [2, 'a break-in'], holdup: [2, 'a hold-up'], shot: [2, 'shots fired'], steal: [2, 'taking a police car'], officer: [2, 'attacking an officer'], blood: [3, 'a shooting'], blast: [3, 'an explosion'], kill: [4, 'a killing'], cop: [4, 'killing an officer'],
};
const CALL = { theft: 'Police? I was just robbed.', shot: 'Police! Somebody is shooting!', blast: 'Police! Something blew up!', kill: 'Police! They killed somebody!', blood: 'Police! Somebody got shot!', aim: 'Police? Somebody has a gun.', car: 'Police? A driver hit somebody!' }, WHERE = 'Police? There’s a fight. Hurry!';
const SEARCH = [0, 18, 30, 45, 60, 80], WIDE = [0, 20, 27, 34, 40, 46], FINE = [0, 40, 90, 180, 320, 500];
/** seconds before a car sets off, from the first word to the police, and before the next one follows */
const ROLL = [0, 38, 22, 14, 9, 6], NEXT = [0, 60, 40, 20, 12, 7];
/** how much worse it gets when the same thing happens again, and where that ends */
const MORE = [0, .2, .26, .34, .5, .6], CAP = [0, 1.99, 2.99, 3.99, 5.99, 5.99];
/** the lot is nobody's business; the street and everything past it is */
export const city = p => p.z > 84 || p.x > 43.4 || p.x < -31;
export class Law {
  constructor(game) {
    this.game = game; this.last = v(); this.heat = 0; this.mode = null; this.t = 0; this.r = 0; this.tips = []; this.call = null; this.known = 0; this.loot = 0; this.lootT = 0; /* carried out of a shop without paying */ this.goods = {}; this.hotT = 0; this.defy = 0; this.sent = 0; this.quiet = 0; this.watchT = 0; this.wantCars = 0; try { this.known = clamp(+(localStorage.getItem(KEY) ?? 0) || 0, 0, 600); } catch { /* a private window has no storage */ }
    this.force = game.people.force; this.cars = [0, 1].map(i => new Patrol(this, i, this.force.slice(i * 2, i * 2 + 2))); this.beat = game.people.list.find(p => p.cop && !p.squad);
    const ph = this.phone = new THREE.Mesh(new THREE.BoxGeometry(.046, .125, .02), new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .4 })); ph.visible = false; ph.add(new THREE.Mesh(new THREE.PlaneGeometry(.036, .05).translate(0, .026, .0104), new THREE.MeshBasicMaterial({ color: '#9fd8c4' }))); game.scene.add(ph);
    onSetting((k, x) => { if (k === 'law') { if (!x) this.clear(); game.people.count(); } });
  }
  get stars() { return Math.min(5, Math.floor(this.heat + 1e-6)); }
  get officers() { return this.game.people.on.filter(p => p.cop && !p.far && p.hp > 0 && p.state !== 'gone' && !(p.asleep > 0)); }
  /** may they shoot */
  get lethal() { return this.stars >= 4 || this.stars === 3 && (this.armed || this.defy > 1) || this.hotT > 0 || this.stars === 2 && this.defy > 3.4; }
  get armed() { return ['left', 'right'].some(s => { const i = this.game.hands[s].held, k = i?.of ? null : i?.kind; return k === 'weapon' || k === 'melee' || k === 'throw'; }); }
  /** both hands up and empty */
  get yields() { const g = this.game, H = g.body.head; return !g.garage.list.some(c => c.yours) && ['left', 'right'].every(s => { const h = g.hands[s]; return h.input.on && !h.held && h.palm.y > H.y - .1; }); }
  /** what they are looking for: somebody on foot, or a car of a certain colour */
  get looks() { const c = this.game.garage.list.find(c => c.yours); if (!c) return 'foot'; const k = c.coat?.userData.paint; return c.label + this.game.garage.list.indexOf(c) + (k ? [k.x, k.y, k.z].map(n => n.toFixed(2)).join() : ''); }
  // ---------- how they get to know
  /** the player does something against the law */
  did(kind, who, at) {
    if (this.game.online?.turf.deep) return; /* another player did that */
    const g = this.game; if (!settings.law || !CRIME[kind] || !at || !city(at) || g.health.down) return; if (who?.cop) { if (kind !== 'gun') this.know(kind === 'kill' ? 'cop' : 'officer', g.body.head, true); return; } if (kind === 'aim' || kind === 'shot') this.lootT = 60;
    const loud = kind === 'shot' || kind === 'blast', far = loud ? 45 : 26; for (const p of this.officers) { if (p.state !== 'up' && p.state !== 'ride') continue; const d = p.fig.wp[3].distanceTo(at); if (d < far && (loud && d < 26 || g.people.witness.sees(p, at, 6) || p.foe.on && p.foe.sees)) { this.know(kind, g.body.head, true); return; } }
    /* nobody in a hidden place calls the police */ if (who?.den) return; if (who && !who.desk && !who.place.shop && /punch|grab|aim|armed|car|blood/.test(kind) && Math.random() < .5) this.tip(who, kind, rnd(4, 8));
  }
  /** p saw it. Whoever comes to it first picks up the phone */
  tip(p, kind, delay = rnd(3, 7)) { if (!settings.law || !CRIME[kind] || p.cop || p.den || !city(p.pos) || kind === 'gun') return; const o = this.tips.find(t => t.p === p); if (o) { if (CRIME[kind][0] > CRIME[o.kind][0]) o.kind = kind; return; } this.tips.push({ p, kind, t: delay, until: this.game.time + 40 }); }
  /** an alarm calls by itself, a shopkeeper picks up the phone */
  report(kind, what, who) { if (!settings.law) return; if (kind === 'alarm') { const s = what, [a, b, c, d] = s.room; this.line ??= { t: 4, s, at: v().set((a + b) / 2, 0, (c + d) / 2) }; this.lootT = 90; } else if (kind === 'theft' && who) this.tips.unshift({ p: who, kind, t: .8, until: this.game.time + 30, over: () => !this.game.shops.list[who.place.shop]?.owed }); }
  able(p, busy) { return p.up && p.shown && p.hp > 30 && !p.grips.length && !(p.asleep > 0) && !p.foe.on && p.nerve.mode !== 'up' && (busy || p.nerve.mode !== 'cower') && !p.desk?.busy && !(p.pain > .8); }
  calls(dt) {
    const g = this.game, now = g.time; if (this.line && (this.line.t -= dt) <= 0) { const l = this.line; this.line = null; this.know('alarm', l.at, this.near(l.at, 14)); }
    let c = this.call; if (c) {
      const p = c.p, a = p.arms[0], gun = !!g.people.aimed(p); if (!this.able(p, true) || gun || c.over?.()) { this.hang(); g.hud.note(c.over?.() ? 'The call is off' : 'They put the phone down'); return; }
      if (a.kind !== 'phone' || !a.goal) p.arm(a, 'phone', 1, 6); a.until = now + .4; p.calling = now + .3; const f = p.fig; this.phone.visible = a.w > .25 && p.dist < 30; if (this.phone.visible) { this.phone.quaternion.copy(f.wq[8]); this.phone.position.set(.052, -.1, -.004).applyQuaternion(f.wq[8]).add(f.wp[8]); this.phone.rotateY(Math.PI / 2); }
      c.t -= dt; if (!c.dial && c.t < c.long - .9) { c.dial = true; g.sound.play('dial-tone', f.wp[3], .5, 1, 1.2); } if (!c.said && c.t < c.long - 2.4) { c.said = true; g.talk.say(p, CALL[c.kind] ?? WHERE, 3); } if (c.t <= 0) { this.hang(); this.know(c.kind, c.at, g.people.witness.sees(p, g.body.head, 3)); } return;
    }
    this.phone.visible = false; for (let i = this.tips.length - 1; i >= 0; i--) { const t = this.tips[i]; if (now > t.until || t.p.state === 'gone' || t.p.hp <= 0 || t.over?.()) this.tips.splice(i, 1); else t.t -= dt; } const t = this.tips.find(t => t.t <= 0 && this.able(t.p) && !t.p.errand); if (!t) return;
    this.tips.splice(this.tips.indexOf(t), 1); const long = rnd(6, 8.5); this.call = { p: t.p, kind: t.kind, t: long, long, over: t.over, at: g.body.head.clone().setY(0) }; if (t.p.pos.distanceTo(g.body.head) < 40) g.hud.note('Somebody is calling the police');
  }
  hang() { const c = this.call; this.call = null; this.phone.visible = false; if (!c) return; const a = c.p.arms[0]; if (a.kind === 'phone') a.until = this.game.time; c.p.calling = 0; }
  near(at, r) { const H = this.game.body.head; return Math.hypot(H.x - at.x, H.z - at.z) < r; }
  /** now they know. exact: somebody can say where you are this moment */
  know(kind, at, exact) {
    const g = this.game, [bad, name] = CRIME[kind], now = g.time, was = this.stars; if (!settings.law || g.health.down || g.online?.turf.deep) return; if (exact) this.last.copy(g.body.head).setY(0); else this.last.copy(at).setY(0); if (kind === 'officer' || kind === 'cop' || kind === 'shot' || kind === 'blood') this.hotT = Math.max(this.hotT, kind === 'officer' && !this.armed ? 0 : 7);
    if (now < (this.again ?? 0) && this.heat >= bad) { if (exact) this.chase(); return; } this.again = now + 1.6; this.heat = Math.max(bad, this.heat, Math.min(CAP[bad], this.heat + MORE[bad])); if (this.stars > was) { const n = this.stars, roll = ROLL[n] * rnd(.85, 1.2); if (!was) this.met = false; g.hud.note(`Wanted: ${name}`); g.sound.play('radio', g.body.head, .3, 1, 1); this.sent = was ? Math.min(this.sent, roll) : roll; this.tips.length = 0; }
    this.look = this.looks; this.chase(!exact);
  }
  chase(from) { if (from) { if (this.mode !== 'chase') { this.mode = 'search'; this.t = 0; } } else { this.mode = 'chase'; this.t = 0; } for (const p of this.officers) if (p.up && !p.foe.on && !p.grips.length) p.foe.start(); }
  /** an officer has you in sight. far = how far they can make you out: not far, once they lost you and you look different */
  sight(p) { /* in the corn nobody sees further than an arm or two */ if (hidden(this.game.body.head)) return 3.4; if (this.mode === 'chase') return 40; return this.looks === this.look ? 26 : 8; }
  spotted(p) { this.met = true; this.last.copy(this.game.body.head).setY(0); this.look = this.looks; if (this.mode !== 'chase') { this.mode = 'chase'; if (this.game.time > this.quiet && p.up) this.shout(p, 'found'); } this.t = 0; }
  shout(p, k) { const g = this.game, L = SAY[k]; if (g.time < this.quiet || g.talk.busy(p)) return; const l = L.filter(s => s !== this.said); this.said = any(l); this.quiet = g.time + 2.6; g.talk.say(p, this.said); if (p.dist < 14 && Math.random() < .5) p.people.voice.say(p, 'effort', .4); }
  // ---------- every frame
  update(dt) {
    const g = this.game; if (dt <= 0 || g.range.hall) return; if (!settings.law) return; const H = g.body.head; this.hotT = Math.max(0, this.hotT - dt); if ((this.lootT -= dt) < 0 && !this.heat) this.loot = 0; if (g.health.down && this.heat) this.clear();
    this.calls(dt); this.tapes(dt); this.beatEyes(dt); const seen = this.mode === 'chase' && this.officers.some(p => p.foe.on && p.foe.sees || p.state === 'ride' && p.copSees); this.defy = seen && this.armed && !this.yields ? this.defy + dt : Math.max(0, this.defy - dt * .8);
    if (this.heat) {
      this.t += dt; if (this.mode === 'chase' && this.t > 3) { this.mode = 'search'; this.t = 0; this.r = 0; g.hud.note(this.met ? 'They lost you. Stay out of sight' : 'The police are on their way'); for (const p of this.officers) if (p.foe.on) p.foe.post = null; }
      if (this.mode === 'search') { this.r = WIDE[this.stars] * (.45 + .55 * clamp(this.t / 14)); const out = Math.hypot(H.x - this.last.x, H.z - this.last.z) > this.r, yet = !this.met && !this.cars.some(c => c.duty) && this.sent > 0; /* nobody gives up before they have even set off */ if (yet) this.t = Math.min(this.t, SEARCH[this.stars] * .35); else if (out) this.t += dt; this.left = Math.max(0, 1 - this.t / SEARCH[this.stars]); if (this.t > SEARCH[this.stars] && !this.cars.some(c => c.coming || c.duty && g.time - (c.came ?? -99) < 16 /* they only just got out */)) { g.hud.note('They gave up looking for you'); this.clear(); } }
      if ((this.sent -= dt) < 0) { this.sent = 3; const want = this.stars >= 3 ? 2 : 1, n = this.cars.filter(c => c.duty && c.fit).length; if (n < want) { const c = this.cars.find(c => !c.duty); if (c) { if (c.dispatch()) this.sent = NEXT[this.stars]; } else for (const o of this.cars) if (!o.fit) o.fade = Math.max(o.fade ?? 0, .01); } }
    }
    for (const c of this.cars) c.tick(dt);
  }
  /** the officer on the beat: a gun in your hand, or a face from a tape */
  beatEyes(dt) {
    if ((this.watchT -= dt) > 0) return; this.watchT = .3; if (this.known > 0) { this.known = Math.max(0, this.known - .3); if ((this.keep = (this.keep ?? 0) + 1) % 30 === 0 || !this.known) this.save(); } if (this.heat) return; const g = this.game, H = g.body.head, gun = ['left', 'right'].some(s => g.hands[s].held?.kind === 'weapon' && !g.hands[s].held.of); this.gunT = Math.max(0, (this.gunT ?? 0) - .1);
    for (const p of this.officers) { if (!p.up || p.foe.on || !city(H)) continue; const d = Math.hypot(H.x - p.pos.x, H.z - p.pos.z); if (d > 11 || !g.people.witness.sees(p, H, 2)) continue; if (this.known > 0 && d < 9 && !g.garage.list.some(c => c.yours)) { this.knownT = (this.knownT ?? 0) + .3; p.lookT = 0; if (this.knownT > 1.6) { this.knownT = 0; this.know('known', H, true); this.shout(p, 'known'); } } else this.knownT = 0; if (gun && d < 9) { this.gunT += .4; if (this.gunT > .5 && !this.warned) { this.warned = true; this.shout(p, 'away'); p.turnTo = Math.atan2(-(H.x - p.pos.x), -(H.z - p.pos.z)); p.wait = 2; } if (this.gunT > 5) { this.gunT = 0; this.know('gun', H, true); } } } if (!this.gunT) this.warned = false;
  }
  /** a tape nobody erased ends up at the station */
  tapes(dt) { for (const k in this.game.shops?.guards ?? {}) { const q = this.game.shops.guards[k]; if (!q.tape || !q.rec) { q.handT = 0; q.handed = false; continue; } if (q.handed || q.close(this.game.body.head)) continue; if ((q.handT = (q.handT ?? 0) + dt) > 45) { q.handed = true; this.known = 300; this.save(); this.game.hud.note('The police have the tape. They know your face'); } } }
  save() { try { localStorage.setItem(KEY, String(Math.round(this.known))); } catch { /* same */ } }
  // ---------- how it ends
  clear() { this.heat = 0; this.met = false; this.mode = null; this.t = this.r = this.hotT = this.defy = 0; this.left = 1; this.sent = 0; this.hang(); this.tips.length = 0; this.line = null; for (const p of this.game.people.on) if (p.cop && p.foe.on) p.foe.stop(2); for (const c of this.cars) c.goHome(); }
  /** cuffed: a fine, and what was stolen goes back */
  arrest() {
    const g = this.game, n = this.stars, have = g.wallet.cash + g.wallet.bank, fine = Math.min(have, FINE[n] ?? 40), back = Math.min(have - fine, this.loot), B = g.shops.bag, hot = Object.keys(g.shops.list).some(k => B.hot(k).length) || Object.keys(this.goods).length > 0; for (const id in this.goods) for (const s of B.list) if (s.id === id && !s.hot) { const k = Math.min(s.n, this.goods[id]); s.n -= k; this.goods[id] -= k; } B.list = B.list.filter(s => s.n > 0); this.goods = {}; for (const i of [...g.items]) if (i.stolen && (i.held || i.parked?.kind)) { for (const h of Object.values(g.hands)) if (h.held?.item === i || h.held === i) h.drop?.(); i.remove(); } g.wallet.seize(fine + back, 'Police fine'); for (const k in g.shops.list) { g.shops.bag.settle(k, true); g.shops.list[k].owed = 0; } this.loot = 0; this.known = 0; this.save();
    for (const s of ['left', 'right']) { const i = g.hands[s].held; if (i && (i.kind === 'weapon' || i.kind === 'melee')) { g.hands[s].drop?.(); if (!g.toWall(i)) i.remove(); } } g.sound.play('cuffs', g.body.head, .9, 1, 1); g.health.held = true; g.health.taken('You were arrested', `Fine $${Math.round(fine)}` + (back > 0 || hot ? '. What you stole went back' : '')); this.clear();
  }
}
const SAY = {
  found: ['There! I see them!', 'Got them! Over here!', 'That’s the one!'], known: ['Hey! I know you from the tape!', 'You! I’ve seen you on camera!'], away: ['Put that gun away. Now.', 'Hey. That gun goes away, or we have a problem.'], stop: ['Police! Stop right there!', 'Stop! Hands where I can see them!', 'Don’t run! Police!'], up: ['Hands up! Now!', 'Police! Let me see your hands!', 'Hands in the air!'], drop: ['Drop it! Drop it now!', 'Put the weapon down!', 'Last chance! Drop it!'], cuff: ['Keep them up. Don’t move.', 'Good. Stay just like that.', 'You’re under arrest.'], out: ['Out of the car! Hands up!', 'Turn it off! Step out!'], shoot: ['Shots fired!', 'Take cover!', 'Officer needs help!'], look: ['Check behind those cars.', 'They can’t be far.', 'You see anything?', 'Try the alley.'],
};
