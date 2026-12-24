// Cảnh kết và màn kết quả của chiến dịch (kịch bản 6.12). Tranh 16:9 lia chậm + phụ đề; nắm tay phải hoặc phím bất kỳ sang tranh kế, giữ Esc bỏ cả cảnh.
import {ENDINGS, endingScenes, GATE_TEXT, CIRCUIT_TEXT, LINK_TEXT} from './campaign-text.js';
import {starText} from './campaign-ui.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Phiếu 12: tranh B2–B5, C1–C4 vẽ lại bằng Flow ở assets/ket2 (bản ghép tạm cũ vẫn ở assets/ket).
export const REDRAWN_ENDINGS = Object.freeze(['ket-b2', 'ket-b3', 'ket-b4', 'ket-b5', 'ket-c1', 'ket-c2', 'ket-c3', 'ket-c3-trong', 'ket-c4']);
export const src = name => `./assets/${REDRAWN_ENDINGS.includes(name) ? 'ket2' : 'ket'}/${name}.webp`;
export const SKIP_HOLD = 0.9;               // giữ Esc bao lâu thì bỏ cả cảnh
const MIN_SHOW = 0.6;                       // tranh mới hiện chưa đủ lâu thì chưa cho qua (tránh bấm đúp)
const number = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const clock = s => `${Math.floor(s / 60)} phút ${String(Math.floor(s % 60)).padStart(2, '0')} giây`;

// Ô quyết định nào dẫn tới kết cục này thì viền sáng.
export function decidingTiles(kind, {gate, circuit}) {
  if (kind === 'C') return [false, false, true];
  if (kind === 'A') return [true, true, true];
  return [gate === 'civilians', circuit === 'evacuation', true];
}

export class CampaignEnding {
  constructor(host, doc = document) {
    this.root = doc.createElement('div');
    this.root.id = 'cpEnding';
    this.root.className = 'cp-ending hidden';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-label', 'Cảnh kết');
    host.append(this.root);
    this.mode = null;                       // 'cinema' | 'result' | null
  }
  get open() { return !!this.mode; }

  preload(kind, c, count) { for (const s of endingScenes(kind, c, count)) { const im = new Image(); im.src = src(s.img); } }
  play(kind, c, count, done) {
    this.kind = kind; this.scenes = endingScenes(kind, c, count); this.done = done; this.at = -1; this.hold = 0;
    this.mode = 'cinema';
    this.root.className = `cp-ending cinema kind-${kind}`;
    this.root.innerHTML = '<div class="ce-stage"></div><div class="ce-sub" aria-live="polite"></div><small class="ce-hint">Phím bất kỳ hoặc nắm tay phải: tranh kế · giữ Esc: bỏ qua</small><i class="ce-skip"></i>';
    this.root.onclick = () => this.next();
    this.next(true);
  }
  next(force = false) {
    if (this.mode !== 'cinema' || (!force && this.clock < MIN_SHOW)) return false;
    this.at++; this.clock = 0;
    const s = this.scenes[this.at];
    if (!s) { this.finish(); return true; }
    const stage = this.root.querySelector('.ce-stage'), old = stage.lastElementChild;
    const el = document.createElement('div');
    el.className = `ce-pic${s.tone ? ' tone-' + s.tone : ''}${s.off ? ' off' : ''} pan-${this.at % 4}`;
    el.style.setProperty('--t', `${s.seconds + 1.5}s`);
    el.innerHTML = `<img src="${src(s.img)}" alt="" draggable="false">${s.red ? `<b class="ce-red">${esc(s.red)}</b>` : ''}${s.board ? `<div class="ce-board"><small>TRẠM TẠM · DANH SÁCH ĐÃ TỚI</small><b>${number(s.board.count)}</b><span>${esc(s.board.label)}</span></div>` : ''}`;
    stage.append(el);
    if (old) setTimeout(() => old.remove(), 1200);
    this.root.querySelector('.ce-sub').innerHTML = s.lines.map(l => typeof l === 'string' ? `<p>${esc(l)}</p>` : `<p class="close">${esc(l.close)}</p>`).join('');
    return true;
  }
  tick(dt, escHeld = false) {
    if (this.mode !== 'cinema') return;
    this.clock += dt;
    this.hold = escHeld ? this.hold + dt : 0;
    this.root.querySelector('.ce-skip')?.style.setProperty('--k', Math.min(1, this.hold / SKIP_HOLD).toFixed(2));
    if (this.hold >= SKIP_HOLD) { this.finish(); return; }
    if (this.clock >= this.scenes[this.at].seconds) this.next(true);
  }
  finish() { this.mode = null; const done = this.done; this.done = null; done?.(); }

