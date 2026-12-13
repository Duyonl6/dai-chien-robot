import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';
import {Stage1Run, STAGE1_ENCOUNTERS, CHECKPOINT_HEAL, RETRY_MIN_HP} from '../public/stage1-run.js';

function advance(game, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) game.tick(Math.min(.02, seconds - t)); }
// Bài test này xét điều phối trận (thứ tự, máu, số địch), không xét đánh: hạ ngay mọi địch đang có.
// Trùm chỉ chết sau khi đã gọi hết lính phụ: ép nó qua giai đoạn 1 (vỡ giáp, quỵ) rồi để lính phụ ra lần lượt.
function slayGroup(g) {
  if (g.phase === 'intro') g.skipIntro();
  const alive = g.alive();
  const boss = alive.find(e => e.def.boss);
  for (const e of alive) if (!e.def.boss) g.damageEnemy(e, e.hp);
  if (boss && boss.plates) { boss.plates = 0; boss.state = 'kneel'; boss.clock = 99; }
  else if (boss && boss.mode === 'melee' && !boss.addQueue.length) g.damageEnemy(boss, boss.hp);
  return alive.length;
}

test('stage 1 v2.0: checkpoints of 3 + 4 + 4 and the gate, pairs fight together, only the gate has a choice', () => {
  assert.deepEqual(STAGE1_ENCOUNTERS.map(e => e.enemies), [3, 4, 4, 5]);
  const run = new Stage1Run();
  assert.equal(run.total, 16, '13 địch thường + 2 lính phụ + trùm');
  assert.deepEqual(STAGE1_ENCOUNTERS.at(-1).wave.at(-1), 'boss');
  assert.equal(STAGE1_ENCOUNTERS.at(-1).choiceAfterKill, 2);
  assert.equal(STAGE1_ENCOUNTERS.filter(e => e.choiceAfterKill).length, 1, 'chỉ trận cổng có điểm chọn');
  // Mỗi cặp có đúng một địch cận chiến và một lính súng.
  for (const enc of STAGE1_ENCOUNTERS) for (const group of enc.wave) {
    if (Array.isArray(group)) assert.deepEqual(group.map(t => t === 'sung'), [false, true]);
  }
  // Mỗi loại địch mới đều xuất hiện ít nhất một lần.
  const types = new Set(STAGE1_ENCOUNTERS.flatMap(e => e.wave.flat()));
  for (const t of ['xung-kich', 'khien', 'sung', 'nang', 'lien-hoan']) assert.ok(types.has(t), t);
});

test('clearing a checkpoint carries HP forward, heals +20 (max 100) and counts kills across the stage', () => {
  const run = new Stage1Run(), g = new Combat(4, {seed: 1});
  run.enter(g);
  assert.equal(g.total, 3);
  assert.equal(g.phase, 'playing');
  assert.equal(g.enemies[0].type, 'xung-kich');
  g.hp = 70;
  slayGroup(g);
  assert.equal(run.kills(g), 1);
  advance(g, 1.2);
  assert.equal(g.enemies[0].type, 'khien');
  slayGroup(g); advance(g, 1.2); slayGroup(g);
  assert.equal(g.phase, 'won');
  const done = run.clear(g);
  assert.equal(done.id, 'chot-1');
  assert.ok(run.isCleared('chot-1'));
  assert.equal(run.hp, 70 + CHECKPOINT_HEAL);
  assert.equal(run.kills(g), 3);
  assert.equal(run.current.id, 'chot-2');
  run.enter(g);
  assert.equal(g.hp, 90);
  assert.equal(g.kills, 0);
  assert.equal(g.dashReadyAt, 0);
  assert.equal(g.enemies[0].type, 'sung');
  assert.equal(run.kills(g), 3);
  g.phase = 'won'; g.hp = 95; run.clear(g);
  assert.equal(run.hp, 100, 'hồi máu không vượt 100');
});

test('a lost checkpoint is retried alone with entry HP (at least 50), cleared checkpoints stay cleared', () => {
  const run = new Stage1Run(), g = new Combat(4, {seed: 2});
  run.enter(g);
  for (let i = 0; i < 3; i++) { slayGroup(g); advance(g, 1.2); }
  run.clear(g);
  run.hp = 30;
  run.enter(g);
  assert.equal(g.hp, 30);
  advance(g, 60);              // đứng yên cho tới khi thua
  assert.equal(g.phase, 'lost');
  run.retry(g);
  assert.equal(run.current.id, 'chot-2');
  assert.ok(run.isCleared('chot-1'));
  assert.equal(g.hp, RETRY_MIN_HP);
  assert.equal(g.phase, 'playing');
  assert.equal(run.kills(g), 3);
});

test('full stage: story choice after the gate pair (13 kills), then the boss intro, boss + 2 adds, win after 16', () => {
  const run = new Stage1Run(), g = new Combat(4, {seed: 3});
  for (const enc of STAGE1_ENCOUNTERS) {
    run.enter(g);
    let sawIntro = false;
    for (let i = 0; i < 400 && ['playing', 'choice', 'intro'].includes(g.phase); i++) {
      if (g.phase === 'choice') {
        assert.equal(enc.id, 'cong');
        assert.equal(run.kills(g), 13);
        assert.ok(g.choose('civilians'));
        assert.equal(g.phase, 'intro', 'chọn xong là đoạn mở màn trùm');
        sawIntro = true;
        continue;
      }
      slayGroup(g);
      if (g.phase !== 'won') advance(g, .5);
    }
    assert.equal(sawIntro, enc.id === 'cong');
    assert.equal(g.phase, 'won');
    if (enc.id !== 'cong') assert.equal(g.choice, null, 'không có điểm chọn ở các chốt');
    run.clear(g);
  }
  assert.ok(run.finished);
  assert.equal(run.kills(g), 16);
  assert.equal(g.choice, 'civilians');
});

test('losing to the boss retries straight from the boss with its entry HP (min 50) and keeps the choice', () => {
  const run = new Stage1Run(), g = new Combat(4, {seed: 4});
  for (let k = 0; k < 3; k++) { run.enter(g); while (g.phase === 'playing') { slayGroup(g); if (g.phase !== 'won') advance(g, 1.2); } run.clear(g); }
  run.enter(g);
  slayGroup(g); advance(g, 1.2);
  assert.equal(g.phase, 'choice');
  g.hp = 64;
  g.choose('engineers');
  assert.equal(g.phase, 'intro');
  advance(g, 7);
  assert.equal(g.phase, 'playing', 'đoạn mở màn tự hết sau 6 giây');
  assert.equal(g.boss.hp, 200);
  g.hp = 1; advance(g, 30);
  assert.equal(g.phase, 'lost');
  run.retry(g);
  assert.equal(run.current.id, 'cong');
  assert.equal(g.hp, 64);
  assert.equal(g.choice, 'engineers');
  assert.equal(g.kills, 2);
  assert.equal(run.kills(g), 13);
  assert.equal(g.phase, 'intro');
  assert.deepEqual(g.enemies.map(e => e.type), ['boss']);
  assert.equal(g.skipIntro(), true);
  // thua lần nữa với máu thấp: vẫn tối thiểu 50
  g.hp = 1; advance(g, 30); run.retry(g);
  assert.equal(g.hp, 64);
});
