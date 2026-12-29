// Run: node --test
const test = require('node:test');
const assert = require('node:assert');
const S = require('./sim.js');

test('a stronger fleet wins, and the same seed repeats', () => {
  let wins = 0;
  for (let seed = 1; seed <= 20; seed++) {
    if (S.runBattle(['battleship'], ['destroyer'], seed) === 0) wins++;
  }
  assert.ok(wins >= 16, `battleship won only ${wins}/20`);
  assert.strictEqual(S.runBattle(['cruiser'], ['cruiser'], 7), S.runBattle(['cruiser'], ['cruiser'], 7));
});

test('mirror fleets are roughly fair', () => {
  let a = 0, b = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const r = S.runBattle(['carrier', 'destroyer'], ['carrier', 'destroyer'], seed);
    if (r === 0) a++; else if (r === 1) b++;
  }
  assert.ok(Math.abs(a - b) < 40, `${a} vs ${b}`);
});

test('grid: placement, sinking, and the computer finishes a game', () => {
  const board = S.newBoard();
  assert.ok(S.place(board, 2, 0, 0, true));
  assert.ok(!S.place(board, 2, 1, 0, false), 'overlap');
  assert.ok(!S.place(board, 3, 9, 0, true), 'off board');
  assert.strictEqual(S.fire(board, 0), 'hit');
  assert.strictEqual(S.fire(board, 0), null);
  assert.strictEqual(S.fire(board, 1), 'sunk');

  const rand = S.rng(3);
  const full = S.randomFleet(S.newBoard(), rand);
  let shots = 0;
  while (!S.lost(full)) { assert.notStrictEqual(S.fire(full, S.cpuShot(full, rand)), null); shots++; }
  assert.ok(shots <= 100);
});

const run = (w, seconds) => { for (let t = 0; t < seconds; t += 0.1) S.step(w, 0.1); };

test('carrier: planes launch, strike, and land again', () => {
  const w = S.createWorld(['carrier'], ['destroyer'], 1, 0);
  const me = w.player, foe = w.ships[1];
  me.target = foe;
  assert.strictEqual(S.launch(w, me, 'bomber', 3), 3);
  assert.strictEqual(me.hangar.bomber, S.PLAYER_HANGAR.bomber - 3);
  run(w, 4);
  assert.strictEqual(w.planes.length, 3);
  run(w, 90);
  assert.strictEqual(w.planes.length, 0, 'all landed or shot down');
  assert.ok(foe.hp < S.CLASSES.destroyer.hp, 'the strike hit');
});

test('torpedoes and missiles damage the enemy', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 2, 0);
  const me = w.player, foe = w.ships[1];
  me.throttle = 0;
  Object.assign(foe, { x: me.x + 600, y: me.y });
  const { missiles, torps } = me;
  assert.ok(S.fireMissile(w, me, foe));
  assert.ok(S.fireTorpedoes(w, me, foe));
  assert.strictEqual(me.missiles, missiles - 1);
  assert.strictEqual(me.torps, torps - 6);
  run(w, 10);
  assert.ok(foe.hp < S.CLASSES.battleship.hp);
});

test('pilot: launch one plane, steer it, drop its bomb, land it', () => {
  const w = S.createWorld(['carrier'], ['destroyer'], 4, 0);
  w.pilotNext = true;
  S.launch(w, w.player, 'bomber', 1);
  run(w, 1);
  const p = w.piloted;
  assert.ok(p && w.planes.length === 1);
  const before = p.heading;
  w.controls.rudder = 1;
  run(w, 0.5);
  assert.ok(p.heading > before);
  Object.assign(w.controls, { rudder: 0, fire: true });
  run(w, 0.1);
  assert.strictEqual(p.ammo, 0);
  assert.strictEqual(w.shells.filter(s => s.kind === 'bomb').length, 1);
  p.awayFromDeck = true;
  Object.assign(p, { x: w.player.x, y: w.player.y });
  run(w, 0.1);
  assert.strictEqual(w.piloted, null);
  assert.strictEqual(w.player.hangar.bomber, S.PLAYER_HANGAR.bomber);
});

