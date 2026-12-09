// Chụp khung game Đại chiến Robot ở vài chỗ + đo FPS.
// node capture.mjs <thư mục ra> [url]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire('/Users/taducduy/Documents/tool/flow-mcp/package.json');
const {chromium} = require('playwright-core');

const out = process.argv[2];
const url = process.argv[3] || 'http://127.0.0.1:8865/';
fs.mkdirSync(out, {recursive: true});
const exe = '/Users/taducduy/Library/Caches/ms-playwright/chromium-1252/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';
const browser = await chromium.launch({executablePath: fs.existsSync(exe) ? exe : undefined, headless: true,
  args: ['--use-angle=metal', '--enable-gpu-rasterization']});
const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1});
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url, {waitUntil: 'load'});
await page.waitForFunction(() => !document.querySelector('#keyboardStart').disabled, null, {timeout: 60000});
await page.waitForTimeout(800);
await page.click('#keyboardStart');
await page.waitForTimeout(1800);
const canvas = page.locator('#scene');
const box = await canvas.boundingBox();
console.log('canvas', JSON.stringify(box));
const shot = async name => canvas.screenshot({path: `${out}/${name}.png`});
const fps = async ms => page.evaluate(ms => new Promise(res => {
  let n = 0; const t0 = performance.now(); const worst = [];
  let prev = t0;
  const tick = t => { n++; worst.push(t - prev); prev = t; if (t - t0 < ms) requestAnimationFrame(tick); else {
    worst.sort((a, b) => b - a); res({fps: +(n * 1000 / (t - t0)).toFixed(1), worstMs: +worst[0].toFixed(1), p95Ms: +worst[Math.floor(worst.length * .05)].toFixed(1)}); } };
  requestAnimationFrame(tick);
}), ms);
await shot('01-xuat-phat');
const perf = {start: await fps(3000)};
await page.keyboard.down('d'); await page.waitForTimeout(2600); await page.keyboard.up('d');
await page.waitForTimeout(500);
await shot('02-dai-lo');
perf.walk = await fps(2000);
await page.click('#routeBtn');
// chờ tới cổng (vào trận tự động)
for (let i = 0; i < 40; i++) {
  await page.waitForTimeout(500);
  const inBattle = await page.evaluate(() => document.body.dataset.exploring === 'false' || !document.querySelector('#routeBtn') || document.querySelector('#routeBtn').disabled);
  if (i > 6 && inBattle) break;
}
await page.waitForTimeout(1500);
await shot('03-cong-thanh');
for (const k of ['j', 'k', 'j', 'k']) { await page.keyboard.press(k); await page.waitForTimeout(160); }
await shot('04-danh');
await page.keyboard.press('f'); await page.waitForTimeout(180);
await shot('05-xung-kich');
perf.battle = await fps(3000);
fs.writeFileSync(`${out}/perf.json`, JSON.stringify({perf, errors}, null, 1));
console.log(JSON.stringify({perf, errors}, null, 1));
await browser.close();
