// Chữ, bảng, tranh và phần nối vào trò chơi của Màn 2–3.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {moveIndex, starText} from '../public/campaign-ui.js';
import {decidingTiles} from '../public/campaign-ending.js';
import {foeState, LABELS, NO_ROAD, PLAZA} from '../public/campaign-play.js';
import {campaignPlace} from '../public/title-screen.js';
import {commanderPose, lampsLit, situation} from '../public/campaign-view.js';
import {BOSS_START, RON_START} from '../public/stage3-layout.js';
import {CAMPAIGN_ITEMS, ALL_CARDS} from '../public/stage2-perks.js';
import {sayFor} from '../public/loi-nhac.js';
import {FEATS} from '../public/campaign-carry.js';
import * as T from '../public/campaign-text.js';

const at = f => new URL(`../public/${f}`, import.meta.url), read = f => readFileSync(at(f), 'utf8');
const chains = ['engineers', 'civilians'].flatMap(gate => ['panel', 'evacuation'].map(circuit => ({gate, circuit})));

test('chuyển mục bằng tay hay phím: vòng hai đầu, chưa chọn gì thì đẩy bên nào sáng bên đó', () => {
  assert.equal(moveIndex(0, 1, 2), 1); assert.equal(moveIndex(1, 1, 2), 0); assert.equal(moveIndex(-1, 1, 2), 1); assert.equal(moveIndex(-1, -1, 2), 0); assert.equal(moveIndex(0, 1, 0), -1);
  assert.equal(starText(2), '★★☆');
});

test('ba cảnh kết: đủ tranh trên đĩa, dài 35–50 giây, câu kết ở tranh cuối', () => {
  for (const c of chains) for (const kind of ['A', 'B', 'C']) for (const count of [0, 640, 1900, 4300]) {
    const scenes = T.endingScenes(kind, c, count), total = scenes.reduce((n, s) => n + s.seconds, 0);
    assert.ok(total >= 35 && total <= 50, `${kind} ${total}s`);
    for (const s of scenes) { assert.ok(existsSync(at(`assets/ket/${s.img}.webp`)), s.img); assert.ok(s.lines.length); }
    assert.equal(scenes.at(-1).lines.at(-1).close, T.ENDINGS[kind].close);
  }
  assert.ok(T.endingScenes('C', chains[0], 0).some(s => s.img === 'ket-c3-trong'), 'không ai ra được thì trạm tạm phải vắng');
  assert.ok(T.endingScenes('C', chains[0], 4300).every(s => s.img !== 'ket-c3-trong'));
});

test('ô quyết định sáng đúng nguyên nhân của kết cục', () => {
  assert.deepEqual(decidingTiles('A', chains[0]), [true, true, true]);
  assert.deepEqual(decidingTiles('C', chains[3]), [false, false, true]);
  assert.deepEqual(decidingTiles('B', {gate: 'engineers', circuit: 'evacuation'}), [false, true, true]);
  assert.deepEqual(decidingTiles('B', {gate: 'civilians', circuit: 'panel'}), [true, false, true]);
});

test('mọi tranh, biểu tượng nhắc tới trong mã Màn 2–3 đều có file', () => {
  for (const f of ['campaign-text.js', 'campaign-play.js', 'campaign-ending.js', 'chien-dich.css']) for (const [, path] of read(f).matchAll(/(assets\/[\w/-]+\.(?:webp|png|json))/g)) assert.ok(existsSync(at(path)), `${f}: ${path}`);
  for (const id of Object.keys(CAMPAIGN_ITEMS)) assert.ok(existsSync(at(`assets/icons/${id}.webp`)), id);
  assert.ok(existsSync(at('assets/tram/do-cau-chi.webp')));
  for (const c of ALL_CARDS) if (c.art) assert.ok(existsSync(at(`assets/icons/${c.art}.webp`)), `${c.id} ${c.art}`);
});

test('bàn phím không gặp lời nhắc bằng cử chỉ trong trận trùm Màn 3', () => {
  const GESTURE = /xòe tay|giơ chữ V|chữ V|chỉ ngang|ba ngón|nắm tay/i, all = [...read('stage3-battle.js').matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map(m => m[1] ?? m[2]).filter(s => GESTURE.test(s));
  assert.ok(all.length >= 3);
  for (const s of all) assert.doesNotMatch(sayFor('keyboard', s), GESTURE, s);
});

test('bảng lá chắn không chọn sẵn, phải bấm Enter mới chốt, khoá phím một giây đầu', () => {
  assert.equal(T.SHIELD.preselect, undefined); assert.equal(T.SHIELD.confirm, 'enter'); assert.equal(T.SHIELD.holdFor, 1);
  assert.deepEqual(T.SHIELD.choices.map(c => c.id), ['independent', 'network']);
  for (const gate of ['engineers', 'civilians']) assert.deepEqual(T.CIRCUIT(gate).choices.map(c => c.id), ['panel', 'evacuation']);
});

test('dáng Kẻ Phá Thành lúc nào cũng có trong bộ hình', () => {
  const boss = JSON.parse(read('assets/robot-2046/characters.json')).find(c => c.sheets.some(s => s.key === 'kphase')), keys = new Set(boss.sheets.map(s => s.key));
  for (const state of ['recover', 'windup', 'open', 'dead']) for (const bossPhase of [1, 2, 3]) for (const seq of [['yellow'], ['blue'], ['red'], null]) for (const phase of ['playing', 'shield', 'intro', 'won']) {
    const [sheet, pose] = commanderPose({state, bossPhase, seq, seqIndex: 0, clock: 0.3, windup: 1, recoverFor: 1, openFor: 3, hot: bossPhase === 3, hp: 100, def: {core: true}}, {phase, introLeft: 4, time: 5});
    assert.ok(keys.has(sheet), sheet); assert.ok(pose, `${state} ${phase}`);
  }
});

test('đèn sân trạm sáng dần theo phần trăm khởi động; hiện trạng nói đúng hai quyết định', () => {
  assert.deepEqual([0, 25, 50, 75, 100].map(lampsLit), [0, 0, 2, 3, 4]);
  for (const c of chains) { const s = JSON.stringify(situation(c)); assert.match(s, c.gate === 'engineers' ? /kỹ sư/ : /hầm/); }
});

test('nhãn từng màn, chỗ đang đứng, chữ trạng thái địch', () => {
  for (const n of [2, 3]) for (const k of ['quest', 'map', 'title', 'hint', 'aria']) assert.ok(LABELS[n][k]);
  assert.match(campaignPlace({stage: 2, s2: {phase: 'defense', index: 2, hp: 70}}), /Màn 2 · Đợt 3 · 70 máu/);
  assert.match(campaignPlace({stage: 3, s3: null}), /Màn 3 · Đại lộ/);
  assert.equal(foeState({focus: {def: {core: true}, state: 'recover'}}), 'LÕI ĐÓNG'); assert.equal(foeState({focus: {def: {}, state: 'recover'}}), null);
  assert.equal(NO_ROAD.totalKills({kills: g => g.k}, {k: 4}), 4);
});

test('vùng trận trùm chứa cả chỗ đứng của Ronaldo và Kẻ Phá Thành', () => {
  for (const p of [BOSS_START, RON_START]) assert.ok(Math.hypot(p.x - PLAZA.x, p.y - PLAZA.y) < PLAZA.r - 1.5);
});

test('thành tích Màn 2–3 không trùng tên, có đủ mô tả', () => {
  assert.equal(new Set(FEATS.map(f => f.id)).size, FEATS.length); for (const f of FEATS) assert.ok(f.name && f.text && [2, 3].includes(f.stage), f.id);
});
