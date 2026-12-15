// Rải cụm địch Màn 1 ngẫu nhiên dọc đường tới đích, Tướng Gác Cổng ở cuối cổng thành.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap} from '../public/city-map.js';
import {Street, STATIONS} from '../public/street.js';
import {Combat} from '../public/game-core.js';
import {Stage1Run, RETRY_MIN_HP} from '../public/stage1-run.js';
import {Stage1Road, generateRoadSquads, ROAD_BANDS, ROAD_TRIGGER_RANGE} from '../public/stage1-road.js';

function advance(g, s) { for (let t = 0; t < s - 1e-7; t += .02) g.tick(Math.min(.02, s - t)); }
function slayAll(g) {
  if (g.phase === 'intro') g.skipIntro();
  const alive = g.alive();
  const boss = alive.find(e => e.def.boss);
  for (const e of alive) if (!e.def.boss) g.damageEnemy(e, e.hp);
  if (boss && boss.plates) { boss.plates = 0; boss.state = 'kneel'; boss.clock = 99; }
  else if (boss && boss.mode === 'melee' && !boss.addQueue.length) g.damageEnemy(boss, boss.hp);
}

test('generateRoadSquads rải ngẫu nhiên dọc đường theo seed, không chạm tường/đồ vật/trạm tiếp tế', () => {
  const street = new Street();
  const city = new CityMap({headless: true});
  city.extraBlock = (x, y) => street.blocks(x, y);
  const opts = {blocked: (x, y) => city.blocked(x, y), streetBlocks: (x, y) => street.blocks(x, y)};

  const a = generateRoadSquads(101, opts);
  const b = generateRoadSquads(202, opts);
  const aRepeat = generateRoadSquads(101, opts);

  assert.equal(a.length, 7, '2 cụm chặng 1 + 2 cụm chặng 2 + 2 cụm chặng 3 + 1 cụm quảng trường cổng');
  assert.deepEqual(a, aRepeat, 'cùng seed ra vị trí giống nhau');
  assert.notDeepEqual(a.map(s => [s.x, s.y]), b.map(s => [s.x, s.y]), 'seed khác nhau rải vị trí khác nhau');

  for (const sq of a) {
    const band = ROAD_BANDS[sq.encounter];
    assert.ok(sq.x >= band.x0 && sq.x <= band.x1, `${sq.id} nằm trong dải X của ${sq.encounter}`);
    assert.equal(city.blocked(sq.x, sq.y), false, `${sq.id} không nằm trong vật cản bản đồ`);
    assert.equal(street.blocks(sq.x, sq.y), false, `${sq.id} không nằm trong đồ vật phố`);
    for (const st of STATIONS) {
      assert.ok(Math.hypot(sq.x - st.x, sq.y - st.y) >= 3.2, `${sq.id} không đè trạm ${st.id}`);
    }
    assert.ok(!sq.group.includes('boss'), 'Tướng Gác Cổng không rải giữa đường mà luôn ở cuối cổng thành');
  }
});

test('đánh cụm dọc đường tăng kills mượt, tới barie chốt chỉ còn cụm cuối và tổng vẫn đủ 16', () => {
  const run = new Stage1Run();
  const road = new Stage1Road();
  road.reset(42);
  const g = new Combat(4, {seed: 7});

  // Đụng 2 cụm dọc đường của chặng 1
  const sq1 = road.squads.find(s => s.id === 'chot-1-duong-1');
  const sq2 = road.squads.find(s => s.id === 'chot-1-duong-2');
  assert.equal(road.triggerAt({x: sq1.x - 1, y: sq1.y}, 'chot-1')?.id, sq1.id);
  assert.equal(road.triggerAt({x: sq1.x - ROAD_TRIGGER_RANGE - 2, y: sq1.y}, 'chot-1'), null);

  road.enterSquad(run, g, sq1);
  slayAll(g); advance(g, 1.2);
  assert.equal(g.phase, 'won');
  road.clearSquad(run, g);
  assert.equal(road.totalKills(run, g), 1);

  road.enterSquad(run, g, sq2);
  slayAll(g); advance(g, 1.2);
  road.clearSquad(run, g);
  assert.equal(road.totalKills(run, g), 2);

  // Tới barie chốt 1: chỉ còn 1 địch cuối ('lien-hoan')
  assert.deepEqual(road.remainingWave(run, run.current), ['lien-hoan']);
  road.enterCheckpoint(run, g);
  assert.equal(g.kills, 2);
  assert.equal(g.enemies[0].type, 'lien-hoan');
  slayAll(g); advance(g, 1.2);
  assert.equal(g.phase, 'won');
  run.clear(g);
  road.completeCheckpoint('chot-1', 0, 0);
  assert.equal(road.totalKills(run, g), 3);
});

