// 18/12/2026 · Phương án 2: trong trận, chỗ đứng mà thân người bị phần hình đặc của tháp/tường thành che là vật cản
// (ai đứng đó trông như đè lên tháp cổng).
import test from 'node:test';
import assert from 'node:assert/strict';
import {CityMap} from '../public/city-map.js';
import {Combat} from '../public/game-core.js';
import {Stage1Arena} from '../public/stage1-arena.js';
import {makeCoverTest, keepOutOfShadow, PICK_CITY_WALL} from '../public/wall-shadow.js';

// Màn hình giả: 1 ô = 10 điểm ảnh, bàn chân ở (x*10, y*10). Tháp giả: hình 40×120 đặt từ (100, 0), đặc ở nửa trái.
const tower = {id: 'city-gate', kind: 'gate'};
const fake = (opts = {}) => makeCoverTest({
  props: [tower],
  screenOf: p => ({x: p.x * 10, y: p.y * 10}),
  rectOf: () => ({meta: 'm', left: 100, top: 0, drawW: 40, drawH: 120}),
  alphaAt: (meta, flip, u) => (flip ? 1 - u : u) < 0.5 ? 255 : 0,
  behind: opts.behind ?? (() => true),
  bodySize: () => 30
});

test('chỉ xét tường thành và cổng', () => {
  assert.ok(PICK_CITY_WALL({id: 'city-gate', kind: 'gate'}));
  assert.ok(PICK_CITY_WALL({id: 'gate-wall-s0', kind: 'wall'}));
  assert.ok(!PICK_CITY_WALL({id: 'demo-wall-se', kind: 'wall'}));
  assert.ok(!PICK_CITY_WALL({id: 'c2-tower-n', kind: 'tower'}));
});

test('thân người nằm trong phần đặc của tháp và đứng sau tháp → bị che', () => {
  assert.equal(fake()(11, 8), true);
});

test('đứng trước tháp (gần máy quay hơn) thì không tính là bị che', () => {
  assert.equal(fake({behind: () => false})(11, 8), false);
});

test('thân rơi vào phần trong suốt của hình hoặc ngoài khung hình → không bị che', () => {
  assert.equal(fake()(13.6, 8), false);   // nửa phải trong suốt
  assert.equal(fake()(5, 8), false);      // ngoài khung
  assert.equal(fake()(11, 16), false);    // đứng thấp hẳn dưới đáy hình tháp
});

test('vào trận ở cổng với vùng cấm: Ronaldo đứng trong vùng thì được đưa ra, lính không đặt vào vùng', () => {
  const c = new CityMap({headless: true});
  for (const id of ['chot-1', 'chot-2', 'chot-3']) c.clearEncounter(id);
  const shadow = (x, y) => x > 100.2;          // giả lập: tháp cổng che mọi chỗ x > 100.2
  const blocked = (x, y) => c.blocked(x, y) || shadow(x, y);
  for (const start of [{x: 99.4, y: 37}, {x: 102.6, y: 38}, {x: 101.5, y: 40.2}]) {
    const player = {...start};
    const g = new Combat(1, {wave: [['nang', 'sung', 'xung-kich', 'sung']], seed: 2});
    g.start();
    const arena = new Stage1Arena();
    arena.begin(player, g, null, blocked);
    assert.equal(blocked(player.x, player.y), false, `Ronaldo vẫn trong vùng cấm ở (${player.x.toFixed(2)}, ${player.y.toFixed(2)})`);
    for (const e of g.enemies) {
      const p = arena.posOf(e);
      assert.equal(blocked(p.x, p.y), false, `${e.type} ở (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
    }
    for (let t = 0; t < 300; t++) {
      arena.step(1 / 30, {player, combat: g, blocked});
      for (const e of g.enemies) { const p = arena.posOf(e); if (p) assert.equal(shadow(p.x, p.y), false, `khung ${t}: ${e.type} vào vùng cấm`); }
    }
  }
});

test('keepOutOfShadow: bước vào vùng cấm thì trượt theo trục còn lại hoặc đứng lại; đang trong vùng thì không giam', () => {
  const shadow = (x, y) => x > 10;
  const p = {x: 10.3, y: 5.2};
  assert.ok(keepOutOfShadow(p, {x: 9.9, y: 5}, shadow));
  assert.deepEqual(p, {x: 9.9, y: 5.2});
  const q = {x: 10.6, y: 5};
  assert.equal(keepOutOfShadow(q, {x: 10.5, y: 5}, shadow), false);
  assert.deepEqual(q, {x: 10.6, y: 5});
});
