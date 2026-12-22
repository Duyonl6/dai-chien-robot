// Hình vẽ tay Flow thay chi tiết dựng bằng code (phiếu ngoài: claude/ve-lai-chi-tiet-code, 22/12).
// Kiểm phần thuần của public/hand-art.js: chọn khung theo trạng thái trận và đủ file hình.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {
  HAND_ART, HAND_META, HAND_SIZE, ENEMY_HAND_ART, ENEMY_ART_SCALE, TRUCK_CELL,
  generatorCell, truckCell, saboteurPose, projectileArt, flameFrame
} from '../public/hand-art.js';
import {Stage2Battle} from '../public/stage2-battle.js';

const assets = name => fileURLToPath(new URL(`../public/assets/${name}`, import.meta.url));

test('Hình vẽ tay: mọi file khai báo đều có trong public/assets', () => {
  const files = [...Object.values(HAND_ART), ...Object.values(HAND_META), ...Object.values(ENEMY_HAND_ART)];
  assert.equal(files.length, 25);
  for (const f of files) assert.ok(existsSync(assets(f)), `thiếu ${f}`);
});

test('Hình vẽ tay: thông số lưới máy phát và xe pháo đọc được, chân nằm trong ô', () => {
  for (const [key, file] of Object.entries(HAND_META)) {
    const m = JSON.parse(readFileSync(assets(file), 'utf8'));
    assert.equal(m.cols * m.rows, 6, key);
    assert.ok(m.cellW > 0 && m.cellH > 0, key);
    assert.ok(m.footX > 0 && m.footX < m.cellW, key);
    assert.ok(m.footY > m.cellH * 0.5 && m.footY <= m.cellH, key);
    assert.ok(m.bodyW > 0 && m.bodyW <= m.cellW, key);
  }
  const [x0, x1, y0, y1] = HAND_SIZE.barSlot;
  assert.ok(0 < x0 && x0 < x1 && x1 < 1 && 0 < y0 && y0 < y1 && y1 < 1);
});

test('Máy phát: hình theo độ bền (mục 5.4) và đèn theo tiến độ khởi động (mục 5.2)', () => {
  assert.deepEqual(generatorCell(1, 0), {col: 0, row: 0});
  assert.deepEqual(generatorCell(0.61, 49), {col: 0, row: 0});
  assert.deepEqual(generatorCell(0.6, 50), {col: 1, row: 1});
  assert.deepEqual(generatorCell(0.31, 100), {col: 1, row: 1});
  assert.deepEqual(generatorCell(0.3, 75), {col: 2, row: 1});
  assert.deepEqual(generatorCell(0), {col: 2, row: 0});
});

test('Xe pháo: khung theo trạng thái (ngắm, bắn, két mở, húc, xác)', () => {
  const base = {state: 'approach', truckPhase: 1, radiatorUntil: 0, clock: 0};
  const at = (over, time = 10) => truckCell({...base, ...over}, time);
  assert.equal(at({}), TRUCK_CELL.drive);
  assert.equal(at({state: 'windup'}), TRUCK_CELL.aim);
  assert.equal(at({state: 'firing'}), TRUCK_CELL.fire);
  assert.equal(at({state: 'recover', clock: 0.1}), TRUCK_CELL.fire);
  assert.equal(at({state: 'recover', clock: 0.5}), TRUCK_CELL.drive);
  assert.equal(at({state: 'windup', radiatorUntil: 12}), TRUCK_CELL.planted, 'két mở thắng mọi trạng thái còn sống');
  assert.equal(at({state: 'windup', radiatorUntil: 9}), TRUCK_CELL.aim, 'két đã đóng');
  assert.equal(at({truckPhase: 2, state: 'charge'}), TRUCK_CELL.ram);
  assert.equal(at({truckPhase: 2, state: 'windup'}), TRUCK_CELL.ram);
  assert.equal(at({truckPhase: 2, state: 'recover'}), TRUCK_CELL.drive);
  assert.equal(at({state: 'dead', radiatorUntil: 12}), TRUCK_CELL.wreck);
});

test('Xe pháo: chạy luật thật, khung vẽ tay đi đúng ngắm → bắn và sang pha 2 là húc', () => {
  const b = new Stage2Battle({seed: 11, wave: ['xe-phao']});
  b.start(); b.skipIntro();
  const e = b.enemies.find(x => x.def.truck);
  const seen = new Set();
  for (let t = 0; t < 20; t += 0.02) { b.tick(0.02); if (e.truckPhase === 1) seen.add(truckCell(e, b.time)); }
  assert.ok(seen.has(TRUCK_CELL.aim), 'phải có lúc ngắm');
  assert.ok(seen.has(TRUCK_CELL.fire), 'phải có lúc bắn');
  b.damageTruck(e, e.hp - e.p2At, {});
  assert.equal(e.truckPhase, 2);
  assert.equal(truckCell(e, b.time), TRUCK_CELL.ram, 'vừa sang pha 2 là xe lao tới');
});

test('Kẻ phá hoại: ngã, choáng, cúi đặt mìn 0,45 giây rồi về tư thế chạy', () => {
  const e = {uid: 7, state: 'run', staggerUntil: 0};
  const mines = [{uid: 7, plantedAt: 5, explodeAt: 10}, {uid: 3, plantedAt: 1, explodeAt: 6}];
  assert.equal(saboteurPose(e, mines, 5.2, 'walk'), 'attack');
  assert.equal(saboteurPose(e, mines, 5.5, 'walk'), 'walk');
  assert.equal(saboteurPose(e, [], 5.2, 'idle'), 'idle');
  assert.equal(saboteurPose({...e, staggerUntil: 6}, mines, 5.2, 'walk'), 'crouch');
  assert.equal(saboteurPose({...e, state: 'dead'}, mines, 5.2, 'walk'), 'down');
});

test('Đạn và lửa: chọn hình đạn, khung lửa lệch pha mà vẫn nằm trong dải', () => {
  assert.equal(projectileArt({}), 'shot');
  assert.equal(projectileArt({big: true}), 'bigShot');
  assert.equal(projectileArt({big: true, back: true}), 'shotBack');
  for (const t of [0, 0.37, 5.9, 123.4]) for (const seed of [0, 1.5, -2.2, 9]) {
    const i = flameFrame(t, seed, 7);
    assert.ok(Number.isInteger(i) && i >= 0 && i < 7);
  }
  assert.notEqual(flameFrame(0, 0, 7), flameFrame(0, 0.5, 7), 'hai thùng lửa không cháy cùng khung');
  assert.equal(flameFrame(1, 1, 0), 0);
  assert.equal(ENEMY_ART_SCALE['pha-hoai'] > 0.8, true);
});
