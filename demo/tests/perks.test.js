// Kịch bản v2.0 mục 4.5: lõi năng lượng và thẻ nâng cấp.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CARDS, CARD_BY_ID, drawHand, mulberry32, perkMods, rerollCost, countOf} from '../public/perks.js';
import {Combat} from '../public/game-core.js';
import {Stage1Run} from '../public/stage1-run.js';
import {Progress} from '../public/progress.js';

function advance(g, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) g.tick(Math.min(.02, seconds - t)); }
const until = (g, pred, max = 30) => { for (let t = 0; t < max && !pred(); t += .02) advance(g, .02); assert.ok(pred(), 'điều kiện không xảy ra'); };
function fight(wave, perks = [], seed = 3) {
  const g = new Combat(0, {wave, seed, perks});
  g.start();
  return g;
}
function memoryStorage() {
  const data = {};
  return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, data};
}

test('16 cards, 6 rare; hands are 3 different cards, roughly 70/30 common/rare, never a maxed card', () => {
  assert.equal(CARDS.length, 16);
  assert.equal(CARDS.filter(c => c.rare).length, 6);
  assert.equal(new Set(CARDS.map(c => c.id)).size, 16);
  const rng = mulberry32(42);
  let rare = 0, slots = 0;
  for (let i = 0; i < 3000; i++) {
    const hand = drawHand(rng, []);
    assert.equal(hand.length, 3);
    assert.equal(new Set(hand).size, 3);
    for (const id of hand) { slots++; rare += CARD_BY_ID[id].rare; }
  }
  assert.ok(Math.abs(rare / slots - .3) < .03, `tỉ lệ hiếm ${rare / slots}`);
  // Thẻ thường không chồng đã lấy thì không ra; Nắm đấm thép ra tới khi đủ 2 lần.
  const taken = ['luot-gio', 'nam-dam-thep'];
  const seen = new Set();
  for (let i = 0; i < 500; i++) for (const id of drawHand(rng, taken)) seen.add(id);
  assert.ok(!seen.has('luot-gio'));
  assert.ok(seen.has('nam-dam-thep'));
  for (let i = 0; i < 300; i++) assert.ok(!drawHand(rng, ['nam-dam-thep', 'nam-dam-thep']).includes('nam-dam-thep'));
  // Gần hết thẻ thì bộ ngắn lại chứ không lặp.
  const almost = CARDS.flatMap(c => Array(c.stack).fill(c.id)).filter(id => id !== 'cuong-no' && id !== 'luot-gio');
  assert.deepEqual(drawHand(rng, almost).sort(), ['cuong-no', 'luot-gio']);
});

test('two runs with different seeds deal different card sets; the same seed deals the same', () => {
  const a = new Stage1Run(), b = new Stage1Run(), c = new Stage1Run();
  a.cardSeed = 1; b.cardSeed = 2; c.cardSeed = 1;
  const deal = r => [r.dealHand(), r.dealHand(), r.dealHand()].map(h => h.join());
  const [da, db, dc] = [deal(a), deal(b), deal(c)];
  assert.deepEqual(da, dc);
  assert.notDeepEqual(da, db);
});

test('reroll costs 10 the first time in a run and 20 after; needs enough cores', () => {
  assert.equal(rerollCost(0), 10);
  assert.equal(rerollCost(1), 20);
  const run = new Stage1Run();
  run.dealHand();
  run.cores = 25;
  assert.ok(run.reroll());
  assert.equal(run.cores, 15);
  assert.equal(run.rerollCost, 20);
  assert.equal(run.reroll(), false, 'thiếu lõi');
  assert.equal(run.cores, 15);
  assert.equal(run.hand.length, 3);
  const id = run.hand[0];
  assert.equal(run.pick(id).id, id);
  assert.equal(run.hand, null);
  assert.deepEqual(run.perks, [id]);
  assert.equal(run.pick(id), false, 'không còn bộ thẻ để chọn');
});

