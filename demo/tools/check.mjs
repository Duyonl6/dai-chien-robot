#!/usr/bin/env node
// `npm run check`: kiểm cú pháp mọi file JS của game, rồi chạy toàn bộ test.
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const DEMO = join(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const ok = [];

// 1. Cú pháp mọi file JS trong public/.
const jsFiles = readdirSync(join(DEMO, 'public')).filter(f => f.endsWith('.js'));
const bad = jsFiles.filter(f => spawnSync(process.execPath, ['--check', join(DEMO, 'public', f)]).status !== 0);
if (bad.length) errors.push(`Lỗi cú pháp: ${bad.join(', ')}`);
else ok.push(`Cú pháp ${jsFiles.length} file JS`);

// 2. Toàn bộ test (node --test).
const testFiles = readdirSync(join(DEMO, 'tests')).filter(f => f.endsWith('.test.js')).map(f => join('tests', f));
const run = spawnSync(process.execPath, ['--test', ...testFiles], {cwd: DEMO, encoding: 'utf8', maxBuffer: 64 << 20});
const out = (run.stdout ?? '') + (run.stderr ?? '');
const pass = Number(out.match(/^# pass (\d+)/m)?.[1] ?? 0);
const fail = Number(out.match(/^# fail (\d+)/m)?.[1] ?? 0);
if (fail || run.status !== 0) {
  const failed = out.split('\n').filter(l => /^\s*not ok /.test(l)).slice(0, 12);
  errors.push(`Test hỏng: ${fail} (qua ${pass}).\n      ${failed.join('\n      ')}`);
} else ok.push(`Test: ${pass} qua, 0 hỏng (${testFiles.length} file)`);

console.log('===== KIỂM TRA (Đại chiến Robot) =====');
for (const line of ok) console.log(`  ✔ ${line}`);
for (const line of errors) console.log(`  ✘ ${line}`);
console.log(errors.length ? 'KẾT LUẬN: CHƯA QUA' : 'KẾT LUẬN: QUA');
process.exit(errors.length ? 1 : 0);
