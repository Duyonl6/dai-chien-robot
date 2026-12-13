// Kịch bản v2.0 mục 4.1–4.2: bốn màu đòn, năm loại địch, tối đa hai địch, sóng hai tác dụng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat, ENEMY_TYPES} from '../public/game-core.js';
import {DIFFICULTIES} from '../public/progress.js';

function advance(g, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) g.tick(Math.min(.02, seconds - t)); }
function fight(wave, opts = {}) { const g = new Combat(0, {wave, seed: 7, ...opts}); g.start(); return g; }
// Chờ địch cận chiến vào tầm rồi bắt nó ra một đòn màu cho trước; dừng ngay trước khi đòn chạm.
function forceAttack(g, e, color) {
  while (e.state === 'approach') advance(g, .02);
  g.beginSequence(e, [color]);
  advance(g, e.windup - .1);
}
const until = (g, pred, max = 30) => { for (let t = 0; t < max && !pred(); t += .02) advance(g, .02); assert.ok(pred(), 'điều kiện không xảy ra'); };

test('yellow: guard reduces, dash dodges, crouch does not', () => {
  const g = fight(['xung-kich']); const e = g.enemies[0];
  forceAttack(g, e, 'yellow'); g.input(false, true); advance(g, .2);
  assert.equal(g.hp, 90);
  g.input(false, false); forceAttack(g, e, 'yellow'); g.input(true, false); g.guardAt = -100; advance(g, .2);
  assert.equal(g.hp, 85);
  g.input(false, false); forceAttack(g, e, 'yellow'); assert.ok(g.dash('left')); advance(g, .2);
  assert.equal(g.hp, 85); assert.match(g.message, /LƯỚT NÉ/);
});

test('blue: only crouch dodges; guard and dash take the full 14', () => {
  const g = fight(['nang']); const e = g.enemies[0];
  forceAttack(g, e, 'blue'); g.input(false, true); advance(g, .2);
  assert.equal(g.hp, 100);
  g.input(true, false); forceAttack(g, e, 'blue'); advance(g, .2);
  assert.equal(g.hp, 86); assert.match(g.message, /phá thế đỡ/);
  g.input(false, false); forceAttack(g, e, 'blue'); g.dashReadyAt = 0; assert.ok(g.dash('right')); advance(g, .2);
  assert.equal(g.hp, 72);
});

test('red: only dash dodges; a guarded red hits for 18 and stuns 0.4 s', () => {
  const g = fight(['nang']); const e = g.enemies[0];
  forceAttack(g, e, 'red'); assert.ok(g.dash('left')); advance(g, .2);
  assert.equal(g.hp, 100);
  g.input(true, false); forceAttack(g, e, 'red'); advance(g, .12);
  assert.equal(g.hp, 82);
  assert.ok(g.stunned());
  assert.equal(g.punch('left'), false, 'choáng thì không đấm được ngay');
  advance(g, .45);
  assert.equal(g.stunned(), false);
});

test('windups are random inside each range, never repeat within 0.15 s, and respect the floor per difficulty', () => {
  const g = fight(['xung-kich']); const e = g.enemies[0];
  let prev = null;
  for (let i = 0; i < 200; i++) {
    const w = g.rollWindup(e, 'yellow');
    assert.ok(w >= .9 - 1e-9 && w <= 1.5 + 1e-9, `ngoài khoảng: ${w}`);
    if (prev !== null) assert.ok(Math.abs(w - prev) >= .15 - 1e-9, `lặp nhịp: ${prev} → ${w}`);
    prev = w;
  }
  const hard = fight(['lien-hoan']); hard.setTuning(DIFFICULTIES.kho);
  const h = hard.enemies[0];
  for (let i = 0; i < 100; i++) assert.ok(hard.rollWindup(h, 'yellow') >= .65 - 1e-9);
  for (const [type, def] of Object.entries(ENEMY_TYPES)) {
    if (def.fixed) continue;
    const ranges = def.windupBy ? Object.values(def.windupBy) : [def.windup];
    for (const [lo] of ranges) assert.ok(lo >= .8, `${type} báo trước dưới 0,8 giây ở mức Thường`);
  }
});

test('shield blocks normal punches and combos; a power punch breaks it for 10', () => {
  const g = fight(['khien']); const e = g.enemies[0];
  until(g, () => e.distance <= 2.5);
  assert.equal(e.hp, 50);
  assert.ok(g.punch('left')); assert.equal(e.hp, 50); assert.match(g.message, /KHIÊN CHẶN/);
  advance(g, .35); assert.ok(g.punch('right')); assert.equal(e.hp, 50);
  assert.equal(g.time < e.staggerUntil, false, 'đấm vào khiên không tính combo');
  advance(g, .35); assert.ok(g.punch('left', {power: true}));
  assert.equal(e.shield, false); assert.equal(e.hp, 40); assert.match(g.message, /VỠ KHIÊN/);
  advance(g, .35); assert.ok(g.punch('right')); assert.equal(e.hp, 30);
});

