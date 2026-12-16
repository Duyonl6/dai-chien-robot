// Màn 2 · luật trận (kịch bản bản 2.1, mục 5.3–5.6 và các dòng 5.15 thuộc đợt code 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Stage2Battle, checkGroup, STAGE2_TYPES, GENERATOR_MAX, CANNON_DIST, SABOTEUR_LANE, REFLECT_DAMAGE,
  MINE_FUSE, FOLLOW_DELAY
} from '../public/stage2-battle.js';
import {STAGE2_WAVES} from '../public/stage2-run.js';
import {MELEE_DIST, PUNCH_RANGE} from '../public/game-core.js';

const DT = 0.02;
function advance(b, seconds) { for (let t = 0; t < seconds - 1e-7; t += DT) b.tick(Math.min(DT, seconds - t)); }
function until(b, pred, max = 20) {
  for (let t = 0; t < max; t += DT) { if (pred()) return true; b.tick(DT); }
  return pred();
}
function battle(wave, options = {}) {
  const b = new Stage2Battle({seed: 7, ...options, wave});
  b.start();
  return b;
}
const cannonOf = b => b.enemies.find(e => e.def.cannon);
// Đi tới lúc viên đạn pháo thủ còn `left` giây nữa mới chạm Ronaldo.
function untilShellLeft(b, left) {
  assert.ok(until(b, () => b.projectiles.some(p => !p.back)), 'pháo thủ phải bắn');
  const p = b.projectiles.find(x => !x.back);
  advance(b, p.arriveAt - b.time - left);
  return p;
}

test('Màn 2: pháo thủ 60 máu đứng ở khoảng cách 12, báo trước 1,0 giây, đạn bay 0,9 giây, mỗi 3 giây một phát', () => {
  const b = battle(['phao-thu']);
  const c = cannonOf(b);
  assert.equal(c.hp, 60);
  assert.equal(c.distance, CANNON_DIST);
  assert.equal(STAGE2_TYPES['phao-thu'].cores, 4);
  const log = [];
  for (let t = 0; t < 10; t += DT) {
    b.tick(DT);
    for (const ev of b.drainEvents()) if (ev.type === 'windup' || ev.type === 'shell') log.push([ev.type, +b.time.toFixed(2)]);
    b.hp = 100;   // đứng chịu cũng được, chỉ xét lịch bắn
  }
  const windups = log.filter(l => l[0] === 'windup').map(l => l[1]);
  const shells = log.filter(l => l[0] === 'shell').map(l => l[1]);
  assert.deepEqual(shells, [3, 6, 9]);
  assert.deepEqual(windups, [2, 5, 8], 'báo trước 1,0 giây trước mỗi phát');
  // Đạn chạm sau 0,9 giây.
  const b2 = battle(['phao-thu']);
  until(b2, () => b2.projectiles.length);
  const p = b2.projectiles[0];
  assert.ok(Math.abs(p.arriveAt - p.firedAt - 0.9) < 1e-9);
  // Đứng ngoài tầm đấm và tầm sóng: đấm hụt, sóng không có mục tiêu, không tốn lượt hồi.
  assert.equal(b2.punch('left'), false);
  assert.match(b2.message, /PHÁO THỦ Ở XA/);
  assert.equal(b2.pulse(), false);
  assert.equal(b2.pulseReadyAt, 0);
  assert.match(b2.message, /ngoài tầm sóng/);
});

