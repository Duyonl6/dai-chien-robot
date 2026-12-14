// Phần dùng chung của check.mjs và next.mjs.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const DEMO = resolve(fileURLToPath(import.meta.url), '../..');
export const ROOT = resolve(DEMO, '..');
export const git = (...args) => {
  const r = spawnSync('git', args, {cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20});
  return r.status === 0 ? r.stdout : null;
};
export const lines = s => (s ?? '').split('\n').map(x => x.trim()).filter(Boolean);

// Vân tay của mã game + luật khoá. Không tính phiếu giao việc, để tích bước không làm check "cũ" đi.
const WATCH = ['demo', 'giao-viec/moc.json', 'giao-viec/duyet.txt'];
export function vanTay() {
  const untracked = lines(git('ls-files', '--others', '--exclude-standard', '--', ...WATCH))
    .map(f => f + ':' + createHash('sha1').update(readFileSync(join(ROOT, f))).digest('hex'));
  return createHash('sha1').update([git('rev-parse', 'HEAD') ?? '', git('diff', 'HEAD', '--', ...WATCH) ?? '', ...untracked].join('\n')).digest('hex').slice(0, 12);
}
export const stampPath = () => resolve(ROOT, lines(git('rev-parse', '--git-dir'))[0], 'dcr-check.json');