test('kills drop cores (×1.5 with Nam châm lõi), cleared checkpoints bank them and deal a hand; retry restores cores', () => {
  const run = new Stage1Run();
  const g = new Combat(0, {seed: 1});
  run.enter(g);
  for (const e of g.alive()) g.damageEnemy(e, e.hp);
  assert.equal(g.coresGained, 3, 'binh xung kích rơi 3 lõi');
  assert.equal(run.coresNow(g), 3);
  g.hp = 1; advance(g, 30);
  assert.equal(g.phase, 'lost');
  run.retry(g);
  assert.equal(run.coresNow(g), 0, 'thử lại chốt: lõi về như lúc vào trận');
  while (g.phase === 'playing') { for (const e of g.alive()) g.damageEnemy(e, e.hp); if (g.phase !== 'won') advance(g, 1.2); }
  run.clear(g);
  assert.equal(run.cores, 11, '3 + 4 + 4');
  assert.equal(run.hand.length, 3, 'phá chốt 1 thì có bộ thẻ');
  run.hand[0] = 'nam-cham-loi';
  run.pick('nam-cham-loi');
  run.enter(g);
  g.damageEnemy(g.alive()[0], 99);
  assert.equal(g.coresGained, Math.round(3 * 1.5));
});

test('Khung gia cố: max HP 120, heals 20 at once, checkpoint heal caps at 120; Tái chế giáp heals 3 per kill', () => {
  const run = new Stage1Run();
  run.hp = 95; run.hand = ['khung-gia-co', 'luot-gio', 'do-thep'];
  run.pick('khung-gia-co');
  assert.equal(run.maxHp, 120);
  assert.equal(run.hp, 115);
  const g = new Combat(0, {seed: 1});
  run.enter(g);
  assert.equal(g.maxHp, 120); assert.equal(g.hp, 115);
  while (g.phase === 'playing') { for (const e of g.alive()) g.damageEnemy(e, e.hp); if (g.phase !== 'won') advance(g, 1.2); }
  run.clear(g);
  assert.equal(run.hp, 120);
  const h = fight(['xung-kich', 'xung-kich'], ['tai-che-giap']);
  h.hp = 50; h.damageEnemy(h.alive()[0], 99);
  assert.equal(h.hp, 53);
});

test('punch cards: Nắm đấm thép +3 per stack, Phản kích sấm 30, Búa phá khiên +10 on heavies, Cuồng nộ ×1.5 under 30 HP', () => {
  const g = fight(['nang'], ['nam-dam-thep', 'nam-dam-thep', 'phan-kich-sam', 'bua-pha-khien', 'cuong-no']);
  const e = g.alive()[0];
  until(g, () => e.distance <= 2.5);
  g.hp = 1e3; e.staggerUntil = 1e9;
  g.punch('left'); assert.equal(e.hp, 90 - 16);
  advance(g, .35); g.bonusUntil = g.time + 3; g.punch('left');
  assert.equal(e.hp, 74 - 36, 'phản kích 30 + 6');
  advance(g, .35); g.punch('left', {power: true});
  assert.equal(e.hp, 38 - 30, 'nạp lực 20 + 10 lên lính nặng');
  advance(g, .35); g.hp = 20; e.hp = 90; g.punch('left');
  assert.equal(e.hp, 90 - 24, '(10 + 6) × 1,5');
});

test('Nhịp tim robot widens the perfect guard window by 0.12 s; Khiên gai reflects 6; Đỡ thép blocks yellow for 2 and bullets for 0', () => {
  const plain = fight(['xung-kich']), card = fight(['xung-kich'], ['nhip-tim', 'khien-gai', 'do-thep']);
  for (const g of [plain, card]) {
    const e = g.alive()[0];
    until(g, () => e.state === 'windup');
    advance(g, e.windup - .68);
    g.input(true, false);
    until(g, () => e.state !== 'windup');
  }
  assert.equal(plain.perfects, 0);
  assert.equal(card.perfects, 1);
  assert.equal(card.alive()[0].hp, 34, 'Khiên gai trả 6');
  const b = fight(['xung-kich'], ['do-thep']);
  const e = b.alive()[0];
  until(b, () => e.state === 'windup');
  b.input(true, false);   // giơ sớm (báo trước ≥ 0,9 giây) nên không phải đỡ hoàn hảo
  until(b, () => e.state !== 'windup');
  assert.equal(b.hp, 98);
  const s = fight(['sung'], ['do-thep']);
  until(s, () => s.alive()[0].state === 'windup');
  s.input(true, false);
  until(s, () => s.alive()[0].state === 'recover');
  assert.equal(s.hp, 100);
});

