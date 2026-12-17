// 17/12/2026 · Lỗi kẹt trận trong chiến đấu tự do 2D (Stage1Arena), tìm ra khi chơi hết Màn 1 bằng bot.
// 1. Lính súng chuyển sang "tiến lên đập báng" (mode advance) nhưng arena vẫn giữ nó ở tầm bắn → chạy tại chỗ mãi.
// 2. Lính súng "chạy lùi" (mode retreat) không bao giờ đủ xa để về lại chế độ bắn.
// 3. Địch cận chiến kẹt sau tường/vật cản, mãi "đang tiến" mà không tới.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Combat} from '../public/game-core.js';
import {Stage1Arena} from '../public/stage1-arena.js';

// Đúng thứ tự trong app.js: arena.step trước, game.tick sau.
function run(g, arena, player, seconds, {blocked = null, los = null, until = null} = {}) {
  const dt = 1 / 30;
  for (let t = 0; t < seconds; t += dt) {
    arena.step(dt, {player, combat: g, blocked, los});
    g.tick(dt);
    if (until?.()) return t;
  }
  return null;
}

function setup(wave, foePos, player = {x: 15, y: 37}) {
  const g = new Combat(1, {wave, seed: 4});
  g.start(); g.hp = 1e6;
  const arena = new Stage1Arena();
  arena.begin(player, g, foePos);
  return {g, arena, player, foe: g.enemies[0]};
}

test('lính súng tiến lên đập báng (advance) phải tới sát và vung đòn, không chạy tại chỗ', () => {
  const {g, arena, player, foe} = setup(['sung'], {x: 19.5, y: 37});
  foe.mode = 'advance'; foe.state = 'approach'; foe.seq = null; foe.clock = 0;
  let swung = false;
  const t = run(g, arena, player, 8, {until: () => { if (foe.mode === 'advance' && foe.state === 'windup') swung = true; return swung; }});
  assert.ok(t !== null, `lính súng phải vung đòn trong 8 giây (đang ở khoảng ${foe.distance.toFixed(2)}, ${foe.mode}/${foe.state})`);
});

test('lính súng bị kéo lại (close) đứng sát đánh, không bị arena đẩy lùi ra tầm bắn', () => {
  const {g, arena, player, foe} = setup(['sung'], {x: 19.5, y: 37});
  foe.mode = 'close'; foe.closeSince = g.time; foe.distance = 2.5; arena.lastSynced.set(foe.uid, 2.5);
  run(g, arena, player, 1.5);
  assert.equal(foe.mode, 'close');
  assert.ok(foe.distance <= 2.5, `phải còn trong tầm cận chiến, đang ${foe.distance.toFixed(2)}`);
});

test('lính súng chạy lùi (retreat) phải về lại chế độ bắn, kể cả khi lưng chạm tường', () => {
  const wall = (x, y) => x > 20.5;   // tường ngay sau lưng địch: không lùi xa được
  const {g, arena, player, foe} = setup(['sung'], {x: 18.5, y: 37});
  foe.mode = 'retreat'; foe.state = 'retreat'; foe.seq = null; foe.clock = 0;
  const t = run(g, arena, player, 6, {blocked: wall, until: () => foe.mode === 'far'});
  assert.ok(t !== null, `phải thôi chạy lùi trong 6 giây (đang ${foe.mode}, khoảng ${foe.distance.toFixed(2)})`);
});

test('địch cận chiến bị tường ngắn chắn thì đi vòng, tới sát Ronaldo', () => {
  const wall = (x, y) => x > 16.8 && x < 17.6 && y > 35.6 && y < 38.4;
  const {g, arena, player, foe} = setup(['khien'], {x: 19.5, y: 37});
  const t = run(g, arena, player, 5, {blocked: wall, until: () => foe.distance <= 2.5});
  assert.ok(t !== null, `phải vào tầm cận chiến trong 5 giây (đang ${foe.distance.toFixed(2)})`);
});

test('địch cận chiến kẹt sau tường dài không đi vòng được thì vẫn tìm được chỗ tới gần, trận không treo', () => {
  const wall = (x, y) => x > 16.8 && x < 17.6 && y > 20 && y < 54;
  const {g, arena, player, foe} = setup(['khien'], {x: 19.5, y: 37});
  const t = run(g, arena, player, 8, {blocked: wall, until: () => foe.distance <= 2.5});
  assert.ok(t !== null, `phải vào tầm cận chiến trong 8 giây (đang ${foe.distance.toFixed(2)})`);
  assert.ok(!wall(arena.posOf(foe).x, arena.posOf(foe).y), 'không được đứng trong tường');
});

test('lính súng bắn xa bị tường che tầm nhìn thì đổi chỗ tìm góc bắn, không chạy ngang vào tường mãi', () => {
  // Tường dài chắn giữa; chạy ngang theo một phía sẽ đâm vào tường ngang ở y < 33.
  const wall = (x, y) => (x > 19.6 && x < 20.4 && y > 30 && y < 60) || (y < 33 && x > 19 && x < 40);
  const los = (x0, y0, x1, y1) => (x0 - 20) * (x1 - 20) < 0;   // hai bên tường thì không thấy nhau
  const {g, arena, player, foe} = setup(['sung'], {x: 26, y: 37});
  let fired = false;
  const t = run(g, arena, player, 9, {blocked: wall, los, until: () => (fired ||= foe.state === 'windup' || foe.state === 'firing')});
  assert.ok(t !== null, `lính súng phải vào thế bắn trong 9 giây (đang ${foe.mode}/${foe.state}, khoảng ${foe.distance.toFixed(2)})`);
  const p = arena.posOf(foe);
  assert.ok(!wall(p.x, p.y), 'không được đứng trong tường');
});
