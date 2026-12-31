// Puts the pieces together and runs the frame.
import { Rank } from './core/rank.js';
import { Contacts } from './people/contacts.js';
import { Heist } from './shop/heist.js';
import * as THREE from 'three';
import './city/nightfall.js';
import { Assets } from './core/assets.js';
import { Physics } from './core/physics.js';
import { stepTime } from './core/time.js';
import { settings, onSetting } from './core/settings.js';
import { Sound } from './audio/sound.js';
import { Fx } from './fx/fx.js';
import { Finds } from './shop/finds.js';
import { Raid } from './shop/raid.js';
import { Secure } from './shop/secure.js';
import { Fence } from './shop/fence.js';
import { Deals } from './shop/deals.js';
import { Sky } from './city/sky.js';
import { studioEnv } from './range/studio.js';
import { Range, HALL } from './range/range.js';
import { loadHandData, loadSkinned } from './xr/hand-model.js';
import { Avatar } from './xr/avatar.js';
import { Hand } from './xr/hands.js';
import { Body } from './xr/body.js';
import { setFree } from './xr/frames.js';
import { Weapon } from './weapons/weapon.js';
import { Magazine, Shell, Loader } from './weapons/ammo.js';
import { Attachment, Lights, scopeView } from './weapons/attachment.js';
import { ORDER, ATTACHMENTS } from './weapons/defs.js';
import { Melee, MELEE } from './weapons/melee.js';
import { People } from './people/people.js';
import { Garage } from './vehicle/garage.js';
import { Fleet } from './vehicle/fleet.js';
import { Dealer } from './shop/dealer.js';
import { Barber } from './shop/barber.js';
import { Perch } from './xr/perch.js';
import { BusLine } from './vehicle/bus.js';
import { Atms } from './shop/atm.js';
import { Health } from './xr/health.js';
import { Fire } from './fx/fire.js';
import { Blast } from './fx/blast.js';
import { Supply } from './weapons/throwables.js';
import { Panel } from './ui/panel.js';
import { Law } from './law/law.js';
import { Curbside, parkedShapes } from './vehicle/curbside.js';
import { Strewn } from './city/strewn.js';
import { Strollers } from './people/strollers.js';
import { Traffic } from './vehicle/traffic.js';
import { Online } from './net/online.js';
import { Hud } from './ui/hud.js';
import { Wallet, Stamina } from './core/player.js';
import { Cash } from './people/cash.js';
import { Gym } from './shop/gym.js';
import { Shops } from './shop/shops.js';
import { Workshop } from './shop/workshop.js';
import { Suds } from './shop/suds.js';
import { Crates } from './shop/crates.js';
import { Hoop } from './range/hoop.js';
import { Phone } from './ui/phone.js';
import { Chat } from './net/chat.js';
import { Typing } from './ui/typing.js';
import { Lens } from './ui/lens.js';
import { Events } from './city/events.js';
import { Haul } from './shop/haul.js';
import { Carry } from './people/carry.js';
import { Day } from './people/day.js';
import { Outfit } from './core/outfit.js';
import { Work } from './core/work.js';
import { Talk } from './ui/talk.js';
import { Fit } from './ui/fit.js';
import { Armory } from './shop/armory.js';
import { WALL, SHELF, SHELF_Y } from './shop/prices.js';
import { begin, arrived } from './core/fresh.js';
import { smooth, ease } from './core/spring.js';
import { Cull } from './core/cull.js';
import { Pace, settle, single, deliver } from './core/pace.js';
import { stillReady, dim, prepare } from './weapons/still.js';

const V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), $ = id => document.getElementById(id);
const HUNG = Object.keys(MELEE).filter(k => !MELEE[k].loose);
const game = window.game = { items: new Set(), time: 0, realDt: 0, shots: 0, zoom: 5, lastWeapon: null, hands: {}, spots: {}, ready: false };

