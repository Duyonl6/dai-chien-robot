// Kiểu B đợt 2 (Duy "Duyệt, áp tiếp" 22/12): bảng giữa màn, thanh dưới, hàng phím, khung camera, đèn trạm AN ngoài bản đồ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {PLATE_IDS, CHOICE_ART, STATION_GLOW, paintStationRing} from '../public/bang-b.js';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
const html = read('index.html');

test('mọi nút được đổi sang tấm nút của bộ giao diện có thật trong index.html', () => {
  for (const id of PLATE_IDS) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /id="keyControls"/);
});

test('hai tranh bảng chọn ở cổng gắn đúng hai nút và có file', () => {
  assert.deepEqual(Object.keys(CHOICE_ART).sort(), ['chooseCivilians', 'chooseEngineers']);
  for (const [id, src] of Object.entries(CHOICE_ART)) {
    assert.match(html, new RegExp(`id="${id}"`), id);
    assert.ok(existsSync(new URL(`../public/${src.slice(2)}`, import.meta.url)), src);
  }
});

test('giao-dien-b.css: không bạc hà/xanh ngọc, không giãn chữ quá .02em, chỉ áp khi body.bang-b', () => {
  const css = read('giao-dien-b.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#7bf4cc|#9dffc4|#7ff6ff|#a6f0df|#a6f0cb|#adf0d8|#4dff9e|var\(--mint\)/i);
  for (const m of css.matchAll(/letter-spacing:\s*([\d.]+)em/g)) assert.ok(+m[1] <= .02, m[0]);
  for (const rule of css.split('}')) {
    const sel = rule.split('{')[0].trim();
    if (!sel || sel.startsWith('@media') || sel.startsWith('@')) continue;
    for (const one of sel.replace(/^@media[^{]*\{/, '').split(',')) assert.match(one.trim(), /^body\.bang-b/, `luật không giới hạn trong body.bang-b: ${one.trim()}`);
  }
});

test('trạm AN ngoài bản đồ: kiểu B ánh ấm, bản cũ giữ đèn xanh', () => {
  const [r, g, b] = STATION_GLOW.light;
  assert.ok(r > g && g > b, 'đèn trạm phải là ánh ấm (đỏ > lục > lam)');
  assert.doesNotMatch(STATION_GLOW.label + STATION_GLOW.mini, /9dffc4|4dff9e/i);
  const calls = mode => {
    const log = [];
    const ctx = new Proxy({}, {get: (o, k) => k in o ? o[k] : (typeof k === 'string' && k !== 'then' ? (...a) => { log.push([k, ...a]); return {addColorStop: () => {}}; } : undefined),
      set: (o, k, v) => { log.push(['=' + String(k), v]); return true; }});
    paintStationRing(ctx, 100, 80, 40, 18, mode);
    return log;
  };
  const warm = calls(true), old = calls(false);
  assert.ok(warm.some(c => c[0] === 'createRadialGradient'), 'kiểu B có quầng đèn');
  assert.ok(!warm.some(c => String(c[1]).includes('120,255,170')), 'kiểu B không còn viền xanh');
  assert.ok(old.some(c => c[0] === '=strokeStyle' && c[1] === 'rgba(120,255,170,.75)'), 'bản cũ giữ đúng viền xanh');
  for (const log of [warm, old]) assert.equal(log.filter(c => c[0] === 'save').length, log.filter(c => c[0] === 'restore').length);
});

test('sprite-scene.js lấy màu trạm từ bang-b.js, không còn mã xanh viết cứng', () => {
  const src = read('sprite-scene.js');
  assert.match(src, /import \{STATION_GLOW, paintStationRing\} from '\.\/bang-b\.js'/);
  assert.doesNotMatch(src, /120,255,170|#9dffc4|#4dff9e/);
});