test('carrier batteries: cannons, barrage and salvo hit, and reload', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 5, 0);
  const me = w.player, foe = w.ships[1];
  me.throttle = 0;
  Object.assign(foe, { x: me.x + 900, y: me.y, throttle: 0 });
  assert.ok(S.fireCannons(w, me, foe));
  assert.ok(!S.fireCannons(w, me, foe), 'reloading');
  assert.ok(S.fireBarrage(w, me, foe));
  assert.ok(S.fireSalvo(w, me, foe));
  assert.strictEqual(me.barrages, S.BARRAGE.salvos - 1);
  run(w, 10);
  assert.ok(foe.hp < S.CLASSES.battleship.hp - 100);
  assert.ok(S.fireCannons(w, me, foe), 'reloaded');
});

test('railgun hits at long range, flares pull missiles away', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 6, 0);
  const me = w.player, foe = w.ships[1];
  me.throttle = foe.throttle = 0;
  Object.assign(foe, { x: me.x + 3000, y: me.y });
  assert.ok(S.fireRail(w, me, foe));
  run(w, 3);
  assert.ok(foe.hp < S.CLASSES.battleship.hp);
  for (let i = 0; i < 100; i++) w.missiles.push({ team: 1, x: me.x + 600, y: me.y, heading: Math.PI, target: me, t: 0 });
  assert.ok(S.fireFlares(w, me));
  assert.ok(w.missiles.filter(m => m.target === me).length <= 30, 'most of the missiles are fooled');
});

test('machine gun fires continuously for little damage', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 8, 0);
  const me = w.player, foe = w.ships[1];
  me.throttle = foe.throttle = 0;
  Object.assign(foe, { x: me.x + 500, y: me.y });
  for (let i = 0; i < 100; i++) { S.fireMG(w, me, foe); S.step(w, 0.05); }
  const lost = S.CLASSES.battleship.hp - foe.hp;
  assert.ok(lost > 10 && lost <= 220, `lost ${lost}`);
});

test('every boat can be picked, two of every boat a side, mothership for America only', () => {
  for (const boat of Object.keys(S.CLASSES)) {
    const { blue, red, playerIndex } = S.battleFleets(boat);
    const w = S.createWorld(blue, red, 9, playerIndex);
    assert.strictEqual(w.player.key, boat);
    assert.strictEqual(w.player.hp, S.LOADOUT[boat].hp);
    for (const k of Object.keys(S.CLASSES)) {
      assert.strictEqual(blue.filter(o => o === k).length, 2, `America ${k}`);
      assert.strictEqual(red.filter(o => o === k).length, k === 'mothership' ? 0 : 2, `China ${k}`);
    }
    assert.ok(w.ships.every(s => Math.hypot(s.x, s.y) < S.SEA), 'starts off the map');
    w.player.dived = false; // a submarine must surface to launch
    assert.strictEqual(S.launch(w, w.player, 'helo', 10), Math.min(10, S.LOADOUT[boat].helo), `${boat} has helicopters`);
  }
  assert.throws(() => S.battleFleets('raft'), /unknown boat/);
});

test('missiles shoot down aircraft, torpedoes and missiles', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 10, 0);
  const me = w.player;
  me.throttle = w.ships[1].throttle = 0;
  const plane = { type: 'bomber', team: 1, home: w.ships[1], x: me.x + 900, y: me.y + 300, heading: 0, speed: 0, hp: 60, ammo: 0, returning: false, age: 0 };
  const torpedo = { team: 1, x: me.x + 900, y: me.y - 500, heading: 0, t: 0, hp: 1 };
  w.planes.push(plane);
  w.torpedoes.push(torpedo);
  for (const t of [plane, torpedo]) { me.msCool = 0; assert.ok(S.fireMissile(w, me, t)); }
  run(w, 6);
  assert.ok(!w.planes.includes(plane), 'plane shot down');
  assert.ok(!w.torpedoes.includes(torpedo), 'torpedo shot down');
});

