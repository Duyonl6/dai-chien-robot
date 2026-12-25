// Màn 2 · trùm nhỏ XE PHÁO ĐIỆN TỪ (kịch bản bản 2.1, mục 5.8, 5.10 và các dòng 5.15 về xe pháo). Đợt code 2.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Stage2Battle, GENERATOR_MAX, CANNON_DIST, TRUCK_HP, TRUCK_PHASE2_AT, TRUCK_INTRO, BIG_PERIOD, BIG_LEAD,
  BIG_REFLECT, BIG_BLOCK, BIG_HIT, BIG_GENERATOR, BURST_BOUNCE, RADIATOR_OPEN, TRUCK_CHARGE, EARLY_WARN, TRUCK_EMP
} from '../public/stage2-battle.js';
import {Stage2Run, STAGE2_WAVES, TRUCK_FIRST_CORES, RETRY_MIN_HP, RETRY_MIN_GENERATOR} from '../public/stage2-run.js';
import {MELEE_DIST} from '../public/game-core.js';

const DT = 0.02;
function advance(b, seconds) { for (let t = 0; t < seconds - 1e-7; t += DT) b.tick(Math.min(DT, seconds - t)); }
function until(b, pred, max = 30) {
  for (let t = 0; t < max; t += DT) { if (pred()) return true; b.tick(DT); }
  return pred();
}
// Trận chỉ có xe pháo, đã bỏ qua đoạn mở màn.
function truckBattle(options = {}) {
  const b = new Stage2Battle({seed: 11, ...options, wave: ['xe-phao']});
  b.start();
  assert.equal(b.phase, 'intro');
  b.skipIntro();
  return b;
}
const truckOf = b => b.enemies.find(e => e.def.truck);
// Đi tới lúc đạn lớn còn `left` giây nữa mới chạm Ronaldo.
function untilBigLeft(b, left) {
  assert.ok(until(b, () => b.projectiles.some(p => p.big && !p.back)), 'xe phải bắn đạn lớn');
  const p = b.projectiles.find(x => x.big && !x.back);
  advance(b, p.arriveAt - b.time - left);
  return p;
}
// Phản một đạn lớn (đỡ hoàn hảo) rồi chờ đạn phản trúng xe.
function reflectBig(b) {
  untilBigLeft(b, 0.3);
  b.input(true, false);
  advance(b, 0.32);
  b.input(false, false);
  advance(b, 0.6);
}
// Đẩy xe sang pha 2 (máu đúng 75) và chờ xe lao vào sát.
function toPhase2(b) {
  const t = truckOf(b);
  b.damageEnemy(t, t.hp - t.p2At, {reflect: true});
  assert.equal(t.truckPhase, 2);
  assert.ok(until(b, () => t.state === 'windup'), 'xe lao vào rồi đánh');
  // Kẻ phá hoại thả ở mốc 110: hạ luôn để test chỉ xét xe.
  for (const e of b.alive()) if (e.def.saboteur) b.damageEnemy(e, e.hp);
  return t;
}

test('Xe pháo: 150 máu, pha 1 đứng ở khoảng cách 12, đạn lớn mỗi 3,5 giây báo trước 1,2 giây, sau 2 đạn lớn xen 1 loạt nhỏ', () => {
  const b = truckBattle();
  const t = truckOf(b);
  assert.equal(t.hp, TRUCK_HP);
  assert.equal(t.p2At, TRUCK_PHASE2_AT);
  assert.equal(t.distance, CANNON_DIST);
  const log = [];
  for (let s = 0; s < 16.5; s += DT) {
    b.tick(DT); b.hp = 100;
    for (const ev of b.drainEvents()) {
      if (ev.type === 'windup') log.push([ev.big ? 'warnBig' : 'warnBurst', +b.time.toFixed(2)]);
      if (ev.type === 'shell' && ev.big) log.push(['big', +b.time.toFixed(2)]);
    }
    if (t.state === 'firing' && !log.some(l => l[0] === 'burst' && Math.abs(l[1] - b.time) < 0.5)) log.push(['burst', +b.time.toFixed(2)]);
  }
  const bigs = log.filter(l => l[0] === 'big').map(l => l[1]);
  assert.deepEqual(bigs, [3.5, 7, 10.5, 14], 'đạn lớn đều 3,5 giây');
  const warns = log.filter(l => l[0] === 'warnBig' && l[1] < 15).map(l => l[1]);
  assert.deepEqual(warns, bigs.map(x => +(x - BIG_LEAD).toFixed(2)), 'báo trước 1,2 giây');
  const bursts = log.filter(l => l[0] === 'burst').map(l => l[1]);
  assert.equal(bursts.length, 2, 'một loạt nhỏ sau mỗi 2 đạn lớn');
  assert.ok(bursts[0] > 7 && bursts[0] < 10.5, 'loạt nhỏ xen giữa đạn lớn 2 và 3');
  assert.ok(bursts[1] > 14, 'loạt sau ở sau đạn lớn 4');
});