test('gunner: stands at 8, fires 3 bullets — 12 unprotected, 6 guarded, 0 when dashing, perfect guard deflects the first', () => {
  const g = fight(['sung']); const e = g.enemies[0];
  until(g, () => e.state === 'windup');
  assert.equal(e.distance, 8);
  assert.equal(g.punch('left'), false, 'lính súng ngoài tầm đấm');
  until(g, () => e.state === 'recover');
  assert.equal(g.hp, 88);
  g.input(true, false); g.guardAt = -100;
  until(g, () => e.state === 'firing'); until(g, () => e.state === 'recover');
  assert.equal(g.hp, 82);
  g.input(false, false);
  until(g, () => e.state === 'windup');
  advance(g, e.windup - e.clock - .1); assert.ok(g.dash('left'));
  // Loạt thứ ba mà chưa bị kéo: lính súng tự tiến lên đập báng súng (vàng 10) rồi lùi về.
  until(g, () => e.mode === 'advance');
  assert.equal(g.hp, 82);
  until(g, () => e.mode === 'retreat');
  assert.equal(g.hp, 72);
  until(g, () => e.mode === 'far');
  assert.equal(e.distance, 8);
  until(g, () => e.state === 'windup');
  const hp = g.hp;
  advance(g, e.windup - e.clock - .3); g.input(true, false);
  until(g, () => e.state === 'recover');
  assert.equal(g.hp, hp - 4, 'viên đầu bật lại, hai viên sau còn 2');
});

test('pulse pushes the melee enemy and pulls the gunner in one go; the melee waits while the gunner is close', () => {
  const g = fight([['xung-kich', 'sung']]);
  const [m, s] = g.enemies;
  until(g, () => m.distance <= 2.5 && s.distance <= 8);
  assert.ok(g.pulse());
  assert.equal(m.distance, 4.5); assert.equal(m.state, 'approach');
  assert.equal(s.distance, 2.5); assert.ok(g.time < s.staggerUntil);
  assert.match(g.message, /ĐẨY VÀ KÉO/);
  advance(g, 1);
  assert.equal(m.distance, 4, 'binh cận chiến đứng chờ ở 4');
  assert.equal(g.target(), s, 'đấm trúng tên gần nhất');
  assert.ok(g.punch('left')); assert.equal(s.hp, 20);
  until(g, () => s.mode === 'retreat', 6);
  until(g, () => m.distance <= 2.5, 4);
});

test('pulse with nothing in reach keeps its cooldown; the heavy is pushed only 1', () => {
  const g = fight(['nang']); const e = g.enemies[0];
  assert.equal(g.pulse(), false); assert.equal(g.pulseReadyAt, 0);
  until(g, () => e.distance <= 2.5);
  assert.ok(g.pulse()); assert.equal(e.distance, 3.5);
});

test('heavy has super armor: combos do not stagger it, a power punch staggers 0.8 s', () => {
  const g = fight(['nang']); const e = g.enemies[0];
  until(g, () => e.distance <= 2.5);
  assert.ok(g.punch('left')); advance(g, .35); assert.ok(g.punch('right'));
  assert.equal(g.time < e.staggerUntil, false); assert.match(g.message, /KHÔNG KHỰNG/);
  advance(g, .35); assert.ok(g.punch('left', {power: true}));
  assert.ok(e.staggerUntil - g.time > .75);
  assert.equal(e.hp, 90 - 40);
});

test('chain soldier: a perfect guard on the first hit locks the whole chain; a held guard chips 4 per yellow', () => {
  const g = fight(['lien-hoan']); const e = g.enemies[0];
  until(g, () => e.state !== 'approach');
  g.beginSequence(e, ['yellow', 'yellow', 'blue']);
  advance(g, e.windup - .3); g.input(true, false);
  advance(g, .4);
  assert.equal(g.hp, 100); assert.match(g.message, /KHÓA NHỊP/);
  assert.ok(g.time < g.bonusUntil);
  advance(g, 2);
  assert.equal(g.hp, 100, 'các nhát sau bị hủy');
  g.input(false, false);
  until(g, () => e.state === 'windup');
  g.beginSequence(e, ['yellow', 'yellow']);
  advance(g, .3); g.input(true, false); g.guardAt = -100;
  advance(g, e.windup + 1);
  assert.equal(g.hp, 92);
});

test('bullets and melee hits never land within 0.6 s of each other (0.3 s on Hard)', () => {
  for (const [tuning, gap] of [[DIFFICULTIES.thuong, .6], [DIFFICULTIES.kho, .3]]) {
    for (const seed of [1, 2, 3, 4, 5]) {
      const g = new Combat(0, {wave: [['lien-hoan', 'sung']], seed, tuning});
      g.start();
      const melee = [], shots = [];
      const mi = g.meleeImpact.bind(g), sh = g.shot.bind(g);
      g.meleeImpact = (e, c) => { melee.push(g.time); return mi(e, c); };
      g.shot = e => { shots.push(g.time); return sh(e); };
      g.hp = 1e6;
      advance(g, 60);
      assert.ok(melee.length > 10 && shots.length > 10);
      for (const a of shots) for (const b of melee) assert.ok(Math.abs(a - b) >= gap - .021, `seed ${seed}: đạn ${a.toFixed(2)} sát đòn ${b.toFixed(2)}`);
    }
  }
});

test('first sight of each colour slows time once and shows the big hint', () => {
  const g = fight(['xung-kich', 'xung-kich'], {introSlow: true});
  until(g, () => g.enemies[0].state === 'windup');
  const intro = g.drainEvents().filter(e => e.type === 'introColor');
  assert.deepEqual(intro.map(e => e.color), ['yellow']);
  assert.match(g.message, /XÒE TAY ĐỠ/);
  const t = g.time; advance(g, .5);
  assert.ok(g.time - t < .2, 'đang chậm 30%');
  g.damageEnemy(g.enemies[0], 99); advance(g, 1.2);
  until(g, () => g.enemies[0].state === 'windup');
  assert.equal(g.drainEvents().filter(e => e.type === 'introColor').length, 0);
});
