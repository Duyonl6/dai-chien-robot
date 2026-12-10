// Chụp màn 1 mở rộng (v1.9) ở các khu + trận chốt + đo FPS. Đi qua đủ 3 chốt theo thứ tự.
// node capture-mo-rong.mjs <thư mục ra> [url]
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
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
await page.goto(url, {waitUntil: 'load'});
await page.waitForFunction(() => !document.querySelector('#keyboardStart').disabled, null, {timeout: 90000});
await page.waitForTimeout(800);
await page.click('#keyboardStart');
await page.waitForTimeout(1800);
const canvas = page.locator('#scene');
const shot = async name => canvas.screenshot({path: `${out}/${name}.png`});
const snap = () => page.evaluate(() => window.__demo.snapshot());
const fps = async ms => page.evaluate(ms => new Promise(res => {
  let n = 0; const t0 = performance.now(); const worst = [];
  let prev = t0;
  const tick = t => { n++; worst.push(t - prev); prev = t; if (t - t0 < ms) requestAnimationFrame(tick); else {
    worst.sort((a, b) => b - a); res({fps: +(n * 1000 / (t - t0)).toFixed(1), worstMs: +worst[0].toFixed(1), p95Ms: +worst[Math.floor(worst.length * .05)].toFixed(1)}); } };
  requestAnimationFrame(tick);
}), ms);
const place = (x, y) => page.evaluate(([x, y]) => window.__demo.placePlayer(x, y), [x, y]);
// bấm "Đến chốt" rồi chờ tới khi vào trận; thắng nhanh trận đó (kiểm luật đã có trong npm test)
const walkAndFight = async (label, shotName, ms = 40000) => {
  await page.click('#routeBtn');
  const t0 = Date.now();
  let s;
  while (Date.now() - t0 < ms) { await page.waitForTimeout(250); s = await snap(); if (!s.exploring) break; }
  const walked = (Date.now() - t0) / 1000;
  await page.waitForTimeout(2600);
  if (shotName) await shot(shotName);
  const battle = shotName ? await fps(2000) : null;
  // đánh thật vài cú để có hiệu ứng, rồi kết thúc trận
  for (const k of ['j', 'k', 'j', 'k']) { await page.keyboard.press(k); await page.waitForTimeout(160); }
  let guard = 0;
  while ((await snap()).run.fighting && guard++ < 30) {
    await page.evaluate(() => window.__demo.winEncounter());
    await page.waitForTimeout(1400);
    const p = await snap();
    if (p.phase === 'choice') { await page.evaluate(() => window.__demo.choose('engineers')); await page.waitForTimeout(300); }
  }
  return {label, walked: +walked.toFixed(1), battle, after: (await snap()).run};
};

const perf = {};
await shot('01-xuat-phat');
perf.start = await fps(3000);
await page.keyboard.down('d'); await page.waitForTimeout(2400); await page.keyboard.up('d');
await page.waitForTimeout(400);
await shot('02-pho-stretford');
perf.walk = await fps(2000);
perf.chot1 = await walkAndFight('chốt 1', '03-chot-1');
// sân vận động: đứng giữa sân cỏ
await place(46.5, 21.5); await page.waitForTimeout(1600);
await shot('04-san-van-dong');
perf.stadium = await fps(2500);
await place(46.0, 31.0); await page.waitForTimeout(800);
perf.chot2 = await walkAndFight('chốt 2', '05-chot-2');
await place(70.0, 20.0); await page.waitForTimeout(1600);
await shot('06-trai-quan-leu');
perf.camp = await fps(2500);
await place(70.0, 47.0); await page.waitForTimeout(1600);
await shot('07-trai-quan-xe-tang');
perf.chot3 = await walkAndFight('chốt 3', '08-chot-3');
perf.gate = await walkAndFight('cổng', '09-cong-thanh');
await page.waitForTimeout(1200);
await shot('10-thang');
const final = await snap();
const result = {perf, final: {phase: final.phase, run: final.run, choice: final.choice}, errors};
fs.writeFileSync(`${out}/perf.json`, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result, null, 1));
await browser.close();
