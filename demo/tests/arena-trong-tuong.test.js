// 17/12/2026 · Duy báo: lính đứng đè lên cổng thành (sai logic thị giác). Đo được: vào trận ở cổng, lính súng
// được đặt ở (104.2, 38) — bên trong khối cổng/tường (x ≥ 103.5) — vì Stage1Arena.begin không kiểm va chạm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap} from '../public/city-map.js';
import {Combat} from '../public/game-core.js';
import {Stage1Arena} from '../public/stage1-arena.js';

function gateCity() {
  const c = new CityMap({headless: true});
  for (const id of ['chot-1', 'chot-2', 'chot-3']) c.clearEncounter(id);
  return c;
}

test('vào trận ở cổng thành: không lính nào được đặt trong tường/cổng', () => {
  const city = gateCity();
  city.player = {x: 99.4, y: 37};
  const blocked = (x, y) => city.blocked(x, y);
  const g = new Combat(1, {wave: [['nang', 'sung', 'xung-kich', 'sung']], seed: 2});   // cả nhóm ra cùng lúc như ở cổng
  g.start();
  const arena = new Stage1Arena();
  assert.ok(blocked(104.2, 38), 'tái hiện: chỗ cũ đặt lính súng nằm trong cổng');
  arena.begin(city.player, g, null, blocked);
  assert.ok(g.enemies.length >= 2, 'có ít nhất hai lính cùng lúc');
  for (const e of g.enemies) {
    const p = arena.posOf(e);
    assert.equal(blocked(p.x, p.y), false, `${e.type} đặt ở (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) nằm trong vật cản`);
  }
});

test('điểm đặt bị chắn thì chọn chỗ trống gần điểm định đặt nhất, không nhảy sang phía bên kia Ronaldo', () => {
  const city = gateCity();
  city.player = {x: 99.4, y: 37};
  const blocked = (x, y) => city.blocked(x, y);
  const g = new Combat(1, {wave: ['sung'], seed: 2});
  g.start();
  const arena = new Stage1Arena();
  arena.begin(city.player, g, null, blocked);
  const p = arena.posOf(g.enemies[0]);
  assert.equal(blocked(p.x, p.y), false, `nằm trong vật cản ở (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
  assert.ok(p.x > city.player.x, 'vẫn ở phía cổng (bên phải Ronaldo)');
  assert.ok(Math.hypot(p.x - 104.2, p.y - 36.5) < 2.5, `gần chỗ định đặt, đang (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
});

test('lính đã lỡ nằm trong tường (vd đặt từ chỗ khác) thì bước kế tiếp đưa ra chỗ trống', () => {
  const city = gateCity();
  city.player = {x: 99.4, y: 37};
  const blocked = (x, y) => city.blocked(x, y);
  const g = new Combat(1, {wave: ['sung'], seed: 2});
  g.start();
  const arena = new Stage1Arena();
  arena.begin(city.player, g);                       // kiểu gọi cũ, không kiểm va chạm
  const p = arena.posOf(g.enemies[0]);
  p.x = 104.6; p.y = 37.5;
  assert.ok(blocked(p.x, p.y));
  arena.step(1 / 30, {player: city.player, combat: g, blocked});
  assert.equal(blocked(p.x, p.y), false, `vẫn trong tường ở (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
  assert.ok(Math.hypot(p.x - 104.6, p.y - 37.5) < 2.5, 'ra chỗ trống gần nhất, không dịch xa');
});

import {hiddenBehindWall} from '../public/stage1-arena.js';

test('vào trận ở cổng: không lính nào đứng nấp sau tường (góc giữa cổng và tường nam)', () => {
  const city = gateCity();
  city.player = {x: 99.4, y: 37};
  const blocked = (x, y) => city.blocked(x, y);
  assert.ok(hiddenBehindWall(103.09, 39.66, blocked), 'tái hiện: chỗ lính súng đứng sau bản sửa đầu bị tường che');
  const g = new Combat(1, {wave: [['nang', 'sung', 'xung-kich', 'sung']], seed: 2});
  g.start();
  const arena = new Stage1Arena();
  arena.begin(city.player, g, null, blocked);
  for (const e of g.enemies) {
    const p = arena.posOf(e);
    assert.equal(hiddenBehindWall(p.x, p.y, blocked), false, `${e.type} ở (${p.x.toFixed(2)}, ${p.y.toFixed(2)}) bị tường che`);
  }
});

test('ô giữa đường trống trải không bị coi là nấp sau tường', () => {
  const city = gateCity();
  assert.equal(hiddenBehindWall(99.4, 37, (x, y) => city.blocked(x, y)), false);
});
