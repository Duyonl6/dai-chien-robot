// Màn 2 · điều phối bốn đợt (kịch bản bản 2.1, mục 5.7 và 5.10; các dòng 5.15 thuộc đợt code 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Stage2Battle, GENERATOR_MAX, CANNON_PERIOD} from '../public/stage2-battle.js';
import {
  Stage2Run, Stage2Field, STAGE2_WAVES, STAGE2_TOTAL, WAVE_HEAL, RETRY_MIN_HP, RETRY_MIN_GENERATOR,
  ENGINEER_REPAIR, waveStars
} from '../public/stage2-run.js';

const DT = 0.02;
function advance(b, seconds) { for (let t = 0; t < seconds - 1e-7; t += DT) b.tick(Math.min(DT, seconds - t)); }
// Xét điều phối, không xét đánh: hạ ngay mọi địch đang có (pháo thủ bằng phản đạn), chờ nhóm sau ra.
function slayWave(b) {
  for (let guard = 0; guard < 20 && b.phase === 'playing'; guard++) {
    for (const e of b.alive()) b.damageEnemy(e, e.hp, {reflect: true});
    if (b.phase === 'playing') advance(b, 1.2);
  }
  assert.equal(b.phase, 'won');
}
function play(run, b, {hp = null, generator = null} = {}) {
  assert.equal(run.enter(b), true);
  if (hp !== null) b.hp = hp;
  if (generator !== null) b.generator = generator;
  slayWave(b);
  return run.update(b);
}

test('Màn 2: bốn đợt đúng thứ tự bảng 5.7, tổng 16 địch; đợt 4 của đợt code 1 dừng trước xe pháo', () => {
  assert.deepEqual(STAGE2_WAVES.map(w => w.wave), [
    ['xung-kich', ['khien', 'pha-hoai'], 'lien-hoan'],
    ['phao-thu', ['xung-kich', 'phao-thu']],
    [['nang', 'pha-hoai'], ['lien-hoan', 'sung'], ['khien', 'pha-hoai']],
    [['xung-kich', 'phao-thu'], 'xe-phao']
  ]);
  assert.deepEqual(STAGE2_WAVES.map(w => w.enemies), [4, 3, 6, 3]);
  assert.equal(STAGE2_TOTAL, 16);
  assert.deepEqual(STAGE2_WAVES[3].playable, [['xung-kich', 'phao-thu']], 'chưa có xe pháo');
  // Pháo thủ đứng một mình chỉ ở lần gặp đầu (đợt 2), các lần sau đi cặp với địch cận chiến.
  const cannonGroups = STAGE2_WAVES.flatMap(w => w.wave).filter(g => [g].flat().includes('phao-thu'));
  assert.deepEqual(cannonGroups[0], 'phao-thu');
  for (const g of cannonGroups.slice(1)) assert.ok(Array.isArray(g) && g.length === 2);
});

test('Màn 2: tiến độ khởi động chỉ tăng khi xong đợt (25/50/75); nghỉ giữa đợt hồi 20 máu, máy phát không hồi', () => {
  const run = new Stage2Run({gate: 'civilians'}), b = new Stage2Battle({seed: 1});
  assert.equal(run.progress, 0);
  assert.equal(run.enter(b), true);
  assert.equal(b.total, 4);
  assert.equal(run.state, 'fighting');
  b.hp = 55; b.generator = 70;
  for (const e of b.alive()) b.damageEnemy(e, e.hp);
  assert.equal(run.progress, 0, 'hạ địch giữa đợt không tăng tiến độ');
  assert.equal(run.kills(b), 1);
  slayWave(b);
  const r1 = run.update(b);
  assert.equal(r1.wave.id, 'dot-1');
  assert.equal(run.progress, 25);
  assert.equal(run.hp, 55 + WAVE_HEAL);
  assert.equal(r1.heal, WAVE_HEAL);
  assert.equal(run.generator, 70, 'máy phát không hồi');
  assert.equal(run.kills(b), 4);
  assert.equal(run.total, 16);
  // Chờ lệnh “Đợt tiếp theo”: trận đứng yên.
  assert.equal(run.state, 'rest');
  const t = b.time;
  advance(b, 3);
  assert.equal(b.time, t);
  assert.equal(run.update(b), null);
  // Máu không vượt tối đa.
  play(run, b, {hp: 95});
  assert.equal(run.progress, 50);
  assert.equal(run.hp, 100);
  assert.equal(run.state, 'circuit');
  run.chooseCircuit('panel');
  play(run, b);
  assert.equal(run.progress, 75);
  // Nửa đầu đợt 4: tiến độ vẫn 75, không hồi máu, chờ xe pháo (đợt code 2).
  const r4 = play(run, b, {hp: 60});
  assert.equal(r4.boss, true);
  assert.equal(run.state, 'boss-pending');
  assert.equal(run.progress, 75);
  assert.equal(run.hp, 60);
  assert.equal(run.kills(b), 15);
});

