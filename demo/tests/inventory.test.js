// Kịch bản v2.0 mục 4.7: găng, vật phẩm, ô nhanh, cử chỉ giữ ngón trỏ, lưu găng.
import test from 'node:test';
import assert from 'node:assert/strict';
import {GLOVES, GLOVE_BY_ID, gloveMods} from '../public/gloves.js';
import {perkMods} from '../public/perks.js';
import {Combat, MELEE_DIST, ITEM_COOLDOWN} from '../public/game-core.js';
import {Stage1Run} from '../public/stage1-run.js';
import {Progress} from '../public/progress.js';
import {HandInput, ITEM_HOLD} from '../public/hand-input.js';
import {bagCount, addToBag} from '../public/street.js';
import {fixture} from './fixtures/hand.js';

function advance(g, seconds) { for (let t = 0; t < seconds - 1e-7; t += .02) g.tick(Math.min(.02, seconds - t)); }
const until = (g, pred, max = 30) => { for (let t = 0; t < max && !pred(); t += .02) advance(g, .02); assert.ok(pred(), 'điều kiện không xảy ra'); };
function fight(wave, {glove, perks = [], seed = 3} = {}) {
  const g = new Combat(0, {wave, seed, perks, glove});
  g.start();
  return g;
}
const inRange = g => until(g, () => g.alive().some(e => !e.ranged && e.state === 'windup'));
const melee = g => g.alive().find(e => !e.ranged);
function memoryStorage() {
  const data = {};
  return {getItem: k => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, data};
}

test('5 gloves with the design numbers; the standard glove changes nothing', () => {
  assert.deepEqual(GLOVES.map(g => g.id), ['tieu-chuan', 'bua-thuy-luc', 'tesla', 'phan-luc', 'gac-cong']);
  assert.deepEqual(GLOVES.map(g => [g.punch, g.gap, g.power, g.hold]),
    [[10, .30, 20, 1.0], [14, .45, 30, 1.2], [8, .28, 18, 1.0], [9, .22, 20, 1.0], [12, .32, 24, 1.0]]);
  const base = perkMods([]), std = gloveMods(base, 'tieu-chuan');
  for (const k of Object.keys(base)) assert.deepEqual(std[k], base[k], k);
  const hammer = gloveMods(base, 'bua-thuy-luc');
  assert.equal(hammer.comboWindow, 1.3);
  assert.equal(hammer.chargeHold, 1.2);
  assert.equal(hammer.counterDamage, 28, 'phản kích gấp đôi đấm thường của găng');
  assert.equal(gloveMods(perkMods(['loi-nap-nhanh']), 'bua-thuy-luc').chargeHold, 0.84);
  assert.equal(gloveMods(perkMods(['combo-dai']), 'phan-luc').comboWindow, 2.4, 'Combo dài cộng 0,4 giây');
  assert.equal(gloveMods(perkMods(['phan-kich-sam']), 'tesla').counterDamage, 24);
});

test('glove sets punch damage and the gap between punches, and survives reset()', () => {
  const g = fight(['nang'], {glove: 'bua-thuy-luc'});
  inRange(g);
  const e = melee(g);
  assert.ok(g.punch('left'));
  assert.equal(e.hp, 90 - 14);
  advance(g, .35);
  assert.equal(g.punch('right'), false, '0,45 giây giữa hai cú');
  advance(g, .12);
  assert.equal(e.hp, 90 - 28, 'cú bấm sớm được giữ lại và ra đúng lúc');
  g.reset();
  assert.equal(g.mods.glove, 'bua-thuy-luc');
  g.setGlove('tieu-chuan');
  assert.equal(g.mods.punch, 10);
});

test('hammer power punch staggers a heavy for 1.2 s and deals 30', () => {
  const g = fight(['nang'], {glove: 'bua-thuy-luc'});
  inRange(g);
  const e = melee(g);
  assert.ok(g.punch('left', {power: true}));
  assert.equal(e.hp, 60);
  assert.ok(Math.abs(e.staggerUntil - g.time - 1.2) < 1e-9);
});

test('tesla: 5 hits charge it, the 6th discharges — even a heavy staggers 0.8 s, the arc hits the gunner for 6', () => {
  const g = fight([['nang', 'sung']], {glove: 'tesla'});
  g.hp = 1e6;
  inRange(g);
  const heavy = melee(g), gunner = g.alive().find(e => e.ranged);
  const gunnerHp = gunner.hp;
  for (let i = 0; i < 5; i++) { g.punch(i % 2 ? 'right' : 'left'); advance(g, .3); }
  assert.equal(g.teslaCharge, 5);
  assert.equal(gunner.hp, gunnerHp);
  g.punch('right');
  assert.equal(g.teslaCharge, 0);
  assert.ok(heavy.staggerUntil >= g.time + .8 - 1e-9);
  assert.equal(gunner.hp, gunnerHp - 6);
  assert.ok(g.drainEvents().some(e => e.type === 'tesla'));
});

