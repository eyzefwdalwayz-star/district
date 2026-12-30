// What goes from phone to phone: messages, groups, calls, and what people put on Stoop. Everything that comes in is checked, cut to size and never comes faster than you can read.
import { ROUGH } from './online.js';

const KEY = 'district.stoop', FRIENDS = 'district.friends', any = () => Math.random().toString(36).slice(2, 10), ID = /^[a-z0-9]{4,16}$/, B64 = /^[A-Za-z0-9+/=]+$/, PIC = 42000, PART = 3600, num = Number.isInteger;
export const LONG = 120;
/** plain words only, not too long; the rough ones get stars */
export const clean = (s, n = LONG) => String(s ?? '').replace(/[^\p{L}\p{N}\p{P}\p{Zs}$+=<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n).split(' ').map(w => ROUGH.test(w.replace(/[^A-Za-z0-9]/g, '')) ? '*'.repeat(Math.min(w.length, 5)) : w).join(' ');
/** what the shops and the neighbours put up, so there is always something to read */
const LOCAL = [['Nora’s Diner', 'Cherry pie is out of the oven. When it is gone it is gone.', 'diner'], ['Mercer Motors', 'Traded in this morning. Runs, stops, and the radio works.', 'motors'], ['Hollis Boxing', 'Bag work at six. Bring your own wraps, and no excuses.', 'gym'], ['Second Shift', 'New flannels on the rack. Floor is dirty again, I pay for that too.', 'wear'], ['The Wendell', 'Elevator works. Yes, really. Four homes free on the fifth.', 'wendell'], ['Basin Gas', 'Whoever keeps walking off past the end of the River Walk: it is a boat. On land. We know.', 'gas'], ['Foundry Body & Paint', 'No, we did not buy the crane behind the closed road. No idea who feeds that yard.', 'shop'], ['Lakeshore Grocery', 'Light in the old print shop behind our alley again. The board in the fence is loose, somebody fix it.', 'store']];
export class Chat {
  constructor(game) {
    this.game = game; this.posts = []; this.parts = new Map(); this.groups = new Map(); this.rate = new Map(); this.call = null; this.friends = new Set(); try { this.friends = new Set((JSON.parse(localStorage.getItem(FRIENDS) ?? '[]') ?? []).filter(s => typeof s === 'string').slice(0, 60)); const L = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(L)) this.posts = L.filter(p => p && ID.test(p.id) && typeof p.name === 'string' && typeof p.text === 'string').map(p => ({ ...p, likes: Array.isArray(p.likes) ? p.likes : [], coms: Array.isArray(p.coms) ? p.coms : [], pic: typeof p.pic === 'string' && B64.test(p.pic) ? p.pic : null, pid: null })); } catch { /* nothing kept */ }
    LOCAL.forEach(([name, text, shop], i) => { if (!this.posts.some(p => p.shop === shop)) this.posts.push({ id: 'local' + i, name, text, shop, at: Date.now() - (i * 5 + 2) * 3600e3, likes: [], coms: [], n: 3 + i * 5 % 9 }); }); this.sort();
  }
  get o() { return this.game.online; }
  get ph() { return this.game.phone; }
  send(id, ...m) { this.o.send(['p', ...m], id); }
  find(name) { return [...this.o.players.values()].find(p => p.name === name && !p.hid); }
  /** no more than n of a kind in t seconds */
  slow(p, k, n, t) { const now = performance.now(), i = p.id + k, L = (this.rate.get(i) ?? []).filter(x => now - x < t * 1000); if (L.length >= n) return true; L.push(now); this.rate.set(i, L); return false; }
  // ---------- friends
  star(name) { this.friends.has(name) ? this.friends.delete(name) : this.friends.add(name); try { localStorage.setItem(FRIENDS, JSON.stringify([...this.friends].slice(-60))); } catch { /* same */ } }
  /** somebody new in the city: what you put up lately, for them to see */
  hello(id) { const p = this.o.players.get(id); if (p && this.friends.has(p.name)) this.game.hud.note(`Your friend ${p.name} is in the city`); for (const q of this.posts.filter(q => q.mine && Date.now() - q.at < 864e5).slice(0, 2).reverse()) this.put(q, id); }
  gone(id) { if (this.call?.id === id) this.end('They left'); for (const k of [...this.parts.keys()]) if (k.startsWith(id + ':')) this.parts.delete(k); for (const g of this.groups.values()) g.ids = g.ids.filter(i => i !== id); }
  // ---------- messages
  /** to one player. Says whether it went */
  text(name, s, at) { const p = this.find(name); s = clean(s); if (!p || !s) return false; this.send(p.id, 'dm', s, at); this.ph.mine({ from: name, net: 1, text: s }); return true; }
  group(ids) { const P = ids.map(i => this.o.players.get(i)).filter(Boolean); if (P.length < 2) return null; const g = { gid: any(), name: [this.o.name, ...P.map(p => p.name)].join(', ').slice(0, 40), ids: P.map(p => p.id) }; this.groups.set(g.gid, g); return g; }
  toAll(gid, s, at) { const g = this.groups.get(gid); s = clean(s); if (!g || !s) return false; const ids = [this.o.line.me, ...g.ids]; for (const id of g.ids) this.send(id, 'gm', gid, g.name, ids, s, at); this.ph.mine({ from: g.name, gid, net: 1, text: s }); return g.ids.length > 0; }
  /** the button that puts it on your map */
  place(at) { if (!Array.isArray(at) || at.length !== 2 || !at.every(n => num(n) && Math.abs(n) < 2000)) return {}; return { open: () => true, acts: [['Show me', () => { this.ph.mark(at[0], at[1]); return null; }]] }; }
  // ---------- what comes in
  got(p, m) {
    const [, k, a, b, c, d, e] = m;
    if (k === 'dm') { const s = clean(a); if (s && !this.slow(p, 'm', 5, 6)) this.ph.message(p.name, s, { net: 1, ...this.place(b) }); }
    else if (k === 'gm') { if (typeof a !== 'string' || !ID.test(a) || !Array.isArray(c) || c.length > 12 || !c.every(num) || !c.includes(p.id) || !c.includes(this.o.line.me)) return; const s = clean(d); if (!s || this.slow(p, 'm', 5, 6)) return; let g = this.groups.get(a); if (!g) { if (this.groups.size > 12) return; this.groups.set(a, g = { gid: a, name: clean(b, 40) || 'Group', ids: c.filter(i => i !== this.o.line.me) }); } else if (!g.ids.includes(p.id)) return; this.ph.message(g.name, s, { net: 1, gid: a, who: p.name, ...this.place(e) }); }
    else if (k === 'ring') { if (this.slow(p, 'c', 3, 30)) return; if (this.call) return void this.send(p.id, 'end', 'busy'); this.call = { id: p.id, name: p.name, state: 'in', t: 0, r: 0 }; this.ph.app = this.ph.held ? 'line' : this.ph.app; this.game.hud.note(`${p.name} is calling. The phone is on your belt`); }
    else if (k === 'take') { if (this.call?.id === p.id && this.call.state === 'out') this.talking(); }
    else if (k === 'end') { if (this.call?.id === p.id) this.end(a === 'busy' ? 'On another call' : this.call.state === 'out' ? 'No answer' : 'Call ended', true); }
    else if (k === 'post') { const s = clean(b); if (!ID.test(a) || !num(c) || c < 0 || c > 14 || (!s && !c) || this.posts.some(q => q.id === a) || this.slow(p, 'p', 4, 40)) return; const q = { id: a, name: p.name, pid: p.id, text: s, at: Date.now(), likes: [], coms: [], pic: null }; if (c) this.parts.set(p.id + ':' + a, { q, n: c, L: [] }); else this.take(q); }
    else if (k === 'pic') { const w = this.parts.get(p.id + ':' + a); if (!w || !num(b) || b < 0 || b >= w.n || typeof c !== 'string' || c.length > PART + 4 || !B64.test(c)) return; w.L[b] = c; if (Object.keys(w.L).length < w.n) return; this.parts.delete(p.id + ':' + a); const s = w.L.join(''); if (s.length > PIC || !s.startsWith('/9j/')) return; w.q.pic = s; this.take(w.q); }
    else if (k === 'like' || k === 'com') { const q = this.posts.find(q => q.id === a); if (!q || this.slow(p, k, 6, 10)) return; if (k === 'like') { q.likes = q.likes.filter(n => n !== p.name); if (b) { q.likes.push(p.name); if (q.mine) this.game.hud.note(`${p.name} likes what you put on Stoop`); } } else { const s = clean(b, 80); if (!s) return; q.coms.push([p.name, s]); q.coms = q.coms.slice(-12); if (q.mine) this.game.hud.note(`${p.name}: ${s}`); } this.save(); }
  }
  // ---------- Stoop
  sort() { this.posts.sort((a, b) => b.at - a.at); const own = this.posts.filter(p => !p.shop).slice(0, 14); this.posts = this.posts.filter(p => p.shop || own.includes(p)); }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.posts.map(({ pid, img, open, ...p }) => p))); } catch { /* full: it is still there until you leave */ } if (this.ph) this.ph.screen.dirty = true; }
  take(q) { this.posts.push(q); this.sort(); this.new = (this.new ?? 0) + 1; this.game.hud.note(`${q.name} put something on Stoop`); this.save(); }
  put(q, to) { const n = q.pic ? Math.ceil(q.pic.length / PART) : 0; this.send(to, 'post', q.id, q.text, n); for (let i = 0; i < n; i++) this.send(to, 'pic', q.id, i, q.pic.slice(i * PART, (i + 1) * PART)); }
  /** yours, for everybody */
  post(text, pic) { const s = clean(text); if (!s && !pic || pic?.length > PIC) return false; const q = { id: any(), name: this.o.name, mine: 1, text: s, at: Date.now(), likes: [], coms: [], pic: pic ?? null }; this.posts.push(q); this.sort(); this.save(); if (this.o.on && this.o.players.size) this.put(q); return true; }
  like(q) { q.liked = !q.liked; if (!q.shop && this.o.on && this.o.players.size) this.send(undefined, 'like', q.id, q.liked ? 1 : 0); this.save(); }
  comment(q, s) { s = clean(s, 80); if (!s) return; q.coms.push([this.o.name, s]); q.coms = q.coms.slice(-12); if (!q.shop && this.o.on && this.o.players.size) this.send(undefined, 'com', q.id, s); this.save(); }
  drop(q) { this.posts = this.posts.filter(p => p !== q); this.save(); }
  // ---------- calls
  dial(name) { const p = this.find(name); if (!p || this.call) return false; this.call = { id: p.id, name: p.name, state: 'out', t: 0, r: 1.2 }; this.send(p.id, 'ring'); this.log(name, 'out'); this.ph.app = 'line'; this.game.sound.play('dial-tone', this.ph.root.position, .4, 1, .6); return true; }
  answer() { const c = this.call; if (c?.state !== 'in') return; this.send(c.id, 'take'); this.log(c.name, 'in'); this.talking(); }
  talking() { const c = this.call; c.state = 'on'; c.t = 0; this.game.sound.play('phone-in', this.ph.root.position, .4, .8, .8); if (!this.o.voice.on) this.o.voice.toggle().then(s => { c.mic = s; if (this.call === c) c.own = true; else if (this.o.voice.on) this.o.voice.toggle(); this.ph.screen.dirty = true; }); else c.mic = ''; this.ph.screen.dirty = true; }
  log(name, how) { this.ph.logged([name, Date.now(), how]); }
  /** why: what the screen says for a moment. theirs: they did it */
  end(why, theirs) { const c = this.call; if (!c) return; if (!theirs) this.send(c.id, 'end'); if (c.state === 'in') { this.log(c.name, 'missed'); if (theirs || why) this.game.hud.note(`You missed a call from ${c.name}`); } if (c.own && this.o.voice.on) this.o.voice.toggle(); /* it was only on for the call */ this.call = null; this.ph.bye = { name: c.name, why: why ?? 'Call ended', t: 1.6 }; this.game.sound.play('phone-out', this.ph.root.position, .4, .8, .6); this.ph.screen.dirty = true; }
  update(dt) {
    const c = this.call, g = this.game; if (!c) return; const s = Math.floor(c.t); c.t += dt; if (Math.floor(c.t) !== s) this.ph.screen.dirty = true; if (c.state === 'on') return; if ((c.r -= dt) < 0) { c.r = 2.6; if (c.state === 'in') { g.sound.play('phone-ring', this.ph.root.position, .8, 1, 1.4); for (const h of Object.values(g.hands)) h.input.buzz(.3, 240); } else g.sound.play('dial-tone', this.ph.root.position, .35, 1, .6); } if (c.t > 26) this.end(c.state === 'in' ? 'missed' : 'No answer');
  }
  /** is this one on the line with you: then you hear them wherever they are */
  hears(id) { return this.call?.state === 'on' && this.call.id === id; }
}
