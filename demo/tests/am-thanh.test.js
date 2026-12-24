// Phiếu 12 (24/12/2026): âm thanh thật. Mọi loại tiếng game gọi qua beep() đều có file; nhạc đủ bốn cảnh + cảnh kết.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MUSIC_FOR, pickVariant, leadingSilence} from '../public/sound-bank.js';

const PUB = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const BASE = join(PUB, 'assets', 'am-thanh');
const meta = JSON.parse(readFileSync(join(BASE, 'am-thanh.json'), 'utf8'));
const app = readFileSync(join(PUB, 'app.js'), 'utf8');

test('mọi loại tiếng trong bảng beep() của app.js đều có file âm thanh thật', () => {
  const table = app.match(/const now=audio\.currentTime,frequency=\{([^}]*)\}/);
  assert.ok(table, 'tìm thấy bảng tần số của beep()');
  const types = [...table[1].matchAll(/([a-zA-Z]+):\d+/g)].map(m => m[1]);
  assert.ok(types.length >= 30, `bảng có ${types.length} loại`);
  for (const t of types) {
    assert.ok(meta.sfx[t], `thiếu tiếng cho "${t}"`);
    assert.ok(meta.sfx[t].files.length >= 1);
  }
  for (const t of ['ui-click', 'ui-hover', 'footstep']) assert.ok(meta.sfx[t], t);
});

test('file hiệu ứng và nhạc đều có thật, không rỗng, có giấy phép CC0 kèm theo', () => {
  let n = 0;
  for (const [t, m] of Object.entries(meta.sfx)) {
    assert.ok(m.volume > 0 && m.volume <= 1.2, `${t} âm lượng`);
    assert.ok(m.rate > 0.4 && m.rate < 2, `${t} cao độ`);
    for (const f of m.files) { assert.ok(statSync(join(BASE, f)).size > 500, f); n++; }
  }
  assert.ok(n >= 100, `${n} file hiệu ứng`);
  for (const name of new Set(Object.values(MUSIC_FOR))) {
    const m = meta.music[name];
    assert.ok(m, `nhạc ${name}`);
    assert.ok(m.seconds >= 25, `${name} đủ dài để lặp`);
    assert.ok(statSync(join(BASE, m.file)).size > 100000, m.file);
  }
  for (const p of ['impact-sounds', 'sci-fi-sounds', 'rpg-audio', 'interface-sounds'])
    assert.match(readFileSync(join(BASE, `GIAY-PHEP-kenney_${p}.txt`), 'utf8'), /CC0/);
  assert.ok(existsSync(join(BASE, 'NGUON.txt')));
});

test('chọn biến thể không lặp ngay tiếng vừa phát; bỏ đúng đoạn im lặng đầu file nhạc', () => {
  for (let last = 0; last < 5; last++)
    for (let r = 0; r < 1; r += 0.07) assert.notEqual(pickVariant(5, last, () => r), last);
  assert.equal(pickVariant(1, 0), 0);
  const seen = new Set(); for (let r = 0; r < 1; r += 0.05) seen.add(pickVariant(4, -1, () => r));
  assert.equal(seen.size, 4, 'lần đầu chọn được mọi biến thể');
  const data = new Float32Array(3000); data[1105] = 0.2;
  assert.equal(leadingSilence(data), 1105);
  assert.equal(leadingSilence(new Float32Array(100)), 0);
});

test('app.js: beep() thử file thật trước, nhạc nền đổi theo cảnh mỗi khung', () => {
  assert.match(app, /function beep\(type\)\{\n  if\(!soundOn\|\|!audio\)return;\n  if\(bank\.play\(type,progress\.settings\.sfx\)\)return;/);
  assert.match(app, /audioFrame\(\);/);
  assert.match(app, /bank\.start\(audio\)/);
});
