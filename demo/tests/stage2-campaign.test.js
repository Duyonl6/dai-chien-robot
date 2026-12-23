// Màn 2 trong chiến dịch: mang đồ từ Màn 1, bãi biến áp, bốn đợt, mạch điện, thử lại, chơi tiếp, sang Màn 3 (kịch bản 5.9–5.16).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Stage2Battle} from '../public/stage2-battle.js';
import {Stage2Field} from '../public/stage2-run.js';
import {Stage2Campaign, ALARM_ID} from '../public/stage2-campaign.js';
import {PLINTH, STAGE2_YARD} from '../public/stage2-layout.js';
import {Yard} from '../public/stage2-yard.js';
import {FUSE, FUSE_REPAIR} from '../public/stage2-perks.js';
import {campaignFromOldSave, campaignFromStage1, sanitizeCampaign, toStage3, replayStage2, replayStage3, CampaignStore} from '../public/campaign-carry.js';

const start = (patch = {}, options) => { const c = campaignFromOldSave('engineers'); Object.assign(c.kit, patch); return new Stage2Campaign(c, options); };
// Thắng trận đang đánh bằng luật thật: hạ từng địch, không chạm vào biến kết quả.
function win(run, g, limit = 4000) {
  for (let i = 0; i < limit && g.phase !== 'won'; i++) {
    if (g.phase === 'intro') g.skipIntro();
    for (const e of [...g.enemies]) if (e.state !== 'dead' && e.hp > 0) g.damageEnemy(e, 9999, {charged: true, power: true, reflect: true});   // reflect: pháo thủ chỉ chết vì đạn phản
    g.tick(1 / 60); g.drainEvents();
  }
  assert.equal(g.phase, 'won');
  return run.update(g);
}
const wave = (run, g) => { run.enter(g); return win(run, g); };
const settle = run => { if (run.state === 'circuit') run.chooseCircuit('panel'); if (run.hand) run.pick(run.hand[0]); };
const defend = run => { run.beginDefense(); return new Stage2Battle({difficulty: 'thuong'}); };

test('mang lõi, thẻ, túi đồ và lựa chọn cổng từ Màn 1; vào màn đầy máu, chưa phòng thủ', () => {
  const stage1 = {cores: 37, perks: ['giap-tay'], quick: 'emp', hp: 12, street: {bag: [{id: 'emp', n: 2}], rescued: ['a', 'b', 'c']}, cardSeed: 9};
  const c = campaignFromStage1(stage1, 'civilians', {perfects: 5, time: 100, kills: 16});
  assert.equal(c.stage, 2); assert.equal(c.gate, 'civilians'); assert.equal(c.kit.cores, 37);
  assert.deepEqual(c.kit.bag, [{id: 'emp', n: 2}]);
  const run = new Stage2Campaign(c, {});
  assert.equal(run.phase, 'yard'); assert.equal(run.hp, run.maxHp); assert.equal(run.cores, 37); assert.equal(run.quick, 'emp');
  assert.equal(campaignFromOldSave(undefined), null, 'chưa xong Màn 1 thì chưa có chiến dịch');
});

test('bốn đợt đi đúng thứ tự: thẻ sau đợt 1 và 3, mạch điện sau đợt 2, xe pháo ở đợt 4, thưởng hạ xe lần đầu', () => {
  const run = start(), g = defend(run), seen = [];
  let last = wave(run, g);
  assert.equal(last.wave.n, 1); assert.equal(run.state, 'rest'); assert.equal(run.hand?.length, 3); assert.equal(run.progress, 25); settle(run);
  last = wave(run, g);
  assert.equal(run.state, 'circuit'); assert.equal(run.hand, null); assert.equal(run.progress, 50); assert.equal(run.chooseCircuit('evacuation'), true);
  last = wave(run, g); assert.equal(run.hand?.length, 3); settle(run); seen.push(last.wave.n);
  last = wave(run, g); assert.ok(last.boss, 'hạ hai lính mở đường thì xe pháo vào'); assert.equal(run.state, 'boss-pending');
  const before = run.cores;
  last = wave(run, g);
  assert.equal(run.state, 'won'); assert.equal(run.progress, 100); assert.ok(last.firstTruck); assert.ok(run.cores >= before + 15);
  assert.equal(run.kills(g), run.total); assert.equal(run.circuit, 'evacuation'); assert.deepEqual(seen, [3]);
  const again = start({}, {truckBeaten: true}), h = defend(again);
  for (let i = 0; i < 5; i++) { last = wave(again, h); settle(again); }
  assert.ok(!last.firstTruck, 'đã hạ xe pháo rồi thì không thưởng lần nữa');
});

test('lính tuần báo động: đợt 1 thêm đúng một kẻ phá hoại, các đợt sau không đổi', () => {
  const calm = start(), run = start();
  run.street.alarms.push(ALARM_ID);
  assert.equal(run.current.enemies, calm.current.enemies + 1); assert.equal(run.total, calm.total + 1);
  const g = defend(run); wave(run, g); settle(run);
  assert.equal(run.current.enemies, 3); assert.equal(run.kills(g), 5);
});

