#!/usr/bin/env node
// Máy chặn cho mọi AI (Codex, Anti, Claude…) làm tiếp game: `npm run check` trong demo/.
// Không qua thì KHÔNG được báo xong, KHÔNG được commit (móc .githooks/pre-commit gọi lệnh này).
// Mốc so sánh và luật nằm ở giao-viec/moc.json (gốc repo). Chỉ Duy được đổi file đó.
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {DEMO, ROOT, git, lines, vanTay, stampPath} from './chung.mjs';

const moc = JSON.parse(readFileSync(join(ROOT, 'giao-viec/moc.json'), 'utf8'));
const errors = [];
const warns = [];
const ok = [];

// 1. Mốc gốc phải còn.
if (!git('rev-parse', '--verify', '--quiet', `${moc.tag}^{commit}`)) errors.push(`Không thấy nhãn mốc ${moc.tag}. Đừng xoá nhãn; hỏi Duy.`);

// 2. Cú pháp mọi file JS của game.
const jsFiles = readdirSync(join(DEMO, 'public')).filter(f => f.endsWith('.js'));
const bad = jsFiles.filter(f => spawnSync(process.execPath, ['--check', join(DEMO, 'public', f)]).status !== 0);
if (bad.length) errors.push(`Lỗi cú pháp: ${bad.join(', ')}`); else ok.push(`Cú pháp ${jsFiles.length} file JS`);

// 3. Toàn bộ test phải qua, và không ít hơn số test ở mốc.
const testFiles = readdirSync(join(DEMO, 'tests')).filter(f => f.endsWith('.test.js')).map(f => join('tests', f));
const run = spawnSync(process.execPath, ['--test', ...testFiles], {cwd: DEMO, encoding: 'utf8', maxBuffer: 64 << 20});
const out = (run.stdout ?? '') + (run.stderr ?? '');
const pass = Number(out.match(/^# pass (\d+)/m)?.[1] ?? 0);
const fail = Number(out.match(/^# fail (\d+)/m)?.[1] ?? 0);
if (fail || run.status !== 0) {
  const failed = out.split('\n').filter(l => /^\s*not ok /.test(l)).slice(0, 12);
  errors.push(`Test hỏng: ${fail} (qua ${pass}).\n      ${failed.join('\n      ')}`);
} else if (pass < moc.minTests) errors.push(`Chỉ có ${pass} test, ít hơn mốc ${moc.minTests}: không được xoá hay tắt test.`);
else ok.push(`Test: ${pass} qua, 0 hỏng (mốc tối thiểu ${moc.minTests})`);

if (git('rev-parse', '--verify', '--quiet', `${moc.tag}^{commit}`)) {
  // So cả phần đã commit lẫn phần đang sửa với mốc.
  const changed = new Set([...lines(git('diff', '--name-only', moc.tag, '--', 'demo')), ...lines(git('ls-files', '--others', '--exclude-standard', '--', 'demo'))]);
  const deleted = new Set(lines(git('diff', '--name-only', '--diff-filter=D', moc.tag, '--', 'demo')));
  const approved = new Set(existsSync(join(ROOT, 'giao-viec/duyet.txt'))
    ? lines(readFileSync(join(ROOT, 'giao-viec/duyet.txt'), 'utf8')).filter(l => !l.startsWith('#')) : []);

  // 4. Không xoá hình đã có ở mốc.
  const lostAssets = lines(git('ls-tree', '-r', '--name-only', moc.tag, '--', 'demo/public/assets')).filter(f => !existsSync(join(ROOT, f)));
  if (lostAssets.length) errors.push(`Mất hình đã có ở mốc: ${lostAssets.slice(0, 8).join(', ')}${lostAssets.length > 8 ? '…' : ''}`);
  else ok.push('Đủ mọi hình đã có ở mốc');

  // 5. Test cũ không được xoá hay sửa (sửa test cho dễ qua là phá hàng rào). Duy duyệt bằng giao-viec/duyet.txt.
  const oldTests = lines(git('ls-tree', '-r', '--name-only', moc.tag, '--', 'demo/tests')).filter(f => f.endsWith('.test.js'));
  const touchedTests = oldTests.filter(f => (changed.has(f) || deleted.has(f)) && !approved.has(f));
  if (touchedTests.length) errors.push(`Đã sửa/xoá test có sẵn ở mốc (chưa được Duy duyệt): ${touchedTests.join(', ')}. Viết test MỚI ở file mới thay vì sửa test cũ.`);
  else ok.push('Test cũ còn nguyên');

  // 6. File luật Màn 1 bị khoá: sửa thì phải có test mới đi kèm VÀ được Duy duyệt.
  const newTests = [...changed].filter(f => f.startsWith('demo/tests/') && f.endsWith('.test.js') && !oldTests.includes(f));
  const lockedTouched = moc.locked.map(f => `demo/public/${f}`).filter(f => changed.has(f) || deleted.has(f));
  const unapproved = lockedTouched.filter(f => !approved.has(f));
  if (unapproved.length) errors.push(`Đã sửa file luật Màn 1 bị khoá: ${unapproved.join(', ')}. Màn mới viết ở file mới (vd public/stage2-*.js). Nếu buộc phải sửa: ghi tên file vào giao-viec/duyet.txt SAU KHI Duy đồng ý trong chat, và thêm test mới.`);
  else if (lockedTouched.length && !newTests.length) errors.push(`Đã sửa ${lockedTouched.join(', ')} (được duyệt) nhưng chưa có file test mới đi kèm.`);
  else ok.push(lockedTouched.length ? `File khoá đã duyệt: ${lockedTouched.join(', ')} (có test mới)` : 'Không đụng file luật Màn 1 bị khoá');

  const shared = moc.shared.map(f => `demo/public/${f}`).filter(f => changed.has(f));
  if (shared.length) warns.push(`Sửa file dùng chung (được phép, nhưng Màn 1 phải chơi thử lại trên trình duyệt): ${shared.join(', ')}`);
  if (approved.size) warns.push(`giao-viec/duyet.txt đang mở khoá: ${[...approved].join(', ')}`);
}

const fingerprint = vanTay();
const branch = lines(git('branch', '--show-current'))[0] ?? '(không nhánh)';
const head = lines(git('rev-parse', '--short', 'HEAD'))[0];
const when = new Date().toLocaleString('vi-VN', {hour12: false});
const passed = !errors.length;
const report = [
  '===== KẾT QUẢ npm run check (Đại chiến Robot) =====',
  `Lúc: ${when} · nhánh ${branch} · HEAD ${head} · mốc ${moc.tag} · vân tay ${fingerprint}`,
  ...ok.map(s => `  ✔ ${s}`),
  ...warns.map(s => `  ! ${s}`),
  ...errors.map(s => `  ✘ ${s}`),
  passed ? 'KẾT LUẬN: QUA' : 'KẾT LUẬN: KHÔNG QUA — sửa các dòng ✘ rồi chạy lại. Không được báo xong.',
  '====================================================='
].join('\n');
console.log(report);

writeFileSync(stampPath(), JSON.stringify({passed, fingerprint, when, branch, head}, null, 1));
process.exit(passed ? 0 : 1);

