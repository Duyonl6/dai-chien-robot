// Phiếu 12 (24/12/2026): hình ghép tạm của phiếu 11 được vẽ lại bằng Flow, là file mới (không đè hình cũ).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {REDRAWN_MORE, itemIcon, stationIcon} from '../public/item-art.js';
import {REDRAWN_ENDINGS, src} from '../public/campaign-ending.js';
import {endingScenes} from '../public/campaign-text.js';
import {STAGE3_LAYOUT} from '../public/stage3-layout.js';
import {STAGE_PROP_TYPES} from '../public/stage-props.js';

const PUB = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const at = p => join(PUB, p.replace(/^\.\//, ''));

test('Lõi tinh khiết và Cầu chì dùng hình vẽ lại ở kiểu B, bảng cũ vẫn dùng biểu tượng cũ', () => {
  assert.equal(itemIcon('loi-tinh-khiet', true), './assets/tram/do-loi-tinh-khiet.webp');
  assert.equal(itemIcon('loi-tinh-khiet', false), './assets/icons/loi-tinh-khiet.webp');
  assert.equal(itemIcon('cau-chi', true), './assets/tram/do-cau-chi-2.webp');
  assert.equal(itemIcon('sua-chua', true), './assets/tram/do-sua-chua.webp');
  assert.equal(itemIcon('gang-tesla', true), './assets/icons/gang-tesla.webp');
  assert.equal(stationIcon('cau-chi'), './assets/tram/do-cau-chi-2.webp');
  assert.equal(stationIcon('emp'), './assets/tram/do-emp.webp');
  for (const f of Object.values(REDRAWN_MORE)) assert.ok(existsSync(at(`assets/tram/${f}.webp`)), f);
  assert.ok(existsSync(at('assets/tram/do-cau-chi.webp')), 'hình cũ còn nguyên');
});

test('chín tranh kết B/C mới nằm ở assets/ket2, mọi tranh của ba kết cục đều có file', () => {
  for (const n of REDRAWN_ENDINGS) {
    assert.equal(src(n), `./assets/ket2/${n}.webp`);
    assert.ok(existsSync(at(src(n))), n);
    assert.ok(existsSync(at(`assets/ket/${n}.webp`)), `bản cũ ${n} còn nguyên`);
  }
  assert.equal(src('ket-a1'), './assets/ket/ket-a1.webp');
  const seen = new Set();
  for (const kind of ['A', 'B', 'C'])
    for (const gate of ['engineers', 'civilians'])
      for (const circuit of ['panel', 'evacuation'])
        for (const count of [0, 640]) {
          const scenes = endingScenes(kind, {gate, circuit}, count);
          assert.ok(scenes.length >= 4, `${kind} có đủ tranh`);
          for (const s of scenes) { seen.add(s.img); assert.ok(existsSync(at(src(s.img))), `${kind}/${gate}/${circuit}/${count} → ${s.img}`); }
        }
  for (const n of REDRAWN_ENDINGS) assert.ok(seen.has(n), `tranh mới ${n} có dùng trong cảnh kết`);
});

test('atlas m3-props2 có đủ chín đồ vật vẽ lại, Màn 3 nạp sau m3-props để đè tên trùng', () => {
  const meta = JSON.parse(readFileSync(at('assets/m3-props2.json'), 'utf8'));
  const want = ['jammerOn', 'jammerOverload', 'jammerDown', 'panelOn', 'panelOff', 'fountain', 'statue', 'wireWall', 'tram'];
  for (const n of want) {
    assert.ok(meta[n], n);
    for (const k of ['x', 'y', 'w', 'h', 'botX', 'botY', 'leftY', 'rightY']) assert.equal(typeof meta[n][k], 'number', `${n}.${k}`);
  }
  const old = JSON.parse(readFileSync(at('assets/m3-props.json'), 'utf8'));
  for (const n of want) assert.ok(old[n], `bản cũ ${n} còn trong m3-props`);
  const list = STAGE3_LAYOUT.atlases;
  assert.ok(list.indexOf('m3-props2') > list.indexOf('m3-props'), 'm3-props2 nạp sau');
  const sprites = new Set(Object.values(STAGE_PROP_TYPES).flatMap(t => [t.sprite, ...Object.values(t.states ?? {})]));
  for (const n of want) assert.ok(sprites.has(n), `stage-props có dùng ${n}`);
});
