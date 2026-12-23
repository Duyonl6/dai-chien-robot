// Bản đồ Màn 2 và Màn 3: mọi thứ cần tới đều tới được, tuần tra không xuyên vật, đổi trạng thái đồ vật, đủ hình.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {StageMap} from '../public/stage-map.js';
import {Yard} from '../public/stage2-yard.js';
import {cleanYard} from '../public/campaign-carry.js';
import {boxDistance} from '../public/street.js';
import {STAGE_PROP_TYPES} from '../public/stage-props.js';
import {STAGE2_LAYOUT, STAGE2_YARD} from '../public/stage2-layout.js';
import {STAGE3_LAYOUT, STAGE3_YARD, BOSS_START, RON_START} from '../public/stage3-layout.js';

const load = (layout, data) => {
  const map = new StageMap(layout, {headless: true}), yard = new Yard(cleanYard({}), data);
  map.extraBlock = (x, y) => yard.blocks(x, y);
  return {map, yard};
};
function flood(map) {
  const start = [Math.floor(map.player.x), Math.floor(map.player.y)], seen = new Set([start.join()]), stack = [start];
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = [x + a, y + b].join();
      if (seen.has(k) || map.blocked(x + a + 0.5, y + b + 0.5)) continue;
      seen.add(k); stack.push([x + a, y + b]);
    }
  }
  return [...seen].map(k => k.split(',').map(n => Number(n) + 0.5));
}
const near = (cells, o, d) => cells.some(([x, y]) => boxDistance(o, {x, y}) < d);

test('Màn 2: thùng, xe, rương, kỹ thuật viên, trạm và sân máy phát đều tới được', () => {
  const {map} = load(STAGE2_LAYOUT, STAGE2_YARD), cells = flood(map);
  for (const key of ['crates', 'cars', 'chests', 'civilians', 'stations']) for (const o of STAGE2_YARD[key]) assert.ok(near(cells, o, 1.4), `${key} ${o.id}`);
  assert.ok(near(cells, {...map.encounters['san-may-phat'].zone, r: 0.1}, 1.4));
});

test('Màn 3: hàng rào chắn quảng trường; phá rồi mới tới được trạm hai và quảng trường', () => {
  const {map} = load(STAGE3_LAYOUT, STAGE3_YARD), before = flood(map), plaza = {...map.encounters['quang-truong'].zone, r: 0.1};
  for (const key of ['crates', 'cars', 'chests', 'civilians']) for (const o of STAGE3_YARD[key]) assert.ok(near(before, o, 1.4), `${key} ${o.id}`);
  assert.ok(!near(before, plaza, 1.4)); assert.ok(near(before, STAGE3_YARD.stations[0], 2));
  map.clearEncounter('hang-rao');
  const after = flood(map);
  assert.ok(near(after, plaza, 1.4)); assert.ok(near(after, STAGE3_YARD.stations[1], 2));
  assert.ok(!map.blocked(BOSS_START.x, BOSS_START.y)); assert.ok(!map.blocked(RON_START.x, RON_START.y));
});

test('đường tuần tra không xuyên vật cản', () => {
  for (const [layout, data] of [[STAGE2_LAYOUT, STAGE2_YARD], [STAGE3_LAYOUT, STAGE3_YARD]]) {
    const {map} = load(layout, data);
    for (const p of data.patrols) for (let i = 0; i < p.pts.length - (p.loop ? 0 : 1); i++) {
      const a = p.pts[i], b = p.pts[(i + 1) % p.pts.length];
      for (let t = 0; t <= 1; t += 0.04) assert.ok(!map.hitProp(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), `${p.id} đoạn ${i}`);
    }
  }
});

test('trạng thái đồ vật: bảng, hầm, thiết bị gây nhiễu, màn hình tòa thị chính', () => {
  const {map} = load(STAGE3_LAYOUT, STAGE3_YARD);
  for (const [id, states] of Object.entries({bang: ['on', 'off'], ham: ['on', 'off'], 'gay-nhieu': ['on', 'overload', 'down'], 'thi-chinh': ['on', 'off']}))
    for (const s of states) { assert.ok(map.setState(id, s), `${id} ${s}`); assert.equal(map.prop(id).sprite, STAGE_PROP_TYPES[map.prop(id).type].states[s]); }
  assert.equal(map.setState('bang', 'khong-co'), false);
});

test('mọi đồ vật trên hai bản đồ đều có hình trong atlas', () => {
  const names = new Set(['m1-props', 'm1-props2', 'm1-pho', 'm2-props', 'm3-props'].flatMap(f => Object.keys(JSON.parse(readFileSync(new URL(`../public/assets/${f}.json`, import.meta.url), 'utf8')))));
  for (const layout of [STAGE2_LAYOUT, STAGE3_LAYOUT]) for (const p of new StageMap(layout, {headless: true}).props) {
    const type = STAGE_PROP_TYPES[p.type];
    for (const s of [type?.sprite ?? p.sprite, ...Object.values(type?.states ?? {})]) if (s) assert.ok(names.has(s), `${p.type}: thiếu hình ${s}`);
  }
});
