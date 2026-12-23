// 23/12/2026 · Tự đi kẹt cạnh cột đèn: đường gốc chỉ kiểm tâm ô, đoạn nối giữa hai ô bị cột chắn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap} from '../public/city-map.js';
import {Street} from '../public/street.js';
import {Stage1Run} from '../public/stage1-run.js';
import {routeFromNearby} from '../public/route-unstick.js';

function city(...cleared) {
  const c = new CityMap({headless: true});
  const street = new Street(new Stage1Run().street, {los: () => false});
  c.extraBlock = (x, y) => street.blocks(x, y);
  for (const id of cleared) c.clearEncounter(id);
  return c;
}
const go = c => routeFromNearby(c, () => c.routeToObjective());
// Bấm "Đến chốt kế" một lần rồi để Ronaldo tự đi.
function walk(c, seconds = 60) {
  const z = c.encounters[c.activeEncounter()].zone;
  assert.ok(go(c));
  for (let t = 0; t < seconds && c.path.length; t += 1 / 60) c.move(1 / 60, 0, 0);
  return Math.hypot(c.player.x - z.x, c.player.y - z.y);
}

test('chỗ kẹt (42,4; 40,5) cạnh cột đèn: đường gốc đứng im, đường mới đi tới chốt', () => {
  const old = city('chot-1');
  old.player = {x: 42.4, y: 40.5};
  assert.ok(old.routeToObjective());
  for (let t = 0; t < 20 && old.path.length; t += 1 / 60) old.move(1 / 60, 0, 0);
  assert.ok(Math.hypot(old.player.x - 42.4, old.player.y - 40.5) < 1, 'tái hiện lỗi của đường gốc');
  const c = city('chot-1');
  c.player = {x: 42.4, y: 40.5};
  assert.ok(walk(c) < 0.3, `còn cách chốt, đứng ở ${c.player.x.toFixed(1)},${c.player.y.toFixed(1)}`);
});

test('mọi ô cạnh đoạn nối bị chắn đều tự đi tới được chốt, bấm một lần', () => {
  const c = city('chot-1', 'chot-2', 'chot-3');
  const starts = [];
  for (let y = 0.5; y < c.height; y++) for (let x = 0.5; x < c.width; x++) {
    if (c.blocked(x, y)) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (c.blocked(x + dx, y + dy)) continue;
      let hit = false;
      for (let i = 1; i < 20 && !hit; i++) hit = c.blocked(x + dx * i / 20, y + dy * i / 20);
      if (hit) starts.push({x, y}, {x: x + dx, y: y + dy});
    }
  }
  assert.ok(starts.length > 20, 'bản đồ phải còn đoạn nối bị chắn để kiểm');
  for (const s of starts) {
    c.player = {...s};
    if (!go(c)) continue;                      // ô bị quây kín, không có đường nào
    assert.ok(walk(c) < 0.3, `kẹt khi xuất phát từ ${s.x},${s.y}, dừng ở ${c.player.x.toFixed(1)},${c.player.y.toFixed(1)}`);
  }
});
