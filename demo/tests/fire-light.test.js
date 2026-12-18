// 18/12/2026 · Bước 2 ánh sáng có hướng: chọn lò lửa ảnh hưởng mạnh nhất và hướng sáng/bóng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestFire, lightInfluence} from '../public/fire-light.js';

const fire = (x, y, r = 200, power = 1) => ({x, y, sx: x, sy: y - 60, r, power, color: [255, 150, 64], fire: true});

test('ảnh hưởng giảm dần theo khoảng cách, bằng 0 ngoài bán kính', () => {
  const l = fire(0, 0);
  assert.equal(lightInfluence(l, 0, 0), 1);
  assert.ok(lightInfluence(l, 50, 0) > lightInfluence(l, 120, 0));
  assert.equal(lightInfluence(l, 250, 0), 0);
  assert.ok(lightInfluence(l, 0, 100) < lightInfluence(l, 100, 0), 'theo trục dọc tắt nhanh hơn (elip dẹt)');
});

test('chọn nguồn mạnh nhất, bỏ đèn pha quét và ánh quanh nhân vật', () => {
  const near = fire(100, 0), far = fire(400, 0);
  const lights = [far, near, {...fire(0, 0, 500), hero: true}, {...fire(0, 0, 500), cone: true}];
  assert.equal(nearestFire(lights, 0, 0).light, near);
  assert.equal(nearestFire([{...fire(0, 0, 500), hero: true}], 0, 0), null);
});

test('hướng sáng chỉ về ngọn lửa, hướng bóng ngả ra xa chân lửa', () => {
  const r = nearestFire([fire(100, 0)], 0, 0, -50);
  assert.ok(r.ux > 0, 'lửa bên phải → viền sáng bên phải');
  assert.ok(r.ax < 0, 'bóng ngả sang trái');
  assert.ok(Math.abs(Math.hypot(r.ux, r.uy) - 1) < 1e-9 && Math.abs(Math.hypot(r.ax, r.ay) - 1) < 1e-9);
});

test('không có nguồn nào thì trả null', () => {
  assert.equal(nearestFire([], 0, 0), null);
  assert.equal(nearestFire([fire(1000, 0)], 0, 0), null);
});
