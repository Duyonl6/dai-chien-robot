import test from 'node:test';
import assert from 'node:assert/strict';
import {Progress, SAVE_KEY, starsFor, normalize, DIFFICULTIES, ACHIEVEMENTS} from '../public/progress.js';
import {Stage1Run} from '../public/stage1-run.js';
import {Combat} from '../public/game-core.js';
import {TrainingCourse, TRAINING_STEPS, signalsFromHands} from '../public/training.js';
import {HandInput} from '../public/hand-input.js';

function memoryStorage(initial = {}) {
  const data = {...initial};
  return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, data};
}

test('stars: 1 for clearing, 2 for losing at most 20 HP, 3 when perfect guards also reach the enemy count', () => {
  assert.equal(starsFor({hpLost: 35, perfects: 5, enemies: 2}), 1);
  assert.equal(starsFor({hpLost: 20, perfects: 1, enemies: 2}), 2);
  assert.equal(starsFor({hpLost: 0, perfects: 2, enemies: 2}), 3);
});

test('a broken or partial save falls back to defaults field by field', () => {
  const save = normalize({settings: {music: 7, difficulty: 'ác mộng', leftHanded: 'yes'}, stars: {'chot-1': 9, 'chot-2': 2}, stage1: {index: 'x'}});
  assert.equal(save.settings.music, 1);
  assert.equal(save.settings.difficulty, 'thuong');
  assert.equal(save.settings.leftHanded, false);
  assert.deepEqual(save.stars, {'chot-2': 2});
  assert.equal(save.stage1, null);
  const corrupt = new Progress(memoryStorage({[SAVE_KEY]: '{not json'}));
  assert.equal(corrupt.settings.difficulty, 'thuong');
});

test('progress saved after a checkpoint is restored into a new run with the map barriers to reopen', () => {
  const storage = memoryStorage();
  const p = new Progress(storage);
  const run = new Stage1Run(), g = new Combat(2);
  run.enter(g); g.phase = 'won'; g.hp = 70; run.clear(g);
  p.saveStage1(run);
  assert.ok(p.hasContinue);

  const again = new Progress(storage), fresh = new Stage1Run();
  const cleared = again.restoreStage1(fresh);
  assert.deepEqual(cleared, ['chot-1']);
  assert.equal(fresh.current.id, 'chot-2');
  assert.equal(fresh.hp, 90);
  assert.equal(fresh.killsBefore, 3);
  again.clearStage1();
  assert.equal(new Progress(storage).hasContinue, false);
});

test('best stars are kept, achievements unlock once and totals add up across sessions', () => {
  const storage = memoryStorage();
  const p = new Progress(storage, () => 1000);
  const unlocked = [];
  p.onUnlock = a => unlocked.push(a.id);
  const ids = ['chot-1', 'chot-2', 'chot-3', 'cong'];
  assert.equal(p.encounterCleared({id: 'chot-1', hpLost: 0, perfects: 2, enemies: 2}, ids), 3);
  assert.equal(p.encounterCleared({id: 'chot-1', hpLost: 40, perfects: 0, enemies: 2}, ids), 1);
  assert.equal(p.starsOf('chot-1'), 3);
  assert.deepEqual(unlocked, ['chot-dau', 'khong-tray']);
  for (let i = 0; i < 10; i++) p.count('perfects');
  assert.ok(p.has('do-10'));
  for (const id of ids.slice(1)) p.encounterCleared({id, hpLost: 0, perfects: 4, enemies: 4}, ids);
  assert.ok(p.has('ba-sao'));
  p.stageCompleted('civilians');
  const loaded = new Progress(storage);
  assert.equal(loaded.data.totals.perfects, 10);
  assert.equal(loaded.data.completed.stage1.choice, 'civilians');
  assert.ok(loaded.has('pha-vong-vay'));
  assert.equal(p.unlock('khong-tray'), false);
  assert.equal(p.unlock('khong-co-that'), false);
  assert.equal(ACHIEVEMENTS.length, 12);
});

test('resetting progress keeps the settings', () => {
  const p = new Progress(memoryStorage());
  p.setSetting('difficulty', 'kho');
  p.encounterCleared({id: 'chot-1', hpLost: 0, perfects: 2, enemies: 2});
  p.reset();
  assert.equal(p.settings.difficulty, 'kho');
  assert.equal(p.starsOf('chot-1'), 0);
  assert.equal(p.has('chot-dau'), false);
});

test('difficulty changes enemy health, damage and windup; Normal matches the original numbers', () => {
  const g = new Combat(1);
  const pick = t => ({enemyHp: t.enemyHp, hitDamage: t.hitDamage, blockDamage: t.blockDamage, windup: t.windup});
  assert.deepEqual(pick(g.tuning), {enemyHp: 40, hitDamage: 10, blockDamage: 5, windup: 1.2});
  assert.deepEqual(pick(DIFFICULTIES.thuong), pick(g.tuning));
  assert.equal(g.tuning.hard, false);
  g.setTuning(DIFFICULTIES.kho); g.reset(); g.start();
  assert.equal(g.enemyHp, 50);
  for (let t = 0; t < 2.3 + DIFFICULTIES.kho.windup + .05; t += .02) g.tick(.02);
  assert.equal(g.hp, 100 - DIFFICULTIES.kho.hitDamage);
  assert.equal(g.tuning.hard, true);
  assert.equal(g.tuning.yieldGap, .3);
});

test('training: hold steps need steady gestures, count steps count events, and the course finishes', () => {
  const c = new TrainingCourse();
  const none = {move: false, guard: false, crouch: false};
  for (let i = 0; i < 10; i++) c.update({...none, move: true}, .05);
  assert.equal(c.step.id, 'move', 'half a second is not enough');
  for (let i = 0; i < 3; i++) c.update({...none, move: true}, .05);
  assert.equal(c.step.id, 'guard');
  c.update({...none, guard: true}, .3); c.update(none, .1); c.update({...none, guard: true}, .4);
  assert.equal(c.step.id, 'crouch', 'a one-frame dropout does not reset a hold');
  c.update({...none, crouch: true}, .7);
  for (let i = 0; i < 3; i++) c.update({...none, punch: true}, .02);
  assert.equal(c.step.id, 'power');
  for (const id of ['power', 'pulse', 'dash']) c.update({...none, [id]: true}, .02);
  assert.ok(c.done);
  assert.equal(TRAINING_STEPS.length, 7);
});

test('training signals come from the hand state; left-handed play swaps which hand moves', () => {
  const s = signalsFromHands({move: {x: 1, y: 0}, guard: false, crouch: false, punch: true});
  assert.equal(s.move, true); assert.equal(s.punch, true); assert.equal(s.pulse, false);
  const h = new HandInput();
  const hand = x => Array.from({length: 21}, (_, i) => ({x: x + (i % 5) * .01, y: .3 + i * .02, z: 0}));
  const pair = [hand(.7), hand(.2)];
  const [a, b] = h.assignSides(pair);
  h.swapHands = true;
  const [c, d] = h.assignSides(pair);
  assert.ok(a && b && a !== b, 'both fake hands are recognised');
  assert.equal(a, d); assert.equal(b, c);
});