test('Màn 2: bảng bốn cách xử lý đạn — phản đạn / đỡ −5 / chịu −10 / cúi hoặc lướt làm máy phát −20', () => {
  // Đỡ hoàn hảo: 0 máu, máy phát an toàn, đạn bay ngược 0,55 giây trúng người bắn 30.
  let b = battle(['phao-thu']);
  untilShellLeft(b, 0.3);
  b.input(true, false);
  advance(b, 0.32);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, GENERATOR_MAX);
  const back = b.projectiles.find(p => p.back);
  assert.ok(back, 'đạn đổi hướng');
  assert.ok(Math.abs(back.arriveAt - back.firedAt - 0.55) < 1e-9);
  assert.equal(b.perfects, 1);
  advance(b, 0.6);
  assert.equal(cannonOf(b).hp, 60 - REFLECT_DAMAGE);
  // Đỡ thường (đã xòe tay từ lâu, quá cửa sổ 0,6 giây): −5.
  b = battle(['phao-thu']);
  untilShellLeft(b, 1.5);
  b.input(true, false);
  advance(b, 1.6);
  assert.equal(b.hp, 95);
  assert.equal(b.generator, GENERATOR_MAX);
  assert.equal(cannonOf(b).hp, 60);
  // Đứng chịu: −10.
  b = battle(['phao-thu']);
  untilShellLeft(b, 0.1);
  advance(b, 0.2);
  assert.equal(b.hp, 90);
  assert.equal(b.generator, GENERATOR_MAX);
  // Cúi né: 0 máu, máy phát −20, lần đầu có chữ to.
  b = battle(['phao-thu']);
  untilShellLeft(b, 0.2);
  b.input(false, true);
  advance(b, 0.3);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, 80);
  assert.equal(b.message, 'Phía sau bạn là máy phát — hãy đỡ đạn!');
  // Lướt (về phía đại lộ, vẫn ở bệ chắn): máy phát −20.
  b = battle(['phao-thu']);
  untilShellLeft(b, 0.2);
  assert.equal(b.dash('right'), true);
  advance(b, 0.3);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, 80);
});

test('Màn 2: phản đạn đổi hướng đúng một lần, trúng đúng người bắn, không nạp phản kích ×2', () => {
  const b = battle([['xung-kich', 'phao-thu']]);
  const c = cannonOf(b);
  untilShellLeft(b, 0.25);
  b.input(true, false);
  advance(b, 0.27);
  const reflected = b.projectiles.filter(p => p.back);
  assert.equal(reflected.length, 1);
  assert.equal(reflected[0].uid, c.uid, 'tự tìm đúng người bắn');
  assert.ok(b.time >= b.bonusUntil, 'không có thưởng phản kích ×2');
  // Trong lúc đạn bay ngược, đỡ hoàn hảo lại cũng không đổi hướng lần nữa và không chạm Ronaldo.
  b.input(false, false); b.input(true, false);
  const hp = b.hp, melee = b.enemies.find(e => e.type === 'xung-kich');
  advance(b, 0.6);
  assert.equal(c.hp, 30);
  assert.equal(melee.hp, 40, 'binh xung kích không bị đạn phản');
  assert.ok(b.hp >= hp - 10, 'đạn phản không quay lại Ronaldo');
  assert.equal(b.projectiles.filter(p => p.uid === c.uid && p.back).length, 0);
});

test('Màn 2: pháo thủ chỉ nhận sát thương từ phản đạn', () => {
  const b = battle(['phao-thu']);
  const c = cannonOf(b);
  b.damageEnemy(c, 10);
  b.damageEnemy(c, 20, {charged: true, power: true});
  assert.equal(c.hp, 60);
  b.damageEnemy(c, REFLECT_DAMAGE, {reflect: true});
  assert.equal(c.hp, 30);
  // Hai lần phản đạn hạ pháo thủ.
  b.damageEnemy(c, REFLECT_DAMAGE, {reflect: true});
  assert.equal(c.state, 'dead');
  assert.equal(b.phase, 'won');
});

test('Màn 2: mỗi người bắn tối đa một viên đang bay; người bắn chết thì viên đang bay bị hủy', () => {
  const b = battle(['phao-thu']);
  const c = cannonOf(b);
  let most = 0;
  for (let t = 0; t < 20; t += DT) {
    b.tick(DT);
    b.hp = 100;
    most = Math.max(most, b.projectiles.filter(p => p.uid === c.uid).length);
    // Ép pháo thủ muốn bắn ngay khi viên cũ còn bay.
    if (b.projectiles.length && c.state === 'recover') c.fireAt = Math.min(c.fireAt, c.life + 0.3);
  }
  assert.equal(most, 1);
  const b2 = battle([['xung-kich', 'phao-thu']]);
  const c2 = cannonOf(b2);
  untilShellLeft(b2, 0.5);
  assert.equal(b2.projectiles.length, 1);
  b2.damageEnemy(c2, 60, {reflect: true});
  assert.equal(b2.projectiles.length, 0, 'đạn bị hủy khi người bắn chết');
  const hp = b2.hp, gen = b2.generator;
  b2.input(false, true);
  advance(b2, 0.6);
  assert.equal(b2.generator, gen);
  assert.ok(b2.hp >= hp - 18);
});

