// Thanh máu KẺ PHÁ THÀNH (kịch bản 6.13): vạch 160 và 64, vòng đếm lõi, hai chấm chuỗi, ba đèn tụ của thiết bị gây nhiễu,
// đếm ngược quá tải, và hai ô lá chắn MU2026 cạnh thanh máu Ronaldo.
import {COMMANDER_HP, PHASE2_RATIO, PHASE3_RATIO, LAMPS, LINK_BLOCKS} from './stage3-battle.js';

export function commanderLine(game) {
  const b = game.commander;
  if (!b) return '';
  if (game.phase === 'shield') return 'TÍN HIỆU LẠ TRONG KÊNH ĐIỀU KHIỂN';
  if (game.overloaded) return `THIẾT BỊ QUÁ TẢI ${Math.ceil(game.overloadUntil - game.time)}s — CÚ NÀO CŨNG XUYÊN GIÁP`;
  if (b.state === 'open') return b.hot ? 'LÕI QUÁ TẢI — XUYÊN GIÁP ×1,5' : 'LÕI MỞ — ĐÁNH LIỀN TAY';
  return b.bossPhase === 1 ? 'PHA 1 · CHỜ LÕI MỞ' : b.bossPhase === 2 ? 'PHA 2 · ĐỠ ĐẠN NHIỄU ĐỂ TẮT ĐÈN TỤ' : 'PHA 3 · CHUỖI BA NHÁT RỒI LÕI QUÁ TẢI';
}
export class CommanderBar {
  constructor(host, doc = document) {
    const el = this.root = doc.createElement('div');
    el.id = 'cmdBar'; el.className = 'boss-bar cmd-bar hidden'; el.setAttribute('aria-label', 'Máu Kẻ Phá Thành');
    el.innerHTML = `<div class="bb-head"><b>KẺ PHÁ THÀNH</b><span class="cb-line"></span></div>
      <div class="cb-row"><i class="cb-core"><s></s></i><div class="bb-bar"><i class="cb-fill"></i><em style="left:${PHASE3_RATIO * 100}%" title="${COMMANDER_HP * PHASE3_RATIO}"></em><em style="left:${PHASE2_RATIO * 100}%" title="${COMMANDER_HP * PHASE2_RATIO}"></em></div><i class="cb-dot"></i><i class="cb-dot"></i></div>
      <div class="cb-lamps">${'<i></i>'.repeat(LAMPS)}<b></b></div>`;
    host.append(el);
    this.link = doc.createElement('div');
    this.link.className = 'link-shield hidden'; this.link.title = 'Lá chắn MU2026';
    this.link.innerHTML = '<i></i>'.repeat(LINK_BLOCKS);
    doc.querySelector('.healthcard')?.append(this.link);
    this.key = '';
  }
  hide() { if (this.key !== 'off') { this.key = 'off'; this.root.classList.add('hidden'); this.link.classList.add('hidden'); this.placed = false; } }
  place() {
    if (this.placed) return;
    this.placed = true;
    const view = this.root.parentElement.getBoundingClientRect(), bb = this.root.getBoundingClientRect();
    let bottom = document.querySelector('.hud')?.getBoundingClientRect().bottom ?? view.top;
    const q = document.querySelector('.quest')?.getBoundingClientRect();
    if (q?.height && q.right > bb.left && q.left < bb.right) bottom = Math.max(bottom, q.bottom);
    this.root.style.top = `${Math.round(bottom - view.top + 8)}px`;
  }
  update(game) {
    const b = game.commander;
    if (!b || b.state === 'dead' || game.phase === 'intro') { this.hide(); return; }
    const core = b.state === 'open' ? Math.max(0, 1 - b.clock / b.openFor) : 0;
    const combo = game.comboHit && game.time - game.comboHit.time <= game.comboWindow ? 1 : 0;
    const line = commanderLine(game), lamps = b.bossPhase === 2 ? game.lamps : -1, off = game.time < game.jamOffUntil;
    const key = [Math.round(b.hp), core.toFixed(2), combo, line, lamps, off, game.shield, b.bossPhase, b.hot, game.link].join('|');
    if (key === this.key) return;
    this.key = key;
    const r = this.root, q = s => r.querySelector(s);
    r.classList.remove('hidden');
    r.classList.toggle('p2', b.bossPhase === 2); r.classList.toggle('enraged', b.bossPhase === 3);
    r.classList.toggle('open', b.state === 'open'); r.classList.toggle('hot', !!b.hot); r.classList.toggle('over', game.overloaded);
    q('.cb-fill').style.width = `${b.hp / b.maxHp * 100}%`;
    q('.cb-core').style.setProperty('--k', core.toFixed(3));
    q('.cb-line').textContent = line;
    r.querySelectorAll('.cb-dot').forEach((d, i) => d.classList.toggle('on', i < combo));
    const box = q('.cb-lamps');
    box.classList.toggle('hidden', lamps < 0);
    box.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < lamps && !off));
    box.querySelector('b').textContent = game.overloaded ? `QUÁ TẢI ${Math.ceil(game.overloadUntil - game.time)}` : off ? 'THIẾT BỊ TẮT' : 'THIẾT BỊ GÂY NHIỄU';
    this.link.classList.toggle('hidden', game.link !== 'network');
    this.link.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < game.shield));
    this.place();
  }
}
