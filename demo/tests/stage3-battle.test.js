// KẺ PHÁ THÀNH: lõi đóng/mở, chuỗi hai tay, ba pha, bảng lá chắn, thiết bị gây nhiễu (kịch bản 6.4–6.9).
import test from 'node:test';
import assert from 'node:assert/strict';
import {Stage3Battle, COMMANDER_HP, LAMPS, LINK_BLOCKS, CORE_OPEN, PANEL_OPEN} from '../public/stage3-battle.js';
import {commanderLine} from '../public/commander-bar.js';

const rng = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const make = (o = {}) => { const g = new Stage3Battle({rng: rng(o.seed), ...o}); g.bossIntro = false; g.reset(); g.start(); if (g.phase === 'intro') g.skipIntro(); return g; };
const step = (g, s) => { for (let i = 0; i < Math.round(s * 60); i++) g.tick(1 / 60); };
const hold = (g, guard = false, crouch = false) => g.input(guard, crouch);
// Đỡ mọi đòn hoàn hảo bằng cách nhìn đòn đang tới; đấm liền hai tay khi lõi mở.
function play(g, {until = () => false, seconds = 120, punch = true} = {}) {
  let hand = 'left', next = 0;
  for (let i = 0; i < seconds * 60 && !until(g) && g.phase === 'playing'; i++) {
    const b = g.commander, left = b.windup - b.clock, color = b.state === 'windup' ? b.seq[b.seqIndex] : null;
    const jam = g.jam ? g.jam.fireAt - g.time : 9;
    const crouch = color === 'blue' && left < 0.4;
    const guard = !crouch && ((color === 'yellow' && left < 0.3) || (jam < 0.25 && jam > -0.8));
    hold(g, guard, crouch);
    if (color === 'red' && left < 0.2) g.dash('left');
    if (punch && b.state === 'open' && !guard && g.time >= next) { g.punch(hand); hand = hand === 'left' ? 'right' : 'left'; next = g.time + 0.36; }
    g.tick(1 / 60);
  }
}
const toShield = (o) => { const g = make(o); play(g, {until: x => x.phase === 'shield'}); assert.equal(g.phase, 'shield'); return g; };

test('lõi đóng thì đấm không mất máu; lõi mở, cú đầu mở giáp, cú hai khác tay mới xuyên', () => {
  const g = make(), b = g.commander;
  assert.equal(b.hp, COMMANDER_HP);
  g.punch('left'); step(g, 0.4); g.punch('right');
  assert.equal(b.hp, COMMANDER_HP); assert.match(g.message, /LÕI ĐÓNG/);
  play(g, {until: x => x.coreOpen, punch: false}); assert.ok(g.coreOpen); assert.ok(Math.abs(b.openFor - CORE_OPEN) < 1e-9);
  hold(g); step(g, 0.05);
  g.punch('left'); assert.equal(b.hp, COMMANDER_HP); step(g, 0.36); g.punch('left'); assert.equal(b.hp, COMMANDER_HP, 'cùng tay thì chưa xuyên');
  step(g, 0.36); g.punch('right'); assert.ok(b.hp < COMMANDER_HP);
});

test('chạm 160 máu thì dừng ở bảng lá chắn, đồng hồ đứng, chọn rồi mới đánh tiếp', () => {
  const g = toShield(), t = g.time;
  assert.equal(g.commander.hp, COMMANDER_HP / 2); step(g, 1); assert.equal(g.time, t);
  assert.equal(g.chooseLink('linh-tinh'), false); assert.ok(g.chooseLink('independent')); assert.equal(g.shield, 0); assert.equal(g.phase, 'playing');
  assert.equal(g.chooseLink('network'), false, 'không đổi ý giữa trận');
});

