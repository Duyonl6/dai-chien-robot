// Kịch bản v2.0 mục 4.4: TƯỚNG GÁC CỔNG, ba giai đoạn.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat, waveSize} from '../public/game-core.js';

function advance(g, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) g.tick(Math.min(.02, seconds - t)); }
const until = (g, pred, max = 40) => { for (let t = 0; t < max && !pred(); t += .02) advance(g, .02); assert.ok(pred(), 'điều kiện không xảy ra'); };
function bossFight(opts = {}) {
  const g = new Combat(0, {wave: ['boss'], seed: 11, ...opts});
  g.start(); g.hp = 1e6;
  return [g, g.boss];
}
// Đấm hai cú đổi tay liền nhau (cú 2 sau 0,35 giây).
function combo(g) { assert.ok(g.punch('left')); advance(g, .35); assert.ok(g.punch('right')); advance(g, .35); }

test('boss counts with its two adds; intro holds the fight until skipped or 6 s pass', () => {
  assert.equal(waveSize([['nang', 'sung'], 'boss']), 5);
  const g = new Combat(0, {wave: ['boss'], seed: 1, bossIntro: true});
  g.start();
  assert.equal(g.phase, 'intro');
  const d = g.boss.distance;
  advance(g, 3);
  assert.equal(g.boss.distance, d, 'đứng yên trong đoạn mở màn');
  assert.equal(g.punch('left'), false);
  assert.ok(g.skipIntro());
  assert.equal(g.phase, 'playing');
  assert.match(g.message, /đánh liền tay/i);
});

test('phase 1 armour: lone punches clang, only the 2nd hit of an alternating combo or a power punch breaks a plate (−15)', () => {
  const [g, b] = bossFight();
  until(g, () => b.distance <= 2.5);
  assert.equal(b.hp, 200); assert.equal(b.plates, 4);
  assert.ok(g.punch('left')); assert.equal(b.hp, 200); assert.match(g.message, /ĐÁNH LIỀN TAY/);
  advance(g, 1.8);
  assert.ok(g.punch('right')); assert.equal(b.hp, 200, 'quá 1,6 giây thì không tính chuỗi');
  advance(g, .35); assert.ok(g.punch('right'));
  assert.equal(b.hp, 200, 'cùng một tay không phá giáp');
  advance(g, .35); assert.ok(g.punch('left'));
  assert.equal(b.plates, 3); assert.equal(b.hp, 185);
  assert.equal(g.time < b.staggerUntil, false, 'trùm không khựng');
  advance(g, .35); assert.ok(g.punch('right', {power: true}));
  assert.equal(b.plates, 2); assert.equal(b.hp, 170);
  // Cú phản kích đứng riêng không xuyên giáp.
  g.bonusUntil = g.time + 3;
  advance(g, .35); assert.ok(g.punch('left'));
  assert.equal(b.plates, 2); assert.ok(g.time < g.bonusUntil, 'thưởng chưa bị tiêu');
  advance(g, .35); assert.ok(g.punch('right'));
  assert.equal(b.plates, 1);
  advance(g, .35); combo(g);
  assert.equal(b.plates, 0); assert.equal(b.hp, 140);
  assert.equal(b.state, 'kneel'); assert.match(g.message, /GIÁP VỠ/);
});

