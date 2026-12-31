// Playing together. Every headset says where its own player is, what they hold, shoot and drive; and decides for itself what a hit does to them.
// Nothing hangs on whoever opened the room. The crews in the hidden places are the same for everybody (turf.js), and so are the police that are after somebody (watch.js); passers-by and traffic are still each player's own.
import { cut, good as cutOk, ready, here } from '../people/hair.js';
import { dress } from '../people/dress.js';
import * as THREE from 'three';
import { Other } from './other.js';
import { Voice } from './voice.js';
import { Give } from './give.js';
import { Turf } from './turf.js';
import { Watch } from './watch.js';
import { line, MOST } from './link.js';
import { WEAPONS } from '../weapons/defs.js';
import { clamp } from '../core/spring.js';

const v = () => new THREE.Vector3(), [V, W, D] = [v(), v(), v()], Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = v(), r3 = x => Math.round(x * 1000) / 1000, num = x => typeof x === 'number' && isFinite(x), KEY = 'district.me';
/** the ones you can look like: nobody in working clothes */
export const LOOKS = [0, 1, 3, 4, 7, 8, 9, 11, 13, 14];
const FIRST = ['Dex', 'Marlow', 'Juno', 'Remy', 'Tate', 'Indy', 'Kobi', 'Sable', 'Niko', 'Wren', 'Ozzie', 'Blue', 'Cruz', 'Vic', 'Ash', 'Moss'];
export const ROUGH = /n[i1]+gg|f[a4]gg?[o0i]|k[i1]ke|sp[i1]c$|ch[i1]nk|c[u]nt|f+u+c+k|sh[i1]t|b[i1]tch|r[a4]pe|n[a4]z[i1]|h[i1]tl|tr[a4]nn|c[o0]ck|p[u]ssy|p[e3]n[i1]s|r[e3]t[a4]rd|wh[o0]re|sl[u]t/i;
export const tidy = s => { s = String(s ?? '').replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 12); return s && !ROUGH.test(s.replace(/ /g, '')) ? s : 'Player'; };
/** what a hit takes, out of a hundred */
const HARM = { shot: { head: 108, chest: 39, belly: 36, pelvis: 34, arm: 17, hand: 11, thigh: 22, shin: 17, foot: 11 }, punch: { head: 17, chest: 9, belly: 11, x: 5 }, blow: { head: 48, chest: 26, belly: 26, x: 13 }, cut: { head: 40, chest: 48, belly: 44, x: 20 } }, FAR = { shot: 140, punch: 3.5, blow: 4.5, cut: 9 };