test('Màn 2: luật nhường nhịp — đạn không chạm trong 0,6 giây quanh lúc đòn cận chiến chạm', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    for (const melee of ['xung-kich', 'lien-hoan', 'khien', 'nang']) {
      const b = new Stage2Battle({seed, wave: [[melee, 'phao-thu']]});
      b.start();
      const meleeAt = [], shellAt = [];
      b.meleeImpact = function (e, c) { meleeAt.push(this.time); return Stage2Battle.prototype.meleeImpact.call(this, e, c); };
      b.shellImpact = function (p, s) { shellAt.push(this.time); return Stage2Battle.prototype.shellImpact.call(this, p, s); };
      for (let t = 0; t < 40; t += DT) { b.tick(DT); b.hp = 100; b.generator = 100; }
      assert.ok(shellAt.length >= 8 && meleeAt.length >= 8, `${melee}/${seed}: đủ đòn để xét`);
      for (const s of shellAt) for (const m of meleeAt)
        assert.ok(Math.abs(s - m) >= 0.6 - 0.05, `${melee}/${seed}: đạn ${s.toFixed(2)} sát đòn ${m.toFixed(2)}`);
    }
  }
});

test('Màn 2: lính súng lọt đạn khi lướt né thì máy phát −4 mỗi viên (cả loạt −12), Ronaldo không mất máu', () => {
  const b = battle(['sung']);
  const g = b.enemies[0];
  assert.ok(until(b, () => g.state === 'windup' && g.windup - g.clock < 0.08));
  assert.equal(b.dash('right'), true);
  advance(b, 0.8);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, 88);
  // Cúi không né đạn: trúng Ronaldo, máy phát không mất.
  const b2 = battle(['sung']);
  const g2 = b2.enemies[0];
  until(b2, () => g2.state === 'windup');
  b2.input(false, true);
  advance(b2, 2);
  assert.equal(b2.generator, GENERATOR_MAX);
  assert.ok(b2.hp < 100);
});

test('Màn 2: kẻ phá hoại 20 máu, chạy 3,2 ô/giây, không bao giờ đánh Ronaldo, mìn nổ đúng 4 giây sau khi đặt (−25)', () => {
  const b = battle(['pha-hoai']);
  const s = b.enemies[0];
  assert.equal(s.hp, 20);
  assert.equal(s.laneX, SABOTEUR_LANE);
  advance(b, 1);
  assert.ok(Math.abs(s.laneX - (SABOTEUR_LANE - 3.2)) < 1e-6, 'chạy 3,2 ô/giây');
  let plantedAt = null, boomAt = null, hurt = 0;
  for (let t = 0; t < 30; t += DT) {
    b.tick(DT);
    for (const ev of b.drainEvents()) {
      if (ev.type === 'mine' && plantedAt === null) plantedAt = b.time;
      if (ev.type === 'mineBoom' && boomAt === null) boomAt = b.time;
      if (ev.type === 'hurt' || ev.type === 'block') hurt++;
    }
    if (b.phase !== 'playing') break;
  }
  assert.ok(Math.abs(plantedAt - 3) < 0.03, 'tới máy phát sau ~3 giây từ mép sân');
  assert.ok(Math.abs(boomAt - plantedAt - MINE_FUSE) < 1e-6, 'nổ đúng 4 giây');
  assert.equal(hurt, 0);
  assert.equal(b.hp, 100, 'không bao giờ đánh Ronaldo');
  assert.equal(b.generator % 25, 0);
  assert.ok(b.generator < GENERATOR_MAX);
});

test('Màn 2: lướt về phía máy phát rồi một cú đấm gỡ mìn; lướt về phía đại lộ trở lại bệ chắn', () => {
  const b = battle(['pha-hoai']);
  until(b, () => b.mines.length);
  assert.equal(b.mines.length, 1);
  // Đứng ở bệ chắn thì không với tới.
  assert.ok(b.saboteurDistance(0) > PUNCH_RANGE);
  assert.equal(b.dash('left'), true);
  assert.equal(b.post, 'generator');
  advance(b, 0.6);
  assert.equal(b.ronX, 0);
  assert.equal(b.punch('right'), true);
  assert.equal(b.mines.length, 0, 'một cú đấm gỡ mìn');
  advance(b, 5);
  assert.equal(b.generator, GENERATOR_MAX, 'mìn đã gỡ không nổ');
  advance(b, 1.3);
  assert.equal(b.dash('right'), true);
  assert.equal(b.post, 'plinth');
  advance(b, 0.6);
  assert.equal(b.ronX, 3);
});

