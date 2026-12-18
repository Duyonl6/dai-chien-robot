import test from 'node:test';
import assert from 'node:assert/strict';
import {walkCell, motionCell, CELL, MOTION_TYPES} from '../public/enemy-cycle.js';
import {bodyMotion} from '../public/motion-layer.js';

test('vòng bước đi đủ 4 ô theo thứ tự 0→1→2→3', () => {
  const seen = [];
  for (let t = 0; t < 2 / 3.2; t += 0.01) {
    const c = walkCell(t);
    if (seen.at(-1) !== c) seen.push(c);
  }
  assert.deepEqual(seen.slice(0, 4), [0, 1, 2, 3]);
});

test('ô chạm đất trùng lúc người lún thấp nhất, ô qua chân trùng lúc lên cao nhất', () => {
  for (const phase of [0, 1.7, 4.2]) {
    for (let t = 0; t < 2; t += 0.013) {
      const m = bodyMotion({t, moving: true, phase});
      const c = walkCell(t, {phase});
      if (m.dy > -0.006) assert.ok(c === 0 || c === 2, `t=${t} dy=${m.dy} ô=${c}`);
      if (m.dy < -0.026) assert.ok(c === 1 || c === 3, `t=${t} dy=${m.dy} ô=${c}`);
    }
  }
});

test('lính nặng bước chậm hơn lính thường', () => {
  const changes = heavy => { let n = 0, last = -1; for (let t = 0; t < 3; t += 0.005) { const c = walkCell(t, {heavy}); if (c !== last) { n++; last = c; } } return n; };
  assert.ok(changes(true) < changes(false));
});

test('loại không có tấm khung mới (chuẩn, tuần, trùm) và lính đã gục dùng tư thế cũ', () => {
  for (const type of ['chuan', 'xung-kich', 'tuan', 'boss']) assert.equal(motionCell({type, moving: true, t: .3}), null);
  assert.equal(motionCell({type: 'khien', moving: true, dead: true}), null);
  assert.deepEqual([...MOTION_TYPES].sort(), ['khien', 'lien-hoan', 'nang', 'sung']);
});

test('cận chiến: lấy đà → khung giữa đòn cuối lấy đà → ra đòn cũ → thu đòn → đứng', () => {
  const at = (state, clock) => motionCell({type: 'nang', state, clock, windup: 1});
  assert.equal(at('windup', .2), null);
  assert.equal(at('windup', .95), CELL.mid);
  assert.equal(at('recover', .1), null);
  assert.equal(at('recover', .4), CELL.recover);
  assert.equal(at('recover', .7), null);
});

test('lính súng: bắn dùng tư thế cũ, sau đó giật báng rồi hạ súng', () => {
  const at = (state, clock) => motionCell({type: 'sung', state, clock, windup: 1});
  assert.equal(at('firing', .1), null);
  assert.equal(at('windup', .95), null);
  assert.equal(at('recover', .05), null);
  assert.equal(at('recover', .2), CELL.mid);
  assert.equal(at('recover', .4), CELL.recover);
});

test('đang choáng hay trúng đòn thì không chen khung đòn, không bước khi đang lấy đà', () => {
  assert.equal(motionCell({type: 'khien', state: 'windup', clock: .95, windup: 1, staggered: true}), null);
  assert.equal(motionCell({type: 'khien', state: 'recover', clock: .4, hurt: true}), null);
  assert.equal(motionCell({type: 'khien', state: 'windup', clock: .2, windup: 1, moving: true}), null);
  assert.ok(CELL.walk.includes(motionCell({type: 'khien', moving: true, t: .37})));
});