test('helicopter: hovers, and fires bombs, torpedoes and missiles', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 11, 0);
  w.pilotNext = true;
  S.launch(w, w.player, 'helo', 1);
  run(w, 1);
  const p = w.piloted;
  Object.assign(w.controls, { throttle: 0, fire: true, torp: true, missile: true, lock: w.ships[1] });
  p.heading = 2;
  run(w, 0.1);
  assert.strictEqual(p.speed, 0);
  const torpedo = w.torpedoes.find(t => t.team === 0);
  assert.ok(Math.abs(torpedo.heading - p.heading) < 0.1, `hovering torpedo went ${torpedo.heading}, nose at ${p.heading}`);
  assert.deepStrictEqual(p.load, { bomb: S.HELO_LOAD.bomb - 1, torp: S.HELO_LOAD.torp - 1, missile: S.HELO_LOAD.missile - 1 });
});

test('mega shell and missile storm hit several enemies', () => {
  const w = S.createWorld(['carrier'], ['cruiser', 'cruiser'], 12, 0);
  const me = w.player, [, a, b] = w.ships;
  me.throttle = a.throttle = b.throttle = 0;
  Object.assign(a, { x: me.x + 900, y: me.y });
  Object.assign(b, { x: me.x + 900, y: me.y + 100 });
  assert.ok(S.fireMega(w, me, a));
  run(w, 3);
  assert.ok(a.hp <= 10 && b.hp <= 10 && a.hp > 0 && b.hp > 0, `${a.hp} ${b.hp}`);
  assert.ok(S.fireStorm(w, me));
  assert.strictEqual(w.missiles.length, S.STORM.missiles);
});

test('the carrier is the most powerful ship, for you and for the computer', () => {
  for (const [boat, l] of Object.entries(S.LOADOUT)) {
    if (boat === 'carrier' || boat === 'mothership') continue;
    for (const k of ['hp', 'guns', 'missiles', 'torps', 'helo']) assert.ok(S.LOADOUT.carrier[k] >= l[k], `${boat} beats the carrier on ${k}`);
    let wins = 0;
    for (let seed = 1; seed <= 6; seed++) if (S.runBattle(['carrier'], [boat], seed) === 0) wins++;
    assert.ok(wins >= 5, `carrier won only ${wins}/6 against ${boat}`);
  }
});

test('every aircraft has a machine gun', () => {
  for (const type of Object.keys(S.PLANES)) {
    const w = S.createWorld(['carrier'], ['battleship'], 13, 0);
    const me = w.player, foe = w.ships[1];
    const plane = { type, team: 0, home: me, x: foe.x - 200, y: foe.y, heading: 0 };
    assert.ok(S.gun(w, plane, 1), type);
    assert.ok(foe.hp < foe.maxHp, `${type} strafes ships`);
  }
});

test('submarine: starts dived, fires torpedoes under water, surfaces for guns', () => {
  const w = S.createWorld(['submarine'], ['battleship'], 14, 0);
  const me = w.player, foe = w.ships[1];
  assert.ok(me.dived);
  assert.ok(!S.fireCannons(w, me, foe), 'no guns under water');
  assert.strictEqual(S.launch(w, me, 'helo', 1), 0);
  assert.ok(S.fireTorpedoes(w, me, foe));
  assert.ok(S.dive(me));
  assert.ok(!me.dived && S.fireCannons(w, me, foe));
  assert.ok(!S.dive(foe), 'a battleship cannot dive');
});

test('mothership is the strongest, and launches every other ship', () => {
  for (const k of ['hp', 'guns', 'missiles', 'torps', 'helo']) assert.ok(S.LOADOUT.mothership[k] > S.LOADOUT.carrier[k], k);
  let wins = 0;
  for (let seed = 1; seed <= 6; seed++) if (S.runBattle(['mothership'], ['carrier'], seed) === 0) wins++;
  assert.ok(wins >= 5, `mothership won only ${wins}/6`);
  const w = S.createWorld(['mothership'], ['battleship'], 15, 0);
  for (const key of Object.keys(S.CLASSES).filter(k => k !== 'mothership')) {
    w.player.deployCool = 0;
    assert.strictEqual(S.deploy(w, w.player, key)?.key, key);
  }
  assert.strictEqual(S.deploy(w, w.player, 'mothership'), null);
  assert.strictEqual(w.ships.length, 2 + Object.keys(S.CLASSES).length - 1);
  run(w, 2);
});