test('hạ cặp gác đường trước cổng thành thì tới cổng vào thẳng lựa chọn rồi đấu Tướng Gác Cổng (đủ 16/16)', () => {
  const run = new Stage1Run();
  const road = new Stage1Road();
  road.reset(99);
  const g = new Combat(4, {seed: 9});

  // Qua nhanh 3 chốt đầu (đi vòng tới thẳng barie → gom đủ địch của từng chốt)
  for (let i = 0; i < 3; i++) {
    const id = run.current.id;
    road.enterCheckpoint(run, g);
    while (g.phase === 'playing') { slayAll(g); if (g.phase !== 'won') advance(g, 1.2); }
    run.clear(g);
    road.completeCheckpoint(id, 0, 0);
  }
  assert.equal(run.current.id, 'cong');
  assert.equal(road.totalKills(run, g), 11);

  // Hạ cặp gác đường ở quảng trường trước cổng
  const gateRoad = road.squads.find(s => s.encounter === 'cong');
  road.enterSquad(run, g, gateRoad);
  while (g.phase === 'playing') { slayAll(g); if (g.phase !== 'won') advance(g, 1.2); }
  road.clearSquad(run, g);
  assert.equal(road.totalKills(run, g), 13);

  // Tới cổng thành: vào thẳng bảng lựa chọn → chọn xong ra Tướng Gác Cổng ở cuối
  road.enterCheckpoint(run, g);
  assert.equal(g.phase, 'choice');
  assert.equal(g.choose('engineers'), true);
  assert.equal(g.phase, 'intro');
  assert.equal(g.boss?.def.boss, true);

  for (let i = 0; i < 400 && ['playing', 'intro'].includes(g.phase); i++) {
    slayAll(g);
    if (g.phase !== 'won') advance(g, 0.5);
  }
  assert.equal(g.phase, 'won');
  run.clear(g);
  road.completeCheckpoint('cong', 0, 0);
  assert.equal(run.finished, true);
  assert.equal(road.totalKills(run, g), 16);
});

test('thua cụm dọc đường thì thử lại đúng cụm đó với tối thiểu 50 máu và giữ cụm đã hạ', () => {
  const run = new Stage1Run();
  const road = new Stage1Road();
  road.reset(77);
  const g = new Combat(4, {seed: 5});

  const sq1 = road.squads.find(s => s.id === 'chot-1-duong-1');
  const sq2 = road.squads.find(s => s.id === 'chot-1-duong-2');
  road.enterSquad(run, g, sq1);
  slayAll(g); advance(g, 1.2);
  road.clearSquad(run, g);

  run.hp = 25;
  road.enterSquad(run, g, sq2);
  advance(g, 60);
  assert.equal(g.phase, 'lost');

  road.retrySquad(run, g);
  assert.equal(g.phase, 'playing');
  assert.equal(g.hp, RETRY_MIN_HP);
  assert.equal(road.activeSquad.id, sq2.id);
  assert.equal(sq1.cleared, true);
  assert.equal(road.totalKills(run, g), 1);
});