async function start() {
  const renderer = game.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = settings.shadows; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(.6);
  const scene = game.scene = new THREE.Scene(); scene.background = new THREE.Color('#8b8f94'); const cam = game.camera = new THREE.PerspectiveCamera(70, 1, .05, 320), rig = game.rig = new THREE.Group(); rig.add(cam); scene.add(rig); cam.position.set(0, 1.65, 0);
  const names = [...ORDER, ...Object.keys(MELEE), 'shell', 'loader', ...Object.keys(ATTACHMENTS), 'grenade', 'smoke', 'pin', 'molotov', 'lighter', 'coupe', 'pickup', 'moto', 'wheel', 'pull', 'bar']; let done = 0; const show = () => { const p = Math.min(99, Math.round(done / (names.length + 24) * 40 + arrived.of() * 59)); $('bar').style.width = p + '%'; $('enter').textContent = `Loading ${p}%`; }, step = () => { done++; show(); }; arrived.tell = show; begin();
  game.assets = new Assets('assets/'); game.sound = new Sound('assets/'); const [parked, , hand, physics, , me, looks] = await Promise.all([parkedShapes(), game.assets.load(names, step), loadHandData('assets/').then(d => (step(), d)), Physics.create().then(p => (step(), p)), game.sound.load().then(step), loadSkinned('assets/', 'body'), People.load('assets/', step)]); game.physics = physics; game.parked = parked;
  await stillReady; scene.environment = studioEnv(renderer); const sun = game.sun = new THREE.DirectionalLight('#fff6ea', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: .5, far: 16 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 3; scene.add(sun, sun.target);
  game.fx = new Fx(scene, game.sound); const Place = new URLSearchParams(location.search).get('room') === 'hall' ? (await import('./range/hall.js')).Hall : Range; game.range = new Place(scene, physics, game.sound, game.fx); const [ox, oy, oz] = game.home = game.range.start ?? game.range.home; game.wall = game.range.home; game.armory = new Armory(game); rig.position.set(ox, oy, oz); rig.updateMatrixWorld(true); setFree(game.assets.grips, game.assets.make('pistol').at.grip); game.body = new Body(game); for (const s of ['left', 'right']) game.hands[s] = new Hand(game, s, hand); game.avatar = new Avatar(game, me); game.perch = new Perch(game); game.people = new People(game, looks); game.garage = new Garage(game, game.range.lot); Object.defineProperty(game, 'car', { get: () => game.garage.mine }); game.garage.staff(); game.health = new Health(game); game.lights = new Lights(game); game.wallet = new Wallet(); game.stamina = new Stamina(); game.cash = new Cash(game); game.talk = new Talk(game); game.work = new Work(game); game.shops = new Shops(game); game.outfit = new Outfit(game); { const st = game.range.lot.street; game.workshop = new Workshop(game, st); game.crates = new Crates(game, st); game.finds = new Finds(game); game.raid = new Raid(game); game.secure = new Secure(game); if (game.shops.list.pawn) game.fence = new Fence(game, st); game.deals = new Deals(game, game.range.lot.street); game.hoop = new Hoop(game, st.basin.hoop); if (st.hoop2) game.hoop2 = new Hoop(game, st.hoop2); if (st.suds) game.suds = new Suds(game, st.suds, st.mats); if (st.busStops) game.bus = new BusLine(game, st.busStops, st.busParts); } if (game.range.lot.street.hollis) { const st = game.range.lot.street; game.gym = new Gym(game, st.hollis, st.mats); } game.law = new Law(game); game.traffic = new Traffic(game); if (!game.range.hall) { game.curb = new Curbside(game, parked); game.strewn = new Strewn(game); game.strollers = new Strollers(game); } game.wallet.frozen = () => game.law.stars > 0; game.wallet.got = n => { if (game.law.lootT > 0 || game.law.heat) game.law.loot += n; }; game.hud = new Hud(game); game.fit = new Fit(game); game.chat = new Chat(game); game.online = new Online(game); if (game.range.lot.street.south) { game.fleet = new Fleet(game); game.dealer = new Dealer(game, game.range.lot.street); game.barber = new Barber(game, game.range.lot.street); game.atms = new Atms(game, game.range.lot.street); } game.carry = new Carry(game); game.phone = new Phone(game); game.typing = new Typing(game); game.lens = new Lens(game, game.phone); if (!game.range.hall) { game.contacts = new Contacts(game); game.rank = new Rank(game); game.heist = new Heist(game); } if (!game.wallet.cash && !game.wallet.bank) game.phone.first(); game.events = new Events(game); game.haul = new Haul(game); game.day = new Day(game); game.panel = new Panel(game); game.panel.place(V.set(1.12 + ox, 1.4 + oy, -.55 + oz).clone(), W.set(ox, 1.55 + oy, oz).clone());
  physics.onImpact = (L, v) => { if (L.item?.knock?.(v)) return; if (game.time - (L.quiet ?? -1) < .12) return; L.quiet = game.time; const at = L.body.translation(); game.sound.play(L.kind === 'can' ? 'hit-can' : L.kind === 'wood' ? 'hit-wood' : 'drop', at, Math.min(.6, v * .12), L.item?.kind === 'mag' ? 1.25 : 1, 1.2); };
  Object.assign(game, tools); game.fire = new Fire(game); game.blast = new Blast(game); for (const id of [...ORDER, ...HUNG]) game.stock(id); game.supply = new Supply(game, game.range.supply); game.range.stations.forEach((s, i) => game.atStation(s, i)); for (const k in SHELF) game.restock(k); onSetting((k, v) => { if (k === 'shadows') { renderer.shadowMap.enabled = v; sun.castShadow = v; scene.traverse(o => { if (o.isMesh) for (const m of [o.material].flat()) m.needsUpdate = true; }); } }); sun.castShadow = settings.shadows;
  if (!game.range.hall) game.sky = new Sky(game); addEventListener('resize', size); size(); await Promise.race([renderer.compileAsync(scene, cam), new Promise(r => setTimeout(r, 6000))]); deliver(renderer, scene); prepare(game.items); single(scene); if (!game.range.hall) game.cull = new Cull(game); game.pace = new Pace(game); renderer.setAnimationLoop(frame); game.ready = true; document.body.classList.add('ready'); entry(renderer);
}
function size() { const c = game.camera, r = game.renderer; if (r.xr.isPresenting) return; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(innerWidth, innerHeight, false); c.aspect = innerWidth / innerHeight; c.fov = c.aspect < 1 ? 85 : 62; c.updateProjectionMatrix(); }
/** One press tries every way to ask for VR, the fullest first: some headsets turn down a request for one part of it */
const WAYS = [{ optionalFeatures: ['local-floor', 'bounded-floor', 'layers'] }, { optionalFeatures: ['local-floor', 'bounded-floor'] }, { requiredFeatures: ['local-floor'] }, {}], said = [];
async function ask() {
  let last; said.length = 0; for (const [i, w] of WAYS.entries()) { try { const s = await navigator.xr.requestSession('immersive-vr', w); said.push(`${i + 1} yes`); return s; } catch (e) { last ??= e; said.push(`${i + 1} ${e.name}`); if (e.name === 'SecurityError' || e.name === 'InvalidStateError') break; } } throw last;
}
/** everything worth knowing when VR will not start, in one short block a player can photograph */
async function report(e, s) {
  const x = navigator.xr, sup = m => x.isSessionSupported(m).then(String, q => q.name), perm = await navigator.permissions?.query({ name: 'xr-spatial-tracking' }).then(q => q.state, () => 'unknown'), ua = navigator.userAgent;
  return [`version ${globalThis.BUILD}`, `asked: ${said.join(', ')}`, `vr ${await sup('immersive-vr')}, ar ${await sup('immersive-ar')}, inline ${await sup('inline')}`, `permission ${perm}`, `in a frame ${top !== self}, secure ${isSecureContext}, active ${navigator.userActivation?.isActive}`, `layers ${typeof XRWebGLBinding !== 'undefined'}, compatible ${!!game.renderer.getContext().getContextAttributes().xrCompatible}`, ua.replace(/Mozilla\/5\.0 |AppleWebKit\/\S+ |\(KHTML, like Gecko\) /g, '')].join('\n');
}
/** Gives the picture to the headset. The engine prefers the headset's own layers; where those are missing or refused, the plain way always works */
async function present(renderer, s) {
  game.pace.before(); game.pace.said = n => { const b = $('build'); b.textContent = b.textContent.replace(/ · \d+ pictures a second$/, '') + ` · ${n} pictures a second`; }; const plain = () => { if (globalThis.XRWebGLBinding) delete XRWebGLBinding.prototype.createProjectionLayer; }; if (s.enabledFeatures && !s.enabledFeatures.includes('layers')) plain();
  const steps = [() => 0, plain, () => renderer.xr.setReferenceSpaceType('local')]; let bad; for (const [i, step] of steps.entries()) { step(); try { await renderer.xr.setSession(s); bad = null; if (i === 2) { const r = renderer.xr.getReferenceSpace(); renderer.xr.setReferenceSpace(r.getOffsetReferenceSpace(new XRRigidTransform({ y: -1.6 }))); } break; } catch (e) { bad ??= e; console.warn('picture, way ' + (i + 1) + ':', e.message); } } if (bad) throw bad;      // layers, the plain way, and without a floor height
  game.pace.start(s); game.fit.enter();
}
async function entry(renderer) {
  const b = $('enter'), can = async () => { let why = ''; const ok = !!await navigator.xr?.isSessionSupported?.('immersive-vr').catch(e => { why = e.name; return false; }); vrSays(!navigator.xr ? 'none' : ok ? 'yes' : 'no', why); return ok; };
  b.disabled = false; b.textContent = 'Enter VR'; await can(); navigator.xr?.addEventListener?.('devicechange', can);      // the button is always there: a headset can be plugged in or wake up late
  $('error').hidden = true; b.onclick = async () => { game.sound.wake(); $('error').hidden = true; if (!navigator.xr) { vrSays('none'); $('note').scrollIntoView({ block: 'nearest' }); return; } b.disabled = true; let s = null; try { s = await ask(); await present(renderer, s); document.body.classList.add('vr'); game.sound.wake(); s.addEventListener('end', () => { document.body.classList.remove('vr'); b.disabled = false; size(); }); } catch (e) { console.error(e); s?.end().catch(() => {}); b.disabled = false; $('error').textContent = `VR could not start. ${s ? 'The headset agreed, then: ' : ''}${e.name}: ${e.message}`; $('report').textContent = await report(e, s); $('report').hidden = false; $('error').hidden = false; } };
}

// ---------- what the rest of the game can ask for
const tools = {
  shade: () => settings.shadows,
  newMag(id) { return new Magazine(game, id); }, newShell() { return new Shell(game); }, newLoader() { return new Loader(game); },
  /** a fresh weapon on its place on the wall */
  stock(id) { const w = MELEE[id] ? new Melee(game, id) : new Weapon(game, id); game.armory.shelf(w); this.toWall(w); return w; },
  melee: id => new Melee(game, id),
  /** the spare weapons on the stations go back to their own bench */
  atStation(s, i) { const w = new Weapon(game, s.id), key = 'station' + i; game.spots[key] = { wall: true, at: game.scene, pose: new THREE.Matrix4(), station: true }; w.home = key; this.lay(w, game.spots[key], s); },
  toWall(w) { if (game.armory.on && !w.of) return false; if (w.home) { const h = game.spots[w.home]; if (h.item && h.item !== w) return false; w.park(h); return true; }  const [y, z] = WALL[w.id], s = game.spots[w.id] ??= { wall: true, at: game.scene, pose: new THREE.Matrix4().makeTranslation(game.range.wallX + .052, y + game.wall[1], z + game.wall[2]) }; if (s.item && s.item !== w) return false; w.park(s); return true; },
  /** back on the wall or the shelf, if the hand is near its place; ask = only say if it would */
  shelve(it, palm, ask) { if (game.armory.on && !it.of) return false; const arm = it.kind === 'weapon' || it.kind === 'melee', k = it.home ?? (arm ? it.id : it.kind), s = game.spots[k]; if (!s || s.item) return false; V.setFromMatrixPosition(s.pose); if (it.at.grip) V.copy(it.at.grip).applyMatrix4(s.pose); if (V.distanceTo(palm) > .24) return false; if (!ask) it.park(s); return true; },
  restock(kind) { const s = game.spots[kind] ??= { wall: true, at: game.scene, pose: new THREE.Matrix4().compose(V.set(game.range.wallX + .2, SHELF_Y[kind] + game.wall[1], SHELF[kind] + game.wall[2]), Q.identity(), S.set(1, 1, 1)) }; if (s.item || [...game.items].filter(i => i.kind === kind && (!game.armory.on || i.of)).length > 3) return; game.armory.shelf(new Attachment(game, kind)).park(s); },
  /** put a weapon in front of the player */
  bring(id) { let w = [...game.items].find(i => (i.kind === 'weapon' || i.kind === 'melee') && i.id === id && !i.home && !i.vault); if (!w) w = this.stock(id); if (w.held || w.inn) return; const s = game.spots.bench ??= { wall: true, at: game.scene, pose: new THREE.Matrix4() }; if (s.item && s.item !== w) { const o = s.item; o.unpark(); this.toWall(o) || o.drop(); } w.unpark(); this.lay(w, s, game.range.bench); w.reload?.(); game.sound.play('drop-rifle', game.range.bench, .5); },
  /** flat on its side, in the middle of b */
  lay(w, s, b) { s.pose.compose(V.set(b.x, b.y, b.z), Q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), S.set(1, 1, 1)); const box = new THREE.Box3(), c = new THREE.Vector3(); w.park(s); w.root.updateMatrixWorld(true); box.setFromObject(w.root).getCenter(c); s.pose.elements[12] += b.x - c.x; s.pose.elements[13] += b.y - box.min.y; s.pose.elements[14] += b.z - c.z; w.park(s); },
  reset() { game.fire.clear(); game.blast.wipe(); game.supply.reset(); game.range.reset(); game.curb?.reset(); game.garage.reset(); },
  /** to the driver's door, with the car parked where it belongs */
  /** the corner of the street, by the lot */
  toStreet() { const c = game.car; if (c.seated || game.garage.deck) return; c.seat.stand(new THREE.Vector3(6, 0, 94), new THREE.Vector3(6, 0, 110)); game.panel.toggle(); },
  /** back to where you started, in front of the wall */
  toShop() { if (game.car.seated || game.garage.deck) return; const [x, y, z] = game.home; game.car.seat.stand(new THREE.Vector3(x + .5, 0, z + .3), new THREE.Vector3(x - 1, 0, z - .8)); game.panel.toggle(); },
  toCar(k = 'home') { if (k === 'street') return this.toStreet(); if (k === 'shop') return this.toShop(); const c = game.garage[k]; if (game.car.seated || game.garage.deck || c.driven) return; c.home(); const x = c.half[0]; c.seat.stand(c.root.localToWorld(new THREE.Vector3(-x - .95, 0, .35)), c.root.localToWorld(new THREE.Vector3(-x + .35, 0, .25))); game.panel.toggle(); }, resetPeople() { game.people.reset(); }, rack() { for (const w of [...game.items]) if ((w.kind === 'weapon' || w.kind === 'melee') && !w.held && !w.parked) { if (!game.toWall(w) && !(w.yours && (game.armory.fetch(w) || true))) w.remove(); } else if (!w.held && !w.parked && !w.yours) w.remove(); for (const k in SHELF) game.restock(k); game.supply.reset(); },
  measure(v) { if (v === 'reset') game.fit.reset(); else { if (game.panel.open) game.panel.toggle(); game.fit.start(); } },
  /** a new life: no money, no things, the first clothes. Asks twice */
  startOver() { const n = performance.now(); if (!(n - (this.sure ?? -1e9) < 5000)) { this.sure = n; game.hud.note('Tap again to lose your money, your things and your rank'); return; } this.sure = -1e9; game.wallet.reset(); game.shops.bag.reset(); game.heist?.reset(); game.locker?.reset(); game.nest?.reset(); game.armory.reset(); game.fleet?.reset(); game.finds.reset(); game.raid.reset(); game.secure.g && game.secure.reset(); game.outfit.reset(); game.haul.reset(); game.work.reset(); game.rank?.reset(); game.phone.reset(); game.law?.clear(); for (const s of Object.values(game.shops.list)) { s.owed = 0; game.shops.stale(s); } game.shops.sweep?.reset(); game.shops.wash?.reset(); game.suds?.reset(); game.shops.grill?.reset(); game.shops.stove?.clear(); game.panel.toggle(); game.hud.note('Day one. You have $0'); game.contacts?.reset(); game.phone.first(); },
  /** one bullet */
  shoot(from, dir, power, skip) { let h = game.physics.cast(from, dir, 120, skip); h = game.garage.cast(from, dir, h?.t ?? 120) ?? h; const p = game.people.cast(from, dir, h?.t ?? 120); if (p) h = p; game.garage.pierce(from, dir, h?.t ?? 120); game.people.heard(from, h?.point ?? null); game.fx.trace(from, h ? h.point : W.copy(from).addScaledVector(dir, 60).clone()); game.lastHit = h; game.byMe = true; h?.what?.hit?.(h, dir, power); game.byMe = false; },
  /** one bullet that is meant for you */
  incoming(from, dir, power, who, skip) { if (game.online?.turf.shot(from, dir, power, who, skip)) return; game.people.heard(from, null); let h = game.physics.cast(from, dir, 90, skip); const own = who?.aboard.car; h = game.garage.cast(from, dir, h?.t ?? 90, own) ?? h; const p = game.people.cast(from, dir, h?.t ?? 90, who); if (p) h = p; const me = game.health.cast(from, dir), far = h?.t ?? 90; if (me && me.t < far) { game.health.hurt(me.z === 'head' ? 32 : me.z === 'leg' ? 12 : 19, from, 'shot'); return; } if (game.health.near(from, dir, far) < .75) game.sound.play('whoosh-knife', V.copy(game.body.head).addScaledVector(dir, .3), .55, 2.1, 1); game.garage.pierce(from, dir, far, own); game.fx.trace(from, h ? h.point : W.copy(from).addScaledVector(dir, 60).clone()); h?.what?.hit?.(h, dir, power); },
};

