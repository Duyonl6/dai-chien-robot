// Kịch bản v2.0 mục 4.6: đi phố có việc để làm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap, ENCOUNTER_GEOMETRY} from '../public/city-map.js';
import {Street, CRATES, CARS, CIVILIANS, CHESTS, PATROLS, STATIONS, ITEMS, SHOP, emptyStreetState, sanitizeStreet,
  addToBag, bagCount, alarmWave, DETECT, FIRE_WINDOW, BAG_SLOTS} from '../public/street.js';
import {Stage1Run, STAGE1_ENCOUNTERS} from '../public/stage1-run.js';
import {Combat} from '../public/game-core.js';
import {Progress} from '../public/progress.js';

const seq = values => { let i = 0; return () => values[i++ % values.length]; };
function advance(g, s) { for (let t = 0; t < s - 1e-7; t += .02) g.tick(Math.min(.02, s - t)); }
function cityWith(street) {
  const city = new CityMap({headless: true});
  city.extraBlock = (x, y) => street.blocks(x, y);
  return city;
}
function memoryStorage() {
  const data = {};
  return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, data};
}
// Đặt lính tuần đứng yên ở (x, y) nhìn theo góc facing.
function pin(street, id, x, y, facing) {
  const p = street.patrols.find(q => q.id === id);
  Object.assign(p, {x, y, facing, sweep: 0, meter: 0, alert: false, hold: true});
  return p;
}

test('counts match the design: 24 crates, 8 cars (2 shortcuts), 4 civilians (one per zone), 5 patrols, 4 chests, 3 stations', () => {
  assert.equal(CRATES.length, 24);
  assert.equal(CARS.length, 8);
  assert.equal(CARS.filter(c => c.shortcut).length, 2);
  assert.deepEqual(CIVILIANS.map(c => c.zone), ['A', 'B', 'C', 'D']);
  assert.equal(PATROLS.length, 5);
  assert.deepEqual(PATROLS.map(p => p.type), ['xung-kich', 'xung-kich', 'sung', 'sung', 'sung']);
  assert.equal(CHESTS.length, 4);
  assert.equal(CHESTS.filter(c => c.stadium).length, 1);
  assert.equal(STATIONS.length, 3);
  assert.deepEqual(new Set(CIVILIANS.map(c => c.chest)), new Set(CHESTS.map(c => c.id)), 'mỗi người chỉ một rương khác nhau');
});

test('street objects sit on free ground, outside fight zones, and every checkpoint, civilian, chest and station stays reachable', () => {
  const street = new Street();
  const city = cityWith(street);
  for (const id of ['chot-1', 'chot-2', 'chot-3']) city.clearEncounter(id);
  const plain = new CityMap({headless: true});
  for (const id of ['chot-1', 'chot-2', 'chot-3']) plain.clearEncounter(id);
  for (const o of [...CRATES, ...CARS.filter(c => !c.shortcut), ...CHESTS, ...CIVILIANS, ...STATIONS]) {
    assert.ok(!plain.blocked(o.x, o.y), `${o.id} đặt trên ô trống`);
    for (const g of Object.values(ENCOUNTER_GEOMETRY)) {
      const t = g.trigger;
      assert.ok(!(o.x >= t.x0 - 1 && o.x <= t.x1 + 1 && o.y >= t.y0 && o.y <= t.y1), `${o.id} không nằm ở vùng vào trận`);
    }
  }
  for (const p of PATROLS) for (const [x, y] of p.pts) assert.ok(!plain.blocked(x, y), `${p.id} đi trên ô trống`);
  for (const id of ['chot-1', 'chot-2', 'chot-3', 'cong']) {
    city.player = {x: 6.2, y: 37};
    const z = ENCOUNTER_GEOMETRY[id].zone;
    assert.ok(city.routeTo(z.x, z.y), `đường tới ${id} vẫn thông`);
  }
  for (const o of [...CIVILIANS, ...CHESTS, ...STATIONS]) {
    const ok = [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]]
      .some(([dx, dy]) => { city.player = {x: 6.2, y: 37}; return city.routeTo(o.x + dx, o.y + dy); });
    assert.ok(ok, `${o.id} tới được`);
  }
});