test('Xe pháo: đạn lớn — đỡ hoàn hảo phản 35, đỡ thường −8, đứng chịu −16 (Duy duyệt 22/12), cúi hoặc lướt làm máy phát −25', () => {
  let b = truckBattle();
  reflectBig(b);
  assert.equal(truckOf(b).hp, TRUCK_HP - BIG_REFLECT);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, GENERATOR_MAX);
  assert.equal(b.perfects, 1);
  // Đỡ thường (đã xòe tay từ lâu).
  b = truckBattle();
  untilBigLeft(b, 1.5);
  b.input(true, false);
  advance(b, 1.6);
  assert.equal(b.hp, 100 - BIG_BLOCK);
  assert.equal(b.generator, GENERATOR_MAX);
  // Đứng chịu.
  b = truckBattle();
  untilBigLeft(b, 0.1);
  advance(b, 0.2);
  assert.equal(b.hp, 100 - BIG_HIT);
  // Cúi: máy phát −25, Ronaldo không mất máu.
  b = truckBattle();
  untilBigLeft(b, 0.2);
  b.input(false, true);
  advance(b, 0.3);
  assert.equal(b.generator, GENERATOR_MAX - BIG_GENERATOR);
  assert.equal(b.hp, 100);
  // Lướt: cũng −25.
  b = truckBattle();
  untilBigLeft(b, 0.2);
  assert.equal(b.dash('right'), true);
  advance(b, 0.3);
  assert.equal(b.generator, GENERATOR_MAX - BIG_GENERATOR);
});

test('Xe pháo: loạt nhỏ đỡ được, viên đầu đỡ hoàn hảo bật ngược 10; lướt né thì đạn lọt vào máy phát như lính súng', () => {
  let b = truckBattle();
  const t = truckOf(b);
  // Đứng chịu hai đạn lớn để tới loạt nhỏ.
  assert.ok(until(b, () => t.state === 'windup' && t.seq?.[0] === 'bullet', 20));
  const left = t.windup - t.clock;
  advance(b, left - 0.2);
  b.hp = 100;
  b.input(true, false);
  advance(b, 1.2);
  assert.equal(t.hp, TRUCK_HP - BURST_BOUNCE, 'viên đầu bật ngược trúng xe');
  assert.equal(b.hp, 100 - 2 * 2, 'hai viên sau đỡ −2 mỗi viên');
  // Lướt né loạt nhỏ: máy phát −4 mỗi viên.
  b = truckBattle();
  const t2 = truckOf(b);
  assert.ok(until(b, () => t2.state === 'windup' && t2.seq?.[0] === 'bullet', 20));
  b.hp = 100; const g = b.generator;
  advance(b, t2.windup - t2.clock - 0.1);
  b.dash('right');
  advance(b, 0.6);
  assert.equal(g - b.generator, 12);
});

