// Phiếu 12 (24/12/2026): lính súng vào trận khi đứng gần hơn tầm bắn không bị dời ~3 ô trong một khung.
// Combat (game-core.js, khoá) đặt e.distance = 8 ở bước tiến tới tầm bắn; arena trước đây tưởng là lực đẩy
// của Sóng xung kích nên dời lính ra 7,25 ô ngay lập tức.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';
import {Stage1Arena, combatToWorldDist} from '../public/stage1-arena.js';

const STEP = 1 / 60;
const free = () => false;

function startGunner({seed = 3, gap = 4.15} = {}) {
  const g = new Combat(1, {wave: ['sung'], seed});
  g.start();
  const arena = new Stage1Arena();
  const player = {x: 40, y: 36};
  const origin = {x: player.x + gap, y: player.y, group: ['sung']};
  arena.begin(player, g, origin, free);
  const e = g.enemies[0];
  return {g, arena, player, e, placed: {...arena.posOf(e)}};
}

function frame(g, arena, player) {
  g.tick(STEP);
  arena.step(STEP, {player, combat: g, movePlayer: () => {}, blocked: free, los: () => false});
}

test('lính súng vào trận ở 4,15 ô: khung đầu không giật, 2 giây đầu không có khung nào dời quá 0,1 ô', () => {
  const {g, arena, player, e, placed} = startGunner();
  assert.ok(e.ranged, 'địch là lính súng');
  assert.equal(placed.x, 44.15, 'đặt đúng chỗ đang đứng trên phố');
  let last = placed, worst = 0;
  for (let i = 0; i < 120; i++) {
    frame(g, arena, player);
    const p = arena.posOf(e);
    worst = Math.max(worst, Math.hypot(p.x - last.x, p.y - last.y));
    last = {...p};
  }
  assert.ok(worst <= 0.1, `dời tối đa mỗi khung phải ≤ 0,1 ô, thực tế ${worst.toFixed(3)}`);
});

test('lính súng vẫn bắn được từ chỗ đứng gần (không đứng đơ chờ tới tầm 8)', () => {
  const {g, arena, player, e} = startGunner({seed: 5});
  const seen = new Set();
  for (let i = 0; i < 60 * 6; i++) { frame(g, arena, player); seen.add(e.state); }
  assert.ok(seen.has('windup') || seen.has('firing'), `phải vào ngắm/bắn, thấy: ${[...seen].join(', ')}`);
});

test('Sóng xung kích vẫn đẩy lính súng ra xa thật trên bản đồ (không bị chặn nhầm)', () => {
  const g = new Combat(1, {wave: ['sung'], seed: 7});
  g.start();
  const arena = new Stage1Arena();
  const player = {x: 40, y: 36};
  arena.begin(player, g, {x: player.x + 2.0, y: player.y, group: ['sung']}, free);
  const e = g.enemies[0];
  frame(g, arena, player);
  const before = Math.hypot(arena.posOf(e).x - player.x, arena.posOf(e).y - player.y);
  g.pulseReadyAt = 0;
  e.mode = 'close';                 // lính súng bị kéo sát: sóng phải đẩy được
  e.distance = 2.45;
  arena.lastSynced.set(e.uid, 2.45);
  const ok = g.pulse();
  assert.equal(ok, true, 'tung được sóng');
  frame(g, arena, player);
  const after = Math.hypot(arena.posOf(e).x - player.x, arena.posOf(e).y - player.y);
  assert.ok(after > before + 1.0, `sóng phải đẩy lùi rõ (trước ${before.toFixed(2)}, sau ${after.toFixed(2)})`);
  assert.ok(combatToWorldDist(e.distance) > before, 'khoảng cách Combat cũng tăng');
});