test('every plane type launches, attacks and can be flown', () => {
  for (const type of Object.keys(S.PLANES)) {
    const w = S.createWorld(['mothership'], ['dreadnought'], 16, 0);
    const me = w.player, foe = w.ships[1];
    me.target = foe;
    Object.assign(foe, { x: me.x + 900, y: me.y, throttle: 0 });
    assert.strictEqual(S.launch(w, me, type, 3), 3, type);
    run(w, 25);
    assert.ok(foe.hp < foe.maxHp, `${type} did no damage`);
    w.pilotNext = true;
    S.launch(w, me, type, 1);
    run(w, 1);
    w.controls.fire = true;
    run(w, 0.5);
    assert.ok(Object.values(me.hangar).every(Number.isFinite), type);
  }
});

test('mothership: launch the ship you choose, and call it back', () => {
  const w = S.createWorld(['mothership'], ['battleship'], 17, 0);
  const me = w.player, before = me.docks.monitor;
  me.deployCool = 0;
  const ship = S.deploy(w, me, 'monitor');
  assert.strictEqual(S.recallShip(w, me, ship), ship);
  assert.strictEqual(me.docks.monitor, before);
  assert.ok(!w.ships.includes(ship));
  assert.strictEqual(S.recallShip(w, me, w.ships[1]), null, 'cannot take an enemy aboard');
});

test('air strike, cruise missile, depth charges, mine, EMP and laser all work', () => {
  const w = S.createWorld(['carrier'], ['battleship', 'submarine'], 18, 0);
  const me = w.player, [, foe, sub] = w.ships;
  me.throttle = 0;
  Object.assign(foe, { x: me.x + 1000, y: me.y, throttle: 0 });
  Object.assign(sub, { x: me.x, y: me.y + 700 });
  assert.ok(S.fireEMP(w, me) && foe.stun > 0);
  assert.ok(S.fireAirstrike(w, me, foe) && S.fireCruise(w, me, foe) && S.fireDepthCharges(w, me, sub));
  run(w, 5);
  assert.ok(foe.hp < foe.maxHp - 200, `battleship ${foe.hp}`);
  assert.ok(sub.hp < sub.maxHp, 'the submarine was hit under water');
  assert.ok(S.dropMine(w, me));
  const mine = w.mines[0];
  Object.assign(foe, { x: mine.x, y: mine.y, stun: 99, speed: 0 });
  const hp = foe.hp;
  run(w, 4);
  assert.ok(foe.hp < hp, 'mine exploded');
  me.laser = true;
  const torpedo = { team: 1, x: me.x + 400, y: me.y - 300, heading: 0, t: 0, hp: 1 };
  w.torpedoes.push(torpedo);
  run(w, 1);
  assert.ok(!w.torpedoes.includes(torpedo), 'laser');
});

test('broadside, flak, fire bomb and automatic turrets', () => {
  const w = S.createWorld(['carrier'], ['battleship', 'battleship'], 19, 0);
  const me = w.player, [, a, b] = w.ships;
  me.throttle = 0;
  Object.assign(a, { x: me.x + 900, y: me.y, throttle: 0 });
  Object.assign(b, { x: me.x + 900, y: me.y + 400, throttle: 0 });
  assert.ok(S.fireNapalm(w, me, a));
  assert.ok(S.fireBroadside(w, me));
  run(w, 4);
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp, 'both ships hit');
  const plane = { type: 'bomber', team: 1, home: a, x: me.x + 500, y: me.y, heading: 0, speed: 0, hp: 60, ammo: 0, age: 0 };
  w.planes.push(plane);
  assert.ok(S.fireFlak(w, me, plane) && plane.hp <= 0);
  me.auto = true;
  me.cool = 0;
  S.step(w, 0.1);
  assert.ok(w.shells.length >= me.gunCount, 'turrets fired on their own');
});

test('mothership carries several of every ship, with at most fifty out at once', () => {
  const w = S.createWorld(['mothership'], ['battleship'], 20, 0);
  const me = w.player;
  assert.ok(Object.values(me.docks).every(n => n >= 3));
  let out = 0;
  for (const key of Object.keys(me.docks)) while (out < 200) { me.deployCool = 0; if (!S.deploy(w, me, key)) break; out++; }
  assert.strictEqual(out, S.MAX_LAUNCHED);
});

