import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap, project} from '../public/city-map.js';
import {followCentered} from '../public/camera-center.js';

const settle = (city, fn, secs = 1) => { for (let t = 0; t < secs; t += 1 / 60) fn(city, 1 / 60); };

test('vào trận (freeRoam = false): camera vẫn nằm đúng trên Ronaldo, không trượt sang phải', () => {
  const city = new CityMap({headless: true});
  city.player = {x: 35.6, y: 35.5};
  const at = project(city.player.x, city.player.y);
  city.camera = {...at};
  city.freeRoam = false;
  const path = [];
  settle(city, (c, dt) => { followCentered(c, dt); path.push(c.camera.x - at.x); });
  assert.ok(Math.max(...path.map(Math.abs)) < 1e-6, `camera lệch tối đa ${Math.max(...path)}`);
  assert.equal(city.freeRoam, false, 'cờ freeRoam phải được trả lại');
});

test('ra trận (freeRoam = true): không có cú trượt về', () => {
  const city = new CityMap({headless: true});
  city.player = {x: 40, y: 30};
  const at = project(40, 30);
  city.camera = {...at};
  city.freeRoam = false;
  settle(city, followCentered);
  city.freeRoam = true;
  const before = {...city.camera};
  followCentered(city, 1 / 60);
  assert.ok(Math.hypot(city.camera.x - before.x, city.camera.y - before.y) < 1e-6);
});

test('kiểu cũ (keepOffset) vẫn lệch 148/22 như city-map.follow, để thấy đúng thứ đã bỏ', () => {
  const city = new CityMap({headless: true});
  city.player = {x: 40, y: 30};
  const at = project(40, 30);
  city.camera = {...at};
  city.freeRoam = false;
  settle(city, (c, dt) => followCentered(c, dt, true), 2);
  assert.ok(Math.abs(city.camera.x - at.x - 148) < 1 && Math.abs(city.camera.y - at.y + 22) < 1);
});
