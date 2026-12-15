// Kiểm tra chiến đấu di chuyển tự do 2D (Stage1Arena) và hệ thống địch lang thang/spawn ngẫu nhiên (Stage1Road).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CityMap} from '../public/city-map.js';
import {Street, STATIONS} from '../public/street.js';
import {Combat} from '../public/game-core.js';
import {Stage1Run} from '../public/stage1-run.js';
import {Stage1Road, MAX_ROAMERS_PER_ZONE} from '../public/stage1-road.js';
import {Stage1Arena, worldToCombatDist} from '../public/stage1-arena.js';

const HERE = dirname(fileURLToPath(import.meta.url));

test('Stage1Arena: Ronaldo di chuyển tự do trong trận, địch cận chiến tự đuổi bám và quay mặt 360°', () => {
  const city = new CityMap({headless: true});
  const g = new Combat(1, {wave: ['xung-kich'], seed: 1});
  g.start();
  const arena = new Stage1Arena();
  city.player = {x: 15, y: 37};
  arena.begin(city.player, g, {x: 19, y: 37});

  const foe = g.enemies[0];
  const p0 = {...arena.posOf(foe)};
  assert.ok(p0.x > city.player.x);

  // Giữ phím chạy sang trái (mx = -1): Ronaldo dịch chuyển thật trên bản đồ
  const startPlayer = {...city.player};
  for (let i = 0; i < 15; i++) {
    arena.step(0.05, {
      player: city.player, combat: g, mx: -1, my: 0,
      movePlayer: (dt, h, v, sp) => city.move(dt, h, v, sp),
      blocked: (x, y) => city.blocked(x, y)
    });
  }
  assert.ok(Math.hypot(city.player.x - startPlayer.x, city.player.y - startPlayer.y) > 1.5, 'Ronaldo phải di chuyển thật');
  assert.ok(arena.posOf(foe).x < p0.x, 'địch cận chiến phải tự chạy đuổi bám theo Ronaldo');

  // Vòng sang bên phải phía sau địch: hướng quay mặt của địch và Ronaldo đổi chiều chuẩn
  city.player = {x: arena.posOf(foe).x + 2.5, y: arena.posOf(foe).y - 1.5};
  arena.step(0.05, {player: city.player, combat: g, mx: 0, my: 0, movePlayer: () => {}, blocked: () => false});
  assert.equal(arena.posOf(foe).facingLeft, false, 'Ronaldo ở bên phải → địch quay mặt sang phải');
  assert.equal(arena.playerFacingLeft, true, 'địch ở bên trái → Ronaldo quay mặt sang trái');
  const realD = Math.hypot(arena.posOf(foe).x - city.player.x, arena.posOf(foe).y - city.player.y);
  assert.equal(foe.distance, worldToCombatDist(realD));
});

test('Stage1Arena: lướt (dash) dịch chuyển thật và Sóng xung kích đẩy/hút tọa độ thực 2D', () => {
  const city = new CityMap({headless: true});
  const g = new Combat(1, {wave: ['xung-kich'], seed: 2});
  g.start();
  const arena = new Stage1Arena();
  city.player = {x: 15, y: 37};
  arena.begin(city.player, g, {x: 16.5, y: 37});

  const beforeDash = {...city.player};
  g.dash('left');
  for (let i = 0; i < 6; i++) {
    arena.step(0.04, {
      player: city.player, combat: g, mx: 0, my: 0,
      movePlayer: (dt, h, v, sp) => city.move(dt, h, v, sp),
      blocked: (x, y) => city.blocked(x, y)
    });
  }
  assert.ok(Math.hypot(city.player.x - beforeDash.x, city.player.y - beforeDash.y) > 0.8, 'lướt phải dịch chuyển thật trên map');

  // Cho hết thời gian lướt (chạy đồng bộ tick + arena.step như game thật) rồi tung Sóng xung kích
  for (let i = 0; i < 12; i++) {
    g.tick(0.05);
    arena.step(0.05, {player: city.player, combat: g, movePlayer: () => {}, blocked: () => false});
  }
  const foe = g.enemies[0];
  arena.positions.get(foe.uid).x = city.player.x + 1.5;
  arena.positions.get(foe.uid).y = city.player.y;
  arena.step(0.02, {player: city.player, combat: g, movePlayer: () => {}, blocked: () => false});
  const dBefore = Math.hypot(arena.posOf(foe).x - city.player.x, arena.posOf(foe).y - city.player.y);
  assert.equal(g.pulse(), true);
  arena.step(0.02, {player: city.player, combat: g, movePlayer: () => {}, blocked: () => false});
  const dAfter = Math.hypot(arena.posOf(foe).x - city.player.x, arena.posOf(foe).y - city.player.y);
  assert.ok(dAfter > dBefore + 1.0, 'sóng xung kích phải đẩy tọa độ thật của địch ra xa');
});