test('Xe pháo: sang pha 2 đúng ở 75 (đòn quá tay không xuyên vạch), lao vào khoảng cách 2,5; viên đang bay bị hủy', () => {
  const b = truckBattle();
  const t = truckOf(b);
  b.damageEnemy(t, 60, {reflect: true});
  assert.equal(t.hp, 90);
  assert.equal(t.truckPhase, 1);
  untilBigLeft(b, 0.5);
  b.damageEnemy(t, 35, {reflect: true});
  assert.equal(t.hp, TRUCK_PHASE2_AT, 'dừng đúng ở 75');
  assert.equal(t.truckPhase, 2);
  assert.equal(t.state, 'charge');
  assert.equal(b.projectiles.filter(p => p.uid === t.uid && !p.back).length, 0, 'viên đang bay bị hủy');
  assert.ok(b.drainEvents().some(ev => ev.type === 'truckPhase' && ev.phase === 2));
  advance(b, TRUCK_CHARGE / 2);
  assert.ok(t.distance < CANNON_DIST && t.distance > MELEE_DIST, 'đang lao vào');
  assert.equal(b.hp, 100, 'không đánh trong lúc lao');
  advance(b, TRUCK_CHARGE / 2 + DT);
  assert.equal(t.distance, MELEE_DIST);
  assert.equal(t.state, 'windup');
  // Pha 2 không bắn đạn lớn.
  for (let s = 0; s < 10; s += DT) { b.tick(DT); b.hp = 100; assert.ok(!b.projectiles.some(p => p.big && !p.back)); }
});

test('Xe pháo: pha 2 húc vàng báo trước 1,0–1,4 giây, đập càng đỏ 1,3–1,7 giây, không quá 2 đòn cùng màu liền nhau', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const b = truckBattle({seed});
    const t = toPhase2(b);
    const seq = [];
    let lastUid = null;
    for (let s = 0; s < 120 && seq.length < 24; s += DT) {
      if (t.state === 'windup' && t.seq && lastUid !== t.windup) {
        lastUid = t.windup;
        const [lo, hi] = t.seq[0] === 'yellow' ? [1.0, 1.4] : [1.3, 1.7];
        assert.ok(t.windup >= lo - 1e-9 && t.windup <= hi + 1e-9, `${t.seq[0]} ${t.windup}`);
        seq.push(t.seq[0]);
      }
      b.tick(DT); b.hp = 100; b.generator = 100;
    }
    assert.ok(seq.length >= 10, `chỉ ${seq.length} đòn`);
    assert.ok(seq.includes('yellow') && seq.includes('red'));
    for (let i = 2; i < seq.length; i++) assert.ok(!(seq[i] === seq[i - 1] && seq[i] === seq[i - 2]), `3 đòn ${seq[i]} liền nhau (seed ${seed})`);
  }
});

test('Xe pháo: két tản nhiệt chỉ mở sau đòn đỏ, mở 2,5 giây, mọi cú đấm vào két ×1,5; xe không khựng vì combo', () => {
  const b = truckBattle({seed: 3});
  const t = toPhase2(b);
  // Đòn đầu vừa báo, chưa có đòn đỏ nào chạm: két đóng, đấm thường 10.
  assert.equal(t.radiatorUntil, -1);
  b.lastPunch = -1;
  let hp = t.hp;
  assert.equal(b.punch('left'), true);
  assert.equal(hp - t.hp, 10, 'két đóng: không ×1,5');
  // Đỡ / chịu đòn vàng không mở két.
  const keepAlive = () => { b.hp = 100; b.generator = 100; };
  for (let s = 0; s < 60 && !(t.state === 'windup' && t.seq[0] === 'red'); s += DT) {
    const yellowDone = t.state === 'windup' && t.seq[0] === 'yellow' && t.clock + DT >= t.windup;
    b.tick(DT); keepAlive();
    if (yellowDone) assert.ok(b.time >= t.radiatorUntil, 'đòn vàng không mở két');
  }
  assert.equal(t.seq?.[0], 'red');
  assert.ok(b.time >= t.radiatorUntil, 'két chưa mở khi đòn đỏ còn đang báo');
  advance(b, t.windup - t.clock - 0.2);
  b.dashReadyAt = 0;
  assert.equal(b.dash('right'), true);
  advance(b, 0.25);
  assert.ok(b.drainEvents().some(ev => ev.type === 'radiator'), 'đòn đỏ mở két');
  assert.ok(Math.abs(t.radiatorUntil - b.time - (RADIATOR_OPEN - 0.05)) < 0.06, 'mở 2,5 giây');
  advance(b, 0.4); keepAlive();
  // Combo đổi tay vào két: mỗi cú 10 × 1,5 = 15, xe không khựng.
  hp = t.hp; b.lastPunch = -1;
  assert.equal(b.punch('left'), true);
  advance(b, 0.32);
  assert.equal(b.punch('right'), true);
  assert.equal(hp - t.hp, 30);
  assert.match(b.message, /KÉT TẢN NHIỆT ×1,5/);
  assert.ok(b.time >= t.staggerUntil, 'không khựng vì combo');
  // Hết 2,5 giây: két đóng, đấm lại 10.
  advance(b, t.radiatorUntil - b.time + DT);
  hp = t.hp; b.lastPunch = -1;
  if (b.target() === t) { b.punch('left'); assert.equal(hp - t.hp, 10); }
});

