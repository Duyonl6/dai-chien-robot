// Đo phiếu 07 trên trình duyệt ngầm: camera lúc vào/ra trận và chỗ đứng cụm 2 lính lúc vào trận.
// node probe-07.mjs <url> <thư mục ra>
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire('/Users/taducduy/Documents/tool/flow-mcp/package.json');
const {chromium} = require('playwright-core');
const url = process.argv[2], out = process.argv[3]; fs.mkdirSync(out, {recursive: true});
const exe = '/Users/taducduy/Library/Caches/ms-playwright/chromium-1252/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const browser = await chromium.launch({executablePath: fs.existsSync(exe) ? exe : undefined, headless: true, args: ['--use-angle=metal']});
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url, {waitUntil: 'load'});
await page.waitForFunction(() => !document.querySelector('#keyboardStart').disabled, null, {timeout: 60000});
await page.waitForTimeout(500);
await page.keyboard.press('x'); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
await page.click('#keyboardStart', {timeout: 8000}).catch(e => console.log('click', e.message.slice(0, 80)));
await page.waitForTimeout(1500);
const canvas = page.locator('#scene');
const shot = async n => { await canvas.screenshot({path: `${out}/${n}.png`}); };
const snap = () => page.evaluate(() => window.__demo.snapshot());
const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };

