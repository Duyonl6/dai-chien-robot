// Phiếu 01 · Hoàn thiện nốt giao diện Màn 1 (bản đồ nhỏ, tổng địch HUD).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectStreetMinimapMarkers} from '../public/sprite-scene.js';
import {Street, CIVILIANS, CHESTS, STATIONS, PATROLS, CHEST_SIGHT, CIVILIAN_SIGNAL} from '../public/street.js';
import {Stage1Run} from '../public/stage1-run.js';

const HERE = dirname(fileURLToPath(import.meta.url));

test('collectStreetMinimapMarkers trả về rỗng an toàn khi chưa có street', () => {
  assert.deepEqual(collectStreetMinimapMarkers(null, {x: 8, y: 37}), {
    stations: [], chests: [], civilians: [], patrols: []
  });
});

test('bản đồ nhỏ luôn có đủ 3 trạm tiếp tế và 5 lính tuần đang hoạt động', () => {
  const street = new Street();
  const m = collectStreetMinimapMarkers(street, {x: 8, y: 37});
  assert.deepEqual(m.stations.map(s => s.id), STATIONS.map(s => s.id));
  assert.deepEqual(m.patrols.map(p => p.id), PATROLS.map(p => p.id));

  // Lính tuần đã bị hạ gọn hoặc đánh bại sẽ biến mất khỏi bản đồ nhỏ.
  street.setPatrol('tuan-1', 'down');
  street.setPatrol('tuan-2', 'beaten');
  const p3 = street.patrols.find(p => p.id === 'tuan-3');
  p3.meter = 0.7;
  const m2 = collectStreetMinimapMarkers(street, {x: 8, y: 37});
  assert.deepEqual(m2.patrols.map(p => p.id), ['tuan-3', 'tuan-4', 'tuan-5']);
  assert.equal(m2.patrols.find(p => p.id === 'tuan-3').alert, true);
  assert.equal(m2.patrols.find(p => p.id === 'tuan-4').alert, false);
});

test('bản đồ nhỏ chỉ hiện dân còn kẹt trong tầm tín hiệu 12 ô và ẩn sau khi cứu', () => {
  const street = new Street();
  const danA = CIVILIANS[0];

  // Đứng xa hơn 12 ô: không hiện.
  const far = collectStreetMinimapMarkers(street, {x: danA.x + CIVILIAN_SIGNAL + 2, y: danA.y});
  assert.equal(far.civilians.some(v => v.id === danA.id), false);

  // Tới gần trong 12 ô: hiện chấm trắng.
  const near = collectStreetMinimapMarkers(street, {x: danA.x + CIVILIAN_SIGNAL - 1, y: danA.y});
  assert.equal(near.civilians.some(v => v.id === danA.id), true);

  // Sau khi đã cứu: ẩn dù đứng ngay bên cạnh.
  street.state.rescued.push(danA.id);
  const after = collectStreetMinimapMarkers(street, {x: danA.x, y: danA.y});
  assert.equal(after.civilians.some(v => v.id === danA.id), false);
});

test('bản đồ nhỏ hiện rương đã biết hoặc trong tầm 3 ô khi chưa mở, ẩn sau khi mở', () => {
  const street = new Street();
  const chest = CHESTS[0];

  // Chưa biết và đứng xa: không hiện.
  const hidden = collectStreetMinimapMarkers(street, {x: chest.x + 20, y: chest.y});
  assert.equal(hidden.chests.some(c => c.id === chest.id), false);

  // Tới gần trong 3 ô: hiện dù chưa được dân chỉ.
  const near = collectStreetMinimapMarkers(street, {x: chest.x + CHEST_SIGHT - 0.5, y: chest.y});
  const nearItem = near.chests.find(c => c.id === chest.id);
  assert.ok(nearItem);
  assert.equal(nearItem.known, false);

  // Được dân chỉ chỗ (revealed): hiện dù đứng rất xa.
  street.state.revealed.push(chest.id);
  const known = collectStreetMinimapMarkers(street, {x: chest.x + 40, y: chest.y});
  const knownItem = known.chests.find(c => c.id === chest.id);
  assert.ok(knownItem);
  assert.equal(knownItem.known, true);

  // Mở rồi: ẩn khỏi bản đồ nhỏ.
  street.state.opened.push(chest.id);
  const opened = collectStreetMinimapMarkers(street, {x: chest.x, y: chest.y});
  assert.equal(opened.chests.some(c => c.id === chest.id), false);
});

test('HUD index.html ghi sẵn tổng địch khớp run.total (16)', () => {
  const html = readFileSync(join(HERE, '../public/index.html'), 'utf8');
  const run = new Stage1Run();
  assert.equal(run.total, 16);
  assert.match(html, new RegExp(`<b id="kills">00 / ${run.total}</b>`));
});