test('Xe pháo: sóng xung kích không tác dụng, hiện "Giáp chặn sóng xung kích", không tốn lượt hồi (cả hai pha)', () => {
  const b = truckBattle();
  const t = truckOf(b);
  assert.equal(b.pulse(), false);
  assert.equal(b.message, 'Giáp chặn sóng xung kích');
  assert.equal(b.pulseReadyAt, 0);
  assert.equal(t.distance, CANNON_DIST);
  toPhase2(b);
  const d = t.distance, st = t.state, clock = t.clock;
  assert.equal(b.pulse(), false);
  assert.equal(b.message, 'Giáp chặn sóng xung kích');
  assert.equal(b.pulseReadyAt, 0);
  assert.equal(t.distance, d);
  assert.equal(t.state, st);
  assert.equal(t.clock, clock);
  assert.ok(b.enemies.includes(t));
});

test('Xe pháo: thả 1 Kẻ phá hoại ở 110 máu và 1 ở 40 máu; không tính vào bộ đếm, không làm đợt xong sớm', () => {
  const b = truckBattle();
  const t = truckOf(b);
  b.damageEnemy(t, 35, {reflect: true});
  advance(b, DT);
  assert.equal(b.alive().filter(e => e.def.saboteur).length, 0, '115 máu: chưa thả');
  b.damageEnemy(t, 10, {reflect: true});
  advance(b, DT);
  const s1 = b.alive().find(e => e.def.saboteur);
  assert.ok(s1 && s1.minion, '105 máu: thả kẻ phá hoại');
  b.damageEnemy(s1, s1.hp);
  assert.equal(b.phase, 'playing', 'hạ kẻ phá hoại không làm đợt xong');
  assert.equal(b.kills - b.minionKills, 0);
  toPhase2(b);
  advance(b, DT);
  assert.equal(b.alive().filter(e => e.def.saboteur).length, 0, '75 máu: chưa thả');
  b.damageEnemy(t, 35, {reflect: true});
  advance(b, DT);
  const s2 = b.alive().find(e => e.def.saboteur);
  assert.ok(s2 && s2.minion, '40 máu: thả kẻ phá hoại thứ hai');
  assert.ok(b.alive().length <= 3);
  // Hạ xe khi kẻ phá hoại còn sống: xe nổ, khói cuốn kẻ phá hoại đi, qua màn.
  b.damageEnemy(t, t.hp, {reflect: true});
  assert.equal(b.phase, 'won');
  assert.equal(s2.state, 'dead');
  assert.equal(b.kills - b.minionKills, 1);
  assert.ok(b.truckDown);
  assert.ok(b.smokeUntil > b.time);
  assert.ok(b.drainEvents().some(ev => ev.type === 'truckDown'));
});

test('Xe pháo: đoạn mở màn 4 giây, bỏ qua được; đồng hồ đòn đứng yên khi đang chiếu', () => {
  const b = new Stage2Battle({seed: 12, wave: ['xe-phao']});
  b.start();
  assert.equal(b.phase, 'intro');
  assert.match(b.message, /Yêu cầu bị từ chối/);
  advance(b, TRUCK_INTRO - 0.5);
  assert.equal(b.phase, 'intro');
  assert.equal(b.time, 0, 'đồng hồ trận đứng yên');
  assert.equal(truckOf(b).life, 0);
  advance(b, 0.6);
  assert.equal(b.phase, 'playing', 'hết 4 giây thì vào trận');
  const b2 = new Stage2Battle({seed: 12, wave: ['xe-phao']});
  b2.start();
  assert.equal(b2.skipIntro(), true);
  assert.equal(b2.phase, 'playing');
  // Đạn lớn đầu tiên bắn 3,5 giây sau khi vào trận.
  let first = null;
  for (let s = 0; s < 5 && first === null; s += DT) { b2.tick(DT); if (b2.drainEvents().some(ev => ev.type === 'shell')) first = +b2.time.toFixed(2); }
  assert.equal(first, BIG_PERIOD);
});