test('jet glove: each hand-switch combo takes 0.5 s off the dash cooldown', () => {
  const g = fight(['nang'], {glove: 'phan-luc'});
  inRange(g);
  g.dash('left');
  advance(g, .6);
  const before = g.dashReadyAt;
  g.punch('left'); advance(g, .25); g.punch('right');
  assert.ok(Math.abs(before - g.dashReadyAt - .5) < 1e-9);
});

test('gate glove: a perfect guard pushes the attacker back one tile without using the shockwave', () => {
  const g = fight(['xung-kich'], {glove: 'gac-cong'});
  inRange(g);
  const e = melee(g);
  advance(g, Math.max(0, e.windup - e.clock - .1));
  g.input(true, false);
  until(g, () => g.perfects === 1, 2);
  assert.ok(Math.abs(e.distance - (MELEE_DIST + 1)) < 1e-9);
  assert.equal(e.state, 'approach');
  assert.equal(g.pulseReadyAt, 0);
  const std = fight(['xung-kich']);
  inRange(std);
  const f = melee(std);
  advance(std, Math.max(0, f.windup - f.clock - .1));
  std.input(true, false);
  until(std, () => std.perfects === 1, 2);
  assert.equal(f.distance, MELEE_DIST);
});

test('repair kit heals 30 up to max, refuses at full HP; 2 s between items, 0.4 s with no punching', () => {
  const g = fight(['xung-kich']);
  assert.equal(g.useItem('sua-chua'), false, 'máu đầy');
  g.hp = 85;
  assert.ok(g.useItem('sua-chua'));
  assert.equal(g.hp, 100);
  g.hp = 10;
  assert.equal(g.useItem('sua-chua'), false, 'đang hồi');
  advance(g, ITEM_COOLDOWN);
  assert.ok(g.useItem('sua-chua'));
  assert.equal(g.hp, 40);
  inRange(g);
  const g2 = fight(['xung-kich']); inRange(g2); g2.hp = 50;
  const e = melee(g2);
  g2.useItem('sua-chua');
  assert.equal(g2.punch('left'), false);
  advance(g2, .42);
  assert.equal(e.hp, 30, 'cú đấm bấm trong lúc dùng đồ chờ xong 0,4 giây rồi ra');
  assert.equal(g.useItem('loi-tinh-khiet'), false, 'chỉ dùng ngoài trận');
});

test('EMP: enemies freeze 2.5 s, shields break, the gunner aim is cancelled; the boss only 1.2 s and keeps armour', () => {
  const g = fight([['khien', 'sung']]);
  until(g, () => g.alive().find(e => e.ranged).state === 'windup');
  const [shield, gunner] = [melee(g), g.alive().find(e => e.ranged)];
  assert.ok(g.useItem('emp'));
  assert.equal(shield.shield, false);
  assert.ok(Math.abs(shield.staggerUntil - g.time - 2.5) < 1e-9);
  assert.equal(gunner.state, 'recover');
  const b = fight(['boss']);
  advance(b, 8);
  const boss = b.boss;
  b.useItem('emp');
  assert.equal(boss.plates, 4);
  assert.ok(Math.abs(boss.staggerUntil - b.time - 1.2) < 1e-9);
});

test('overload battery: all three skills ready at once, then cool down twice as fast for 6 s', () => {
  const g = fight(['xung-kich']);
  g.dash('left');
  g.dashReadyAt = g.pulseReadyAt = g.powerReadyAt = 99;
  assert.ok(g.useItem('pin-qua-tai'));
  assert.equal(g.dashReadyAt, g.time);
  advance(g, .6);
  g.dash('right');
  assert.ok(Math.abs(g.dashReadyAt - g.time - g.mods.dashCooldown / 2) < 1e-9);
  advance(g, 6);
  g.dash('left');
  assert.ok(Math.abs(g.dashReadyAt - g.time - g.mods.dashCooldown) < 1e-9);
});

