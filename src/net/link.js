// The line between the headsets: finding a room, and carrying small messages from one player to the others. It knows nothing about the game.
// In a room everybody is equal: whoever opened it can leave, and the rest play on.
import { fresh } from '../core/fresh.js';

const APP = 'c6308e8a-2f29-469f-a2f2-711522db3c84', VERSION = 'district-2', PUBLIC = 'lake-city-', CITY = 0, PRIVATE = 'district-', EV = 7;
export const MOST = 8;
/** three meeting points. The city that is open to everybody is on the first, wherever you live, so friends always end up in the same one; a private room is on the one nearest to whoever made it, and the first figure of its code says which */
const REGIONS = ['us', 'eu', 'asia'];
function region() { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* then by the clock */ } if (/^(America|US|Canada)\/|^Pacific\/Honolulu/.test(z)) return 0; if (/^(Asia|Australia|Pacific|Indian)\//.test(z) && !/Dubai|Riyadh|Beirut|Jerusalem|Istanbul|Baghdad|Kuwait|Qatar|Amman/.test(z)) return 2; if (z) return 1; const h = -new Date().getTimezoneOffset() / 60; return h < -2 ? 0 : h > 5 ? 2 : 1; }
let script; const library = () => script ??= new Promise((ok, no) => { if (window.Photon) return ok(); const s = document.createElement('script'); s.src = fresh('./vendor/photon/photon.js'); s.onload = ok; s.onerror = () => { script = null; no(new Error('library')); }; document.head.appendChild(s); });

/** what both kinds of line have in common: who listens */
class Line {
  constructor(on) { this.on = on; this.me = 0; this.code = ''; this.state = 'off'; this.want = null; }
  set(state, why = '') { this.state = state; this.on.state(state, why); }
}
export class Photon_ extends Line {
  /** kind: 'public', 'new' (a room of your own) or 'code' */
  async join(kind, code = '') {
    this.leave(true); const turn = this.turn = (this.turn ?? 0) + 1; this.want = { kind, code }; this.set('joining'); try { await library(); } catch { if (turn === this.turn) this.set('off', 'No internet connection'); return; } if (turn !== this.turn) return;
    const L = window.Photon.LoadBalancing.LoadBalancingClient, S = L.State, r = kind === 'code' ? +code[0] - 1 : kind === 'public' ? CITY : region(); if (!REGIONS[r]) return this.set('off', 'There is no room with that code');
    const c = this.c = new L(window.Photon.ConnectionProtocol.Wss, APP, VERSION), mine = () => this.c === c; c.autoJoinLobby = false; c.region = REGIONS[r]; let asked = false, nr = 1; const open = () => { this.code = `${r + 1}${1000 + Math.random() * 9000 | 0}`; c.createRoom(PRIVATE + this.code, { maxPlayers: MOST, isVisible: false }); };
    const enter = () => { if (kind === 'public') /* the first city that has room, by its number: two who come at the same moment still meet */ c.joinRoom(PUBLIC + nr, { createIfNotExists: true }, { maxPlayers: MOST, isVisible: true, isOpen: true }); else if (kind === 'new') open(); else { this.code = code; c.joinRoom(PRIVATE + code); } };
    c.onStateChange = s => { if (!mine()) return; if (!asked && (s === S.ConnectedToMaster || s === S.JoinedLobby)) { asked = true; enter(); } else if (s === S.Disconnected && this.state !== 'off') this.lost('The connection was lost'); };
    c.onJoinRoom = () => { if (!mine()) return; clearTimeout(this.slow); this.tries = 0; this.me = c.myActor().actorNr; if (kind === 'public') this.code = ''; this.set('on'); for (const a of c.myRoomActorsArray()) if (a.actorNr !== this.me) this.on.came(a.actorNr); };
    c.onActorJoin = a => { if (mine() && a.actorNr !== this.me) this.on.came(a.actorNr); }; c.onActorLeave = a => { if (mine() && a.actorNr !== this.me) this.on.left(a.actorNr); };
    c.onEvent = (code_, data, from) => { if (!mine() || code_ !== EV || from === this.me) return; let m; try { m = JSON.parse(data); } catch { return; } if (Array.isArray(m)) this.on.got(from, m); };
    c.onError = (n, msg) => { if (mine()) { console.info('online:', n, msg); this.lost('Could not reach the city'); } };
    c.onOperationResponse = (err, msg, op) => { if (!mine() || !err) return; if (err === 32766 && kind === 'new') return open(); if (err === 32758 && kind === 'code') return this.end('There is no room with that code'); if (kind === 'public' && (err === 32765 || err === 32764 || err === 32758) && nr < 20) { nr++; return enter(); } if (err === 32765) return this.end('That room is full'); console.info('online:', err, msg, op); if (err === 32757) return this.end('The city is full right now. Try again later'); this.end('That did not work. Try again'); };
    clearTimeout(this.slow); this.slow = setTimeout(() => { if (mine() && this.state !== 'on') this.lost('Nobody answered'); }, 14000); c.connectToRegionMaster(c.region);
  }
  /** gone without having asked for it: try to get back a few times */
  lost(why) { const w = this.want, was = this.state === 'on' || this.tries > 0; if (!w) return; this.cut(); this.tries = (this.tries ?? 0) + 1; if (was && this.tries < 5) { this.set('joining', 'Reconnecting'); const kind = w.kind === 'public' ? 'public' : 'code', code = this.code || w.code; clearTimeout(this.again); this.again = setTimeout(() => { if (this.want === w) this.join(kind, code); }, 1200 * this.tries); } else this.end(why); }
  end(why) { this.want = null; this.tries = 0; this.cut(); this.set('off', why); }
  cut() { clearTimeout(this.slow); const c = this.c; this.c = null; if (c) { try { c.disconnect(); } catch { /* it was gone already */ } } }
  leave(quiet) { clearTimeout(this.again); const was = this.state; this.want = null; this.cut(); this.turn = (this.turn ?? 0) + 1; if (!quiet && was !== 'off') { this.tries = 0; this.set('off'); } }
  send(m, to) { const c = this.c; if (this.state !== 'on' || !c?.isJoinedToRoom()) return; c.raiseEvent(EV, JSON.stringify(m), to ? { targetActors: [to] } : undefined); }
}
/** the same thing between two tabs of one browser, without any internet: ?net=local. For tests */
export class Local extends Line {
  join(kind, code) { this.leave(true); this.want = { kind, code }; this.me = 1 + Math.random() * 1e6 | 0; this.code = kind === 'public' ? '' : code || '11234'; const b = this.b = new BroadcastChannel('district-' + (this.code || 'public')); this.known = new Set(); b.onmessage = e => { const { f, t, k, m } = e.data; if (f === this.me || t && t !== this.me) return; if (k === 'bye') { if (this.known.delete(f)) this.on.left(f); return; } if (!this.known.has(f)) { this.known.add(f); this.on.came(f); } if (k === 'hey') this.post('yes', null, f); if (k === 'say') this.on.got(f, JSON.parse(m)); }; this.set('on'); this.post('hey'); }
  post(k, m, t) { this.b?.postMessage({ f: this.me, t, k, m }); }
  send(m, to) { this.post('say', JSON.stringify(m), to); }
  leave(quiet) { if (!this.b) return; this.post('bye'); this.b.close(); this.b = null; if (!quiet) this.set('off'); }
}
export const line = on => new URLSearchParams(location.search).get('net') === 'local' ? new Local(on) : new Photon_(on);