test('Xe pháo: mở hầm báo sớm 0,4 giây đạn lớn đầu tiên của pha 1; pha 2 không có báo sớm (Duy chọn A)', () => {
  function firstWarn(earlyWarn) {
    const b = truckBattle({earlyWarn});
    const warns = [];
    for (let s = 0; s < 8; s += DT) {
      b.tick(DT); b.hp = 100;
      for (const ev of b.drainEvents()) if (ev.type === 'windup' && ev.big) warns.push(+b.time.toFixed(2));
    }
    return warns;
  }
  const off = firstWarn(false), on = firstWarn(true);
  assert.deepEqual(off, [2.3, 5.8]);
  assert.deepEqual(on, [+(2.3 - EARLY_WARN).toFixed(2), 5.8], 'chỉ phát đầu báo sớm, lịch bắn giữ nguyên');
  // Pha 2: báo trước của đòn húc / đập không đổi khi đã mở hầm.
  const a = truckBattle({seed: 9, earlyWarn: false}), c = truckBattle({seed: 9, earlyWarn: true});
  const ta = toPhase2(a), tc = toPhase2(c);
  assert.equal(ta.windup, tc.windup);
  assert.deepEqual(ta.seq, tc.seq);
});

test('Xe pháo: lựu đạn EMP chỉ làm xe khựng 1,2 giây, không mất lượt đang ngắm; Găng Gác Cổng không đẩy xe', () => {
  const b = truckBattle();
  const t = truckOf(b);
  assert.ok(until(b, () => t.state === 'windup'));
  const clock = t.clock;
  assert.equal(b.useItem('emp'), true);
  assert.equal(t.state, 'windup');
  assert.equal(t.clock, clock);
  assert.ok(Math.abs(t.staggerUntil - b.time - TRUCK_EMP) < 1e-9);
  const b2 = truckBattle({glove: 'gac-cong'});
  const t2 = toPhase2(b2);
  const d = t2.distance, seq = t2.seq;
  b2.guardWave();
  assert.equal(t2.distance, d);
  assert.equal(t2.seq, seq);
});

// ---- Điều phối: đợt 4 đủ, bộ đếm 16, thử lại từ xe pháo ------------------------------------
function slay(b) {
  for (let guard = 0; guard < 20 && b.phase === 'playing'; guard++) {
    for (const e of b.alive()) b.damageEnemy(e, e.hp, {reflect: true});
    if (b.phase === 'playing') advance(b, 1.2);
  }
  assert.equal(b.phase, 'won');
}

test('Màn 2 · đợt 4 chơi đủ: Binh xung kích + Pháo thủ → XE PHÁO; bộ đếm 16; xe nổ thì khởi động 100%, hạ lần đầu +15 lõi', () => {
  const run = new Stage2Run({gate: 'engineers'}).jumpTo(4), b = new Stage2Battle({seed: 13});
  assert.equal(STAGE2_WAVES[3].enemies, 3);
  assert.equal(run.enter(b), true);
  b.hp = 70; b.generator = 80;
  slay(b);
  const half = run.update(b);
  assert.equal(half.boss, true);
  assert.equal(run.state, 'boss-pending');
  assert.equal(run.kills(b), 15);
  assert.equal(run.progress, 75);
  // Xe vào: đoạn mở màn chạy trước, máu và độ bền giữ nguyên, không hồi.
  assert.equal(run.enter(b), true);
  assert.equal(run.segment, 'truck');
  assert.equal(b.phase, 'intro');
  assert.equal(b.hp, 70);
  assert.equal(b.generator, 80);
  assert.deepEqual(run.entry, {hp: 70, generator: 80, cores: run.cores, perks: []});
  b.skipIntro();
  const t = truckOf(b);
  assert.equal(b.total, 1);
  // Thả kẻ phá hoại, hạ nó: bộ đếm vẫn 15.
  b.damageEnemy(t, 45, {reflect: true});
  advance(b, DT);
  const s = b.alive().find(e => e.def.saboteur);
  b.damageEnemy(s, s.hp);
  assert.equal(run.kills(b), 15);
  const cores = run.cores;
  b.damageEnemy(t, t.hp, {reflect: true});
  assert.equal(t.hp, TRUCK_PHASE2_AT, 'pha 1 dừng ở 75');
  b.damageEnemy(t, t.hp, {reflect: true});
  advance(b, DT);
  const done = run.update(b);
  assert.equal(done.truck, true);
  assert.equal(run.state, 'won');
  assert.equal(run.progress, 100);
  assert.equal(run.kills(b), 16);
  assert.equal(run.total, 16);
  assert.equal(done.firstTruck, true);
  assert.equal(run.cores, cores + b.coresGained + TRUCK_FIRST_CORES);
  assert.ok(run.stars['dot-4'] >= 1);
  // Đã từng hạ xe: không cộng lại 15 lõi.
  const again = new Stage2Run({truckBeaten: true}).jumpTo(4), b2 = new Stage2Battle({seed: 14});
  again.enter(b2); slay(b2); again.update(b2);
  again.enter(b2); b2.skipIntro(); slay(b2);
  const r2 = again.update(b2);
  assert.equal(r2.firstTruck, false);
  assert.equal(r2.bonusCores, 0);
});