test('Stage1Road: rải thêm 12 cụm địch lang thang khắp 4 khu, tự đi tuần và sinh thêm có giới hạn', () => {
  const street = new Street();
  const city = new CityMap({headless: true});
  city.extraBlock = (x, y) => street.blocks(x, y);
  const road = new Stage1Road({blocked: (x, y) => city.blocked(x, y), streetBlocks: (x, y) => street.blocks(x, y)});
  road.reset(555);

  assert.equal(road.roamers.length, 12, 'mỗi khu 3 cụm lang thang × 4 khu');
  for (const r of road.roamers) {
    assert.equal(city.blocked(r.x, r.y), false);
    assert.equal(street.blocks(r.x, r.y), false);
    for (const st of STATIONS) assert.ok(Math.hypot(r.x - st.x, r.y - st.y) >= 3.2);
  }

  // Tick thời gian: địch lang thang tự di chuyển và sinh thêm tới đúng trần MAX_ROAMERS_PER_ZONE (4/khu)
  const r0 = road.roamers[0];
  r0.pause = 0;
  const x0 = r0.x, y0 = r0.y;
  road.spawnTimer = 0.05;
  const spawned = road.tick(0.2, {x: 8, y: 37}, 'chot-1');
  assert.ok(Math.hypot(r0.x - x0, r0.y - y0) > 0.05, 'địch lang thang tự di chuyển');
  assert.ok(spawned, 'sinh thêm 1 cụm địch lang thang khi hết spawnTimer');
  const inZone1 = road.roamers.filter(q => !q.cleared && q.encounter === 'chot-1').length;
  assert.equal(inZone1, MAX_ROAMERS_PER_ZONE);

  // Đã chạm trần 4 cụm/khu → không sinh tràn
  road.spawnTimer = 0.05;
  assert.equal(road.tick(0.2, {x: 8, y: 37}, 'chot-1'), null);
});

test('hạ địch lang thang cộng lõi và không làm lệch tổng 16 địch chính; index.html cập nhật phím C và WASD', () => {
  const run = new Stage1Run();
  const road = new Stage1Road();
  road.reset(88);
  const g = new Combat(1, {seed: 3});

  const roamer = road.roamers[0];
  road.enterSquad(run, g, roamer);
  for (const e of g.alive()) g.damageEnemy(e, e.hp);
  for (let t = 0; t < 1.2; t += 0.02) g.tick(0.02);
  assert.equal(g.phase, 'won');

  const coresBefore = run.cores;
  const res = road.clearSquad(run, g);
  assert.equal(res.kind, 'roamer');
  assert.ok(run.cores > coresBefore, 'hạ địch lang thang được thưởng lõi');
  assert.equal(road.totalKills(run, g), 0, 'không cộng nhầm vào bộ đếm 16 địch mục tiêu chính');
  assert.equal(road.bonusKills, roamer.enemies);

  const html = readFileSync(join(HERE, '../public/index.html'), 'utf8');
  assert.match(html, /data-key="c"/);
  assert.match(html, /WASD/);
});

test('nhiều cụm địch gần phát hiện Ronaldo tự nhập cuộc đồng thời và tự tấn công độc lập (không chỉ 1 tên đánh)', () => {
  const run = new Stage1Run();
  const road = new Stage1Road();
  road.reset(123);
  const g = new Combat(1, {seed: 11});
  const arena = new Stage1Arena();

  const sq1 = road.squads[0];
  const sq2 = road.squads[1];
  const player = {x: sq1.x - 1.8, y: sq1.y};
  road.enterSquad(run, g, sq1);
  arena.begin(player, g, sq1);
  assert.equal(g.alive().length, sq1.enemies);

  // Khi Ronaldo di chuyển gần cụm 2 có tầm nhìn -> cụm 2 tự động nhập cuộc
  player.x = sq2.x - 3.0;
  player.y = sq2.y;
  const near = road.detectNearby(player, 'chot-1', {los: () => false});
  assert.ok(near, 'phát hiện được cụm địch gần đó');
  const joined = road.joinSquad(g, near);
  assert.equal(joined.length, near.enemies);
  for (let i = 0; i < joined.length; i++) arena.placeEnemy(joined[i], player, () => false, near, i);
  assert.equal(g.alive().length, sq1.enemies + near.enemies);

  // Chạy 3 giây: kiểm tra cả hai địch đều chủ động vào windup / tấn công độc lập (không đứng nhìn đơ)
  const sawWindup = new Set();
  for (let i = 0; i < 60; i++) {
    arena.step(0.05, {player, combat: g, movePlayer: () => {}, blocked: () => false, los: () => false});
    g.tick(0.05);
    for (const e of g.enemies) if (e.state === 'windup' || e.state === 'firing') sawWindup.add(e.uid);
  }
  assert.ok(sawWindup.size >= 2, `ít nhất 2 địch phải chủ động vung đòn độc lập, thực tế ${sawWindup.size}`);
});