test('Màn 2: sau đợt 2 chuyển sang chọn mạch (panel / evacuation); ba nhịp truyện đúng thứ tự sau đợt 1, 2, 3', () => {
  const run = new Stage2Run({gate: 'engineers'}), b = new Stage2Battle({seed: 2});
  play(run, b);
  assert.deepEqual(run.beats, ['confession']);
  play(run, b);
  assert.equal(run.state, 'circuit');
  assert.equal(run.enter(b), false, 'chưa chọn mạch thì chưa vào đợt 3');
  assert.equal(run.chooseCircuit('sai'), false);
  assert.equal(run.chooseCircuit('evacuation'), true);
  assert.equal(run.circuit, 'evacuation');
  assert.equal(run.state, 'rest');
  assert.equal(run.chooseCircuit('panel'), false, 'chỉ chọn một lần');
  play(run, b);
  assert.deepEqual(run.beats, ['confession', 'circuit', 'repair']);
});

test('Màn 2: kỹ sư sửa máy phát +20 sau đợt 3 chỉ khi đã đón kỹ sư; tối đa theo độ bền tối đa', () => {
  const eng = new Stage2Run({gate: 'engineers'}).jumpTo(3), b = new Stage2Battle({seed: 3});
  const r = play(eng, b, {generator: 50});
  assert.equal(r.repair, ENGINEER_REPAIR);
  assert.equal(eng.generator, 70);
  const full = new Stage2Run({gate: 'engineers'}).jumpTo(3);
  play(full, b, {generator: 95});
  assert.equal(full.generator, GENERATOR_MAX);
  const civ = new Stage2Run({gate: 'civilians'}).jumpTo(3);
  const rc = play(civ, b, {generator: 50});
  assert.equal(rc.repair, 0);
  assert.equal(civ.generator, 50);
  // Đợt 1 và 2 không sửa.
  const e1 = new Stage2Run({gate: 'engineers'});
  play(e1, b, {generator: 50});
  assert.equal(e1.generator, 50);
});

test('Màn 2: mở hầm báo sớm 0,4 giây phát đầu của mỗi pháo thủ; lịch bắn giữ nguyên', () => {
  function timeline(gate) {
    const run = new Stage2Run({gate}).jumpTo(2), b = new Stage2Battle({seed: 4});
    run.enter(b);
    const log = [];
    // Pháo thủ thứ nhất (một mình): ghi 2 phát.
    for (let t = 0; t < 6.5; t += DT) {
      b.tick(DT); b.hp = 100;
      for (const ev of b.drainEvents()) if (ev.type === 'windup' || ev.type === 'shell') log.push([ev.type, +b.time.toFixed(2)]);
    }
    // Pháo thủ thứ hai (đi cặp): phát đầu cũng được báo sớm.
    for (const e of b.alive()) b.damageEnemy(e, e.hp, {reflect: true});
    b.drainEvents();
    let spawnAt = null;
    for (let t = 0; t < 2 && spawnAt === null; t += DT) { b.tick(DT); if (b.drainEvents().some(ev => ev.type === 'spawn')) spawnAt = b.time; }
    const second = b.enemies.find(e => e.def.cannon);
    let firstWarn = null, firstShell = null;
    for (let t = 0; t < 4 && firstShell === null; t += DT) {
      b.tick(DT); b.hp = 100;
      for (const ev of b.drainEvents()) {
        if (ev.type === 'windup' && ev.uid === second.uid && firstWarn === null) firstWarn = +(b.time - spawnAt).toFixed(2);
        if (ev.type === 'shell' && ev.uid === second.uid) firstShell = +(b.time - spawnAt).toFixed(2);
      }
    }
    return {log, firstWarn, firstShell};
  }
  const tunnel = timeline('civilians'), eng = timeline('engineers');
  assert.deepEqual(eng.log, [['windup', 2], ['shell', 3], ['windup', 5], ['shell', 6]]);
  assert.deepEqual(tunnel.log, [['windup', 1.6], ['shell', 3], ['windup', 5], ['shell', 6]], 'chỉ phát đầu báo sớm 0,4 giây');
  assert.equal(tunnel.firstShell, CANNON_PERIOD);
  assert.equal(eng.firstShell, CANNON_PERIOD);
  assert.ok(Math.abs(eng.firstWarn - tunnel.firstWarn - 0.4) < 0.03, 'pháo thủ thứ hai cũng được báo sớm phát đầu');
});