test('thử lại: máu ít nhất 50, máy phát ít nhất 40, đồ và lõi về lúc vào đợt, mạch vẫn giữ', () => {
  const run = start({bag: [{id: 'sua-chua', n: 2}], quick: 'sua-chua'}), g = defend(run);
  wave(run, g); settle(run); wave(run, g); settle(run);
  run.hp = 20; run.generator = 15;
  const cores = run.cores;
  run.enter(g); run.useQuick(g); run.cores += 50;
  g.hp = 5; g.hurt(50, false);
  assert.equal(g.phase, 'lost'); assert.ok(run.update(g).lost); assert.equal(run.state, 'lost');
  run.retry(g);
  assert.equal(g.phase, 'playing'); assert.ok(g.hp >= 50); assert.ok(g.generator >= 40); assert.equal(run.quickCount(), 2);
  assert.equal(run.circuit, 'panel'); assert.equal(run.current.n, 3); assert.equal(run.cores, cores);
});

test('thua ở xe pháo thì đánh lại từ xe pháo, không phải đánh lại lính mở đường', () => {
  const run = start(), g = defend(run);
  for (let i = 0; i < 4; i++) { wave(run, g); settle(run); }
  assert.equal(run.state, 'boss-pending'); run.enter(g);
  if (g.phase === 'intro') g.skipIntro();
  g.lose('generator'); assert.ok(run.update(g).lost); run.retry(g);
  assert.ok(run.atTruck); if (g.phase === 'intro') g.skipIntro();
  assert.ok(g.truck); assert.equal(g.enemies.filter(e => e.state !== 'dead').length, 1);
});

test('lưu giữa màn rồi chơi tiếp: đúng đợt, đúng máu, máy phát, mạch và thẻ đang chờ chọn', () => {
  const c = campaignFromOldSave('civilians'), run = new Stage2Campaign(c, {}), g = defend(run);
  wave(run, g); settle(run); wave(run, g); run.chooseCircuit('evacuation'); wave(run, g);
  run.generator = 61; run.hp = 73;
  c.kit = run.kit(); c.s2 = run.snapshot(); c.circuit = run.circuit;
  const back = new Stage2Campaign(sanitizeCampaign(JSON.parse(JSON.stringify(c))), {});
  assert.equal(back.phase, 'defense'); assert.equal(back.current.n, 4); assert.equal(back.hp, 73); assert.equal(back.generator, 61);
  assert.equal(back.circuit, 'evacuation'); assert.deepEqual(back.hand, run.hand); assert.equal(back.progress, 75);
  assert.equal(back.kills({kills: 0, minionKills: 0}), 13); assert.deepEqual(back.perks, run.perks);
});

test('bãi biến áp: cứu mỗi kỹ thuật viên +5 lõi, đủ hai người được một Cầu chì; Cầu chì sửa máy phát 25', () => {
  const run = start(), yard = new Yard(run.street, STAGE2_YARD), got = [];
  for (const v of STAGE2_YARD.civilians) for (let i = 0; i < 3; i++) got.push(...yard.punch({x: v.x + 0.8, y: v.y}, {x: -1, y: 0}).events);
  assert.equal(got.filter(e => e.type === 'cores').reduce((n, e) => n + e.n, 0), 10);
  assert.ok(got.some(e => e.type === 'allRescued')); assert.ok(got.some(e => e.type === 'reveal'));
  assert.deepEqual(run.street.bag, [{id: FUSE, n: 1}]);
  run.setQuick(FUSE);
  const g = defend(run); run.enter(g); g.generator = 40; g.tick(1 / 60);
  assert.ok(run.useQuick(g)); assert.equal(g.generator, 40 + FUSE_REPAIR); assert.equal(run.quickCount(), 0);
});

test('sang Màn 3 mang theo kit và mạch; chơi lại Màn 2 hay Màn 3 xoá đúng các lựa chọn về sau', () => {
  const c = campaignFromOldSave('engineers'); c.kit.cores = 20; c.kit2 = structuredClone(c.kit);
  const c3 = toStage3(c, {kit: {...c.kit, cores: 90}, circuit: 'panel', stats: c.stats});
  assert.equal(c3.stage, 3); assert.equal(c3.circuit, 'panel'); assert.equal(c3.kit.cores, 90); assert.equal(c3.done, false);
  const done = {...structuredClone(c3), link: 'network', done: true, kit: {...c3.kit, cores: 1}};
  const r3 = replayStage3(done); assert.equal(r3.kit.cores, 90); assert.equal(r3.link, null); assert.equal(r3.done, false); assert.equal(r3.circuit, 'panel');
  const r2 = replayStage2(done); assert.equal(r2.stage, 2); assert.equal(r2.kit.cores, 20); assert.equal(r2.circuit, null); assert.equal(r2.gate, 'engineers');
});

