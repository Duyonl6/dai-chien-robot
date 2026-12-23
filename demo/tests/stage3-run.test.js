// Màn 3: hàng rào, trùm, thử lại, sao, tám chuỗi quyết định (kịch bản 6.10, 6.12, 6.19).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Stage3Battle} from '../public/stage3-battle.js';
import {Stage3Run, bossStars, endingOf, evacuated} from '../public/stage3-run.js';
import {campaignFromOldSave, toStage3, sanitizeCampaign} from '../public/campaign-carry.js';
import {FUSE} from '../public/stage2-perks.js';

const campaign = (gate = 'engineers', circuit = 'panel', kit = {}) => { const c = campaignFromOldSave(gate); Object.assign(c.kit, {cores: 30, ...kit}); return toStage3(c, {kit: c.kit, circuit, stats: c.stats}); };
function fight(run, g) {
  if (run.state !== 'fighting') run.enter(g);
  let last = null;
  for (let i = 0; i < 4000 && g.phase !== 'won'; i++) {
    if (g.phase === 'intro') g.skipIntro();
    if (g.phase === 'shield') g.chooseLink('independent');
    for (const e of [...g.enemies]) if (e.hp > 0 && e.state !== 'dead') { if (e.def.core) { e.state = 'open'; e.clock = 0; e.openFor = 5; } g.damageEnemy(e, 9999, {charged: true, power: true}); last = run.update(g) ?? last; if (g.phase !== 'playing') break; }
    g.tick(1 / 60); g.drainEvents();
  }
  assert.equal(g.phase, 'won');
  return run.update(g) ?? last;
}
const toShield = (run, g) => { run.enter(g); if (g.phase === 'intro') g.skipIntro(); const b = g.commander; b.state = 'open'; b.clock = 0; b.openFor = 5; g.damageEnemy(b, 9999, {}); run.update(g); };

test('hàng rào rồi tới trùm; qua hàng rào hồi 20 máu và chọn một thẻ', () => {
  const run = new Stage3Run(campaign(), {}), g = new Stage3Battle({difficulty: 'thuong'});
  assert.equal(run.current.id, 'hang-rao'); run.enter(g); g.hp = 60;
  const last = fight(run, g);
  assert.equal(last.heal, 20); assert.equal(run.hp, 80); assert.equal(run.hand.length, 3); assert.ok(run.isCleared('hang-rao')); run.pick(run.hand[0]);
  assert.equal(run.current.id, 'quang-truong'); const end = fight(run, g);
  assert.ok(end.boss); assert.equal(run.state, 'won'); assert.equal(run.link, 'independent'); assert.ok(run.stars['ke-pha-thanh'] >= 1);
});

test('bị báo động thì hàng rào thêm đúng một lính súng', () => {
  const run = new Stage3Run(campaign(), {}), n = run.total;
  run.street.alarms.push('hang-rao'); assert.equal(run.total, n + 1);
});

test('thua hàng rào: vào lại với ít nhất 50 máu, đồ và lõi về như lúc vào trận', () => {
  const run = new Stage3Run(campaign('engineers', 'panel', {bag: [{id: 'sua-chua', n: 1}], quick: 'sua-chua'}), {}), g = new Stage3Battle({});
  run.hp = 22; run.enter(g); assert.ok(run.useQuick(g)); g.hurt(999, false);
  assert.deepEqual(run.update(g), {lost: true, patrol: false, boss: false, phase2: false}); assert.ok(run.retry(g));
  assert.equal(g.hp, 50); assert.equal(run.quickCount(), 1); assert.equal(g.phase, 'playing');
});

test('thua trùm ở pha một đánh lại từ đầu; từ pha hai trở đi đánh lại lúc trùm còn nửa máu, được chọn lại lá chắn', () => {
  const c = campaign(); c.s3 = {phase: 'plaza', hp: 90, stars: {}, hand: [], yard: {}};
  const run = new Stage3Run(sanitizeCampaign(c), {}), g = new Stage3Battle({});
  run.enter(g); g.skipIntro(); g.hurt(999, false); assert.equal(run.update(g).phase2, false); run.retry(g);
  assert.equal(g.commander.hp, 320); assert.equal(g.phase, 'playing', 'thử lại không xem lại đoạn mở màn');
  toShield(run, g); g.chooseLink('network'); run.update(g); assert.equal(run.link, 'network');
  g.shield = 0; g.hurt(999, false); const res = run.update(g); assert.ok(res.phase2); run.retry(g);
  assert.equal(g.phase, 'shield'); assert.equal(g.commander.hp, 160); assert.equal(run.link, null); assert.ok(g.hp >= 50);
  g.chooseLink('independent'); run.update(g); assert.equal(run.link, 'independent');
});

test('lưu lúc đang đi: chơi tiếp đứng đúng phía trước hay sau hàng rào', () => {
  const c = campaign(), run = new Stage3Run(c, {}), g = new Stage3Battle({}); fight(run, g); run.pick(run.hand[0]); run.hp = 64;
  c.kit = run.kit(); c.s3 = run.snapshot();
  const back = new Stage3Run(sanitizeCampaign(JSON.parse(JSON.stringify(c))), {});
  assert.equal(back.index, 1); assert.equal(back.hp, 64); assert.ok(back.isCleared('hang-rao')); assert.equal(back.kills({kills: 0}), 5); assert.deepEqual(back.perks, run.perks);
});

test('Cầu chì không dùng được ở Màn 3, không nằm ở ô nhanh', () => {
  const run = new Stage3Run(campaign('engineers', 'panel', {bag: [{id: FUSE, n: 1}], quick: FUSE}), {});
  assert.equal(run.quick, null); assert.equal(run.itemUsable(FUSE), false); assert.equal(run.itemUsable('emp'), true);
});

test('sao của trận trùm', () => {
  assert.equal(bossStars({hpLost: 41, perfects: 20}), 1); assert.equal(bossStars({hpLost: 40, perfects: 7}), 2); assert.equal(bossStars({hpLost: 0, perfects: 8}), 3);
});

test('tám chuỗi quyết định ra đúng kết cục và số người ra kịp (6.19)', () => {
  const E = 'engineers', C = 'civilians', P = 'panel', V = 'evacuation', I = 'independent', N = 'network';
  const table = [[E, P, I, 'A'], [E, P, N, 'C', 0], [E, V, I, 'B'], [E, V, N, 'C', 1900], [C, P, I, 'B'], [C, P, N, 'C', 640], [C, V, I, 'B'], [C, V, N, 'C', 4300]];
  for (const [gate, circuit, link, kind, count] of table) {
    assert.equal(endingOf({gate, circuit, link}), kind, `${gate} ${circuit} ${link}`);
    if (kind === 'C') assert.equal(evacuated({gate, circuit}), count);
  }
});