// Ghi mỗi khung: camera lệch so với Ronaldo (dx, dy điểm ảnh gốc), đang đánh hay không.
await page.evaluate(() => {
  window.__cam = [];
  const f = () => {
    const s = window.__demo.snapshot(), c = s.cameraPosition, p = s.world;
    window.__cam.push({t: performance.now(), dx: c.x - (p.x - p.y) * 48, dy: c.y - (p.x + p.y) * 24, cx: c.x, cy: c.y, px: p.x, py: p.y, f: !!s.run?.fighting || !!window.__demo.road().activeSquad});
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
});
const mark = () => page.evaluate(() => window.__cam.length);
const stats = (from, to) => page.evaluate(([a, b]) => {
  const xs = window.__cam.slice(a, b);
  let jump = 0;
  for (let i = 1; i < xs.length; i++) {
    // camera dịch thêm so với Ronaldo trong một khung (bỏ phần Ronaldo tự đi)
    const ddx = xs[i].dx - xs[i - 1].dx, ddy = xs[i].dy - xs[i - 1].dy;
    jump = Math.max(jump, Math.hypot(ddx, ddy));
  }
  const fight = xs.filter(s => s.f);
  const r = v => Math.round(v * 10) / 10;
  return {khung: xs.length, khungDanh: fight.length, lechMaxDanh: r(Math.max(0, ...fight.map(s => Math.hypot(s.dx, s.dy)))), lechMaxTatCa: r(Math.max(0, ...xs.map(s => Math.hypot(s.dx, s.dy)))), truotMax1Khung: r(jump)};
}, [from, to]);

async function fightRoad(id) {
  const sq = await page.evaluate(id => { const s = window.__demo.road().squads.find(q => q.id === id); return s && {x: s.x, y: s.y, group: s.group}; }, id);
  let placed = false;
  for (const [ox, oy] of [[-5.2, 0], [-5.2, 0.6], [-5.2, -0.6], [-4.9, 1], [-4.9, -1]]) {
    placed = await page.evaluate(([x, y]) => window.__demo.placePlayer(x, y), [sq.x + ox, sq.y + oy]);
    if (placed) break;
  }
  await page.waitForTimeout(400);
  const m0 = await mark();
  // đi vào bằng phím thật (d = +x, −y theo hình chiếu: dùng thêm s để giữ hàng)
  let start = null;
  for (let i = 0; i < 40 && !start; i++) {
    await page.keyboard.down('d'); await page.keyboard.down('s');
    await page.waitForTimeout(60);
    start = await page.evaluate(() => {
      const r = window.__demo.road(); if (!r.activeSquad) return null;
      const a = window.__demo.arena(); const pos = [...a.positions.values()].map(p => ({x: +p.x.toFixed(2), y: +p.y.toFixed(2)}));
      const q = r.activeSquad; return {id: q.id, sx: q.x, sy: q.y, group: q.group, pos, player: {...window.__demo.snapshot().world}};
    });
  }
  await page.keyboard.up('d'); await page.keyboard.up('s');
  if (!start) { console.log(id, 'không vào được trận'); return; }
  await shot(`${id}-vao-tran`);
  // Chỗ vẽ trên phố ngay trước trận (công thức vẽ giống nhau ở cả hai bản): −0,45/+0,3 và +0,5/−0,35 khi cụm 2 lính.
  const drawn = start.group.length > 1 ? [{x: start.sx - 0.45, y: start.sy + 0.3}, {x: start.sx + 0.5, y: start.sy - 0.35}] : [{x: start.sx, y: start.sy}];
  const jumps = start.pos.map((p, i) => drawn[i] ? +Math.hypot(p.x - drawn[i].x, p.y - drawn[i].y).toFixed(2) : null);
  await page.waitForTimeout(1500);           // đứng yên trong trận
  const m1 = await mark();
  await hold('w', 700); await hold('a', 500); // đi trong trận
  await page.waitForTimeout(600);
  const m2 = await mark();
  for (let i = 0; i < 20; i++) {
    const s = await snap();
    if (!s.run.fighting && !(await page.evaluate(() => !!window.__demo.road().activeSquad))) break;
    if (s.phase === 'playing') await page.evaluate(() => window.__demo.winEncounter());
    await page.waitForTimeout(250);
  }
  const m3 = await mark();
  await page.waitForTimeout(1500);
  const m4 = await mark();
  console.log(JSON.stringify({tran: id, nhom: start.group, lechChoDungLucVaoTran_o: jumps,
    vaoTranDungYen: await stats(m0, m1), diTrongTran: await stats(m1, m2), raTran: await stats(m3, m4)}));
}

await fightRoad('chot-1-duong-1');
await fightRoad('chot-1-duong-2');
// chốt 1
await page.evaluate(() => window.__demo.placePlayer(24.2, 37));
let s = await snap();
for (let i = 0; i < 12 && !s.run.fighting; i++) { await hold('d', 300); s = await snap(); }
if (s.phase === 'intro') await page.evaluate(() => window.__demo.skipIntro());
const c0 = await mark();
await page.waitForTimeout(1500);
const c1 = await mark();
for (let i = 0; i < 60; i++) {
  s = await snap();
  if (!s.run.fighting) break;
  if (s.phase === 'playing') await page.evaluate(() => window.__demo.winEncounter());
  await page.waitForTimeout(250);
}
const c2 = await mark();
await page.waitForTimeout(1500);
console.log(JSON.stringify({tran: 'chot-1', vaoTran: await stats(c0, c1), raTran: await stats(c2, await mark()), sau: {danh: s.run.fighting, pha: s.phase}}));
await shot('chot-1-xong');
await page.keyboard.press('Enter').catch(() => {});
await page.waitForTimeout(800);
// bỏ bảng chọn thẻ nếu còn
const card = await page.evaluate(() => { const b = [...document.querySelectorAll('dialog button, [role=dialog] button')].find(b => b.offsetParent && !/Đổi bộ/.test(b.textContent)); if (b) { b.click(); return b.textContent.trim().slice(0, 40); } return null; });
console.log('bảng sau chốt 1:', card);
await page.waitForTimeout(800);
await fightRoad('chot-2-duong-1');
await fightRoad('chot-2-duong-2');

// Sân thử Màn 2: giữ kiểu camera cũ
const st2 = await page.evaluate(() => { try { return !!window.__demo.stage2(1); } catch (e) { return String(e); } });
await page.waitForTimeout(3000);
const ys = await page.evaluate(() => window.__cam.slice(-30).map(s => [Math.round(s.dx), Math.round(s.dy)]));
console.log(JSON.stringify({man2: st2, lechCameraCuoi: ys.slice(-3), state: await page.evaluate(() => { const s = window.__demo.stage2State?.(); return s && JSON.stringify(s).slice(0, 160); })}));
await shot('man2-san-thu');
fs.writeFileSync(`${out}/loi.json`, JSON.stringify(errors, null, 1));
console.log('lỗi console:', errors.length, errors.slice(0, 5));
await browser.close();