test('the broken car in the south stand gap blocks the shortcut until it takes 3 punches', () => {
  const street = new Street(emptyStreetState(), {rng: seq([.9])});
  const city = cityWith(street);
  const car = CARS.find(c => c.id === 'xe-b-khe');
  // Ô ngay dưới khe (phía đại lộ) và ô trong khe sát đống đổ nát (phía sân).
  assert.ok(city.blocked(44.6, 28.2));
  for (const x of [43.6, 44.6, 45.6]) assert.ok(city.blocked(x, 28.2), 'xe chắn kín bề ngang khe');
  const me = {x: 44.6, y: 29.6};
  const hits = [];
  for (let i = 0; i < 3; i++) hits.push(...street.punch(me, {x: 0, y: -1}).events.map(e => e.type));
  assert.deepEqual(hits.filter(t => t === 'carHit').length, 3);
  assert.ok(hits.includes('carWreck'));
  assert.equal(street.carHits(car), 3);
  assert.ok(!city.blocked(44.6, 28.2), 'xe cháy xong thì lối tắt mở');
});

test('crates break in one punch for 1–2 cores, 15% chance of a small repair (+10 HP)', () => {
  const crate = CRATES.find(c => c.id === 'thung-a3');
  const me = {x: crate.x - 1, y: crate.y};
  const a = new Street(emptyStreetState(), {rng: seq([.2, .1])});   // 2 lõi, có bình sửa nhỏ
  const ea = a.punch(me, {x: 1, y: 0}).events;
  assert.deepEqual(ea.filter(e => e.type === 'cores').map(e => e.n), [2]);
  assert.deepEqual(ea.filter(e => e.type === 'heal').map(e => e.n), [10]);
  assert.ok(!a.crateAlive(crate));
  const b = new Street(emptyStreetState(), {rng: seq([.7, .5])});   // 1 lõi, không có bình
  const eb = b.punch(me, {x: 1, y: 0}).events;
  assert.deepEqual(eb.filter(e => e.type === 'cores').map(e => e.n), [1]);
  assert.ok(!eb.some(e => e.type === 'heal'));
  // Ngoài 1,5 ô thì hụt.
  const c = new Street();
  assert.equal(c.punch({x: crate.x - 3, y: crate.y}, {x: 1, y: 0}).hit, null);
});

test('rescuing a civilian takes 3 punches, gives 5 cores and reveals their chest; all 4 → allRescued', () => {
  const street = new Street(emptyStreetState(), {rng: seq([.5])});
  const all = [];
  for (const v of CIVILIANS) {
    const me = {x: v.x - 1, y: v.y};
    for (let i = 0; i < 3; i++) all.push(...street.punch(me, {x: 1, y: 0}).events);
    assert.ok(street.rescued(v));
    assert.ok(street.chestKnown(CHESTS.find(c => c.id === v.chest)), 'dân chỉ chỗ rương');
  }
  assert.equal(all.filter(e => e.type === 'rescue').length, 4);
  assert.equal(all.filter(e => e.type === 'cores').reduce((n, e) => n + e.n, 0), 20);
  assert.equal(all.filter(e => e.type === 'allRescued').length, 1);
});

test('the civilian under the burning car needs 3 punches within 4 seconds, else the fire flares and it restarts', () => {
  const street = new Street();
  const v = CIVILIANS.find(c => c.timed);
  const me = {x: v.x - 1, y: v.y};
  street.punch(me, {x: 1, y: 0});
  street.punch(me, {x: 1, y: 0});
  const ev = street.update(FIRE_WINDOW + .1, {x: 6, y: 37});
  assert.ok(ev.some(e => e.type === 'flare'));
  assert.equal(street.rescueHits(v), 0);
  for (let i = 0; i < 3; i++) { street.punch(me, {x: 1, y: 0}); street.update(1, {x: 6, y: 37}); }
  assert.ok(street.rescued(v));
});