test('ion shield takes the whole next hit (red stun too, a full bullet burst), then is gone; it fades after 8 s', () => {
  const g = fight([['nang', 'sung']]);
  g.useItem('chan-ion');
  g.meleeImpact(melee(g), 'red');
  assert.equal(g.hp, 100);
  assert.equal(g.stunned(), false);
  g.meleeImpact(melee(g), 'yellow');
  assert.equal(g.hp, 90, 'chỉ chặn một đòn');
  advance(g, ITEM_COOLDOWN);
  g.useItem('chan-ion');
  const gunner = g.alive().find(e => e.ranged);
  gunner.burst = {start: g.time, shots: 0, dodged: false, perfect: false};
  for (let i = 0; i < 3; i++) g.shot(gunner);
  assert.equal(g.hp, 90, 'cả loạt 3 viên bị chặn');
  advance(g, ITEM_COOLDOWN);
  g.useItem('chan-ion');
  advance(g, 8.1);
  assert.equal(g.ionActive, false);
});

test('a run starts with 1 repair kit in the quick slot; using it in a fight takes it from the bag', () => {
  const run = new Stage1Run();
  assert.equal(run.quick, 'sua-chua');
  assert.equal(run.quickCount(), 1);
  const g = new Combat(0, {seed: 1});
  run.enter(g);
  g.hp = 50;
  assert.equal(run.useQuick(g), 'sua-chua');
  assert.equal(g.hp, 80);
  assert.equal(run.quickCount(), 0);
  advance(g, ITEM_COOLDOWN);
  assert.equal(run.useQuick(g), null);
  assert.match(g.message, /Ô NHANH TRỐNG/);
  assert.equal(run.setQuick('emp'), false, 'chỉ đặt đồ đang có trong túi');
  addToBag(run.street.bag, 'emp');
  assert.ok(run.setQuick('emp'));
});

test('pure core is used outside fights: the next card pick shows 4 cards', () => {
  const run = new Stage1Run();
  addToBag(run.street.bag, 'loi-tinh-khiet');
  assert.match(run.useOutside('loi-tinh-khiet'), /4 thẻ/);
  assert.equal(bagCount(run.street.bag, 'loi-tinh-khiet'), 0);
  assert.equal(run.dealHand().length, 4);
  assert.equal(run.dealHand().length, 3, 'chỉ một lần');
  run.hp = 60;
  assert.match(run.useOutside('sua-chua'), /90\/100/);
  assert.equal(run.useOutside('emp'), null);
});

test('hand: holding the right index up 1 s uses the item once; the first point after calibrating is only the ready pose', () => {
  const h = new HandInput();
  const point = {landmarks: [fixture('point', 'right')]}, open = {landmarks: [fixture('open', 'right')]};
  assert.ok(h.calibrate(point));
  let t = 0, fired = 0;
  for (; t < 2; t += .05) fired += h.update(point, t).item;
  assert.equal(fired, 0, 'ngón trỏ giơ từ lúc vào trận không tính');
  for (let k = 0; k < 4; k++, t += .05) h.update(open, t);
  const start = t;
  let at = null;
  for (; t < start + 3; t += .05) { const s = h.update(point, t); if (s.item) { fired++; at ??= t; } }
  assert.equal(fired, 1, 'giữ tiếp không dùng thêm');
  assert.ok(at - start >= ITEM_HOLD - .05 && at - start <= ITEM_HOLD + .2);
  for (let k = 0; k < 4; k++, t += .05) h.update(open, t);
  let charge = 0;
  for (let k = 0; k < 10; k++, t += .05) charge = h.update(point, t).itemCharge;
  assert.ok(charge > .3 && charge < 1, 'vòng xanh chạy dần lên');
});

test('equipped glove is saved; only unlocked gloves can be worn; quick slot and pure core survive Chơi tiếp', () => {
  const storage = memoryStorage();
  const p = new Progress(storage);
  assert.equal(p.glove, 'tieu-chuan');
  assert.equal(p.equipGlove('tesla'), false);
  p.unlockGlove('tesla');
  assert.ok(p.equipGlove('tesla'));
  assert.equal(new Progress(storage).glove, 'tesla');
  const run = new Stage1Run();
  addToBag(run.street.bag, 'emp');
  run.setQuick('emp');
  run.pureNext = true;
  p.saveStage1(run);
  const back = new Stage1Run();
  new Progress(storage).restoreStage1(back);
  assert.equal(back.quick, 'emp');
  assert.equal(back.pureNext, true);
  const raw = JSON.parse(Object.values(storage.data)[0]);
  raw.glove = 'gac-cong';
  storage.setItem(Object.keys(storage.data)[0], JSON.stringify(raw));
  assert.equal(new Progress(storage).glove, 'tieu-chuan', 'găng chưa mở trong file lưu bị bỏ');
  assert.ok(GLOVE_BY_ID['gac-cong']);
});
