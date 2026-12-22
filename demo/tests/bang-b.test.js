// Bảng kiểu B (Duy duyệt 22/12): cờ chung, khung HTML Kho đồ / Chọn thẻ giữ đủ id app.js dùng, biểu tượng mới, lời AN đọc thẻ.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {panelsBWanted, KHO_HTML, THE_HTML, KHO_IDS, THE_IDS, REDRAWN_ITEMS, iconSrc, coresHtml, cardLine} from '../public/bang-b.js';
import {SHOP} from '../public/street.js';

test('cờ chung: mặc định bật, ?bang=cu xem lại bảng cũ', () => {
  assert.equal(panelsBWanted(''), true);
  assert.equal(panelsBWanted('?tram=b'), true);
  assert.equal(panelsBWanted('?bang=cu'), false);
  assert.equal(panelsBWanted('?v=2&bang=cu'), false);
});

test('khung Kho đồ và Chọn thẻ có đúng một lần mỗi id app.js đọc/ghi', () => {
  const count = (html, id) => html.split(`id="${id}"`).length - 1;
  for (const id of KHO_IDS) assert.equal(count(KHO_HTML, id), 1, `Kho đồ thiếu/lặp ${id}`);
  for (const id of THE_IDS) assert.equal(count(THE_HTML, id), 1, `Chọn thẻ thiếu/lặp ${id}`);
  // app.js gọi $(id) với đúng các id này trong hai bảng (đọc từ mã để không lệch khi app.js đổi)
  const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const used = new Set([...app.matchAll(/\$\('((?:inv|cp)[A-Z]\w*)'\)/g)].map(m => m[1]).filter(id => id !== 'invPanel' && id !== 'invBtn'));
  for (const id of used) assert.ok(KHO_IDS.includes(id) || THE_IDS.includes(id), `app.js dùng ${id} mà khung mới không có`);
});

test('chân dung AN vẽ được vào bảng Chọn thẻ (canvas.an-portrait)', () => {
  assert.match(THE_HTML, /<canvas class="an-portrait"/);
});

test('4 vật phẩm của trạm dùng biểu tượng vẽ lại; món khác và bảng cũ giữ hình cũ', () => {
  assert.deepEqual([...REDRAWN_ITEMS].sort(), [...SHOP].sort());
  for (const id of SHOP) {
    assert.equal(iconSrc(id, true), `./assets/tram/do-${id}.webp`);
    assert.equal(iconSrc(id, false), `./assets/icons/${id}.webp`);
  }
  assert.equal(iconSrc('loi-tinh-khiet', true), './assets/icons/loi-tinh-khiet.webp');
  assert.equal(iconSrc('gang-tesla', true), './assets/icons/gang-tesla.webp');
  assert.equal(coresHtml(7, false), '◈ 7 lõi');
  assert.match(coresHtml(7, true), /loi\.webp.*<b>7<\/b> lõi/);
});

test('lời AN đọc thẻ: độ hiếm, chồng 2, phím theo cách điều khiển', () => {
  const a = cardLine('Nắm đấm thép', 'Đấm thường +3 sát thương', 'THƯỜNG · CHỒNG 2');
  assert.equal(a.title, 'Nắm đấm thép');
  assert.equal(a.note, 'Thẻ thường · lắp được 2 lần · Enter: lắp thẻ');
  assert.equal(cardLine('Cuồng nộ', 'x', 'HIẾM', 'camera').note, 'Thẻ hiếm · nắm tay phải: lắp thẻ');
});

test('đủ hình cảnh Kho đồ, Chọn thẻ và hai khung thẻ', () => {
  for (const f of ['kho-nen', 'the-nen', 'the-dong', 'the-vang'])
    assert.ok(existsSync(new URL(`../public/assets/tram/${f}.webp`, import.meta.url)), f);
  for (const f of ['bang-b.css', 'station-b.css'])
    assert.ok(existsSync(new URL(`../public/${f}`, import.meta.url)), f);
});