test('hidden chests show only within 3 tiles or once revealed; opening gives 10–15 cores + an item; the stadium chest gives the hydraulic glove', () => {
  const street = new Street(emptyStreetState(), {rng: seq([.99, .0])});
  const chest = CHESTS.find(c => c.stadium);
  assert.ok(!street.chestVisible(chest, {x: chest.x + 4, y: chest.y}));
  assert.ok(street.chestVisible(chest, {x: chest.x + 2.5, y: chest.y}));
  const ev = street.punch({x: chest.x + 1, y: chest.y}, {x: -1, y: 0}).events;
  assert.deepEqual(ev.filter(e => e.type === 'cores').map(e => e.n), [15]);
  assert.deepEqual(ev.filter(e => e.type === 'item').map(e => e.id), ['sua-chua']);
  assert.deepEqual(ev.filter(e => e.type === 'glove').map(e => e.id), ['bua-thuy-luc']);
  assert.equal(bagCount(street.bag, 'sua-chua'), 1);
  assert.ok(!street.chestVisible(chest, {x: chest.x + 1, y: chest.y}), 'đã mở thì thôi hiện');
});

test('bag: 6 slots, stacks of 3; a full bag turns the chest item into 5 cores', () => {
  const bag = [];
  for (let i = 0; i < 4; i++) addToBag(bag, 'emp');
  assert.deepEqual(bag, [{id: 'emp', n: 3}, {id: 'emp', n: 1}]);
  for (let i = 0; i < 4; i++) assert.ok(addToBag(bag, 'chan-ion') || i === 3);
  while (bag.length < BAG_SLOTS) addToBag(bag, 'pin-qua-tai');
  const full = bag.map(s => ({...s, n: 3}));
  assert.equal(addToBag(full, 'sua-chua'), false);
  const st = emptyStreetState(); st.bag = full;
  const street = new Street(st, {rng: seq([.5])});
  const chest = CHESTS[1];
  const ev = street.punch({x: chest.x - 1, y: chest.y}, {x: 1, y: 0}).events;
  assert.ok(ev.some(e => e.type === 'bagFull'));
  assert.equal(ev.filter(e => e.type === 'cores').length, 2);
  assert.deepEqual(SHOP.map(id => ITEMS[id].price), [15, 20, 18, 12]);
});

test('patrol flashlight: 6-tile 60° cone fills the alert bar in 0.8 s (0.4 s within 2 tiles, 1.6 s and 4 tiles when sneaking)', () => {
  const at = (dx, dy, sneaking, seconds) => {
    const street = new Street();
    const p = pin(street, 'tuan-1', 10, 19.8, 0);
    let ev = [];
    for (let t = 0; t < seconds - 1e-9; t += .02) ev.push(...street.update(.02, {x: 10 + dx, y: 19.8 + dy}, {sneaking}));
    return {p, ev};
  };
  assert.equal(at(4, 0, false, .7).ev.length, 0);
  assert.ok(at(4, 0, false, .82).ev.some(e => e.type === 'detected'));
  assert.ok(at(1.5, 0, false, .42).ev.some(e => e.type === 'detected'), 'sát 2 ô: 0,4 giây');
  assert.equal(at(4, 0, true, 3).ev.length + at(5, 0, true, 3).ev.length, 1, 'lẻn: chỉ thấy tới 4 ô');
  assert.equal(at(3, 0, true, 1.5).ev.length, 0);
  assert.ok(at(3, 0, true, 1.62).ev.some(e => e.type === 'detected'));
  assert.equal(at(3, 3, false, 3).ev.length, 0, 'ngoài góc 60°');
  assert.equal(at(-2, 0, false, 3).ev.length, 0, 'sau lưng');
  // Ra khỏi nón thì thanh tụt dần.
  const street = new Street();
  const p = pin(street, 'tuan-1', 10, 19.8, 0);
  for (let t = 0; t < .6; t += .02) street.update(.02, {x: 13, y: 19.8});
  const high = p.meter;
  for (let t = 0; t < .6; t += .02) street.update(.02, {x: 5, y: 19.8});
  assert.ok(p.meter < high && p.meter > 0);
  assert.ok(Math.abs(high - p.meter - .6 * DETECT.decay) < 1e-6);
});

