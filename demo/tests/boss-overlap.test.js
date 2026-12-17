// 17/12/2026 · Tượng/trùm Tướng Gác Cổng vẽ sau cùng (để tường cổng không che nửa người) → phải vẽ lại
// nhân vật đứng trước nó. Trước đây tượng thiếu screenBox nên không vẽ lại được ai.
import test from 'node:test';
import assert from 'node:assert/strict';
import {actorsOverBoss} from '../public/boss-overlap.js';

const actor = (id, x, y, size = 100) => ({id, screenBox: {l: x - size * .5, r: x + size * .5, t: y - size * .925, b: y + size * .1}});


const boss = {id: '__guard-boss', boss: true, sortY: 400, screenBox: {l: 250, r: 450, t: 100, b: 420}};

test('lính địch đứng trước tượng trùm và chồng lên → được vẽ lại lên trên (trước đây bị che mất)', () => {
  const foe = {...actor('__enemy3', 300, 430), sortY: 430};
  assert.deepEqual(actorsOverBoss([foe], boss).map(o => o.id), ['__enemy3']);
});

test('lính địch đứng sau tượng trùm thì để tượng che như thường', () => {
  const foe = {...actor('__enemy4', 330, 360), sortY: 360};
  assert.equal(actorsOverBoss([foe], boss).length, 0);
});

test('Ronaldo chồng lên tượng/trùm luôn được vẽ lại (giữ như cũ), nhân vật ở xa thì không', () => {
  const pl = {...actor('__player', 260, 380), sortY: 380};
  const far = {...actor('__enemy5', 700, 430), sortY: 430};
  assert.deepEqual(actorsOverBoss([pl, far], boss).map(o => o.id), ['__player']);
});

test('trùm không có hộp kích thước thì không vẽ lại gì (không lỗi)', () => {
  assert.equal(actorsOverBoss([{...actor('__player', 260, 380), sortY: 380}], {id: 'x', boss: true}).length, 0);
});

import {coversAfter} from '../public/boss-overlap.js';

test('vẽ lại lính trước tượng: tường đứng trước lính phải vẽ lại theo (lính không hiện trên đỉnh tường)', () => {
  const back = {id: 'gate-wall-n0', screenBox: {l: 200, r: 400, t: 200, b: 420}};
  const foe = actor('__enemy2', 300, 430);
  const wall = {id: 'gate-wall-s0', screenBox: {l: 250, r: 500, t: 300, b: 520}};
  const far = {id: 'lamp-x', screenBox: {l: 900, r: 920, t: 100, b: 400}};
  const later = actor('__player', 320, 470);
  assert.deepEqual(coversAfter([back, foe, wall, far, later], foe).map(o => o.id), ['gate-wall-s0', '__player']);
});

test('coversAfter: mục không nằm trong danh sách hay thiếu khung thì trả rỗng', () => {
  assert.deepEqual(coversAfter([], actor('__enemy1', 0, 0)), []);
  assert.deepEqual(coversAfter([{id: '__enemy1'}], {id: '__enemy1'}), []);
});

test('tượng gác cổng: Ronaldo đứng sau tượng thì tượng che (không vẽ đè Ronaldo lên tượng), đứng trước thì hiện', () => {
  const statue = {...boss, guard: true};
  const behind = {...actor('__player', 260, 380), sortY: 380};
  const front = {...actor('__player', 260, 440), sortY: 440};
  assert.equal(actorsOverBoss([behind], statue).length, 0);
  assert.equal(actorsOverBoss([front], statue).length, 1);
});
