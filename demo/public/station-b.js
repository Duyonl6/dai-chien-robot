// Bảng Trạm tiếp tế kiểu B: thùng sau xe tải của AN mở ra dưới ánh đèn pin (Duy duyệt 22/12).
// Bật/tắt cùng các bảng khác ở bang-b.js (?bang=cu để xem bảng cũ).
// Mô-đun này chỉ vẽ và báo lại mục được chọn; mua, dùng, rời trạm vẫn do app.js làm (stationActivate).
import {stationIcon} from './item-art.js';

// Chỗ đặt từng món trên tấm ván, tính theo % khung hình nền thùng xe (đo trên ảnh assets/tram/thung-xe.webp).
export const SHELF = Object.freeze({
  y: 60.5,                                // mặt ván, chỗ đáy món đồ đứng (ván chạy 25,8–74,7% ngang, 54,7–65,4% dọc)
  x: Object.freeze([32, 44, 56, 68]),     // tâm 4 món, trái sang phải theo thứ tự SHOP
  restX: 50, restY: 58                    // đèn pin nghỉ giữa ván khi đang chọn nút bên dưới
});

const ART = './assets/tram/';
const ICON = stationIcon;   // ./assets/tram/do-<món>.webp, món vẽ lại ở phiếu 12 lấy file mới (item-art.js)

// Chữ cho mục đang chọn: tên, một dòng tác dụng (đúng chữ trong ITEMS), một dòng trạng thái.
export function describeOption(o, {items, cores, hp, maxHp, canBuy, bagCount, mode}) {
  const act = mode === 'camera' ? 'nắm tay phải' : 'Enter';
  if (o.kind === 'leave') return {title: 'Rời trạm', line: 'Đóng thùng xe, đi tiếp.', note: `${act}: đi tiếp`, state: 'ok'};
  if (o.kind === 'inv') return {title: 'Kho đồ', line: 'Đổi găng, chọn đồ cho ô nhanh.', note: `${act}: mở kho`, state: 'ok'};
  const it = items[o.id];
  if (o.kind === 'sell') return {title: `Bán lại ${it.name}`, line: `Không dùng được ở màn này. Trạm mua lại ${o.price} lõi mỗi cái.`, note: `${act}: bán một cái`, state: 'ok'};
  if (o.kind === 'use') {
    const full = hp >= maxHp;
    return {title: `Dùng ${it.name}`, line: `+30 máu · đang ${hp}/${maxHp} · còn ${bagCount} bình trong túi.`,
      note: full ? 'Máu đang đầy' : `${act}: dùng ngay`, state: full ? 'full' : 'ok'};
  }
  if (cores < it.price) return {title: it.name, line: it.text, note: `Thiếu ${it.price - cores} lõi`, state: 'poor', price: it.price};
  if (!canBuy(o.id)) return {title: it.name, line: it.text, note: 'Túi đầy (6 ô, mỗi loại tối đa 3)', state: 'full', price: it.price};
  return {title: it.name, line: it.text, note: `${act}: mua · còn ${cores - it.price} lõi`, state: 'ok', price: it.price};
}

export class StationB {
  constructor(panel, doc = document) {
    this.panel = panel;
    this.doc = doc;
    this.ctx = null;
    this.built = false;
  }

  build() {
    if (this.built) return;
    this.built = true;
    if (!this.doc.querySelector('link[data-tram-b]')) {
      const link = this.doc.createElement('link');
      link.rel = 'stylesheet'; link.href = './station-b.css'; link.dataset.tramB = '1';
      this.doc.head.append(link);
    }
    this.panel.classList.add('tram-b');
    this.panel.innerHTML = `<div class="tb">
      <div class="tb-scene">
        <img class="tb-bg" src="${ART}thung-xe.webp" alt="" draggable="false">
        <div class="tb-goods"></div>
        <div class="tb-shade" aria-hidden="true"></div>
      </div>
      <div class="tb-desk">
        <div class="tb-radio" aria-hidden="true"><canvas class="an-portrait" width="176" height="176"></canvas><img src="${ART}bo-dam.webp" alt="" draggable="false"></div>
        <div class="tb-say" aria-live="polite"><small>AN · xe tiếp tế</small><b></b><p></p><em></em></div>
        <div class="tb-bag"></div>
        <div class="tb-acts"></div>
      </div>
      <small class="tb-hint"></small>
    </div>`;
    this.scene = this.panel.querySelector('.tb-scene');
    this.scene.style.setProperty('--shelf-y', `${SHELF.y}%`);
  }