test('walls block the flashlight', () => {
  const street = new Street(emptyStreetState(), {los: () => true});
  pin(street, 'tuan-1', 10, 19.8, 0);
  let ev = [];
  for (let t = 0; t < 2; t += .02) ev.push(...street.update(.02, {x: 12, y: 19.8}));
  assert.equal(ev.length, 0);
});

test('takedown: from behind within 1.5 tiles, undetected → one punch, 6 cores; punching from the front starts a fight', () => {
  const street = new Street();
  pin(street, 'tuan-1', 10, 19.8, 0);
  assert.equal(street.takedownTarget({x: 9, y: 19.8})?.id, 'tuan-1');
  assert.equal(street.takedownTarget({x: 8, y: 19.8}), null, 'xa hơn 1,5 ô');
  assert.equal(street.takedownTarget({x: 11, y: 19.8}), null, 'đứng trước mặt');
  const ev = street.punch({x: 9, y: 19.8}, {x: 1, y: 0}).events;
  assert.deepEqual(ev.map(e => e.type), ['takedown', 'cores']);
  assert.equal(ev[1].n, 6);
  assert.equal(street.state.patrols['tuan-1'], 'down');
  assert.equal(street.activePatrols().length, 4);
  const other = new Street();
  pin(other, 'tuan-1', 10, 19.8, 0);
  const front = other.punch({x: 11, y: 19.8}, {x: -1, y: 0}).events;
  assert.equal(front[0].type, 'detected');
});

test('patrols walk their route and turn around at the ends, looking where they go', () => {
  const street = new Street();
  const p = street.patrols.find(q => q.id === 'tuan-1');
  p.d = 0; p.dir = 1; p.pause = 0;
  street.update(1, {x: 100, y: 60});
  assert.ok(Math.abs(p.x - (5.2 + p.speed)) < 1e-6);
  assert.ok(Math.abs(p.facing) < 1e-6, 'đi sang phải thì nhìn sang phải');
  street.update(30, {x: 100, y: 60});
  assert.equal(p.dir, -1);
  assert.ok(Math.abs(Math.abs(p.facing) - Math.PI) < 1e-6, 'quay đầu nhìn sang trái');
});

test('alarm: the next checkpoint gets one extra gunner paired with its first lone melee; at most one per checkpoint', () => {
  assert.deepEqual(alarmWave(['xung-kich', 'khien', 'lien-hoan']), [['xung-kich', 'sung'], 'khien', 'lien-hoan']);
  assert.deepEqual(alarmWave(['sung', ['xung-kich', 'sung'], 'khien']), ['sung', ['xung-kich', 'sung'], ['khien', 'sung']]);
  assert.deepEqual(alarmWave([['nang', 'sung'], 'boss']), [['nang', 'sung'], 'sung', 'boss']);
  const run = new Stage1Run();
  const street = new Street(run.street);
  assert.ok(street.addAlarm('chot-1'));
  assert.equal(street.addAlarm('chot-1'), false);
  assert.equal(run.total, 17);
  const g = new Combat(0, {seed: 1});
  run.enter(g);
  assert.equal(g.total, 4);
  assert.equal(g.alive().length, 2, 'lính súng ghép cặp với binh xung kích đầu tiên');
  assert.match(g.message, /BÁO ĐỘNG/);
  // Báo động ở cổng: lựa chọn diễn ra sau 3 tên.
  run.street.alarms.push('cong');
  run.index = 3;
  run.enter(g);
  assert.equal(g.choiceAfterKill, 3);
});

