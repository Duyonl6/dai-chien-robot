// 18/12/2026 · Cách A làm mượt hoạt ảnh: lớp chuyển động cả người + hoà khung khi đổi tư thế.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bodyMotion, trackFrame, BLEND_TIME} from '../public/motion-layer.js';

const range = (f, n = 200, dt = 0.01) => { const v = []; for (let i = 0; i < n; i++) v.push(f(i * dt)); return [Math.min(...v), Math.max(...v)]; };

test('đi bộ: nhấp nhô lên xuống, lún khi chạm đất, nghiêng về hướng đi', () => {
  const [lo, hi] = range(t => bodyMotion({t, moving: true}).dy);
  assert.ok(lo < -0.02 && hi <= 0, `nhấp nhô ${lo}..${hi}`);
  const [syLo] = range(t => bodyMotion({t, moving: true}).sy);
  assert.ok(syLo < 0.98, 'có lún');
  assert.ok(bodyMotion({t: 0.3, moving: true, facing: 1}).lean > 0);
  assert.ok(bodyMotion({t: 0.3, moving: true, facing: -1}).lean < 0);
});

test('đứng yên: chỉ thở nhẹ, không xê dịch', () => {
  const [lo, hi] = range(t => bodyMotion({t}).sy);
  assert.ok(lo > 0.98 && hi < 1.02 && hi - lo > 0.01);
  assert.equal(bodyMotion({t: 1}).dx, 0);
  assert.equal(bodyMotion({t: 1}).dy, 0);
});

test('lấy đà ngả ra sau, đánh lao về trước, trúng đòn giật lùi rồi về chỗ', () => {
  assert.ok(bodyMotion({act: 'windup', facing: 1}).lean < 0);
  assert.ok(bodyMotion({act: 'attack', actAge: 0.15, facing: 1}).dx > 0.05);
  assert.ok(bodyMotion({act: 'hurt', actAge: 0.02, facing: 1}).dx < -0.04);
  assert.equal(bodyMotion({act: 'hurt', actAge: 0.3, facing: 1}).dx, 0);
  assert.equal(bodyMotion({act: 'attack', actAge: 0.31, facing: 1}).dx, 0);
});

test('giảm chuyển động: biên độ nhỏ hơn nhiều', () => {
  const [lo] = range(t => bodyMotion({t, moving: true, reduced: true}).dy);
  const [lo2] = range(t => bodyMotion({t, moving: true}).dy);
  assert.ok(Math.abs(lo) < Math.abs(lo2) * 0.5);
});

test('người nặng bước chậm, lún sâu hơn', () => {
  const [a] = range(t => bodyMotion({t, moving: true, heavy: true}).sy);
  const [b] = range(t => bodyMotion({t, moving: true}).sy);
  assert.ok(a < b);
});

test('trackFrame: đổi tư thế thì hoà khung cũ trong BLEND_TIME, hết thời gian thì thôi', () => {
  const mem = new Map();
  assert.equal(trackFrame(mem, 'a', 'idle', 1, 0).prev, null);
  assert.equal(trackFrame(mem, 'a', 'idle', 1, 0.5).prev, null, 'không đổi khung thì không hoà');
  const r = trackFrame(mem, 'a', 'walk', 2, 1.0);
  assert.equal(r.prev, 1); assert.equal(r.p, 0);
  const mid = trackFrame(mem, 'a', 'walk', 2, 1.0 + BLEND_TIME / 2);
  assert.equal(mid.prev, 1); assert.ok(Math.abs(mid.p - 0.5) < 1e-9);
  assert.equal(trackFrame(mem, 'a', 'walk', 2, 1.0 + BLEND_TIME).prev, null);
});