test('launched ships follow you, and every boat carries submarines', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 21, 0);
  const me = w.player, foe = w.ships[1];
  Object.assign(foe, { x: 20000, hp: 1e9, maxHp: 1e9 });
  assert.strictEqual(me.docks.submarine, 4);
  me.deployCool = 0;
  const sub = S.deploy(w, me, 'submarine');
  Object.assign(me, { heading: Math.PI / 2, throttle: 1 });
  run(w, 90);
  const gap = Math.hypot(sub.x - me.x, sub.y - me.y);
  assert.ok(sub.hp > 0 && gap < 700, `submarine is ${gap} away`);
});

test('a big launched fleet forms up apart and settles without weaving', () => {
  const w = S.createWorld(['mothership'], ['battleship'], 22, 0);
  const me = w.player;
  Object.assign(w.ships[1], { x: 20000, hp: 1e9, maxHp: 1e9 });
  Object.assign(me, { x: -2500, y: 0, heading: 0, throttle: 1 });
  for (const key of Object.keys(me.docks)) for (let i = 0; i < 2; i++) { me.deployCool = 0; S.deploy(w, me, key); }
  const fleet = w.ships.filter(s => s.mother === me);
  assert.ok(fleet.every((a, i) => fleet.slice(i + 1).every(b => Math.hypot(a.x - b.x, a.y - b.y) > 100)), 'piled up');
  run(w, 100);
  let turned = 0;
  const before = fleet.map(s => s.heading);
  for (let t = 0; t < 600; t++) { S.step(w, 0.1); fleet.forEach((s, i) => { turned = Math.max(turned, Math.abs(s.heading - before[i])); }); }
  assert.ok(turned < 0.5, `a follower swung ${turned} radians`);
});

test('patrol boats stay aboard until sent, then attack the target and come back', () => {
  const w = S.createWorld(['mothership'], ['battleship'], 23, 0);
  const me = w.player, foe = w.ships[1];
  Object.assign(foe, { x: me.x + 900, y: me.y, throttle: 0 });
  assert.strictEqual(w.boats.length, 0);
  assert.ok(me.boats >= 140 && S.boatCount('gunboat') === 2);
  const aboard = me.boats;
  assert.strictEqual(S.sendBoats(w, me, foe), 1, 'one per press');
  assert.strictEqual(S.sendBoats(w, me, foe, 11), 11);
  run(w, 20);
  assert.ok(foe.hp < foe.maxHp, 'no damage');
  S.callBoats(w, me);
  const mine = () => w.boats.filter(b => b.team === 0).length, alive = mine();
  run(w, 30);
  assert.strictEqual(mine(), 0);
  assert.strictEqual(me.boats, aboard - 12 + alive);
});

test('patrol planes stay aboard until sent, then circle close to your boat', () => {
  const w = S.createWorld(['battleship'], ['battleship'], 24, 0);
  const me = w.player;
  Object.assign(w.ships[1], { x: 20000, throttle: 0 });
  me.throttle = 0;
  run(w, 3);
  assert.strictEqual(w.planes.length, 0);
  assert.strictEqual(S.launch(w, me, 'guard', 4), 4);
  run(w, 20);
  assert.strictEqual(w.planes.length, 4);
  assert.ok(w.planes.every(p => Math.hypot(p.x - me.x, p.y - me.y) < 600), 'wandered off');
});

test('China sends its own patrol boats when you come close', () => {
  const w = S.createWorld(['mothership'], ['battleship'], 25, 0);
  Object.assign(w.ships[1], { x: w.player.x + 900, y: w.player.y });
  run(w, 5);
  assert.ok(w.boats.some(b => b.team === 1));
});

test('nothing takes off or sets out near you until you send it', () => {
  const { blue, red, playerIndex } = S.battleFleets('mothership');
  const w = S.createWorld(blue, red, 26, playerIndex);
  run(w, 5);
  assert.strictEqual(w.planes.filter(p => p.team === 0).length, 0);
  assert.strictEqual(w.boats.filter(b => b.team === 0).length, 0);
});

