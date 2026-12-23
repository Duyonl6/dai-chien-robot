import test from 'node:test';
import assert from 'node:assert/strict';
import {Stage1Arena} from '../public/stage1-arena.js';
import {Stage1Road} from '../public/stage1-road.js';
import {Stage1Run} from '../public/stage1-run.js';
import {Combat} from '../public/game-core.js';
import {squadOffset} from '../public/squad-layout.js';

test('vào trận với cụm 2 lính: mỗi lính đứng đúng chỗ đang vẽ trên phố, không giật', () => {
  const road = new Stage1Road();
  road.reset(123);
  const sq = [...road.squads, ...road.roamers].find(s => s.group.length > 1);
  assert.ok(sq, 'có cụm 2 lính');
  const run = new Stage1Run();
  const g = new Combat(1, {seed: 3});
  road.enterSquad(run, g, sq);
  const arena = new Stage1Arena();
  const player = {x: sq.x - 3.5, y: sq.y};
  arena.begin(player, g, sq, () => false);
  g.enemies.forEach((e, i) => {
    const p = arena.posOf(e), o = squadOffset(i, sq.group.length);
    assert.ok(Math.hypot(p.x - (sq.x + o.x), p.y - (sq.y + o.y)) < 1e-9, `lính ${i} lệch ${p.x - sq.x - o.x}, ${p.y - sq.y - o.y}`);
  });
});

test('cụm 1 lính đứng đúng gốc; gốc không có group (kiểu gọi cũ) giữ chỗ đặt cũ', () => {
  assert.deepEqual(squadOffset(0, 1), {x: 0, y: 0});
  const g = new Combat(1, {wave: [['xung-kich', 'sung']], seed: 2});
  g.start();
  const arena = new Stage1Arena();
  arena.begin({x: 15, y: 37}, g, {x: 19, y: 37}, () => false);
  const [a, b] = g.enemies.map(e => arena.posOf(e));
  assert.deepEqual([a.x, a.y], [19, 37]);
  assert.ok(Math.abs(b.x - 20.2) < 1e-9 && Math.abs(b.y - 36) < 1e-9);
});
