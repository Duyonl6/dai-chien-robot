import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';
import {Stage1Run, STAGE1_ENCOUNTERS, CHECKPOINT_HEAL, RETRY_MIN_HP} from '../public/stage1-run.js';

function advance(game, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) game.tick(Math.min(.02, seconds - t)); }
// Hạ một địch: chờ vào tầm rồi đấm 4 cú đổi tay; sau đó chờ địch kế (hoặc điểm chọn).
function killOne(g) {
  advance(g, 2.3);
  for (let i = 0; i < 4; i++) { assert.ok(g.punch(i % 2 ? 'right' : 'left')); advance(g, .5); }
}

test('stage 1 has 3 checkpoints and the gate: 2 + 2 + 3 + 4 = 11 enemies, one at a time', () => {
  assert.deepEqual(STAGE1_ENCOUNTERS.map(e => e.enemies), [2, 2, 3, 4]);
  const run = new Stage1Run();
  assert.equal(run.total, 11);
  assert.equal(STAGE1_ENCOUNTERS.at(-1).choiceAfterKill, 2);
  assert.equal(STAGE1_ENCOUNTERS.filter(e => e.choiceAfterKill).length, 1, 'chỉ trận cổng có điểm chọn');
});

test('clearing a checkpoint carries HP forward, heals +20 (max 100) and counts kills across the stage', () => {
  const run = new Stage1Run(), g = new Combat(4);
  run.enter(g);
  assert.equal(g.total, 2);
  assert.equal(g.phase, 'playing');
  // Ăn một đòn trước khi hạ địch 1
  advance(g, 2.3 + 1.25);
  assert.equal(g.hp, 90);
  for (let i = 0; i < 4; i++) { g.punch(i % 2 ? 'right' : 'left'); advance(g, .5); }
  assert.equal(run.kills(g), 1);
  advance(g, 1.2);
  killOne(g);
  assert.equal(g.phase, 'won');
  const hpAfter = g.hp;
  const done = run.clear(g);
  assert.equal(done.id, 'chot-1');
  assert.ok(run.isCleared('chot-1'));
  assert.equal(run.hp, Math.min(100, hpAfter + CHECKPOINT_HEAL));
  assert.equal(run.kills(g), 2);
  assert.equal(run.current.id, 'chot-2');
  // Trận sau bắt đầu với máu mang sang, kỹ năng sẵn sàng
  run.enter(g);
  assert.equal(g.hp, run.hp);
  assert.equal(g.kills, 0);
  assert.equal(g.dashReadyAt, 0);
  assert.equal(run.kills(g), 2);
});

test('a lost checkpoint is retried alone with entry HP (at least 50), cleared checkpoints stay cleared', () => {
  const run = new Stage1Run(), g = new Combat(4);
  run.enter(g); killOne(g); advance(g, 1.2); killOne(g); run.clear(g);
  run.hp = 30;                 // giả sử vào chốt 2 còn ít máu
  run.enter(g);
  assert.equal(g.hp, 30);
  advance(g, 30);              // đứng yên cho tới khi thua
  assert.equal(g.phase, 'lost');
  run.retry(g);
  assert.equal(run.current.id, 'chot-2');
  assert.ok(run.isCleared('chot-1'));
  assert.equal(g.hp, RETRY_MIN_HP);
  assert.equal(g.phase, 'playing');
  assert.equal(run.kills(g), 2);
});

test('full stage: story choice comes after the 2nd enemy of the gate fight (9th overall), win after 11', () => {
  const run = new Stage1Run(), g = new Combat(4);
  let killsTotal = 0;
  for (const enc of STAGE1_ENCOUNTERS) {
    run.enter(g);
    g.hp = 100;                // bài test chỉ xét thứ tự, không xét máu
    for (let k = 0; k < enc.enemies; k++) {
      killOne(g);
      killsTotal++;
      if (enc.choiceAfterKill && k + 1 === enc.choiceAfterKill) {
        advance(g, 1.2);
        assert.equal(g.phase, 'choice');
        assert.equal(run.kills(g), 9);
        assert.ok(g.choose('civilians'));
      } else if (k + 1 < enc.enemies) {
        advance(g, 1.2);
        assert.notEqual(g.phase, 'choice');
      }
      assert.equal(run.kills(g), killsTotal);
    }
    assert.equal(g.phase, 'won');
    if (enc.id !== 'cong') assert.equal(g.choice, null, 'không có điểm chọn ở các chốt');
    run.clear(g);
  }
  assert.ok(run.finished);
  assert.equal(run.kills(g), 11);
  assert.equal(g.choice, 'civilians');
});
