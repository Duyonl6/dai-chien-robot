// 17/12/2026 · Hiệu ứng nhiều khung (Flow): chỉ cú đấm nạp lực thật mới phát quả cầu lửa.
// Cờ charged còn bật cho sóng điện, tia điện, vỡ giáp, đòn phản sau đỡ hoàn hảo → những đòn đó không được nổ nhầm.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';
import {fxSheetFor} from '../public/sprite-scene.js';

function advance(g, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) g.tick(Math.min(.02, seconds - t)); }
const until = (g, pred, max = 40) => { for (let t = 0; t < max && !pred(); t += .02) advance(g, .02); assert.ok(pred(), 'điều kiện không xảy ra'); };
const hits = g => g.drainEvents().filter(e => e.type === 'hit');

function fight(wave = ['xung-kich']) {
  const g = new Combat(0, {wave, seed: 3});
  g.start(); g.hp = 1e6;
  for (const e of g.enemies) e.hp = e.maxHp = 1e4;
  until(g, () => g.alive().every(e => e.distance <= 2.5));
  g.drainEvents();
  return g;
}

test('đấm nạp lực thật → dải khung "power"; đấm thường → không', () => {
  const g = fight();
  assert.ok(g.punch('left'));
  advance(g, .35);
  const plain = hits(g);
  assert.ok(plain.length, 'đấm thường có trúng');
  assert.ok(plain.every(e => fxSheetFor(e) === null));
  g.powerReadyAt = 0;
  assert.ok(g.punch('right', {power: true}));
  advance(g, .35);
  const power = hits(g);
  assert.ok(power.length && power.every(e => e.charged && e.power));
  assert.ok(power.every(e => fxSheetFor(e) === 'power'));
});

test('đòn phản sau đỡ hoàn hảo (charged, không power) → không nổ cầu lửa', () => {
  const g = fight();
  g.bonusUntil = g.time + 3;
  assert.ok(g.punch('left'));
  advance(g, .35);
  const counter = hits(g);
  assert.ok(counter.length && counter.every(e => e.charged && !e.power), 'đòn phản có cờ charged');
  assert.ok(counter.every(e => fxSheetFor(e) === null));
});

test('sóng điện (thẻ song-dien) → mỗi địch trúng sóng không nổ cầu lửa', () => {
  const g = fight();
  g.mods.pulseShock = 8;
  g.pulseReadyAt = 0;
  assert.ok(g.pulse());
  const shock = hits(g);
  assert.ok(shock.length >= 1 && shock.every(e => e.charged && !e.power), 'địch trúng sóng nhận đòn charged');
  assert.ok(shock.every(e => fxSheetFor(e) === null));
});

test('sự kiện khác loại hit hoặc rỗng → không có dải khung', () => {
  for (const e of [null, undefined, {}, {type: 'kill', power: true}, {type: 'finisher', power: true}, {type: 'hit', charged: true}])
    assert.equal(fxSheetFor(e), null);
});
