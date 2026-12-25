// Bảng truyện, bảng nghỉ giữa đợt và bảng chọn của Màn 2–3 (kịch bản 5.10, 5.11, 6.9). Cùng khung và bộ đàm AN với bảng Màn 1,
// nhưng là phần tử riêng (#cpPanel) nên không đụng #overlay và hai nút chọn của Màn 1.
// Lớp này chỉ vẽ và báo lựa chọn; luật nằm ở campaign-play.js.

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// Chỉ số lựa chọn sau khi đẩy trái/phải; -1 là chưa chọn gì (bảng lá chắn không chọn sẵn).
export function moveIndex(index, d, n) {
  if (!n) return -1;
  if (index < 0) return d > 0 ? n - 1 : 0;      // chưa chọn gì: đẩy bên nào sáng ô bên đó
  return (index + d + n) % n;
}

export class CampaignPanel {
  constructor(host, doc = document) {
    this.doc = doc;
    this.root = doc.createElement('div');
    this.root.id = 'cpPanel';
    this.root.className = 'cp-story overlay hidden';
    this.root.setAttribute('role', 'dialog');
    this.root.innerHTML = `<div class="overlay-card cps-card">
      <div class="tb-radio ov-radio"><img src="./assets/tram/bo-dam.webp" alt="" draggable="false"><span class="ov-screen"><canvas class="an-portrait" width="176" height="176" aria-hidden="true"></canvas></span></div>
      <div class="cps-body"><div class="eyebrow"></div><h2></h2><div class="cps-text"></div><ul class="cps-list"></ul></div>
      <div class="cps-choices"></div>
      <div class="cps-actions"></div>
      <small class="cps-foot"></small></div>`;
    host.append(this.root);
    this.spec = null;
    this.index = -1;
  }
  get open() { return !!this.spec; }
  q(s) { return this.root.querySelector(s); }

  // spec: {id, eyebrow, title, lines:[{who,text}|string], list:[[tên, giá trị, cả hàng?]], choices:[{id,title,text,art,tag}], actions:[{id,label,kbd}],
  //        foot, tone:'red', art, preselect, confirm:'direct'|'enter', holdFor (giây khoá phím lúc mới mở), radio:false}
  show(spec, on) {
    this.spec = spec; this.on = on;
    this.openedAt = performance.now();
    this.index = spec.preselect ?? (spec.choices ? -1 : 0);
    const r = this.root;
    r.className = `cp-story overlay${spec.tone ? ' tone-' + spec.tone : ''}${spec.choices ? ' has-choices' : ''}${spec.radio === false ? '' : ' with-radio'}${spec.art ? ' has-art' : ''}`;
    r.style.setProperty('--cps-art', spec.art ? `url(${spec.art})` : 'none');
    r.setAttribute('aria-label', spec.title);
    this.q('.eyebrow').textContent = spec.eyebrow ?? '';
    this.q('h2').textContent = spec.title;
    this.q('.cps-text').innerHTML = (spec.lines ?? []).map(l => typeof l === 'string' ? `<p>${esc(l)}</p>`
      : `<p class="say ${l.who === 'AN' ? 'an' : 'foe'}"><b>${esc(l.who)}</b> ${esc(l.text)}</p>`).join('');
    this.q('.cps-list').innerHTML = (spec.list ?? []).map(([k, v, wide]) => `<li${wide ? ' class="wide"' : ''}><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('');
    this.q('.cps-choices').innerHTML = (spec.choices ?? []).map((c, i) => `<button type="button" class="cps-choice" data-i="${i}">
      ${c.art ? `<img class="cc-art" src="${c.art}" alt="" draggable="false">` : ''}<b><kbd>${i + 1}</kbd>${esc(c.title)}</b><span>${esc(c.text)}</span>${c.tag ? `<em>${esc(c.tag)}</em>` : ''}</button>`).join('');
    this.q('.cps-actions').innerHTML = (spec.actions ?? []).map((a, i) => `<button type="button" class="plate" data-a="${i}">${esc(a.label)}${a.kbd ? ` <kbd>${esc(a.kbd)}</kbd>` : ''}</button>`).join('');
    this.q('.cps-foot').textContent = spec.foot ?? '';
    for (const b of r.querySelectorAll('[data-i]')) {
      b.onclick = () => { if (this.locked) return; this.pickAt(Number(b.dataset.i), spec.confirm !== 'enter' || this.index === Number(b.dataset.i)); };
      b.onmouseenter = () => { if (!this.locked && spec.confirm !== 'enter') this.pickAt(Number(b.dataset.i), false); };
    }
    for (const b of r.querySelectorAll('[data-a]')) b.onclick = () => { if (!this.locked) this.on(spec.actions[Number(b.dataset.a)].id); };
    this.mark();
  }
  close() { this.spec = null; this.on = null; this.root.classList.add('hidden'); }
  get locked() { return !this.spec || performance.now() - this.openedAt < (this.spec.holdFor ?? 0.25) * 1000; }
  mark() {
    for (const b of this.root.querySelectorAll('[data-i]')) { const on = Number(b.dataset.i) === this.index; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); }
    if (!this.spec?.choices) for (const b of this.root.querySelectorAll('[data-a]')) b.classList.toggle('sel', Number(b.dataset.a) === this.index);
  }
  move(d) {
    if (this.locked) return false;
    this.index = moveIndex(this.index, d, (this.spec.choices ?? this.spec.actions ?? []).length);
    this.mark();
    return true;
  }
  pickAt(i, confirm) {
    this.index = i; this.mark();
    if (confirm) this.confirm();
  }
  confirm() {
    if (this.locked) return false;
    const {choices, actions} = this.spec, it = (choices ?? actions ?? [])[this.index];
    if (!it) return false;
    this.on(it.id);
    return true;
  }
  // Bàn phím: số chọn (bảng 'enter' thì chỉ sáng lên), ←/→ đổi, Enter/Space chốt, phím tắt của từng nút.
  key(key) {
    if (!this.spec || this.locked) return !!this.spec;
    const {choices, actions} = this.spec, n = (choices ?? actions ?? []).length;
    if (/^[1-9]$/.test(key) && Number(key) <= n) { this.pickAt(Number(key) - 1, choices ? this.spec.confirm !== 'enter' : true); return true; }
    if (['arrowleft', 'arrowup', 'a', 'w'].includes(key)) this.move(-1);
    else if (['arrowright', 'arrowdown', 'd', 's'].includes(key)) this.move(1);
    else if (key === 'enter' || key === ' ') this.confirm();
    else { const a = actions?.find(x => x.key === key); if (a) this.on(a.id); }
    return true;
  }
}