test('Màn 2: sóng xung kích đẩy kẻ phá hoại về mép sân và bắt chạy lại; mìn đã đặt vẫn đếm', () => {
  const b = battle(['pha-hoai']);
  const s = b.enemies[0];
  until(b, () => s.distance <= 4.4);
  assert.equal(b.pulse(), true);
  assert.equal(s.laneX, SABOTEUR_LANE);
  assert.equal(s.state, 'run');
  assert.match(b.message, /MÉP SÂN/);
  // Bị đấm thì ngã 0,6 giây (đứng yên trên làn), 20 máu = 2 cú.
  until(b, () => s.distance <= PUNCH_RANGE);
  b.lastPunch = -1;
  assert.equal(b.punch('left'), true);
  assert.equal(s.hp, 10);
  const x = s.laneX;
  advance(b, 0.58);
  assert.equal(s.laneX, x, 'ngã 0,6 giây');
  advance(b, 0.1);
  assert.ok(s.laneX !== x);
});

test('Màn 2: rời bệ chắn thì địch cận chiến bám theo, tới sát sau 0,8 giây và không đánh trúng trong lúc bám', () => {
  const b = battle(['xung-kich']);
  const e = b.enemies[0];
  until(b, () => e.state === 'windup');
  assert.equal(b.dash('left'), true);
  assert.equal(e.state, 'approach');
  assert.ok(e.distance > MELEE_DIST + 2.9);
  advance(b, FOLLOW_DELAY / 2);
  assert.ok(e.distance > MELEE_DIST && e.distance < MELEE_DIST + 3);
  advance(b, FOLLOW_DELAY / 2 + 0.04);
  assert.equal(e.distance, MELEE_DIST);
  assert.equal(b.hp, 100);
  advance(b, 0.04);
  assert.equal(e.state, 'windup', 'tới sát rồi vung đòn ngay');
});

test('Màn 2: tối đa 3 địch cùng lúc (1 cận chiến + 1 đứng xa + 1 kẻ phá hoại), không bao giờ hai cận chiến', () => {
  assert.equal(checkGroup(['khien', 'pha-hoai']), true);
  assert.equal(checkGroup(['lien-hoan', 'sung', 'pha-hoai']), true);
  assert.equal(checkGroup(['xung-kich', 'khien']), false, 'hai cận chiến');
  assert.equal(checkGroup(['phao-thu', 'sung']), false, 'hai đứng xa');
  assert.equal(checkGroup(['xung-kich', 'phao-thu', 'pha-hoai', 'pha-hoai']), false);
  assert.throws(() => new Stage2Battle({wave: [['xung-kich', 'nang']]}));
  for (const w of STAGE2_WAVES) for (const g of w.wave) assert.ok(checkGroup(g), `${w.id}: ${g}`);
  // Chạy đợt 3 (nặng nhất) và đếm địch còn sống mỗi bước.
  const b = new Stage2Battle({seed: 3, wave: STAGE2_WAVES[2].wave});
  b.start();
  let maxAlive = 0, maxMelee = 0;
  for (let t = 0; t < 120 && b.phase === 'playing'; t += DT) {
    b.tick(DT); b.hp = 100; b.generator = 100;
    const alive = b.alive();
    maxAlive = Math.max(maxAlive, alive.length);
    maxMelee = Math.max(maxMelee, alive.filter(e => !e.ranged && !e.def.saboteur).length);
    // Hạ dần địch cận chiến để nhóm sau xuất hiện.
    if (t > 6) for (const e of alive) b.damageEnemy(e, e.hp, {reflect: true});
  }
  assert.ok(maxAlive <= 3 && maxAlive >= 2);
  assert.equal(maxMelee, 1);
});