  // ctx: {opts, index, items, cores, hp, maxHp, bag, bagSlots, canBuy, mode}; on: {pick(i), hover(i)}
  render(ctx, on) {
    this.build();
    this.ctx = ctx;
    const {opts, items, bag, bagSlots} = ctx;
    const repair = bag.filter(s => s.id === 'sua-chua').reduce((n, s) => n + s.n, 0);
    this.info = {...ctx, bagCount: repair};
    let shelf = 0;
    // Quá bốn món (Màn 2 có thêm Cầu chì) thì chia đều lại trên tấm ván.
    const count = opts.filter(o => o.kind === 'buy').length, xs = count <= SHELF.x.length ? SHELF.x : Array.from({length: count}, (_, i) => 30 + i * 40 / (count - 1));
    const goods = [], acts = [];
    let use = '';
    opts.forEach((o, i) => {
      if (o.kind === 'buy') {
        const d = describeOption(o, this.info), it = items[o.id], x = xs[shelf++];
        goods.push(`<button type="button" class="tb-good ${d.state}" data-i="${i}" style="--x:${x}%;--tilt:${shelf % 2 ? -4 : 3}deg" aria-label="${it.name}, ${it.price} lõi">
          <img class="tb-item" src="${ICON(o.id)}" alt="" draggable="false">
          <span class="tb-tag"><img src="./assets/icons/loi.webp" alt="" draggable="false"><b>${it.price}</b></span></button>`);
      } else if (o.kind === 'use') {
        use = `<button type="button" class="plate tb-use${ctx.hp >= ctx.maxHp ? ' is-off' : ''}" data-i="${i}">Dùng 1 bình</button>`;
      } else if (o.kind === 'sell') {
        acts.push(`<button type="button" class="plate tb-act" data-i="${i}">Bán cầu chì +${o.price}</button>`);
      } else {
        acts.push(`<button type="button" class="plate tb-act" data-i="${i}">${o.kind === 'inv' ? 'Kho đồ' : 'Rời trạm'}</button>`);
      }
    });
    const q = s => this.panel.querySelector(s);
    q('.tb-goods').innerHTML = goods.join('');
    const free = bagSlots - bag.length;
    q('.tb-bag').innerHTML = `<span class="tb-cores" title="Lõi năng lượng đang có"><img src="./assets/icons/loi.webp" alt="" draggable="false"><b>${ctx.cores}</b><span>lõi</span></span><div>${bag.map(s =>
      `<span class="tb-slot" title="${items[s.id].name}"><img src="${ICON(s.id)}" alt="${items[s.id].name}" draggable="false"><b>${s.n}</b></span>`).join('')
      }${free ? `<span class="tb-free">${bag.length ? `còn ${free} ô trống` : `túi trống, ${bagSlots} ô`}</span>` : ''}</div>${use}`;
    q('.tb-acts').innerHTML = acts.join('');
    q('.tb-hint').textContent = ctx.mode === 'camera'
      ? 'Chỉ ngón trỏ trái sang ngang để đổi món · nắm tay phải để chọn. Trong trận: giữ ngón trỏ phải 1 giây để dùng đồ ở ô nhanh.'
      : `← → chọn món · Enter mua · Esc rời trạm · phím 1–${opts.filter(o => o.kind === 'buy').length} mua nhanh. Trong trận: Q dùng đồ ở ô nhanh.`;
    for (const b of this.panel.querySelectorAll('[data-i]')) {
      const i = Number(b.dataset.i);
      b.onclick = () => on.pick(i);
      b.onmouseenter = () => on.hover(i);
    }
    this.mark(ctx.index);
  }

  mark(index) {
    if (!this.ctx) return;
    const o = this.ctx.opts[index];
    for (const b of this.panel.querySelectorAll('[data-i]')) b.classList.toggle('sel', Number(b.dataset.i) === index);
    const el = this.el(index);
    const onShelf = o?.kind === 'buy';
    this.scene.classList.toggle('rest', !onShelf);
    if (onShelf && el) {
      this.scene.style.setProperty('--lx', el.style.getPropertyValue('--x'));
      this.scene.style.setProperty('--ly', `${SHELF.y - 9}%`);
    } else {
      this.scene.style.setProperty('--lx', `${SHELF.restX}%`);
      this.scene.style.setProperty('--ly', `${SHELF.restY}%`);
    }
    if (!o) return;
    const d = describeOption(o, this.info);
    const say = this.panel.querySelector('.tb-say');
    say.dataset.state = d.state;
    say.querySelector('b').textContent = d.title;
    say.querySelector('p').textContent = d.line;
    say.querySelector('em').textContent = d.note;
  }

  el(index) { return this.panel.querySelector(`[data-i="${index}"]`); }
}
