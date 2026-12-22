// Chụp 2 chỗ Màn 1 (dân kẹt A, lính tuần 1) ở đúng góc máy để so trước/sau. node chup-man1.mjs <thư mục ra> [url]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire('/Users/taducduy/Documents/tool/flow-mcp/package.json');
const {chromium} = require('playwright-core');
const out = process.argv[2]; fs.mkdirSync(out, {recursive: true});
const exe = '/Users/taducduy/Library/Caches/ms-playwright/chromium-1252/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const browser = await chromium.launch({executablePath: exe, headless: true, args: ['--use-angle=metal']});
const page = await browser.newPage({viewport: {width: 1440, height: 900}});
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(process.argv[3] || 'http://127.0.0.1:8872/', {waitUntil: 'load'});
await page.waitForFunction(() => !document.querySelector('#keyboardStart').disabled, null, {timeout: 60000});
await page.waitForTimeout(500);
await page.keyboard.press('x'); await page.waitForTimeout(700); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await page.click('#keyboardStart', {timeout: 8000}).catch(e => console.log('click', e.message.slice(0, 80)));
await page.waitForTimeout(1500);
const canvas = page.locator('#scene');
const shot = n => canvas.screenshot({path: `${out}/${n}.png`});
// dân kẹt A + lính tuần 1
for (const [n, x, y] of [['m1-dan-ket', 21.6, 53.2], ['m1-linh-tuan', 14.5, 23.5]]) {
  console.log(n, await page.evaluate(([x, y]) => window.__demo.placePlayer(x, y), [x, y]), "đang đánh:", await page.evaluate(() => window.__demo.snapshot().run.fighting));
  await page.waitForTimeout(1300);
  await shot(n);
  console.log('  lúc chụp đang đánh:', await page.evaluate(() => window.__demo.snapshot().run.fighting));
}
console.log('errors', errors);
await browser.close();