test('bản lưu hỏng không làm hỏng trò chơi; sao giữ mức cao nhất, thành tích mở một lần', () => {
  for (const bad of [null, 5, {}, {v: 1, stage: 9}, {v: 1, stage: 3, gate: 'engineers'}, {v: 1, stage: 2, gate: 'x'}]) assert.equal(sanitizeCampaign(bad), null);
  const progress = {data: {completed: {}}, saved: 0, save() { this.saved++; }}, store = new CampaignStore(progress);
  store.addStars(2, {'dot-1': 3, 'dot-2': 1}); store.addStars(2, {'dot-1': 1, 'dot-2': 2});
  assert.deepEqual(store.stars(2), {'dot-1': 3, 'dot-2': 2}); assert.deepEqual(store.stars(3), {});
  assert.ok(store.unlock('phao-doi')); assert.ok(!store.unlock('phao-doi')); assert.ok(progress.saved > 0);
});

test('ô phòng thủ: Ronaldo đứng ở bệ chắn, lướt trái về máy phát, lướt phải ra lại', () => {
  const run = start(), g = defend(run), field = new Stage2Field(), player = {...PLINTH};
  field.begin(PLINTH); run.enter(g);
  const go = n => { for (let i = 0; i < n; i++) { g.tick(1 / 60); field.step(player, g); } };
  if (g.phase === 'intro') g.skipIntro();
  go(5); const x0 = player.x;
  g.dash('left'); go(50); assert.equal(g.post, 'generator'); assert.ok(player.x < x0 - 1.5);
  g.time += 3; g.dash('right'); go(150); assert.equal(g.post, 'plinth'); assert.ok(Math.abs(player.x - x0) < 0.2);
});

test('lính súng ở phòng tuyến nhắc ĐỠ, không nhắc lướt; đạn lướt né thì lọt vào máy phát', () => {
  const run = start(), g = defend(run), said = [];
  run.enter(g); if (g.phase === 'intro') g.skipIntro();
  g.enemies = [g.makeEnemy('sung')]; g.enemies[0].state = 'recover'; g.enemies[0].recoverFor = 0;
  for (let i = 0; i < 600 && g.generator === g.generatorMax; i++) {
    const e = g.enemies[0]; e.hp = e.maxHp;
    if (e.state === 'windup' && e.windup - e.clock < 0.1) g.dash('right');
    if (e.state === 'windup') said.push(g.message);
    g.tick(1 / 60);
    for (const ev of g.drainEvents()) if (ev.type === 'introColor') said.push(ev.text);
  }
  assert.ok(g.generator < g.generatorMax, 'lướt né ở phòng tuyến thì đạn lọt');
  assert.ok(said.some(s => /XÒE TAY ĐỠ|xòe tay đỡ/.test(s))); assert.ok(!said.some(s => /lướt né|LƯỚT HOẶC/.test(s)), said.join(' | '));
});

test('lính tuần ngoài bãi biến áp: lướt né không làm hỏng máy phát, không tính là lùi về máy phát', () => {
  const run = start(), g = new Stage2Battle({difficulty: 'thuong'});
  run.enterPatrol(g, STAGE2_YARD.patrols.find(p => p.type === 'sung')); if (g.phase === 'intro') g.skipIntro();
  let bursts = 0;
  for (let i = 0; i < 1800 && bursts < 2; i++) {
    const e = g.enemies[0]; e.hp = e.maxHp; g.hp = g.maxHp;
    if (e.state === 'windup' && e.windup - e.clock < 0.1) g.dash('left');
    g.tick(1 / 60); bursts += g.drainEvents().filter(ev => ev.type === 'dodge').length;
  }
  assert.ok(bursts >= 2); assert.equal(g.generator, g.generatorMax); assert.equal(g.post, 'plinth'); assert.equal(g.ronX, 3);
  run.patrolFight = null; run.beginDefense(); run.enter(g); assert.equal(g.away, false);
});

test('thua lính tuần chỉ báo một lần, thử lại thì đánh lại tại chỗ với ít nhất 50 máu', () => {
  const run = start(), g = new Stage2Battle({difficulty: 'thuong'}); run.hp = 30;
  run.enterPatrol(g, STAGE2_YARD.patrols[0]); if (g.phase === 'intro') g.skipIntro();
  g.hurt(999, false); assert.deepEqual(run.update(g), {lost: true, patrol: true});
  for (let i = 0; i < 5; i++) assert.equal(run.update(g), null, 'báo lặp lại thì bảng Thử lại mở lại liên tục, bấm không ăn');
  assert.ok(run.retry(g)); if (g.phase === 'intro') g.skipIntro();
  assert.equal(g.phase, 'playing'); assert.equal(g.hp, 50); assert.ok(run.patrolFight);
  g.hurt(999, false); assert.ok(run.update(g).lost, 'lần thua sau vẫn phải báo');
});
