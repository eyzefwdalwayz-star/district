// Buying a car, its key, its trunk, selling it again. node tools/test/cars.mjs
import { writeFileSync } from 'fs';
process.env.ROOM = 'town'; process.env.FAST = '1';
const { rig } = await import('./rig.mjs');
const r = await rig({ W: 900, H: 640 }), O = process.env.OUT ?? '.';
const save = (name, url) => writeFileSync(`${O}/cars-${name}`, Buffer.from(url.split(',')[1], 'base64'));
const step = async (name, f) => { console.log(await r.run(f)); if (!process.env.OUT) return; save(name + '.jpg', await r.run(async () => { const q = game.renderer.render; let u; game.renderer.render = function (...a) { game.draw_.apply(this, a); if (a[0] === game.scene) u = this.domElement.toDataURL('image/jpeg', .88); }; await T.frames(2); game.renderer.render = q; return u; })); };
await r.run(() => {
  const V = T.THREE.Vector3; window.K = {
    L: [], ok(b, t, x = '') { this.L.push((b ? 'ok    ' : 'FAIL  ') + t + (x !== '' ? '  ' + x : '')); }, out() { const s = this.L.join('\n'); this.L = []; return s; },
    tap(s, id) { s.dirty = true; s.update(); const b = s.hits.find(h => h.id === id); if (!b) return false; s.click(b, game.hands.right); s.dirty = true; s.update(); return true; },
    async at(x, z, lx, lz, s = .6) { game.garage.home.seat.stand(new V(x, 0, z), new V(lx, 0, lz)); await T.step(s); await T.frames(4); },
    loc(c, x, y, z) { return new V(x, y, z).applyMatrix4(c.root.matrixWorld); },
  };
});
await r.run(() => T.calibrate());
await step('screen', async () => {
  const F = game.fleet, D = game.dealer; await K.at(55.4, 222.6, 55.4, 220); await T.step(2.5);
  K.ok(F.show.length === 6, 'six cars stand on the lot', F.show.map(c => c.label).join(', ')); const k = game.shops.list.motors.keeper; K.ok(k?.up, 'somebody is there to sell them');
  const s = F.show[1]; K.ok(/Ask inside/.test(game.garage.entry.word(s, 'A')), 'a car for sale tells you to ask inside'); game.garage.entry.start(s); K.ok(!game.garage.entry.way, 'and you can’t drive it away');
  game.wallet.reset(); game.wallet.add(100, true); K.tap(D.screen, 'mmeridian'); K.tap(D.screen, 'c2'); K.tap(D.screen, 'buy'); K.ok(!F.mine.length, 'no money, no car');
  game.rank.add(99999, 'test'); game.wallet.add(20000, true); K.tap(D.screen, 'buy'); const c = F.mine[0]; K.ok(c?.model === 'meridian' && c.color === '#a02a22', 'bought in red', `$${game.wallet.cash} left`); K.ok(c && Math.abs(c.move.x - 34.2) < .1 && !c.mine.locked, 'it stands outside, open'); return K.out();
});
await step('trunk', async () => {
  const F = game.fleet, c = F.mine[0]; F.lock(c, true); K.ok(c.mine.locked, 'locked with the key'); const a = K.loc(c, 0, 0, 3), b = K.loc(c, 0, 0, 0); await K.at(a.x, a.z, b.x, b.z);
  const lid = c.trunk.lid, h = lid.handles.out; let err = ''; try { await T.grab('right', h ?? lid); } catch (e) { err = e.message; } K.ok(game.hands.right.held === lid, 'a hand takes hold of the lid', err); K.ok(!c.mine.locked, 'your key opens it');
  T.btn('right', 'squeeze', 0); await T.frames(3); c.trunk.swing(true); await T.step(1.2); K.ok(c.trunk.a > 1, 'the lid stands open', c.trunk.a.toFixed(2));
  const put = (it, x) => { it.unpark(); it.loosen(); it.root.position.copy(K.loc(c, x, .8, 1.9)); it.root.updateMatrixWorld(true); it.drop(new T.THREE.Vector3(), new T.THREE.Vector3()); return it; };
  K.ok(put(T.item('weapon', 'carbine'), 0).vault, 'a long gun stays in it'); K.ok(put(T.item('weapon', 'pistol'), .3).vault && c.trunk.items.length === 2, 'and a pistol next to it'); await T.frames(3); for (const s of c.trunk.spots) if (s.item) K.L.push(`      ${s.item.id} at ${s.item.root.position.toArray().map(v => v.toFixed(2))}, seen: ${s.item.root.visible && c.trunk.shelf.visible}`); return K.out();
});
await step('machine', async () => {
  const F = game.fleet, c = F.mine[0]; c.trunk.swing(false); await T.step(1.6); K.ok(!c.trunk.open && !c.trunk.shelf.visible, 'the lid falls shut'); const d = JSON.parse(localStorage.getItem('district.cars')); K.ok(d.cars.length === 1 && d.cars[0].box.length === 2, 'the car and what is in it are remembered');
  K.ok(F.sellable(c) === 'Empty the trunk', 'nobody buys a full trunk'); game.garage.entry.start(c); await T.step(1.4); K.ok(c.steers, 'you sit in your own car'); c.seat.leave(-1); await T.step(.8); K.ok(!c.seated, 'and get out again');
  await K.at(23, 240, 23, 260, .6); K.ok(c.mine.locked, 'walk away and it locks itself'); await K.at(31.6, 255.6, 31.6, 258); K.ok(K.tap(game.dealer.machine, 'b0') && game.dealer.bays(c) >= 0, 'the garage brings it to a bay', `bay ${game.dealer.bays(c) + 1}`); return K.out();
});
await step('sell', async () => {
  const F = game.fleet; await K.at(55.4, 222.6, 55.4, 220, 1); F.buy('moto', '#1a1c22'); const t = F.buy('hollis', '#2f4a66'); K.ok(F.mine.length === 3 && F.buy('gt', '#1a1c22') === 'full', 'three cars and no more'); K.ok(!!t.trunk?.body, 'the pickup has a box');
  K.tap(game.dealer.screen, 't1'); const n = game.wallet.bank; K.tap(game.dealer.screen, 's1'); K.tap(game.dealer.screen, 's1'); K.ok(F.mine.length === 2 && game.wallet.bank - n === 660, 'the motorcycle is sold for $660'); return K.out();
});
await step('lot', async () => { await K.at(36, 236, 35, 225, 1); const ph = game.phone, q = ph.screen; ph.go('keys'); q.hits = []; q.paint(q); window.pic = q.c.toDataURL('image/png'); return K.out(); });
const png = await r.p.evaluate(() => window.pic); save('keys.png', png);
await r.close(); process.exit(0);
