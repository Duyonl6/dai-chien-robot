#!/usr/bin/env node
// `npm run next`: in ĐÚNG MỘT bước tiếp theo của phiếu đang làm (giao-viec/DANG-LAM.txt).
// Bước có ⟨check⟩: chỉ được tích khi `npm run check` vừa QUA trên đúng trạng thái mã hiện tại.
// Bước có ⟨duyet⟩: DỪNG, hỏi Duy trong chat, chờ trả lời rồi mới tích.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ROOT, vanTay, stampPath} from './chung.mjs';

const say = (...l) => console.log(l.join('\n'));
const pointer = join(ROOT, 'giao-viec/DANG-LAM.txt');
const name = existsSync(pointer) ? readFileSync(pointer, 'utf8').split('\n').map(s => s.trim()).find(s => s && !s.startsWith('#')) : null;
if (!name) {
  say('Không có phiếu nào đang làm (giao-viec/DANG-LAM.txt trống).', 'DỪNG: hỏi Duy việc tiếp theo. Không tự đặt việc.');
  process.exit(0);
}
const file = join(ROOT, 'giao-viec/phieu', name);
if (!existsSync(file)) { say(`Không thấy phiếu giao-viec/phieu/${name}.`); process.exit(1); }
const text = readFileSync(file, 'utf8');
const section = text.split(/^## /m).find(s => s.startsWith('Các bước')) ?? '';
const steps = [...section.matchAll(/^\s*- \[( |x|X)\] (.+)$/gm)].map((m, i) => ({n: i + 1, done: m[1] !== ' ', text: m[2].trim()}));
if (!steps.length) { say(`Phiếu ${name} không có mục "## Các bước" dạng - [ ] …`); process.exit(1); }

let stamp = null;
try { stamp = JSON.parse(readFileSync(stampPath(), 'utf8')); } catch {}
const now = vanTay();
const fresh = !!stamp && stamp.passed && stamp.fingerprint === now;
const checkState = !stamp ? 'chưa chạy lần nào' : stamp.fingerprint !== now ? `CŨ (chạy lúc ${stamp.when}, mã đã đổi sau đó)` : stamp.passed ? `QUA lúc ${stamp.when}` : `KHÔNG QUA lúc ${stamp.when}`;

const first = steps.find(s => !s.done);
const problems = [];
// Tích nhảy cóc: có bước sau đã tích trong khi bước trước chưa.
if (first) for (const s of steps) if (s.n > first.n && s.done) problems.push(`Bước ${s.n} đã tích trong khi bước ${first.n} chưa xong: bỏ tích bước ${s.n}, làm lần lượt.`);
// Bước ⟨check⟩ đã tích nhưng check không còn đúng với mã hiện tại.
const lastCheckDone = [...steps].reverse().find(s => s.done && s.text.includes('⟨check⟩'));
if (lastCheckDone && !fresh && (!first || first.n > lastCheckDone.n))
  problems.push(`Bước ${lastCheckDone.n} (⟨check⟩) đã tích nhưng check hiện ${checkState}. Chạy lại npm run check.`);

say(`Phiếu: ${name} · ${steps.filter(s => s.done).length}/${steps.length} bước · check: ${checkState}`);
if (problems.length) say('', 'SAI QUY TRÌNH:', ...problems.map(p => '  ✘ ' + p));

if (!first) {
  if (!fresh) { say('', 'Đã tích hết nhưng check không QUA trên mã hiện tại → chạy `npm run check` cho tới khi QUA.'); process.exit(1); }
  say('', 'PHIẾU XONG. Báo cho Duy, dán NGUYÊN VĂN:', '  1. khối "KẾT QUẢ npm run check" vừa in,', '  2. `git status --short` và `git log --oneline man1-v2.0..HEAD`,',
    '  3. những gì CHƯA kiểm được (camera thật, nhìn bằng mắt…).', 'Không tự commit nếu Duy chưa cho phép. Không tự mở phiếu khác.');
  process.exit(problems.length ? 1 : 0);
}

say('', `BƯỚC TIẾP THEO (${first.n}/${steps.length}): ${first.text}`);
if (first.text.includes('⟨duyet⟩')) say('', '→ DỪNG Ở ĐÂY: gửi Duy phần cần duyệt và chờ Duy trả lời trong chat. Chỉ tích bước này khi Duy đã đồng ý.');
if (first.text.includes('⟨check⟩')) say('', fresh
  ? '→ Check đang QUA trên mã hiện tại: được tích bước này (đổi "- [ ]" thành "- [x]" trong phiếu).'
  : '→ Chạy `npm run check` cho tới khi KẾT LUẬN: QUA, rồi mới tích bước này.');
say('', 'Làm xong bước này thì tích nó trong phiếu rồi chạy lại `npm run next`. Không làm trước bước sau.');
process.exit(problems.length ? 1 : 0);