export class Online {
  constructor(game) {
    /* the city is shared from the first step: you only play alone if you ask for it (or in the test hall) */ this.alone = !!window.testing || new URLSearchParams(location.search).get('room') === 'hall'; this.next = 0; this.auto = false; this.early = 0;
    this.game = game; this.players = new Map(); this.pool = []; this.slot = 0; this.voice = new Voice(this); this.line = line({ state: (s, why) => this.changed(s, why), came: id => this.hello(id), left: id => this.gone(id), got: (id, m) => this.got(id, m) }); this.why = ''; this.t = 0; this.slow = 0; this.shots = []; this.hits = new Map(); this.safe = 0; this.cars = game.garage.list.slice(); this.drove = new Set(); this.loans = new Map(); this.toss = []; this.smokes = []; this.give = new Give(this); this.turf = new Turf(this); this.watch = new Watch(this);
    let me = {}; try { me = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* a private window has no storage */ } this.name = me.name ? tidy(me.name) : `${FIRST[Math.random() * FIRST.length | 0]} ${10 + Math.random() * 90 | 0}`; this.look = LOOKS.includes(me.look) ? me.look : LOOKS[Math.random() * LOOKS.length | 0]; this.cut = cutOk(me.cut) ? me.cut : null; if (this.cut) ready(); this.keep();
  }
  get on() { return this.line.state === 'on'; }
  get state() { return this.line.state; }
  get code() { return this.line.code; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ name: this.name, look: this.look, cut: this.cut })); } catch { /* same */ } }
  rename(s) { this.name = tidy(s); this.keep(); this.hi(); }
  dress(d) { const i = LOOKS.indexOf(this.look); this.look = LOOKS[(i + d + LOOKS.length) % LOOKS.length]; this.keep(); this.hi(); }
  /** back from the barber */
  barber(c) { this.cut = c; this.keep(); this.hi(); this.redraw(); }
  join(kind, code) { this.why = ''; this.alone = this.auto = false; this.line.join(kind, code); }
  /** out of a private room you are back in the city; out of the city you play alone until you join again */
  leave() { const home = !!this.code; this.line.leave(); if (home) this.join('public'); else this.alone = true; this.redraw(); }
  /** gets you into the city by itself, and keeps trying quietly when there is no connection */
  drift(real) { if (this.alone || this.state !== 'off' || !this.game.renderer.xr.isPresenting || (this.next -= real) > 0) return; this.next = 30; this.why = ''; this.auto = true; this.line.join('public'); }
  /** nobody starts inside somebody else: the one who came later takes a step aside */
  aside(real) {
    const g = this.game, H = g.body.head; if ((this.early -= real) < 0 || (this.hop = (this.hop ?? 0) - real) > 0 || g.car.seated || g.health.down) return; const near = (x, z, r) => [...this.players.values()].some(p => p.who?.shown && Math.hypot(p.who.now.h.x - x, p.who.now.h.z - z) < r); if (![...this.players.values()].some(p => p.id < this.line.me && p.who?.shown && !p.who.first && Math.hypot(p.who.now.h.x - H.x, p.who.now.h.z - H.z) < .7)) return;
    const y = g.range.heightAt(H.x, H.z); for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 1 + (i / 8 | 0) * .8, x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r; if (Math.abs(g.range.heightAt(x, z) - y) > .05 || near(x, z, .9)) continue; V.set(H.x, y + .9, H.z); D.set(x - H.x, 0, z - H.z).normalize(); if (g.physics.cast(V, D, r + .4) || g.garage.cast(V, D, r + .4)) continue; const e = g.headM.elements; this.hop = 1; /* looked at again after that */ g.car.seat.stand(v().set(x, 0, z), v().set(x - e[8], 0, z - e[10])); return; }
  }
  redraw() { const p = this.game.phone; if (p) p.screen.dirty = true; }
  changed(s, why) {
    this.why = why; const g = this.game; if (s === 'on') { this.auto = false; this.failed = 0; this.count = 2.5; this.early = 12; this.safe = g.time + 8; if (this.code) g.hud.note(`Online. Room code ${this.code}`); g.sound.play('phone-in', g.body.head, .5, 1.2); } else { for (const id of [...this.players.keys()]) this.gone(id, true); if (s === 'off') { this.voice.clear(); /* by itself it tries again; you hear about it once */ if (why && (!this.auto || !this.failed)) g.hud.note(this.auto ? `${why}. Trying again` : why); if (why) this.failed = (this.failed ?? 0) + 1; this.next = why ? Math.min(30, 6 * this.failed) : 0; } else for (const id of [...this.voice.peers.keys()]) this.voice.drop(id); this.give.end(); if (s !== 'on') { this.turf.end(); this.watch.clear(); } } this.redraw();
  }
  send(m, to) { this.line.send(m, to); }
  // ---------- who is here
  hi(to, ask) { if (this.on) this.send(['hi', { n: this.name, l: this.look, ...this.cut && { c: this.cut }, ...ask && { q: 1 } }], to); }
  /** somebody came in: say who you are, and which cars you left where */
  hello(id) { this.hi(id); const L = [...this.drove].map(i => [i, this.at(i)?.move]).filter(([i, m]) => m && !this.at(i).net).map(([i, m]) => [i, r3(m.x), r3(m.z), r3(m.yaw)]); if (L.length) this.send(['c', L], id); this.give.hello(id); this.game.nest?.hello(id); this.game.fleet?.tell(id); this.game.heist?.hello(id); }
  /** their body: one that is already there, if somebody with that face left before */
  body(look) { const i = this.pool.findIndex(o => o.tone === look); if (i >= 0) return this.pool.splice(i, 1)[0]; const P = this.game.people; return new Other(P, P.looks[look], P.list.length + this.slot++, look); }
  known(id, m) {
    const name = tidy(m?.n), look = LOOKS.includes(m?.l) ? m.l : 0, P = this.game.people; let p = this.players.get(id); if (!p && this.players.size >= MOST - 1) return; const fresh = !p; if (!p) this.players.set(id, p = { id, name, who: null, last: performance.now(), n: 0 }); const b = p.who?.buf ?? []; if (!p.who || p.who.tone !== look) { if (p.who) this.off(p); p.who = this.body(look); p.who.come(id, name); p.who.buf = b; P.others.push(p.who); }
    p.cut = cutOk(m?.c) ? m.c : null; const hair = () => { if (p.who) dress(p.who, p.cut && here() ? cut(P.looks[look], ...p.cut) : P.looks[look]); }; hair(); if (p.cut && !here()) ready().then(() => { if (this.players.get(id) === p) hair(); });
    if (p.name !== name || fresh) { p.name = name; p.who.name = name; p.who.write(name); } if (p.hid) p.who.hid = true; P.count(); if (fresh) { this.game.hud.note(`${name} is here`); this.voice.meet(id); this.game.chat.hello(id); } this.redraw();
  }
  off(p) { const P = this.game.people, i = P.others.indexOf(p.who); if (i >= 0) P.others.splice(i, 1); p.who.go(); this.pool.push(p.who); p.who = null; }
  gone(id, quiet) { const p = this.players.get(id); this.voice.drop(id); if (!p) return; this.players.delete(id); this.give.gone(id); this.game.chat.gone(id); this.game.nest?.gone(id); this.game.fleet?.gone(id); this.turf.gone(id); this.game.heist?.gone(id); if (p.who) this.off(p); this.game.people.count(); if (!quiet) this.game.hud.note(`${p.name} left`); this.redraw(); }
  /** out of your sight and hearing, and they can't touch you */
  hide(id) { const p = this.players.get(id); if (!p) return; p.hid = !p.hid; p.who.hid = p.hid; p.who.mute = p.hid || p.mute; this.game.people.count(); this.redraw(); }
  mute(id) { const p = this.players.get(id); if (!p) return; p.mute = !p.mute; p.who.mute = p.mute || p.hid; this.redraw(); }
  // ---------- what comes in
  got(id, m, direct) {
    const k = m[0]; if (k === 'hi') { this.known(id, m[1]); if (m[1]?.q) this.hi(id); return; } const p = this.players.get(id); if (!p && k === 's') { /* somebody who was away, with the headset off: ask who it is */ const t = performance.now(), A = this.asked ??= new Map(); if (t - (A.get(id) ?? -9e9) > 2000) { A.set(id, t); this.hi(id, true); } return; } if (k === 'r') return void this.voice.signal(id, m[1]); if (!p?.who) return; const now = performance.now(); p.last = now;
    if (k === 's') { const [, t, s] = m; if (!num(t) || !good(s)) return; p.who.heard(t, s, now); return; } if (k === 'm') return void this.turf.news(id, m); if (k === 'v') return void this.watch.news(id, m); if (direct || p.hid && !(k === 'g' && /^(got|back|no|off|up)$/.test(m[1]))) return; if (now - (p.sec ?? 0) > 1000) { p.sec = now; p.n = 0; } if (++p.n > 60) return; /* nobody can flood you */
    if (k === 'x') this.fired(p, m[1]); else if (k === 'h') this.struck(p, m[1]); else if (k === 'b') this.burst(p, m); else if (k === 'c') this.parked(m[1]); else if (k === 't') this.thrown(m); else if (k === 'g') this.give.got(p, m); else if (k === 'n') this.game.nest?.got(p, m); else if (k === 'o') this.game.fleet?.got(p, m[1]); else if (k === 'd') this.turf.got(p, m); else if (k === 'j') this.game.heist?.got(p, m); else if (k === 'vh') this.watch.struck(p, m[1]); else if (k === 'vf') this.watch.fired(id, m); else if (k === 'p') this.game.chat.got(p, m); else if (k === 'k') { this.game.hud.note(`You knocked out ${p.name}`); }
  }
  /** they fired: the flash, the bang, and what the bullets hit. Bodies are left out: whoever is hit hears about it from them */
  fired(p, L) {
    const g = this.game; if (!Array.isArray(L)) return; for (const x of L.slice(0, 6)) { if (!Array.isArray(x)) continue; const [id, quiet, burst, at, q, dirs] = x, d = WEAPONS[id]; if (!d || !all(at, 3) || !all(q, 4) || !Array.isArray(dirs)) continue; const from = v().fromArray(at); if (from.distanceTo(p.who.fig.wp[2]) > 4) from.copy(p.who.fig.wp[9]); Q.fromArray(q).normalize(); D.fromArray(dirs[0] ?? [0, 0, -1]).normalize(); const first = D.clone(); this.turf.bang(p, from, quiet);
      if (quiet) g.sound.play('quiet-' + d.sound, from, .6, 1, 2.2); else g.sound.play('shot-' + d.sound, from, 1, 1, 2.6, g.sound.out); g.fx.flash(from, first, Q.clone(), d.blast, quiet, burst);
      for (const a of dirs.slice(0, 12)) { if (!all(a, 3)) continue; const dir = v().fromArray(a).normalize(); let h = g.physics.cast(from, dir, 120), c = g.garage.cast(from, dir, h?.t ?? 120, p.who.car_ ?? undefined); if (c) h = c; const q = g.people.cast(from, dir, h?.t ?? 120, p.who); if (q) h = q; const far = h?.t ?? 60; g.garage.pierce(from, dir, far, p.who.car_ ?? undefined); g.fx.trace(from, h ? h.point : from.clone().addScaledVector(dir, 60)); if (a === dirs[0]) g.people.heard(from, h?.point ?? null); const near = g.health.near(from, dir, far); if (near < .75 && near > .2) g.sound.play('whoosh-knife', V.copy(g.body.head).addScaledVector(dir, .3), .55, 2.1, 1); if (!q) h?.what?.hit?.(h, dir, d.power); }
    }
  }
  /** they say they hit you. Whether that can be is checked here, and what it does is up to you */
  struck(p, L) {
    const g = this.game, H = g.health; if (!Array.isArray(L) || H.down || g.time < this.safe || g.rank?.peace || p.who.now.peace) return; const at = p.who.fig.wp[2], d = at.distanceTo(g.body.head); let n = 0, kind = ''; for (const x of L.slice(0, 40)) { const [k, z, pow, dir] = x ?? [], T = HARM[k]; if (!T || !num(pow) || !all(dir, 3) || d > FAR[k]) continue; n += (T[z] ?? T.x ?? 10) * clamp(pow, 0, k === 'shot' ? 1.6 : 1.25); kind = k; D.fromArray(dir); } if (!n) return; g.rank?.clash();
    p.hurt = Math.max(0, (p.hurt ?? 0) - (g.time - (p.hurtT ?? 0)) * 240); p.hurtT = g.time; n = Math.min(n, 150); if ((p.hurt += n) > 520) return; const was = H.hp; H.hurt(n, V.copy(at).clone(), kind === 'shot' ? 'shot' : 'punch', true); if (kind !== 'shot') g.sound.play(kind === 'cut' ? 'stab' : n > 14 ? 'smack-body' : 'punch-body', W.copy(g.body.head).addScaledVector(D, -.1), .9, 1, 1.4); if (was > 0 && H.down) { this.send(['k'], p.id); this.told = `${p.name} knocked you out`; }
  }
  hurt(who, kind, z, k, dir) { if (kind === 'punch' && z === 'hand') return; /* fist on fist hurts nobody */ const R = this.game.rank; if (R?.peace) return R.say('Peace is on: you can’t hurt players'); if (who.now.peace) return R?.say(`${who.name} stays out of fights`); R?.clash(); if (this.game.time < this.safe) this.safe = 0; const id = who.id; if (!this.hits.has(id)) this.hits.set(id, []); const L = this.hits.get(id); if (L.length < 40) L.push([kind, z, r3(k), [r3(dir.x), r3(dir.y), r3(dir.z)]]); }
  /** one of your weapons went off. Called by the weapon, after its bullets */
  shot(w, mz, quat, quiet, burst, dirs) { if (!this.on || !this.players.size) return; this.shots.push([w.id, quiet ? 1 : 0, burst ? 1 : 0, mz.toArray().map(r3), quat.toArray().map(r3), dirs.map(d => d.toArray().map(r3))]); }
  /** something went up: a grenade, a bottle of fuel, a smoke can */
  blast(kind, p) { if (this.on) this.send(['b', kind, p.toArray().map(r3)]); }
  burst(p, [, kind, at]) {
    if (!all(at, 3)) return; const g = this.game; if (g.time - (p.boom ?? -9) < .4) return; p.boom = g.time; const q = v().fromArray(at); for (const t of this.toss) if (t.by === p.id && t.o.position.distanceTo(q) < 5) t.t = 99; if ((g.time < this.safe || kind !== 'smoke' && (g.rank?.peace || p.who.now.peace)) && q.distanceTo(g.body.head) < 9) return; if (kind === 'boom') g.blast.boom(q, null, true); else if (kind === 'fire') g.fire.spill(q, 1.55); else if (kind === 'smoke') { const m = g.assets.make('smoke'); m.root.position.copy(q); m.root.rotation.z = Math.PI / 2; g.scene.add(m.root); m.root.updateMatrixWorld(true); const o = { root: m.root, at: m.at, gone: false }; g.blast.smoke(o); this.smokes.push({ o, t: 0 }); }
  }
  /** something thrown: the others see it fly */
  threw(it, vel, spin) { if (!this.on || !this.players.size || typeof it.id !== 'string' || vel.length() < 1.2) return; this.send(['t', it.id, it.root.position.toArray().map(r3), it.root.quaternion.toArray().map(r3), vel.toArray().map(r3), spin.toArray().map(r3)]); }
  thrown([, id, p, q, vel, w]) { if (!all(p, 3) || !all(q, 4) || !all(vel, 3) || !all(w, 3) || this.toss.length > 12) return; const g = this.game, by = [...this.players.values()].find(o => o.who && o.who.fig.wp[2].distanceTo(V.fromArray(p)) < 5), m = by?.who.make(String(id)); if (!m) return; const o = m.m.root; o.matrixAutoUpdate = true; o.position.fromArray(p); o.quaternion.fromArray(q); this.toss.push({ o, by: by.id, v: v().fromArray(vel).clampLength(0, 25), w: v().fromArray(w).clampLength(0, 30), t: 0, rest: false }); }
  fly(dt) {
    for (let i = this.toss.length; i--;) { const t = this.toss[i]; t.t += dt; if (t.t > 5) { t.o.removeFromParent(); this.toss.splice(i, 1); continue; } if (t.rest) continue; t.v.y -= 9.81 * dt; const l = t.v.length() * dt; if (l > 1e-4) { const h = this.game.physics.cast(t.o.position, D.copy(t.v).normalize(), l + .03); if (h) { const n = t.v.dot(h.normal); t.v.addScaledVector(h.normal, -1.35 * n).multiplyScalar(.62); t.w.multiplyScalar(.5); if (t.v.length() < .5) t.rest = true; } else t.o.position.addScaledVector(t.v, dt); } const s = t.w.length(); if (s > .01) t.o.quaternion.premultiply(Q.setFromAxisAngle(W.copy(t.w).divideScalar(s), s * dt)); const y = this.game.range.heightAt(t.o.position.x, t.o.position.z) + .03; if (t.o.position.y < y) { t.o.position.y = y; t.v.y = Math.abs(t.v.y) * .3; t.v.multiplyScalar(.6); if (t.v.length() < .5) t.rest = true; } }
    for (let i = this.smokes.length; i--;) { const s = this.smokes[i]; if ((s.t += dt) > 22) { s.o.gone = true; s.o.root.removeFromParent(); this.smokes.splice(i, 1); } }
  }
  // ---------- cars. The same car has the same number in every headset
  number(c) { let i = this.cars.indexOf(c); if (i >= 0) return i; if ((i = this.game.fleet?.number(c) ?? -1) >= 0) return i; if (c.slot) return this.game.curb.number(c); i = this.game.traffic.cars.findIndex(o => o.car === c); if (i >= 0) return 100 + i; i = this.game.law.cars.findIndex(o => o.car === c); return i >= 0 ? 200 + i : -1; }
  /** the same without making a parked one real */
  at(i) { return i >= 300 && i < 1000 ? this.game.curb?.at(i) : this.byId(i); }
  byId(i) { if (i >= 1000) return this.game.fleet?.byId(i); if (i >= 300) return this.game.curb?.byId(i); return i < 100 ? this.cars[i] : (i < 200 ? this.game.traffic.cars[i - 100] : this.game.law.cars[i - 200])?.car; }
  /** the car somebody says they drive, made ready for them; nothing if you are in it yourself */
  car(i, who) {
    const c = this.byId(i); if (!c) return null; if (c.net === who) return c; if (i >= 1000 && who.id !== i - 1000 && !(i - 1000 === this.line.me ? c.mine?.share : c.share)) return null; if (c.net) return null; if (c.yours && !c.seat.side || c.seat.job && !c.seat.side) { if (who.id < this.line.me && c.seated) c.seat.leave(-1); return null; }
    if (i >= 100 && i < 300) { const o = c.pilot; if (o.duty) o.hide(); o.loan = true; this.loans.set(c, 0); if (!this.game.garage.list.includes(c)) this.game.garage.list.push(c); c.root.visible = c.blob.visible = true; } for (const p of [...c.crew]) if (p && p !== who && !p.net) { p.aboard.reset(); p.state = 'up'; p.vanish(); } if (c.pilot?.dead) c.pilot.dead = 0; c.net = who; this.drove.delete(i); return c;
  }
  freed(c, who) { if (c.net === who) { c.net = null; c.move.u = 0; c.settle = .5; if (this.loans.has(c)) this.loans.set(c, .01); } }
  /** a car somebody else drives goes where they are with it */
  tow(c, dt) {
    const o = c.net.now.car, s = c.move; if (!o || !c.net.car_) return; s.x = o[1]; s.y = o[2]; s.z = o[3]; s.yaw = s.way = o[4]; s.pitch = o[5]; s.roll = o[6]; const du = (o[7] - s.u) / Math.max(dt, .004); s.u = o[7]; s.px = s.pz = 0; s.turn = o[8]; s.rpm = o[9]; s.gear = o[10]; s.spin = (s.spin ?? 0) + s.u * dt / .33; if (c.wheel && num(o[11])) c.wheel.turn = o[11]; if ('lean' in s) s.lean = o[6]; c.gas += (clamp(du * .25 + Math.abs(s.u) * .02) - c.gas) * Math.min(1, dt * 6); c.brake = du * Math.sign(s.u || 1) < -2.5 ? 1 : 0; c.on = true; c.offT = 0; c.place(dt);
  }
  parked(L) { if (!Array.isArray(L)) return; for (const x of L.slice(0, 20)) { if (!all(x, 4) || x[0] >= 100 && x[0] < 300 || Math.abs(x[1]) > 140 || Math.abs(x[2]) > 300) continue; const c = this.at(x[0]); if (!c || c.net || c.yours || c.driven || this.drove.has(x[0])) continue; if (x[0] >= 300 && x[0] < 1000) { this.game.curb.put(...x); continue; } c.move.put(x[1], x[2], x[3]); c.settle = 1; c.place(0); } }
  garage(dt) { for (const [c, t] of this.loans) { if (c.net) continue; if (c.yours) { this.loans.set(c, .01); continue; } const n = t + dt; this.loans.set(c, n); if (n > 45 && c.root.position.distanceTo(this.game.body.head) > 25 || !this.on) { this.loans.delete(c); c.pilot.loan = false; c.pilot.hide(); } } }
  // ---------- a frame
  update(dt, real) {
    if (this.told && !this.game.health.down) { this.game.hud.note(this.told); this.told = ''; } /* you read it when you are awake again */
    if (this.toss.length || this.smokes.length) this.fly(dt); if (this.loans.size) this.garage(dt); this.drift(real); if (!this.on) return; this.aside(real); if (this.game.health.down) { this.early = 12; this.safe = this.game.time + 5; } const g = this.game, now = performance.now(); if (now - (this.awake ?? now) > 3000) for (const p of this.players.values()) p.last = now; /* it was you who slept */ this.awake = now; if (this.count > 0 && (this.count -= real) <= 0 && !this.code) { const n = this.players.size; g.hud.note(n ? `You are online with ${n} other${n > 1 ? 's' : ''}` : 'You are online. Nobody else is here yet'); } this.voice.update(); this.give.update(real); this.turf.update(real); this.watch.update(real);
    for (const [id, L] of this.hits) this.send(['h', L], id); this.hits.clear(); if (this.shots.length) { this.send(['x', this.shots]); this.shots = []; }
    const at = g.garage.list.find(c => c.seated), me = at?.steers ? at : null; if (me) { const i = this.number(me); if (i >= 0 && (i < 100 || i >= 300 && i < 1000)) this.drove.add(i); if (me !== this.sat) this.sat = me; } else if (this.sat) { const i = this.number(this.sat), m = this.sat.move; if (Math.abs(m.u) < .1) { this.sat = null; if (i >= 0 && (i < 100 || i >= 300)) this.send(['c', [[i, r3(m.x), r3(m.z), r3(m.yaw)]]]); } }
    // nobody hears twenty times a second what a slower line can't carry
    const n = this.players.size; if (!n) return; this.t -= real; this.slow -= real; if (this.t > 0) return; this.t = .05; const s = JSON.stringify(['s', Math.round(now), this.mine(at)]); const left = this.voice.fast(s, [...this.players.keys()]); if (left.length && this.slow <= 0) { this.slow = n < 4 ? .066 : n < 6 ? .1 : .15; const m = JSON.parse(s); if (left.length === n) this.send(m); else for (const id of left) this.send(m, id); }
    for (const p of [...this.players.values()]) { if (now - p.last > 25000) this.gone(p.id); }
  }
  /** everything about you, in one short list */
  mine(car) {
    const g = this.game, b = g.body, H = b.head; g.headM.decompose(V, Q, S); const out = [r3(H.x), r3(H.y), r3(H.z), r3(Q.x), r3(Q.y), r3(Q.z), r3(Q.w), r3(g.rig.position.y), r3(b.yaw)];
    for (const s of ['left', 'right']) { const h = g.hands[s]; if (!h.input.on) { out.push(0); continue; } h.model.root.matrixWorld.decompose(W, Q2, S); W.sub(H); const i = h.held, two = i && !i.car && i.hand?.('main') !== h && i.hand?.('main'); let id = 0, on = 0; if (i) { id = i.car || two || typeof i.id !== 'string' ? 1 : i.id; if (i.kind === 'weapon' && id !== 1) for (const k in i.on) { on ||= {}; on[k] = i.on[k].kind; } } out.push([r3(W.x), r3(W.y), r3(W.z), r3(Q2.x), r3(Q2.y), r3(Q2.z), r3(Q2.w), i ? 0 : Math.round(h.input.grip.v * 10) / 10, id, on]); }
    out.push(g.health.down ? 1 : 0, r3(g.avatar.tall ?? 1.65)); const m = car?.move, i = car ? this.number(car) : -1; out.push(i >= 0 ? [i, r3(m.x), r3(m.y), r3(m.z), r3(m.yaw), r3(m.pitch), r3(m.roll), r3(m.u), r3(m.turn ?? 0), Math.round(m.rpm ?? 0), m.gear ?? 0, r3(car.steer ?? 0), car.seat.side] : g.bus?.mine() ?? 0); /* what hangs on your hips and your back */ const L = b.spots.slice(0, 4).map(q => { const w = q.item; if (!w || w.kind !== 'weapon' && w.kind !== 'melee') return 0; const o = {}; let any = 0; for (const k in w.on ?? {}) if (w.on[k]) { o[k] = w.on[k].kind; any = 1; } return any ? [w.id, o] : w.id; }); out.push(L.some(Boolean) ? L : 0, (g.rank?.n ?? 1) * 2 + (g.rank?.peace ? 1 : 0)); return out;
  }
}
const all = (a, n) => Array.isArray(a) && a.length >= n && a.slice(0, n).every(num);
/** is this list what it should be? Nothing that comes over the line is taken on trust */
const good = s => Array.isArray(s) && s.length >= 14 && all(s, 9) && [9, 10].every(i => s[i] === 0 || all(s[i], 8)) && num(s[11]) && num(s[12]) && (s[13] === 0 || all(s[13], 11)) && Math.abs(s[0]) < 400 && Math.abs(s[2]) < 500 && Math.abs(s[1]) < 60;
