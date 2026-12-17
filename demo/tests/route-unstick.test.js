// 17/12/2026 · Nút "Đến chốt kế" (và nhấp chuột để đi) không làm gì khi Ronaldo đứng ở góc nhà:
// tìm đường trong city-map.js (khoá) xuất phát từ tâm ô đang đứng, ô đó và 4 ô kề đều bị chặn → không ra đường.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap} from '../public/city-map.js';
import {routeFromNearby} from '../public/route-unstick.js';

const CORNER = {x: 30.929, y: 65.2166};   // chỗ bot bị kẹt khi chơi hết Màn 1 (sau trận dọc đường chốt 2)

test('góc nhà (30.93, 65.22): tìm đường gốc thất bại, routeFromNearby vẫn ra đường tới chốt', () => {
  const c = new CityMap({headless: true});
  c.clearEncounter('chot-1');            // đúng lúc kẹt: chốt 1 đã phá, đang đi tới chốt 2
  c.player = {...CORNER};
  assert.equal(c.activeEncounter(), 'chot-2');
  assert.equal(c.routeToObjective(), false, 'tái hiện lỗi: tìm đường gốc không ra');
  const player = c.player;
  assert.equal(routeFromNearby(c, () => c.routeToObjective()), true);
  assert.equal(c.player, player, 'giữ nguyên đối tượng player');
  assert.deepEqual({...c.player}, CORNER, 'không dịch chuyển Ronaldo');
  assert.ok(c.path.length > 5);
  const first = c.path[0];
  assert.ok(Math.hypot(first.x - CORNER.x, first.y - CORNER.y) <= 2.9, 'điểm đầu là ô trống ngay cạnh');
  assert.equal(c.blocked(first.x, first.y), false, 'điểm đầu là ô trống');
});

test('Ronaldo đi theo đường mới thật sự rời được góc nhà', () => {
  const c = new CityMap({headless: true});
  c.clearEncounter('chot-1');
  c.player = {...CORNER};
  assert.ok(routeFromNearby(c, () => c.routeToObjective()));
  for (let t = 0; t < 3; t += 1 / 30) c.move(1 / 30, 0, 0);
  const moved = Math.hypot(c.player.x - CORNER.x, c.player.y - CORNER.y);
  assert.ok(moved > 1.5, `phải đi được ít nhất 1,5 ô trong 3 giây (đi ${moved.toFixed(2)})`);
});

test('chỗ bình thường: dùng đúng đường gốc, không đổi gì', () => {
  const a = new CityMap({headless: true}), b = new CityMap({headless: true});
  a.player = {x: 15, y: 37}; b.player = {x: 15, y: 37};
  assert.ok(a.routeToObjective());
  assert.ok(routeFromNearby(b, () => b.routeToObjective()));
  assert.deepEqual(b.path, a.path);
});

test('không có ô trống nào đi thẳng tới được thì vẫn báo thất bại, không dịch chuyển Ronaldo', () => {
  const c = new CityMap({headless: true});
  c.player = {x: 15, y: 37};
  c.extraBlock = (x, y) => Math.hypot(x - 15, y - 37) > 0.3 && Math.hypot(x - 15, y - 37) < 4;
  assert.equal(routeFromNearby(c, () => c.routeToObjective()), false);
  assert.deepEqual({...c.player}, {x: 15, y: 37});
});
