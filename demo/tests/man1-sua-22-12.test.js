import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sayFor} from '../public/loi-nhac.js';
import {STAGE1_TUNING, stage1Tuning, tuningNote, RetryHelp, HELP_STEP} from '../public/stage1-tuning.js';
import {Combat, ATTACK_COLORS} from '../public/game-core.js';
import {DIFFICULTIES} from '../public/progress.js';
import {RETRY_MIN_HP} from '../public/stage1-run.js';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const strings = f => [...read(f).matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map(m => m[1] ?? m[2]);
const GESTURE = /xòe tay|giơ chữ V|chữ V|chỉ ngang|ba ngón|nắm tay/i;
const KEYS = /WASD|J\/K|\(L\)|\(F\)|\(C\/↓\)|\(←\/→\)/;

test('bàn phím: không còn lời nhắc nào của lõi trận nói bằng cử chỉ tay', () => {
  for (const f of ['game-core.js', 'stage1-run.js', 'stage2-battle.js']) {
    const seen = strings(f).filter(s => GESTURE.test(s));
    assert.ok(seen.length, `${f} phải có lời nhắc cử chỉ để kiểm`);
    for (const s of seen) assert.doesNotMatch(sayFor('keyboard', s), GESTURE, s);
  }
  assert.equal(sayFor('keyboard', ATTACK_COLORS.yellow.short), 'Đòn vàng — giữ Space để đỡ!');
  assert.equal(sayFor('keyboard', ATTACK_COLORS.blue.short), 'Đòn lam — giữ C để cúi!');
  assert.equal(sayFor('keyboard', ATTACK_COLORS.red.short), 'Đòn đỏ — bấm ← hoặc → để lướt!');
});

test('camera: lời nhắc dọc đường không nói bằng phím, lời nhắc cử chỉ giữ nguyên', () => {
  const road = strings('stage1-road.js').filter(s => KEYS.test(s));
  assert.ok(road.length >= 4);
  for (const s of road) assert.doesNotMatch(sayFor('camera', s), KEYS, s);
  for (const c of Object.values(ATTACK_COLORS)) assert.equal(sayFor('camera', c.short), c.short);
});

test('độ khó Màn 1: tăng dần, chỉ mức Khó bật chuỗi ba đòn, bảng khoá cho Màn 2 không đổi', () => {
  const {de, thuong, kho} = STAGE1_TUNING;
  for (const k of ['enemyHp', 'hitDamage', 'blockDamage']) assert.ok(de[k] < thuong[k] && thuong[k] < kho[k], k);
  assert.ok(de.windup > thuong.windup && thuong.windup > kho.windup);
  const hard = k => { const g = new Combat(2); g.setTuning(stage1Tuning(k)); return g.tuning.hard; };
  assert.deepEqual(['de', 'thuong', 'kho'].map(hard), [false, false, true]);
  assert.equal(stage1Tuning('la'), thuong, 'khoá lạ về mức Thường');
  assert.equal(DIFFICULTIES.thuong.hitDamage, 10);
});

test('mô tả độ khó trong Cài đặt đúng với số đang dùng', () => {
  for (const [k, t] of Object.entries(STAGE1_TUNING)) {
    const note = tuningNote(k);
    for (const n of [`${t.enemyHp} máu`, `−${t.hitDamage}`, `−${t.blockDamage}`]) assert.ok(note.includes(n), `${k}: ${n}`);
  }
});

test('tiếp sức: chỉ từ lần thua thứ hai ở cùng một chỗ, không vượt máu tối đa, sang chỗ khác tính lại', () => {
  const h = new RetryHelp();
  assert.equal(h.hp('a', RETRY_MIN_HP, 100), 50);
  h.lost('a'); assert.equal(h.hp('a', 50, 100), 50, 'lần thua đầu theo luật cũ');
  h.lost('a'); assert.equal(h.hp('a', 50, 100), 50 + HELP_STEP);
  h.lost('a'); assert.equal(h.hp('a', 50, 100), 50 + 2 * HELP_STEP);
  for (let i = 0; i < 9; i++) h.lost('a');
  assert.equal(h.hp('a', 50, 100), 100);
  assert.equal(h.hp('b', 50, 100), 50, 'chỗ khác không được cộng');
  h.lost('b'); assert.equal(h.hp('b', 70, 100), 70);
  h.reset(); assert.equal(h.hp('b', 50, 100), 50);
});

test('app.js: lượt mới xoá nhãn lựa chọn, đánh lại trùm mở lại đúng cầu hàng hoặc cửa hầm', () => {
  const app = read('app.js');
  const approach = app.slice(app.indexOf('function beginApproach()'), app.indexOf('function startRoadFight'));
  assert.ok(approach.indexOf('updateChoiceBadge()') > approach.indexOf('game.reset()'));
  const begin = app.slice(app.indexOf('function beginGame('), app.indexOf('function finishEncounter'));
  assert.ok(begin.indexOf('scene.city.setChoice(game.choice)') > begin.lastIndexOf('scene.reset()'));
});
