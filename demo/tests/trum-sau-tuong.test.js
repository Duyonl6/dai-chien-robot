// 23/12/2026 · Duy báo: Tướng Gác Cổng đứng sau cổng thành mà hiện đè lên tháp và tường.
// Trùm trước đây vẽ sau mọi đồ vật; giờ xếp chiều sâu như mọi vật (sortWithBoss).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CityMap, sortIsometricDrawables} from '../public/city-map.js';
import {PICK_CITY_WALL} from '../public/wall-shadow.js';
import {sortDepth, sortWithBoss} from '../public/boss-overlap.js';

const R = 0.22;
const actor = (id, x, y, more = {}) => ({id, minX: x - R, maxX: x + R, minY: y - R, maxY: y + R, sortY: x + y, ...more});
const wallIds = new Set(new CityMap({headless: true}).props.filter(PICK_CITY_WALL).map(p => p.id));
const cityWall = o => wallIds.has(o.id);   // như cityWalls trong sprite-scene.js
const depth = list => sortDepth(list, cityWall);
const at = (list, id) => list.findIndex(o => o.id === id);

test('dọc cả bức tường thành: trùm đứng phía trong thì tháp, cổng và tường vẽ sau trùm', () => {
  const c = new CityMap({headless: true});
  const walls = c.props.filter(PICK_CITY_WALL).map(p => ({id: p.id, minX: p.minX, maxX: p.maxX, minY: p.minY, maxY: p.maxY, sortY: p.x + p.y}));
  assert.ok(walls.length > 10 && wallIds.has('city-gate'));
  let spots = 0;
  for (let y = 6; y < 63; y += 0.5) for (const x of [99, 101, 102.4, 103]) {
    if (c.blocked(x, y)) continue;
    spots++;
    const order = sortWithBoss([...walls, actor('__enemy9', x, y, {boss: true})], depth);
    const boss = at(order, '__enemy9');
    for (const w of walls) if (x + R <= w.minX) assert.ok(at(order, w.id) > boss, `trùm ở ${x},${y} đè lên ${w.id}`);
  }
  assert.ok(spots > 200);
});

const box = (l, t, r, b) => ({l, t, r, b});
const scene = () => {
  const boss = actor('__enemy9', 102, 40, {boss: true, screenBox: box(100, 100, 400, 420)});
  const player = actor('__player', 100.5, 40, {screenBox: box(180, 260, 280, 380)});
  const wall = {id: 'gate-wall-s0', minX: 103.5, maxX: 105, minY: 38, maxY: 42, sortY: 144, screenBox: box(150, 240, 500, 520)};
  return {boss, player, wall};
};

test('Ronaldo chồng lên trùm vẫn hiện trên trùm, nhưng tường phía ngoài che cả hai', () => {
  const {boss, player, wall} = scene();
  const order = sortWithBoss([wall, boss, player], sortIsometricDrawables).map(o => o.id);
  assert.deepEqual(order, ['__enemy9', '__player', 'gate-wall-s0']);
});

test('có nhà chắn giữa Ronaldo và trùm thì không kéo Ronaldo lên trước nhà', () => {
  const {boss, player, wall} = scene();
  const house = {id: 'house-x', minX: 101, maxX: 101.6, minY: 39, maxY: 41, sortY: 141, screenBox: box(160, 200, 300, 400)};
  const order = sortWithBoss([wall, boss, house, player], sortIsometricDrawables, o => o.id === 'house-x');
  assert.ok(at(order, '__player') < at(order, 'house-x'));
  assert.ok(at(order, 'house-x') < at(order, '__enemy9'));
});

test('không có trùm thì thứ tự giữ nguyên', () => {
  const {player, wall} = scene();
  assert.deepEqual(sortWithBoss([wall, player], sortIsometricDrawables), sortIsometricDrawables([wall, player]));
});

test('sprite-scene.js: trùm không còn được vẽ riêng sau cùng', () => {
  const src = readFileSync(new URL('../public/sprite-scene.js', import.meta.url), 'utf8');
  assert.match(src, /drawStreetLayers\(sortWithBoss\(objects/);
  assert.doesNotMatch(src, /bossItem\.draw\(\)/);
});

test('sortDepth: không dính tường thành thì cho đúng thứ tự của hàm gốc', () => {
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let round = 0; round < 200; round++) {
    const list = Array.from({length: 14}, (_, i) => {
      const x = rnd() * 12, y = rnd() * 12, w = rnd() * 2 + .2, h = rnd() * 2 + .2;
      return {id: i < 3 ? `__enemy${i}` : `prop-${i}`, minX: x, maxX: x + w, minY: y, maxY: y + h, sortY: x + y,
        screenBox: box((x - y) * 48 - 90, (x + y) * 24 - 160, (x - y) * 48 + 90, (x + y) * 24 + 20)};
    });
    assert.deepEqual(sortDepth(list).map(o => o.id), sortIsometricDrawables(list).map(o => o.id));
  }
});

test('ảnh Duy gửi: trùm đứng chếch bên trái tháp cổng thì tháp che trùm (hàm gốc cho trùm đè lên tháp)', () => {
  const c = new CityMap({headless: true});
  const g = c.props.find(p => p.kind === 'gate');
  const gate = {id: g.id, minX: g.minX, maxX: g.maxX, minY: g.minY, maxY: g.maxY, sortY: g.x + g.y};
  const boss = actor('__enemy9', g.minX - .6, g.maxY + .8, {boss: true});
  assert.deepEqual(sortIsometricDrawables([gate, boss]).map(o => o.id), [g.id, '__enemy9'], 'tái hiện lỗi');
  assert.deepEqual(sortWithBoss([gate, boss], list => sortDepth(list, o => o.id === g.id)).map(o => o.id), ['__enemy9', g.id]);
});
