// Trạm tiếp tế kiểu B: chữ cho từng mục, chỗ đặt 4 món trên tấm ván, đủ hình.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {StationB, describeOption, SHELF} from '../public/station-b.js';
import {ITEMS, SHOP} from '../public/street.js';

const base = {items: ITEMS, cores: 59, hp: 72, maxHp: 100, canBuy: () => true, bagCount: 1, mode: 'keyboard'};

test('mua: tác dụng lấy đúng chữ trong ITEMS, báo lõi còn lại', () => {
  for (const id of SHOP) {
    const d = describeOption({kind: 'buy', id}, base);
    assert.equal(d.title, ITEMS[id].name);
    assert.equal(d.line, ITEMS[id].text);
    assert.equal(d.price, ITEMS[id].price);
    assert.equal(d.state, 'ok');
    assert.match(d.note, new RegExp(`còn ${59 - ITEMS[id].price} lõi`));
  }
});

test('thiếu lõi và túi đầy báo riêng, thiếu lõi được ưu tiên', () => {
  const poor = describeOption({kind: 'buy', id: 'emp'}, {...base, cores: 16});
  assert.equal(poor.state, 'poor');
  assert.equal(poor.note, 'Thiếu 4 lõi');
  const full = describeOption({kind: 'buy', id: 'emp'}, {...base, canBuy: () => false});
  assert.equal(full.state, 'full');
  assert.match(full.note, /Túi đầy/);
  assert.equal(describeOption({kind: 'buy', id: 'emp'}, {...base, cores: 3, canBuy: () => false}).state, 'poor');
});

test('dùng bình: báo máu hiện tại, máu đầy thì báo không dùng được', () => {
  const d = describeOption({kind: 'use', id: 'sua-chua'}, base);
  assert.equal(d.title, 'Dùng Bình sửa chữa');
  assert.match(d.line, /\+30 máu/);
  assert.match(d.line, /72\/100/);
  assert.equal(d.state, 'ok');
  assert.equal(describeOption({kind: 'use', id: 'sua-chua'}, {...base, hp: 100}).note, 'Máu đang đầy');
});

test('chữ chọn theo cách điều khiển: bàn phím Enter, camera nắm tay phải', () => {
  assert.match(describeOption({kind: 'leave'}, base).note, /^Enter/);
  assert.match(describeOption({kind: 'inv'}, {...base, mode: 'camera'}).note, /^nắm tay phải/);
});

test('4 món nằm trong tấm ván, trái sang phải, không chồng nhau', () => {
  assert.equal(SHELF.x.length, SHOP.length);
  for (const x of SHELF.x) assert.ok(x > 25.8 && x < 74.7, `món ở ${x}% lọt khỏi ván`);
  for (let i = 1; i < SHELF.x.length; i++) assert.ok(SHELF.x[i] - SHELF.x[i - 1] >= 9.2, 'hai món chồng nhau');
  assert.ok(SHELF.y > 54.7 && SHELF.y < 65.4);
});

test('đủ hình của bản mẫu trong assets/tram', () => {
  for (const f of ['thung-xe', 'bo-dam', 'the-gia', ...SHOP.map(id => 'do-' + id)])
    assert.ok(existsSync(new URL(`../public/assets/tram/${f}.webp`, import.meta.url)), f);
});

test('StationB không đụng trang khi mới tạo (chỉ dựng khi mở trạm)', () => {
  const panel = {innerHTML: 'bảng cũ', classList: {add() { throw new Error('không được dựng sớm'); }}};
  const sb = new StationB(panel, {});
  assert.equal(panel.innerHTML, 'bảng cũ');
  assert.equal(sb.built, false);
});