  // data: {kind, gate, circuit, link, stars:{s1:[tên,sao][],s2,s3}, perfects, time, rescued:[a,b,c], cores, endings:[...]}
  result(data, on) {
    const e = ENDINGS[data.kind], lit = decidingTiles(data.kind, data);
    this.mode = 'result'; this.on = on; this.index = 0; this.armed = false; this.openedAt = performance.now();
    this.root.className = `cp-ending result kind-${data.kind}`;
    this.root.onclick = null;
    const tile = (i, label, text, art) => `<li class="${lit[i] ? 'lit' : ''}"><img src="${art}" alt="" draggable="false"><small>${label}</small><b>${esc(text)}</b></li>`;
    const starRow = (name, list) => `<li><span>${name}</span><b>${list.map(n => starText(n)).join(' ')}</b></li>`;
    this.root.innerHTML = `<img class="cr-bg" src="${src(e.last)}" alt="" draggable="false">
      <div class="cr-card framed"><div class="cr-name"><small>KẾT CỤC ${e.id}</small><h2>${esc(e.name)}</h2></div><p class="cr-close">${esc(e.close)}</p>
      <ul class="cr-tiles">${tile(0, 'CỔNG THÀNH', GATE_TEXT[data.gate], data.gate === 'engineers' ? './assets/giao-dien/cong-ky-su.webp' : './assets/giao-dien/cong-dan.webp')
        }${tile(1, 'TRẠM NĂNG LƯỢNG', CIRCUIT_TEXT[data.circuit], data.circuit === 'panel' ? './assets/giao-dien/mach-bang.webp' : './assets/giao-dien/mach-tuyen.webp')
        }${tile(2, 'QUẢNG TRƯỜNG', LINK_TEXT[data.link], data.link === 'network' ? './assets/giao-dien/noi-mang.webp' : './assets/giao-dien/doc-lap.webp')}</ul>
      <div class="cr-cols"><table class="cr-after"><tbody>${['Manchester United', 'Người dân', 'Ronaldo'].map((k, i) => `<tr><th>${k}</th><td>${esc(e.after[i])}</td></tr>`).join('')}</tbody></table>
      <ul class="cr-stats">${starRow('Màn 1', data.stars.s1)}${starRow('Màn 2', data.stars.s2)}${starRow('Màn 3', data.stars.s3)}
        <li><span>Đỡ hoàn hảo</span><b>${data.perfects}</b></li><li><span>Thời gian chiến đấu</span><b>${clock(data.time)}</b></li>
        <li><span>Dân đã cứu</span><b>${data.rescued[0]}/4 · ${data.rescued[1]}/2 · ${data.rescued[2]}/2</b></li><li><span>Lõi còn lại</span><b>${data.cores}</b></li></ul></div>
      <ul class="cr-endings">${['A', 'B', 'C'].map(k => `<li class="${data.endings.includes(k) ? 'got' : ''}${k === data.kind ? ' now' : ''}"><b>${k}</b><span>${data.endings.includes(k) ? esc(ENDINGS[k].name) : '???'}</span></li>`).join('')}</ul>
      <div class="cr-actions"><button type="button" class="plate" data-r="replay3">Chơi lại Màn 3 <kbd>R</kbd></button><button type="button" class="plate" data-r="new">Chiến dịch mới</button><button type="button" class="plate" data-r="title">Về màn hình chờ <kbd>Esc</kbd></button></div></div>`;
    [...this.root.querySelectorAll('[data-r]')].forEach((b, i) => { b.onclick = () => { this.index = i; this.act(); }; });
    this.mark();
  }
  buttons() { return [...this.root.querySelectorAll('[data-r]')]; }
  mark() { this.buttons().forEach((b, i) => b.classList.toggle('sel', i === this.index)); }
  act(id = this.buttons()[this.index]?.dataset.r) {
    if (this.mode !== 'result' || performance.now() - this.openedAt < 500) return;
    if (id === 'new' && !this.armed) { this.armed = true; this.buttons()[1].textContent = 'Bấm lần nữa: xoá ba quyết định'; return; }
    this.close(); this.on(id);
  }
  move(d) { if (this.mode !== 'result') return; this.index = (this.index + d + 3) % 3; this.mark(); }
  key(key, repeat) {
    if (this.mode === 'cinema') { if (!repeat && key !== 'escape') this.next(); return true; }
    if (this.mode !== 'result' || repeat) return this.open;
    if (['arrowleft', 'arrowup', 'a', 'w'].includes(key)) this.move(-1);
    else if (['arrowright', 'arrowdown', 'd', 's'].includes(key)) this.move(1);
    else if (key === 'enter' || key === ' ') this.act();
    else if (key === 'r') this.act('replay3');
    else if (key === 'escape') this.act('title');
    return true;
  }
  close() { this.mode = null; this.root.classList.add('hidden'); this.root.innerHTML = ''; }
}