test('Màn 2: thử lại đợt khôi phục máu (≥ 50), độ bền máy phát (≥ 40), lõi và thẻ như lúc vào đợt; đợt đã qua và mạch giữ nguyên', () => {
  const run = new Stage2Run({gate: 'engineers', perks: ['khung-gia-co'], hp: 120}), b = new Stage2Battle({seed: 5});
  play(run, b);
  play(run, b, {hp: 30, generator: 25});
  run.chooseCircuit('panel');
  const coresAtEntry = run.cores;
  assert.equal(run.hp, 50, 'vào đợt 3 với 30 + 20 máu');
  assert.equal(run.enter(b), true);
  b.coresGained = 99;
  b.generator = 0; b.tick(DT);
  assert.equal(b.phase, 'lost');
  assert.deepEqual(run.update(b), {lost: true, cause: 'generator'});
  assert.equal(run.state, 'lost');
  assert.equal(run.retry(b), true);
  assert.equal(run.current.id, 'dot-3', 'đánh lại đúng đợt đó');
  assert.equal(b.hp, 50);
  assert.equal(b.generator, RETRY_MIN_GENERATOR);
  assert.equal(b.kills, 0);
  assert.equal(run.cores, coresAtEntry);
  assert.deepEqual(run.perks, ['khung-gia-co']);
  assert.deepEqual(run.cleared, ['dot-1', 'dot-2']);
  assert.equal(run.circuit, 'panel');
  assert.equal(run.kills(b), 7);
  // Vào đợt với máu cao thì giữ nguyên máu đó; máu thấp thì nâng lên 50.
  b.hp = 0; b.tick(DT); run.update(b);
  run.entry.hp = 30; run.entry.generator = 90;
  run.retry(b);
  assert.equal(b.hp, RETRY_MIN_HP);
  assert.equal(b.generator, 90);
  b.hp = 0; b.tick(DT); run.update(b);
  run.entry.hp = 110;
  run.retry(b);
  assert.equal(b.hp, 110);
});

test('Màn 2: sao mỗi đợt — ★ qua, ★★ mất ≤ 20 máu và máy phát ≤ 20, ★★★ thêm đỡ hoàn hảo ≥ số địch; giữ điểm cao nhất', () => {
  assert.equal(waveStars({hpLost: 21, generatorLost: 0, perfects: 9, enemies: 4}), 1);
  assert.equal(waveStars({hpLost: 0, generatorLost: 21, perfects: 9, enemies: 4}), 1);
  assert.equal(waveStars({hpLost: 20, generatorLost: 20, perfects: 3, enemies: 4}), 2);
  assert.equal(waveStars({hpLost: 20, generatorLost: 20, perfects: 4, enemies: 4}), 3);
  const run = new Stage2Run(), b = new Stage2Battle({seed: 6});
  run.enter(b); b.perfects = 4; slayWave(b);
  assert.equal(run.update(b).stars, 3);
  // Chơi lại đợt 1 kém hơn (lối thử của sân thử) không làm mất sao cũ.
  run.index = 0; run.state = 'rest'; run.cleared = [];
  run.enter(b); b.hp = 50; slayWave(b);
  assert.equal(run.update(b).stars, 1);
  assert.equal(run.stars['dot-1'], 3);
});

test('Màn 2: độ khó truyền vào trận — máu địch, sát thương máy phát ×0,7 / ×1,3', () => {
  const b = new Stage2Battle({seed: 7});
  const de = new Stage2Run({difficulty: 'de'}).jumpTo(2);
  de.enter(b);
  assert.equal(b.enemies[0].hp, 45, 'pháo thủ 60 × 0,75');
  assert.equal(b.damageGenerator(20, 'shell'), 14);
  const kho = new Stage2Run({difficulty: 'kho'}).jumpTo(2);
  kho.enter(b);
  assert.equal(b.enemies[0].hp, 75);
  assert.equal(b.damageGenerator(20, 'shell'), 26);
});

test('Sân thử Màn 2: Ronaldo ở bệ chắn, máy phát 3 ô phía tây; lướt về máy phát đưa Ronaldo sát máy phát', () => {
  const run = new Stage2Run().jumpTo(1), b = new Stage2Battle({seed: 8});
  run.enter(b);
  const field = new Stage2Field(), player = {x: 0, y: 0};
  field.begin({x: 90, y: 37});
  assert.deepEqual(field.generatorPos, {x: 87, y: 37});
  field.step(player, b);
  assert.deepEqual(player, {x: 90, y: 37});
  assert.ok(field.posOf(b.enemies[0]).x > player.x, 'địch cận chiến vào từ phía đông');
  b.dash('left');
  advance(b, 0.6);
  field.step(player, b);
  assert.deepEqual(player, {x: 87, y: 37});
  field.end();
  assert.equal(field.active, false);
});