// ---------- moving about
let turned = false;
function walk(dt, deck) {
  const L = game.hands.left.input, R = game.hands.right.input, rig = game.rig, head = game.body.head, push = L.on ? Math.min(1, Math.hypot(L.x, L.y)) : 0, pace = settings.speed * game.stamina.update(dt, L, push, !deck) * (game.heist?.drag ?? 1); if (L.on && (L.x || L.y)) { const e = game.headM.elements; V.set(-e[8], 0, -e[10]).normalize(); W.set(-V.z, 0, V.x); rig.position.addScaledVector(V, -L.y * pace * dt).addScaledVector(W, L.x * pace * dt); }
  const m = game.hands.right.held, x = R.on ? R.x : 0; if (Math.abs(R.y) > Math.abs(x) && m?.on?.top?.kind === 'scope') game.zoom = Math.min(9, Math.max(3, game.zoom * (1 - R.y * dt * 1.2))); let a = 0; if (settings.turn === 'smooth') a = -x * 2.4 * dt; else if (Math.abs(x) > .6 && Math.abs(x) > Math.abs(R.y)) { if (!turned) { turned = true; a = -Math.sign(x) * settings.turnAngle * Math.PI / 180; } } else if (Math.abs(x) < .35) turned = false;
  if (a) { V.copy(head).sub(rig.position); V.y = 0; W.copy(V).applyAxisAngle(Y, a); rig.position.add(V).sub(W); rig.rotation.y += a; game.body.yaw += a; for (const h of Object.values(game.hands)) h.input.forgetMotion(); }
  // stay inside, and don't walk through the furniture
  rig.updateMatrixWorld(true); V.setFromMatrixPosition(game.headM.multiplyMatrices(rig.matrixWorld, game.headL)); W.copy(V); if (deck) { deck.hold(V); rig.position.x += V.x - W.x; rig.position.z += V.z - W.z; rig.updateMatrixWorld(true); return; } game.range.lot.keep(V, .35, HALL); game.garage.block(V, Math.hypot(L.x, L.y) > .3); game.bus?.block(V); rig.position.x += V.x - W.x; rig.position.z += V.z - W.z;
  for (const [x0, x1, z0, z1] of game.range.solidAreas) if (V.x > x0 && V.x < x1 && V.z > z0 && V.z < z1) { const o = [[x0 - V.x, 0], [x1 - V.x, 0], [0, z0 - V.z], [0, z1 - V.z]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0]; rig.position.x += o[0]; rig.position.z += o[1]; V.x += o[0]; V.z += o[1]; } /* steps, kerbs, stairs */ const y = game.range.lot.height(V.x, V.z), d = y - rig.position.y; rig.position.y = Math.abs(d) < .002 ? y : rig.position.y + d * ease(d < -.6 ? 9 : 16, dt); rig.updateMatrixWorld(true);
}
game.headL = new THREE.Matrix4(); game.headM = new THREE.Matrix4();