test('skill cards: Lướt gió 1.2 s, Sóng rộng range 6 / cooldown 4, Sóng điện 8 damage + breaks shields, Lõi nạp nhanh, Combo dài', () => {
  const g = fight(['khien'], ['luot-gio', 'song-rong', 'song-dien', 'loi-nap-nhanh', 'combo-dai']);
  assert.ok(g.dash('left'));
  assert.ok(Math.abs(g.dashReadyAt - g.time - 1.2) < 1e-9);
  const e = g.alive()[0];
  until(g, () => e.distance <= 5.8 && e.distance > 4.5);
  advance(g, 1);
  assert.ok(g.pulse(), 'tầm 6');
  assert.ok(Math.abs(g.pulseReadyAt - g.time - 4) < 1e-9);
  assert.equal(e.shield, false);
  assert.equal(e.hp, 42);
  assert.equal(g.mods.chargeHold, .7);
  until(g, () => e.distance <= 2.5);
  g.hp = 1e3;
  g.powerReadyAt = 0; g.punch('left', {power: true});
  assert.ok(Math.abs(g.powerReadyAt - g.time - 3) < 1e-9);
  advance(g, .35); g.punch('left'); advance(g, 1.8); g.punch('right');
  assert.ok(g.time < e.staggerUntil, 'combo 2 giây vẫn tính');
  assert.ok(Math.abs(e.staggerUntil - g.time - .7) < 1e-9);
});

test('Lướt phản đòn: dashing through a red hit or a burst gives the ×2 counter bonus', () => {
  const g = fight(['nang'], ['luot-phan-don']);
  const e = g.alive()[0];
  g.hp = 1e3;
  until(g, () => e.state === 'windup' && e.seq[0] === 'red', 60);
  advance(g, e.windup - e.clock - .1);
  g.dash('left');
  until(g, () => e.state !== 'windup');
  assert.ok(g.time < g.bonusUntil);
  assert.match(g.message, /PHẢN KÍCH/);
  const s = fight(['sung'], ['luot-phan-don']);
  const gun = s.alive()[0];
  until(s, () => gun.state === 'windup');
  advance(s, gun.windup - gun.clock - .1); s.dash('right');
  until(s, () => gun.state === 'firing');
  assert.ok(s.time < s.bonusUntil);
});

test('cores, cards, seed and the pending hand survive Chơi tiếp; bad saved cards are dropped', () => {
  const storage = memoryStorage();
  const p = new Progress(storage);
  const run = new Stage1Run();
  const g = new Combat(0, {seed: 2});
  run.enter(g);
  while (g.phase === 'playing') { for (const e of g.alive()) g.damageEnemy(e, e.hp); if (g.phase !== 'won') advance(g, 1.2); }
  run.clear(g);
  run.addCores(5);
  const hand = [...run.hand];
  p.saveStage1(run);
  const raw = JSON.parse(Object.values(storage.data)[0]);
  raw.stage1.perks = ['nam-dam-thep', 'nam-dam-thep', 'nam-dam-thep', 'gia-mao'];
  storage.setItem(Object.keys(storage.data)[0], JSON.stringify(raw));
  const back = new Stage1Run();
  new Progress(storage).restoreStage1(back);
  assert.equal(back.cores, 16);
  assert.deepEqual(back.hand, hand);
  assert.equal(back.cardSeed, run.cardSeed);
  assert.deepEqual(back.perks, ['nam-dam-thep', 'nam-dam-thep']);
  assert.equal(countOf(back.perks, 'nam-dam-thep'), 2);
});

test('no cards = the original numbers', () => {
  const m = perkMods([]);
  assert.deepEqual([m.punchBonus, m.counterDamage, m.dashCooldown, m.pulseRange, m.pulseCooldown, m.chargeHold, m.powerCooldown, m.comboWindow, m.comboStagger, m.maxHp, m.coreMul],
    [0, 20, 1.8, 4.5, 5, 1, 4, 1.6, .45, 100, 1]);
});