test('punches during the kneel land but cannot push the boss past phase 2; then it leaps onto the bridge and calls adds', () => {
  const [g, b] = bossFight();
  until(g, () => b.distance <= 2.5);
  for (let i = 0; i < 4; i++) { g.punch('left', {power: true}); g.powerReadyAt = 0; advance(g, .35); }
  assert.equal(b.state, 'kneel');
  for (let i = 0; i < 7; i++) { g.punch(g.nextHand(), {power: i % 2 === 0}); g.powerReadyAt = 0; advance(g, .32); }
  assert.ok(b.hp >= b.p3At + 10, `máu ${b.hp}`);
  until(g, () => b.mode === 'bridge');
  assert.equal(b.bossPhase, 2); assert.equal(b.distance, 9);
  assert.equal(g.pulse(), false); assert.equal(g.pulseReadyAt, 0);
  assert.match(g.message, /GIÁP CHẶN SÓNG/);
  until(g, () => g.alive().length === 2);
  assert.deepEqual(g.alive().map(e => e.type), ['boss', 'khien']);
  assert.equal(g.target(), null, 'lính phụ chưa vào tầm');
  const add = g.alive()[1];
  until(g, () => add.distance <= 4.5);
  assert.ok(g.pulse(), 'sóng vẫn đẩy được lính phụ');
  assert.equal(b.distance, 9);
});

test('bridge rockets: red ring 1.2 s, only a dash avoids the 12 damage', () => {
  const [g, b] = bossFight();
  g.hp = 100;
  b.plates = 0; b.hp = 140; b.state = 'kneel'; b.clock = 99;
  advance(g, .1);
  assert.equal(b.mode, 'bridge');
  // Đóng băng lính phụ để chỉ còn tên lửa.
  until(g, () => g.alive().length === 2);
  g.alive()[1].staggerUntil = 1e9;
  until(g, () => b.state === 'windup' && b.seq?.[0] === 'red');
  assert.ok(Math.abs(b.windup - 1.2) < 1e-9);
  g.input(true, false);
  until(g, () => b.state === 'recover');
  assert.equal(g.hp, 88, 'đỡ không chặn tên lửa');
  g.input(false, false);
  until(g, () => b.state === 'windup' && b.mode === 'bridge');
  advance(g, b.windup - b.clock - .1); assert.ok(g.dash('left'));
  until(g, () => b.state === 'recover' || b.mode === 'melee');
  assert.equal(g.hp, 88);
});

test('after both adds the boss lands without armour; ≤70 enrages: shorter windups, yellow-blue-red chains, overheat ×1.5', () => {
  const [g, b] = bossFight();
  b.plates = 0; b.hp = 140; b.state = 'kneel'; b.clock = 99;
  advance(g, .1);
  for (let i = 0; i < 2; i++) {
    until(g, () => g.alive().some(e => e.minion));
    for (const e of g.alive()) if (e.minion) g.damageEnemy(e, e.hp);
  }
  until(g, () => b.mode === 'melee');
  assert.equal(g.kills, 2);
  until(g, () => b.distance <= 2.5);
  assert.ok(g.punch('left')); assert.equal(b.hp, 130, 'không còn giáp');
  b.hp = 80; advance(g, .35);
  g.punch('right'); assert.equal(b.hp, 70);
  assert.equal(b.bossPhase, 3); assert.match(g.message, /NỔI GIẬN/);
  // Giai đoạn 3: báo trước 0,8–1,1 giây cho vàng/lam.
  for (let i = 0; i < 30; i++) {
    const w = g.rollWindup(b, 'yellow');
    assert.ok(w >= .8 - 1e-9 && w <= 1.1 + 1e-9, `${w}`);
  }
  until(g, () => b.seq?.length === 3);
  assert.deepEqual(b.seq, ['yellow', 'blue', 'red']);
  until(g, () => g.time < b.overheatUntil);
  assert.match(g.message, /QUÁ NHIỆT/);
  advance(g, .45);   // vừa ăn đòn đỏ cuối chuỗi: chờ hết choáng 0,4 giây
  const hp = b.hp;
  assert.ok(g.punch(g.nextHand()));
  assert.equal(b.hp, hp - 15);
  // Kết liễu bằng đấm nạp lực có sự kiện quay chậm.
  b.hp = 10; g.powerReadyAt = 0; advance(g, .35);
  g.drainEvents();
  assert.ok(g.punch('left', {power: true}));
  assert.ok(g.drainEvents().some(e => e.type === 'finisher'));
  assert.equal(g.phase, 'won');
  assert.equal(g.kills, 3);
});