test('nối mạng: chặn đúng hai đòn lẽ ra mất máu, đòn thứ ba mất máu thật', () => {
  const g = toShield(); g.chooseLink('network'); assert.equal(g.shield, LINK_BLOCKS);
  const hp = g.hp;
  for (let i = 0; i < LINK_BLOCKS; i++) g.hurt(15, false);
  assert.equal(g.hp, hp); assert.equal(g.shield, 0); g.hurt(15, false); assert.equal(g.hp, hp - 15);
});

test('bảng điều khiển có điện: lần lõi mở đầu pha hai dài hơn; tuyến sơ tán: vạch tia quét hiện sớm', () => {
  const open = circuit => { const g = toShield({circuit}); g.chooseLink('independent'); play(g, {until: x => x.coreOpen, punch: false}); return g.commander.openFor; };
  assert.ok(Math.abs(open('panel') - PANEL_OPEN) < 1e-9); assert.ok(Math.abs(open('evacuation') - CORE_OPEN) < 1e-9);
  const g = make({circuit: 'evacuation'}), b = g.commander; b.next = ['blue']; g.rest(b, 1);
  b.next = ['blue']; b.early = 0.3; b.recoverFor = 0.7; step(g, 0.75); assert.ok(g.sweepWarn());
});

test('đỡ đúng nhịp đạn nhiễu ba lần: tắt ba đèn, thiết bị quá tải, một cú đơn cũng xuyên giáp', () => {
  const g = toShield(); g.chooseLink('independent'); assert.equal(g.lamps, LAMPS);
  let lamps = LAMPS; const seen = [];
  for (let i = 0; i < 6 && !g.overloaded; i++) { play(g, {until: x => x.lamps < lamps || x.overloaded, punch: false, seconds: 60}); seen.push(g.lamps); lamps = g.lamps; }
  assert.ok(g.overloaded, 'phải tới quá tải: ' + seen.join()); assert.match(commanderLine(g), /QUÁ TẢI/);
  play(g, {until: x => x.coreOpen, punch: false, seconds: 8}); assert.ok(g.overloaded && g.coreOpen);
  hold(g); step(g, 0.6);                       // chờ lướt né đòn đỏ xong mới đấm được
  const hp = g.commander.hp; g.punch('left'); assert.ok(g.commander.hp < hp);
});

test('không bỏ qua pha nào dù đòn rất mạnh; pha ba có chuỗi ba nhát rồi lõi quá tải ×1,5', () => {
  const g = make(), b = g.commander;
  const open = () => { b.state = 'open'; b.clock = 0; b.openFor = 5; };
  open(); g.damageEnemy(b, 9999, {}); assert.equal(b.hp, b.p2At); assert.equal(g.phase, 'shield'); g.chooseLink('independent');
  open(); g.damageEnemy(b, 9999, {}); assert.equal(b.hp, b.p3At); assert.equal(b.bossPhase, 3); assert.equal(g.jam, null);
  let chain = false; play(g, {until: x => { chain ||= x.commander.seq?.length === 3; return x.commander.hot; }, punch: false, seconds: 40});
  assert.ok(chain && b.hot); open(); g.damageEnemy(b, 9999, {}); step(g, 1); assert.equal(g.phase, 'won');
});

test('đánh trọn trận bằng luật thật ở ba độ khó đều thắng được, lần nào cũng qua đủ ba pha', () => {
  for (const difficulty of ['de', 'thuong', 'kho']) for (const link of ['independent', 'network']) {
    const g = make({difficulty, seed: 11}), phases = new Set();
    for (let i = 0; i < 6 && g.phase !== 'won'; i++) { play(g, {until: x => { phases.add(x.commander?.bossPhase); return false; }, seconds: 90}); if (g.phase === 'shield') g.chooseLink(link); if (g.phase === 'lost') break; if (g.phase === 'playing') step(g, 0.2); }
    assert.equal(g.phase, 'won', `${difficulty} ${link}`); assert.ok(phases.has(1) && phases.has(2) && phases.has(3));
  }
});
