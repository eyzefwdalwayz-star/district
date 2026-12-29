// Cars with somebody in them: they come, go round, stop at the signs, wait for you, and flee; and the police find their way to the new streets. node tools/test/traffic.mjs [round|you|cop|cost]
process.env.ROOM = 'town'; const { rig } = await import('./rig.mjs'), part = process.argv[2] ?? 'round'; const r = await rig({ W: 240, H: 240, fast: true }); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log((v ? '  ok  ' : ' FAIL ') + n + '  ' + JSON.stringify(x)); };
await r.run(async () => {
  await T.calibrate(); const R = game.renderer; window.draw = R.render.bind(R); R.render = () => {}; if (game.panel.open) game.panel.toggle(); const V3 = window.V3 = T.THREE.Vector3; window.X = game.traffic;
  window.go = async (x, z, lx, lz) => { game.garage.home.seat.stand(new V3(x, 0, z), new V3(lx, 0, lz)); await T.step(.4); };
  window.on = () => X.cars.filter(c => c.duty); window.st = () => on().map(c => [c.mode, +c.car.move.x.toFixed(1), +c.car.move.z.toFixed(1), +c.car.speed.toFixed(1), c.p.state]);
  window.until = async (f, sec, each) => { let t = 0; while (t < sec) { await T.step(.25); t += .25; each?.(t); if (f()) return +t.toFixed(1); } return false; };
});
if (part === 'round') {
  const x = await r.run(async () => {
    await go(-59.6, 150, -68, 150); const o = { n: 0, max: 0, hit: 0, off: 0, stops: 0, near: 1e9 }, seen = new Map(), was = new Map(); let km = 0;
    await until(() => false, 70, () => { o.n = Math.max(o.n, on().length); for (const c of on()) { const m = c.car.move, h = c.car.lot.meet(m.x, m.z, m.yaw, c.car.spec.half); if (h) { o.hit = Math.max(o.hit, h.d); o.at = [m.x, m.z]; } o.max = Math.max(o.max, m.u); km += c.car.speed * .25; const q = c.lane.P[c.k]; const e = Math.hypot(q[0] - m.x, q[1] - m.z); if (e > o.off) { o.off = e; o.where = [c.i, m.x, m.z, m.u, c.mode, c.patience, c.t].map(v => v.toFixed ? +v.toFixed(1) : v); } const s = c.car.speed < .4; if (s && !was.get(c)) o.stops++; was.set(c, s); for (const d of on()) if (d !== c) o.near = Math.min(o.near, Math.hypot(d.car.move.x - m.x, d.car.move.z - m.z)); } });
    return { ...o, km, st: st() };
  });
  ok('cars turn up', x.n >= 2, x.n); ok('they get somewhere', x.km > 300, x.km); ok('nothing is hit', x.hit < .02, [x.hit, x.at]); ok('they keep to their lane', x.off < 1.6, [x.off, x.where]); ok('they stop at the signs', x.stops >= 2, x.stops); ok('at town speed', x.max > 6 && x.max < 10.5, x.max); ok('not into each other', x.near > 2.2, [x.near, x.st]);
}
if (part === 'you') {
  const x = await r.run(async () => {
    const o = {}; await go(-59.6, 150, -68, 150); await until(() => on().length, 20); const c = on()[0], P = c.lane.P; /* put it on the way up the avenue, and stand in front of it */ const k = P.findIndex(p => Math.abs(p[0] + 68) < 3 && Math.abs(p[1] - 140) < 1), q = P[(k + 2) % P.length]; c.k = k; c.car.move.put(P[k][0], P[k][1], Math.atan2(-(q[0] - P[k][0]), -(q[1] - P[k][1]))); c.car.move.u = 6; const p = P[(k + 22) % P.length], hp = game.health.hp; await go(p[0], p[1], P[k][0], P[k][1]); c.car.move.u = 5;
    o.stop = await until(() => c.car.speed < .2, 8); const H = game.body.head; o.gap = Math.hypot(H.x - c.car.move.x, H.z - c.car.move.z); o.safe = game.health.hp >= hp; await until(() => false, 4); o.horn = game.sound.log.some?.(n => /horn|honk/.test(n)); await go(-59.6, p[1], -68, p[1]); o.on = await until(() => c.car.speed > 3, 12);
    c.anger?.(); o.mode = c.mode; await T.step(4); o.fast = c.car.speed; o.st = st(); return o;
  });
  ok('it stops for you', x.stop && x.gap > 2.6 && x.safe, x); ok('it drives on when you step aside', x.on, x.on); ok('trouble: it leaves, fast', x.mode === 'flee' && x.fast > 6, x.fast);
}
if (part === 'cop') {
  const x = await r.run(async () => { const L = game.law, o = {}; const b = L.beat; b.place.off = true; game.people.count(); await go(20, 180, 20, 188); for (const [k, f] of Object.entries({ vine: [20, 180, 20, 188], park: [-60, 78, -68, 90] })) { L.clear(); await go(...f); L.know('kill', game.body.head, true); o[k] = await until(() => L.cars.some(c => c.duty && Math.hypot(c.car.move.x - game.body.head.x, c.car.move.z - game.body.head.z) < 22), 45); o[k + 's'] = L.cars.filter(c => c.duty).map(c => [c.mode, c.car.move.x | 0, c.car.move.z | 0]); o[k + 'L'] = [L.stars, L.mode]; } return o; });
  ok('a police car reaches Vine Street', x.vine, x); ok('and the park', x.park);
}
if (part === 'cost') for (const [n, ...a] of [['orchard', -60, 118, -68, 180], ['corner', -60, 100, 0, 104], ['vine', 0, 180, -70, 188], ['town', 2, 113, 60, 105]]) { const x = await r.run(async a => { await go(...a); await until(() => on().length > 2, 16); let c = 0, t = 0; const R = game.renderer, k = R.render; R.render = window.draw; for (let i = 0; i < 4; i++) { await T.step(1); c = Math.max(c, game.info.calls); t = Math.max(t, game.info.tris); } R.render = k; return [c, t, on().length]; }, a); ok('cost ' + n, x[0] <= 280 && x[1] <= 580000, x); }
console.log([...new Set(r.errs)].filter(e => !/KHR/.test(e)).slice(0, 4).join('\n')); await r.close(); process.exit(bad ? 1 : 0);