test('Màn 2 · thua ở xe pháo thì "Thử lại" bắt đầu ngay từ đoạn xe pháo, máu và độ bền lúc xe vào (tối thiểu 50 và 40)', () => {
  const run = new Stage2Run({gate: 'civilians'}).jumpTo(4), b = new Stage2Battle({seed: 15});
  run.enter(b);
  b.hp = 30; b.generator = 25;
  slay(b);
  run.update(b);
  run.enter(b);
  b.skipIntro();
  const coresAtTruck = run.cores;
  b.coresGained = 50;
  b.generator = 0; b.tick(DT);
  assert.deepEqual(run.update(b), {lost: true, cause: 'generator'});
  assert.equal(run.atTruck, true);
  assert.equal(run.retry(b), true);
  assert.equal(run.segment, 'truck', 'không đánh lại nửa đầu đợt 4');
  assert.ok(truckOf(b), 'trận thử lại là xe pháo');
  assert.equal(b.phase, 'intro');
  assert.equal(b.hp, RETRY_MIN_HP);
  assert.equal(b.generator, RETRY_MIN_GENERATOR);
  assert.equal(run.cores, coresAtTruck);
  assert.equal(run.kills(b), 15);
  assert.equal(truckOf(b).hp, TRUCK_HP, 'xe đầy máu lại');
  // Vào xe với máu cao thì giữ nguyên.
  b.skipIntro(); b.hp = 0; b.tick(DT); run.update(b);
  run.entry.hp = 90; run.entry.generator = 70;
  run.retry(b);
  assert.equal(b.hp, 90);
  assert.equal(b.generator, 70);
  // Thua ở nửa đầu đợt 4 thì đánh lại nửa đầu.
  const r2 = new Stage2Run().jumpTo(4), b2 = new Stage2Battle({seed: 16});
  r2.enter(b2); b2.hp = 0; b2.tick(DT); r2.update(b2);
  r2.retry(b2);
  assert.equal(r2.segment, 'wave');
  assert.ok(!truckOf(b2));
});

test('Xe pháo: độ khó đổi máu xe và các mốc theo tỉ lệ (Thường đúng 150 / 75 / 110 / 40)', () => {
  const t = d => truckOf(truckBattle({difficulty: d}));
  assert.deepEqual([t('thuong').hp, t('thuong').p2At, ...t('thuong').drops], [150, 75, 110, 40]);
  assert.equal(t('de').hp, 113);
  assert.equal(t('kho').hp, 188);
  assert.equal(t('kho').p2At, 94);
});

test('đấm dồn rồi giơ đỡ: cú đấm xếp hàng không làm mất phản đạn lớn', () => {
  const b = truckBattle();
  const shell = () => b.projectiles.find(p => p.big && !p.back);
  assert.ok(until(b, () => shell() && shell().arriveAt - b.time < 0.4));
  b.punch('left'); advance(b, 0.06); b.punch('right');
  assert.ok(b.queuedPunch);
  b.input(true, false);
  const hp = b.hp;
  assert.ok(until(b, () => b.perfects > 0 || b.hp < hp, 1));
  assert.equal(b.perfects, 1); assert.equal(b.hp, hp);
});