let last = 0;
function frame(t, xf) {
  if (xf) game.pace.tick(t - last);
  const real = game.realDt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; const dt = stepTime(real); game.time += dt; const { renderer, scene, camera, rig, hands, body } = game, ses = renderer.xr.getSession(), ref = renderer.xr.getReferenceSpace();
  if (xf && ses && ref) {
    const p = xf.getViewerPose(ref); if (p) game.headL.fromArray(p.transform.matrix); game.headM.multiplyMatrices(rig.matrixWorld, game.headL); body.head.setFromMatrixPosition(game.headM); game.garage.drive(dt, real); game.bus?.drive(dt, real); const deck = game.garage.deck; if (deck) deck.carry(); if (game.perch.on) game.perch.carry(real); else if (!game.car.seated) walk(real, deck); const src = {}; for (const s of ses.inputSources) src[s.handedness] = s; for (const s of ['left', 'right']) hands[s].input.read(xf, ref, src[s], rig);
  } else { attract(t); game.garage.drive(dt, real); game.headL.copy(camera.matrix); game.headM.copy(camera.matrixWorld); }
  body.update(game.headM, real); if (game.car.seated) body.yaw = game.car.move.yaw; else if (game.perch.on) body.yaw = game.perch.yaw; game.sound.listen(game.headM); for (const s of ['right', 'left']) hands[s].think(real); for (const s of ['left', 'right']) if (!hands[s].held && hands[s].input.b.hit && !game.fit.on) game.panel.toggle();
  game.physics.step(dt); for (const i of game.items) if (i.kind === 'weapon') i.update(dt); for (const i of [...game.items]) if (i.kind !== 'weapon') i.update(dt); dim(game.items, game.body.head); game.range.update(dt); game.range.lot.update(game.garage.list); game.people.update(dt); game.gym?.update(dt); game.day.update(dt); game.events.update(dt); game.haul.update(dt); game.contacts?.update(dt); game.heist?.update(dt); game.rank?.update(); game.carry.update(dt); game.shops.update(dt); game.armory.update(dt); game.law.update(dt); game.traffic.update(dt); game.workshop.update(dt); game.suds?.update(dt); game.crates.update(dt); game.hoop.update(dt); game.hoop2?.update(dt); game.curb?.update(dt); game.garage.update(dt, real); game.strollers?.update(dt); game.strewn?.update(dt); game.bus?.update(dt, real); game.fleet?.update(dt); game.atms?.update(dt); game.finds.update(dt); game.raid.update(dt); game.secure.update(dt); game.fence?.update(); game.deals?.update(dt); game.dealer?.update(); game.barber?.update(dt); game.range.lot.street.update(game, dt); game.range.lot.cull(game); tidy(real); game.blast.update(dt); game.supply.update(real); game.fx.update(dt); game.fire.update(dt, real); game.health.update(real); game.lights.update(real); game.sky?.update(real); for (const s of ['left', 'right']) hands[s].show(real); game.avatar.update(real, !!ses); game.online.update(dt, real); game.chat.update(real); game.typing.update(); game.lens.update(real); if (ses) body.wear(game.avatar.belt); game.fit.update(real); game.panel.update(real); game.talk.update(real); game.cash.update(dt); game.wallet.update(real); if (!ses || game.car.seated) game.stamina.update(real, hands.left.input, 0, false); game.hud.update(real, !!ses); clearly(real);
  daylight(body.head); game.cull?.update(body.head, dt); let lens = false; for (const i of game.items) if (i.lens && i.root.position.distanceToSquared(body.head) < 2.2) { lens = true; break; } if (lens) { const h = game.hud.root, v = h.visible; h.visible = false; settle(scene); scopeView(game, renderer, scene); h.visible = v; } body.belt.visible = !!ses; settle(scene); game.info = { calls: 0, tris: 0 }; renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera); game.info.calls = renderer.info.render.calls; game.info.tris = renderer.info.render.triangles; game.frames = (game.frames ?? 0) + 1;
}
/** how close things may come before they are cut away. The further off that is, the better the headset can tell two far surfaces apart, so it only comes in when something is held up to your eyes */
function clearly(dt) { const c = game.camera, H = game.body.head; let d = 9; for (const h of Object.values(game.hands)) if (h.input.on) { d = Math.min(d, h.input.pos.distanceTo(H) - .16); if (h.held?.root) d = Math.min(d, V.setFromMatrixPosition(h.held.root.matrixWorld).distanceTo(H) - .42); } const n = d < .12 ? .035 : game.car.seated ? .06 : .09; if (n !== c.near && (n < c.near || (game.clearT = (game.clearT ?? 0) + dt) > .5)) { c.near = n; c.updateProjectionMatrix(); } if (n <= c.near) game.clearT = 0; }
/** the sun follows you, and is stronger outdoors, where it also has to cover a car */
let outside = null;
function daylight(h) {
  const { sun, scene } = game, out = !game.range.hall || h.z > 6.2, k = game.range.hall ? smooth(5, 8, h.z) : 1; if (out !== outside) { outside = out; const r = out ? 4.6 : 2.6; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix(); } if (!game.sky) { sun.intensity = 2.1 + .35 * k; scene.environmentIntensity = 1 + .42 * k; } const m = out ? 1.7 : 1;
  sun.position.set(h.x + 1.1 * m, 5.6 * m, h.z + .9 * m); sun.target.position.set(h.x, .6, h.z - (out ? 0 : .5)); sun.target.updateMatrixWorld();
}
/** before you put the headset on: a slow look at the wall */
function attract(t) { const c = game.camera; const a = Math.sin(t / 9000) * .22; const [x, y, z] = game.home; c.position.set(.35 + a * .5 + x, 1.6 + y, 1.15 + z); c.position.copy(game.rig.worldToLocal(c.position)); c.lookAt(-1.4 + x, 1.25 + y, -1.1 + a + z); c.updateMatrixWorld(true); }
/** things left lying about go away after a while; weapons go back to the wall */
addEventListener('pagehide', () => { game.atms?.end(); for (const i of [...game.items ?? []]) if (i.own && i.worth && !i.gone && !i.vault) { i.gone = true; game.wallet.add(i.worth, true, 'Back in your pocket'); } }); /* money of yours that was still in your hand */
function tidy(dt) { if (!settings.cleanup) return; for (const i of [...game.items]) { if (i.spare && !i.held && !i.parked && i.idle > 20) { i.remove(); continue; } if (i.held || i.parked || i.sliding || i.into || i.inn) { i.idle = 0; continue; } i.idle += dt; const arm = i.kind === 'weapon' || i.kind === 'melee'; if (i.yours && !i.of && game.armory.on && !(i.keep > 400)) { /* what you own is never swept up: it finds its way back to you */ if (i.idle > 25) game.armory.fetch(i) || (i.idle > 400 && !arm ? i.remove() : 0); continue; } if (i.idle > (i.keep ?? (arm ? 25 : 14))) { if (i.own && i.worth) game.wallet.add(i.worth, true, 'Cash you left lying'); if (arm) game.toWall(i) || i.remove(); else { i.remove(); if (i.attachment) game.restock(i.kind); } } } }
start().catch(e => { console.error(e); window.trouble(e.message); });