test('new weapons: rocket torpedo, anti-air missiles and smoke screen', () => {
  const w = S.createWorld(['carrier'], ['battleship'], 3, 0);
  const me = w.player, foe = w.ships[1];
  me.throttle = foe.throttle = 0;
  Object.assign(foe, { x: me.x + 3000, y: me.y });
  assert.ok(S.fireASROC(w, me, foe));
  for (let t = 0; t < 7; t += 0.1) S.step(w, 0.1);
  assert.ok(w.torpedoes.some(o => o.team === 0) || foe.hp < foe.maxHp, 'a torpedo is in the water');
  w.missiles.push({ team: 1, x: me.x + 1000, y: me.y, heading: Math.PI, target: me, t: 0, hp: 1 });
  assert.ok(S.fireSAM(w, me));
  assert.ok(S.fireSmoke(w, me) && me.smoke > 0 && !S.fireSmoke(w, me));
  assert.ok(S.fireLongGun(w, me, foe) && S.fireAutocannon(w, me, foe));
});

test('one button fires many weapons; patrol boats can be picked by weapon', () => {
  const f = S.battleFleets('mothership');
  const w = S.createWorld(f.blue, f.red, 2, f.playerIndex);
  const me = w.player, ammo = me.missiles;
  assert.ok(S.fireAll(w, me) >= 4, 'several weapons fire at once');
  assert.ok(me.missiles < ammo && w.missiles.length > 20);
  S.sendBoats(w, me, null, 1, 'gun');
  S.sendBoats(w, me, null, 1, 'rocket');
  assert.deepStrictEqual(w.boats.map(b => b.load), ['gun', 'rocket']);
});

test('you choose what to shoot: storm and broadside stay on that target', () => {
  const f = S.battleFleets('mothership');
  const w = S.createWorld(f.blue, f.red, 2, f.playerIndex);
  const me = w.player, t = S.alive(w, 1)[3];
  S.fireStorm(w, me, t);
  assert.ok(w.missiles.length && w.missiles.every(m => m.target === t));
});

test('a picked weapon fires alone, and says when it is too far', () => {
  const f = S.battleFleets('mothership');
  const w = S.createWorld(f.blue, f.red, 2, f.playerIndex);
  const me = w.player, t = S.alive(w, 1)[0];
  assert.strictEqual(S.weaponState(w, me, 'autocannon', t), 'TOO FAR');
  assert.ok(!S.fireWeapon(w, me, 'autocannon', t));
  assert.ok(S.fireWeapon(w, me, 'missile', t));
  assert.ok(w.missiles.length === 1 && !w.shells.length && !w.torpedoes.length);
});

test('new weapons: nuke, orbital strike, laser beam and interceptor; every new plane can be launched', () => {
  const f = S.battleFleets('mothership');
  const w = S.createWorld(f.blue, f.red, 2, f.playerIndex);
  const me = w.player, t = S.alive(w, 1)[0];
  assert.ok(S.fireWeapon(w, me, 'nuke', t) && S.fireWeapon(w, me, 'orbital', t));
  t.x = me.x + 1000; t.y = me.y;
  const hp = t.hp;
  assert.ok(S.fireBeam(w, me, t) && t.hp < hp);
  w.missiles.push({ team: 1, x: me.x + 500, y: me.y });
  assert.ok(S.fireInterceptor(w, me) && w.missiles.at(-1).dead);
  for (const k of ['raptor', 'eagle', 'f47', 'warthog', 'spectre', 'spirit', 'stratofortress', 'switchblade', 'spaceplane', 'nukebomber', 'torpedojet', 'airfortress']) assert.strictEqual(S.launch(w, me, k, 1), 1, k);
});

test('sea animals stay near your ship, flee from explosions, and do not change the battle', () => {
  const f = S.battleFleets('mothership');
  const w = S.createWorld(f.blue, f.red, 2, f.playerIndex);
  assert.ok(w.zoo.list.length > 20);
  const whale = w.zoo.list[0], bang = { type: 'boom', x: whale.x - 50, y: whale.y };
  w.events.push(bang);
  const before = Math.hypot(whale.x - bang.x, whale.y - bang.y);
  for (let i = 0; i < 20; i++) S.step(w, 0.05);
  assert.ok(Math.hypot(whale.x - bang.x, whale.y - bang.y) > before);
  assert.ok(w.zoo.list.every(a => Math.hypot(a.x - w.player.x, a.y - w.player.y) < 2600));
  assert.strictEqual(S.createWorld(['carrier'], ['destroyer'], 1).zoo, null);
});