test('Màn 2: hết địch mà còn mìn thì đợt chưa xong tới khi gỡ mìn', () => {
  const b = battle([['xung-kich', 'pha-hoai']]);
  until(b, () => b.mines.length);
  for (const e of b.alive()) b.damageEnemy(e, e.hp);
  assert.equal(b.phase, 'playing');
  b.dash('left');
  advance(b, 0.6);
  b.punch('right');
  assert.equal(b.phase, 'won');
  assert.equal(b.generator, GENERATOR_MAX);
});

test('Màn 2: máy phát hoặc Ronaldo về 0 cùng bước với điều kiện thắng thì xét thua trước', () => {
  // Máy phát: mìn nổ cùng bước với đạn phản hạ pháo thủ cuối cùng.
  let b = battle([['xung-kich', 'phao-thu']]);
  const c = cannonOf(b);
  b.damageEnemy(b.enemies.find(e => e.type === 'xung-kich'), 40);
  c.hp = 30;
  b.generator = 25;
  b.mines.push({uid: 0, plantedAt: 0, explodeAt: 1e9});
  untilShellLeft(b, 0.2);
  b.input(true, false);
  advance(b, 0.22);
  const back = b.projectiles.find(p => p.back);
  assert.ok(back);
  b.mines[0].explodeAt = back.arriveAt;
  let sawWon = false;
  for (let t = 0; t < 1 && b.phase === 'playing'; t += DT) { b.tick(DT); if (b.phase === 'won') sawWon = true; }
  assert.equal(c.state, 'dead');
  assert.equal(sawWon, false);
  assert.equal(b.phase, 'lost');
  assert.equal(b.lossCause, 'generator');
  // Ronaldo: đòn cận chiến hạ Ronaldo cùng bước đạn phản hạ pháo thủ.
  b = battle([['xung-kich', 'phao-thu']]);
  const c2 = cannonOf(b), m = b.enemies.find(e => e.type === 'xung-kich');
  c2.hp = 30;
  b.hp = 1;
  b.phase = 'won';
  b.settle();
  assert.equal(b.phase, 'won', 'còn máu thì thắng giữ nguyên');
  b.phase = 'won'; b.hp = 0; b.settle();
  assert.equal(b.phase, 'lost');
  assert.equal(m.hp, 40);
});

test('Màn 2: độ khó nhân sát thương lên máy phát ×0,7 (Dễ) và ×1,3 (Khó)', () => {
  const de = new Stage2Battle({difficulty: 'de'}), thuong = new Stage2Battle(), kho = new Stage2Battle({difficulty: 'kho'});
  assert.equal(de.damageGenerator(20, 'shell'), 14);
  assert.equal(thuong.damageGenerator(20, 'shell'), 20);
  assert.equal(kho.damageGenerator(20, 'shell'), 26);
  assert.equal(new Stage2Battle({difficulty: 'de'}).damageGenerator(25, 'mine'), 18);
  assert.equal(new Stage2Battle({difficulty: 'kho'}).damageGenerator(25, 'mine'), 33);
  assert.equal(new Stage2Battle({difficulty: 'de'}).damageGenerator(4, 'leak'), 3);
  // Báo trước của đạn không dưới 0,8 giây ở mức Thường.
  const b = battle(['phao-thu']);
  assert.ok(b.cannonLead(cannonOf(b)) >= 0.8);
  // Cúi né đạn ở mức Dễ: máy phát −14.
  const b2 = battle(['phao-thu'], {difficulty: 'de'});
  untilShellLeft(b2, 0.2);
  b2.input(false, true);
  advance(b2, 0.3);
  assert.equal(b2.generator, 86);
});

test('Màn 2: mất dấu tay (tạm dừng) trong lúc đạn bay thì không gây thiệt hại; đồng hồ đứng yên khi không chơi', () => {
  const b = battle(['phao-thu']);
  untilShellLeft(b, 0.4);
  b.pause('Camera mất dấu bàn tay.');
  const t = b.time, p = {...b.projectiles[0]};
  advance(b, 5);
  assert.equal(b.time, t);
  assert.deepEqual(b.projectiles[0], p);
  assert.equal(b.hp, 100);
  assert.equal(b.generator, GENERATOR_MAX);
  b.resume();
  b.input(true, false);
  advance(b, 0.5);
  assert.equal(b.hp, 100, 'tiếp tục rồi đỡ hoàn hảo được');
  assert.ok(b.projectiles.some(x => x.back));
});
