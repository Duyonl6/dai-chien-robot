// Chơi lại Màn 1 sau khi đổi sprite-scene.js (file dùng chung): đi phố bằng phím thật, dân kẹt, lính tuần,
// vào trận chốt 1, chụp vòng báo đòn + thanh máu, thắng chốt. Ghi mọi lỗi console.
// node choi-man1.mjs <thư mục ra> [url]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire('/Users/taducduy/Documents/tool/flow-mcp/package.json');
const {chromium} = require('playwright-core');
const out = process.argv[2]; fs.mkdirSync(out, {recursive: true});
const exe = '/Users/taducduy/Library/Caches/ms-playwright/chromium-1252/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const browser = await chromium.launch({executablePath: fs.existsSync(exe) ? exe : undefined, headless: true, args: ['--use-angle=metal']});
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(process.argv[3] || 'http://127.0.0.1:8872/', {waitUntil: 'load'});
await page.waitForFunction(() => !document.querySelector('#keyboardStart').disabled, null, {timeout: 60000});
await page.waitForTimeout(500);
await page.keyboard.press('x'); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
await page.click('#keyboardStart', {timeout: 8000}).catch(e => console.log('click', e.message.slice(0, 80)));
await page.waitForTimeout(1500);
const canvas = page.locator('#scene');
const shot = async n => { await canvas.screenshot({path: `${out}/${n}.png`}); console.log('chụp', n); };
const snap = () => page.evaluate(() => window.__demo.snapshot());
const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); };

// 1. đi phố bằng phím thật
const p0 = (await snap()).world;
await hold('d', 1400); await hold('s', 900);
const p1 = (await snap()).world;
console.log('đi phố', p0, '→', p1);
await shot('m1-di-pho');

// 2. dân kẹt A (bong bóng "Cứu với!", thùng lửa) và lính tuần 1 (nón đèn pin, thanh "!")
for (const [n, x, y] of [['choi-dan-ket', 21.6, 53.2], ['choi-linh-tuan', 14.5, 23.5]]) {
  console.log(n, await page.evaluate(([x, y]) => window.__demo.placePlayer(x, y), [x, y]));
  await page.waitForTimeout(1300);
  await shot(n);
}

// 3. vào chốt 1 (26.6, 37): đứng sát rồi đi vào bằng phím
console.log('tới chốt 1', await page.evaluate(() => window.__demo.placePlayer(24.2, 37)));
await page.waitForTimeout(300);
let s = await snap();
for (let i = 0; i < 12 && !s.run.fighting; i++) { await hold('d', 300); s = await snap(); }
console.log('vào trận', s.run.fighting, s.run.encounter, s.phase);
if (s.phase === 'intro') { await page.evaluate(() => window.__demo.skipIntro()); }
let warn = false, bars = false;
for (let t = 0; t < 120 && s.run.fighting && !(warn && bars); t++) {
  s = await snap();
  if (!bars && s.phase === 'playing') { bars = true; await page.waitForTimeout(400); await shot('m1-chot1-tran'); }
  if (!warn && s.enemies.some(e => e.state === 'windup' && e.color)) { warn = true; await page.waitForTimeout(150); await shot('m1-chot1-bao-don'); }
  await page.evaluate(() => { const g = window.__demo.combat(); g.hp = Math.max(g.hp, 80); });
  await page.waitForTimeout(100);
}
// 4. thắng chốt (như hạ hết địch)
for (let i = 0; i < 40; i++) {
  s = await snap();
  if (!s.run.fighting) break;
  if (s.phase === 'playing') await page.evaluate(() => window.__demo.winEncounter());
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1200);
s = await snap();
console.log('sau trận: đang đánh', s.run.fighting, 'đã xong', s.run.cleared, 'pha', s.phase, 'chọn', s.choice);
await shot('m1-chot1-xong');
await page.keyboard.press('Enter').catch(() => {});
await page.waitForTimeout(800);
await hold('d', 800);
s = await snap();
console.log('đi tiếp', s.world, 'đang đánh', s.run.fighting);
await shot('m1-sau-chot1');
fs.writeFileSync(`${out}/loi-man1.json`, JSON.stringify(errors, null, 1));
console.log('lỗi console:', errors.length, errors.slice(0, 5));
await browser.close();
