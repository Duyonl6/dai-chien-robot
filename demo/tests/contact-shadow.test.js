// 18/12/2026 · Bóng tiếp đất theo chân đế đồ vật (bước 1 "chạm đất").
import test from 'node:test';
import assert from 'node:assert/strict';
import {footprintCorners, shadowStrength, SHADOW_PAD, SHADOW_SHIFT} from '../public/contact-shadow.js';
import {CityMap} from '../public/city-map.js';

test('bóng phủ trọn chân đế, nới thêm và lệch về Đông Nam', () => {
  const wall = {minX: 104.25, maxX: 104.7, minY: 40.1, maxY: 43.65, kind: 'wall'};
  const [a, , c] = footprintCorners(wall);
  assert.ok(a.x <= wall.minX && a.y <= wall.minY, 'góc trên trái phủ chân đế');
  assert.ok(c.x >= wall.maxX + SHADOW_SHIFT && c.y >= wall.maxY + SHADOW_SHIFT, 'góc dưới phải lệch Đông Nam');
  assert.ok(Math.abs((c.y - a.y) - (wall.maxY - wall.minY + 2 * SHADOW_PAD)) < 1e-9);
});

test('vật rất mảnh (cột đèn) vẫn có vệt bóng tối thiểu', () => {
  const [a, , c] = footprintCorners({minX: 10, maxX: 10.02, minY: 5, maxY: 5.02});
  assert.ok(c.x - a.x >= 0.44 + 2 * SHADOW_PAD - 1e-9);
});

test('độ đậm: nhà/tường/xe đậm nhất, cột và cây nhạt hơn', () => {
  assert.equal(shadowStrength({kind: 'gate'}), 1);
  assert.ok(shadowStrength({kind: 'lamp'}) < shadowStrength({kind: 'barrier'}));
});

test('mọi đồ vật của Màn 1 đều có vùng bóng hợp lệ', () => {
  const c = new CityMap({headless: true});
  assert.ok(c.props.length > 100);
  for (const p of c.props) {
    const q = footprintCorners(p);
    assert.equal(q.length, 4);
    for (const v of q) assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y), p.id);
  }
});
