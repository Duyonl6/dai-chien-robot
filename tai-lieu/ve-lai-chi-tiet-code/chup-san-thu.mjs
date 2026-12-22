// Chụp sân thử Màn 2 ở từng trạng thái (để kiểm kê / so trước-sau).
// node chup-san-thu.mjs <thư mục ra> [url] [nhãn]
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require = createRequire('/Users/taducduy/Documents/tool/flow-mcp/package.json');
const {chromium} = require('playwright-core');

const out = process.argv[2];
const url = process.argv[3] || 'http://127.0.0.1:8872/';
const tag = process.argv[4] || '';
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
await page.waitForTimeout(600);
const canvas = page.locator('#scene');
const shot = async name => { await canvas.screenshot({path: `${out}/${tag}${name}.png`}); console.log('chụp', name); };
const st = () => page.evaluate(() => window.__demo.stage2State());
const keep = () => page.evaluate(() => { const g = window.__demo.combat(); g.hp = Math.max(g.hp, 80); g.generator = Math.max(g.generator, 70); });

const ONLY = (process.env.DOT || '1,2,4').split(',').map(Number);
async function wave(dot, conds, ms, opts = {}) {
  if (!ONLY.includes(dot)) return;
  const r = await page.evaluate(([d, o]) => window.__demo.stage2(d, o), [dot, {gate: 'engineers', difficulty: 'thuong'}]);
  console.log(r);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__demo.stage2Next());
  await page.waitForTimeout(300);
  if (opts.skip) { await page.evaluate(() => window.__demo.skipIntro()); }
  const done = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < ms && done.size < conds.length) {
    const s = await st();
    if (!s) break;
    if (opts.tick) await opts.tick(s, done);
    for (const [name, test, delay = 0] of conds) {
      if (done.has(name) || !test(s)) continue;
      done.add(name);
      if (delay) await page.waitForTimeout(delay);
      await shot(name);
    }
    await keep();
    await page.waitForTimeout(90);
  }
  const miss = conds.map(c => c[0]).filter(n => !done.has(n));
  if (miss.length) console.log('không bắt được:', miss.join(', '));
}

const melee = e => !['phao-thu', 'pha-hoai', 'xe-phao'].includes(e.type);
await wave(1, [
  ['m2-d1-mo-dau', s => s.phase === 'playing', 900],
  ['m2-d1-bao-don', s => s.enemies.some(e => melee(e) && e.state === 'windup'), 250],
  ['m2-d1-pha-hoai-chay', s => s.enemies.some(e => e.type === 'pha-hoai' && e.state === 'run' && e.laneX < 5), 0],
  ['m2-d1-min', s => s.mines.length > 0, 300],
], 45000, {tick: async s => {
  // giúp trận chạy nhanh: hạ địch cận chiến sau khi đã chụp vòng báo đòn
  await page.evaluate(() => { const g = window.__demo.combat(); for (const e of g.enemies) if (e.type === 'xung-kich' && e.state !== 'dead' && g.time > 9) g.damageEnemy(e, e.hp); });
}});

let parried = false;
await wave(2, [
  ['m2-d2-phao-thu-ngam', s => s.enemies.some(e => e.type === 'phao-thu' && e.state === 'windup'), 500],
  ['m2-d2-dan-bay', s => s.projectiles.some(p => !p.back && p.left < .55), 0],
  ['m2-d2-dan-phan', s => s.projectiles.some(p => p.back), 120],
], 30000, {tick: async s => {
  // đỡ đạn theo từng khung hình ngay trong trang (vòng hỏi 90 ms ở ngoài quá thô so với khung đỡ hoàn hảo)
  if (!parried) { parried = true; await page.evaluate(() => {
    let down = false;
    const key = type => window.dispatchEvent(new KeyboardEvent(type, {key: ' ', code: 'Space', bubbles: true}));
    const loop = () => {
      const st = window.__demo.stage2State(), p = st?.projectiles.find(q => !q.back);
      if (p && p.left < .16 && !down) { down = true; key('keydown'); setTimeout(() => key('keyup'), 300); }
      if (!p) down = false;
      if (st && st.wave === 2) requestAnimationFrame(loop);   // chỉ đợt 2, không phản đạn lớn của xe ở đợt 4
    };
    requestAnimationFrame(loop);
  }); }
}});

await wave(4, [
  ['m2-d4-xe-ngam-dan-lon', s => s.truck && s.truck.phase === 1 && s.truck.state === 'windup' && s.truck.color === 'yellow' && s.truck.windLeft < .5, 0],
  ['m2-d4-xe-pha2', s => s.truck && s.truck.phase === 2 && s.truck.state !== 'charge', 600],
  ['m2-d4-ket-tan-nhiet', s => s.truck && s.truck.radiator > 1.8, 0],
  ['m2-d4-xe-no', s => s.truck && s.truck.state === 'dead', 900],
], 70000, {skip: true, tick: async (s, done) => {
  const big = done.has('m2-d4-xe-ngam-dan-lon'), ket = done.has('m2-d4-ket-tan-nhiet');
  await page.evaluate(([big, ket]) => {
    const g = window.__demo.combat(), t = g.enemies.find(e => e.def.truck);
    for (const e of g.enemies) if (!e.def.truck && e.state !== 'dead') g.damageEnemy(e, e.hp, {reflect: true});
    if (!t || t.state === 'dead') return;
    // chụp xong đạn lớn thì đưa xe sang pha 2; thấy két mở rồi thì cho xe nổ
    if (big && t.truckPhase === 1 && t.hp > 76) g.damageTruck(t, t.hp - 74, {});
    if (ket && t.truckPhase === 2 && !t.__boom) { t.__boom = 1; setTimeout(() => g.damageEnemy(t, t.hp), 700); }
  }, [big, ket]);
}});

fs.writeFileSync(`${out}/${tag}loi.json`, JSON.stringify(errors, null, 1));
console.log('lỗi console:', errors.length, errors.slice(0, 5));
await browser.close();