test('a detected patrol is a one-enemy fight on the spot: not counted in the 16, cores banked, no heal, retry with ≥50 HP', () => {
  const run = new Stage1Run();
  const g = new Combat(0, {seed: 4});
  run.hp = 70;
  run.enterPatrol(g, PATROLS[2]);
  assert.deepEqual(g.alive().map(e => e.type), ['sung']);
  assert.equal(run.kills(g), 0);
  g.hp = 1; advance(g, 30);
  assert.equal(g.phase, 'lost');
  run.hp = 20; run.entryHp = 20;
  run.retry(g);
  assert.equal(g.hp, 50);
  assert.deepEqual(g.alive().map(e => e.type), ['sung']);
  for (const e of g.alive()) g.damageEnemy(e, e.hp);
  assert.equal(g.phase, 'won');
  const r = run.clear(g);
  assert.deepEqual(r, {patrol: true, id: 'tuan-3'});
  assert.equal(run.cores, 3);
  assert.equal(run.hp, 50, 'không hồi máu như phá chốt');
  assert.equal(run.street.patrols['tuan-3'], 'beaten');
  assert.equal(run.index, 0, 'không qua chốt');
  assert.equal(run.kills(g), 0);
});

test('the street (broken crates, rescues, chests, patrols, alarms, bag) survives Chơi tiếp; junk is dropped', () => {
  const storage = memoryStorage();
  const p = new Progress(storage);
  const run = new Stage1Run();
  const street = new Street(run.street, {rng: seq([.5])});
  const crate = CRATES[3];
  street.punch({x: crate.x - 1, y: crate.y}, {x: 1, y: 0});
  street.addAlarm('chot-2');
  street.setPatrol('tuan-2', 'down');
  addToBag(street.bag, 'emp');
  p.saveStage1(run);
  const key = Object.keys(storage.data)[0];
  const raw = JSON.parse(storage.data[key]);
  raw.stage1.street.broken.push('khong-co-that');
  raw.stage1.street.bag.push({id: 'bom-nguyen-tu', n: 9});
  storage.setItem(key, JSON.stringify(raw));
  const back = new Stage1Run();
  new Progress(storage).restoreStage1(back);
  assert.deepEqual(back.street.broken, [crate.id]);
  assert.deepEqual(back.street.alarms, ['chot-2']);
  assert.equal(back.street.patrols['tuan-2'], 'down');
  assert.deepEqual(back.street.bag, [{id: 'sua-chua', n: 1}, {id: 'emp', n: 1}], 'mỗi lần chơi có sẵn 1 Bình sửa chữa');
  assert.equal(back.total, 17);
  const again = new Street(back.street);
  assert.equal(again.activePatrols().length, 4);
  assert.ok(!again.crateAlive(crate));
});

test('gloves unlock forever: 5 takedowns over all runs gives the jet glove; sanitizeStreet tolerates garbage', () => {
  const storage = memoryStorage();
  const p = new Progress(storage);
  for (let i = 0; i < 4; i++) p.count('takedowns');
  assert.equal(p.hasGlove('phan-luc'), false);
  p.count('takedowns');
  assert.equal(p.hasGlove('phan-luc'), true);
  assert.equal(p.unlockGlove('phan-luc'), null, 'mở rồi thì thôi');
  assert.ok(p.unlockGlove('tesla'));
  assert.ok(new Progress(storage).hasGlove('tesla'));
  assert.deepEqual(sanitizeStreet('rác'), emptyStreetState());
  assert.deepEqual(sanitizeStreet({cars: {'xe-a1': 99}, patrols: {'tuan-1': 'bay'}}).cars, {'xe-a1': 3});
  assert.equal(STAGE1_ENCOUNTERS.length, 4);
});
