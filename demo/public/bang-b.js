// Kiểu B cho các bảng trong trận: bảng là một cảnh trong thế giới game (vẽ bằng Flow) + bàn dưới khung frame.webp.
// Trạm tiếp tế: station-b.js. Kho đồ và Chọn thẻ: chỉ thay khung HTML, GIỮ NGUYÊN mọi id mà app.js đang điền
// (invStats, invBag, invGloves, cpCards, cpReroll…), nên luật và phím của hai bảng không đổi.
// Mặc định bật. Thêm ?bang=cu vào địa chỉ để xem lại bảng cũ (so trước/sau).

export function panelsBWanted(search = globalThis.location?.search ?? '') {
  return new URLSearchParams(search).get('bang') !== 'cu';
}

// 4 vật phẩm bán ở trạm có biểu tượng vẽ lại cùng nét (assets/tram/do-*.webp).
export const REDRAWN_ITEMS = Object.freeze(['sua-chua', 'emp', 'pin-qua-tai', 'chan-ion']);
export const iconSrc = (name, b) => b && REDRAWN_ITEMS.includes(name) ? `./assets/tram/do-${name}.webp` : `./assets/icons/${name}.webp`;
export const coresHtml = (n, b) => b
  ? `<img class="core-ico" src="./assets/icons/loi.webp" alt="" draggable="false"><b>${n}</b> lõi` : `◈ ${n} lõi`;

const RADIO = `<div class="tb-radio" aria-hidden="true"><canvas class="an-portrait" width="176" height="176"></canvas><img src="./assets/tram/bo-dam.webp" alt="" draggable="false"></div>`;

export const KHO_HTML = `<div class="tb kb">
  <div class="tb-scene kb-scene">
    <img class="tb-bg" src="./assets/tram/kho-nen.webp" alt="" draggable="false">
    <span class="kb-title">Kho đồ</span>
    <div class="kb-hero"><div class="inv-sprite" id="invSprite"></div></div>
    <div class="inv-equip kb-equip"><div class="inv-slot" id="invGloveSlot"></div><div class="inv-slot" id="invQuickSlot"></div></div>
    <div class="inv-bag kb-bag" id="invBag"></div>
    <div class="inv-gloves kb-gloves" id="invGloves"></div>
    <div class="tb-shade" aria-hidden="true"></div>
  </div>
  <div class="tb-desk kb-desk">
    <table class="inv-stats kb-stats" id="invStats"></table>
    <div class="kb-mid"><div class="inv-detail kb-detail" id="invDetail"></div><div class="kb-foot"><span class="inv-cores kb-cores" id="invCores"></span><div class="inv-perks kb-perks" id="invPerks"></div></div></div>
    <div class="inv-actions kb-actions"><button type="button" class="plate" id="invEquip">Trang bị <kbd>E</kbd></button><button type="button" class="plate" id="invUse">Dùng <kbd>U</kbd></button><button type="button" class="plate" id="invQuick">Ô nhanh <kbd>Q</kbd></button><button type="button" class="plate" id="invClose">Đóng <kbd>Esc</kbd></button></div>
  </div>
  <small class="inv-hint tb-hint" id="invHint"></small>
</div>`;

export const THE_HTML = `<div class="tb tc">
  <div class="tb-scene tc-scene">
    <img class="tb-bg" src="./assets/tram/the-nen.webp" alt="" draggable="false">
    <div class="cp-cards tc-cards" id="cpCards"></div>
    <div class="tb-shade" aria-hidden="true"></div>
  </div>
  <div class="tb-desk tc-desk">
    ${RADIO}
    <div class="tb-say tc-say" aria-live="polite"><small>AN · chọn một nâng cấp</small><b>Chọn một nâng cấp</b><p>Lắp một thẻ, có hiệu lực tới hết Màn 1.</p><em></em></div>
    <div class="tc-side"><span class="cp-cores tb-cores" id="cpCores"></span><div class="cp-taken tc-taken" id="cpTaken"></div></div>
    <div class="tb-acts"><button id="cpReroll" class="cp-reroll plate tb-act" type="button">Đổi bộ thẻ</button></div>
  </div>
  <small class="cp-hint tb-hint" id="cpHint"></small>
</div>`;

// id app.js đọc/ghi trong hai bảng; thiếu một id là bảng hỏng, nên test kiểm danh sách này.
export const KHO_IDS = Object.freeze(['invSprite', 'invGloveSlot', 'invQuickSlot', 'invBag', 'invGloves', 'invStats', 'invDetail', 'invCores', 'invPerks', 'invEquip', 'invUse', 'invQuick', 'invClose', 'invHint']);
export const THE_IDS = Object.freeze(['cpCards', 'cpCores', 'cpReroll', 'cpTaken', 'cpHint']);

function css(doc, href) {
  if (doc.querySelector(`link[href="${href}"]`)) return;
  const link = doc.createElement('link');
  link.rel = 'stylesheet'; link.href = href;
  doc.head.append(link);
}

// Lời AN ở bàn dưới đọc thẻ đang sáng (thẻ do app.js vẽ: <b>tên</b><span>tác dụng</span><em>HIẾM · CHỒNG 2</em>).
export function cardLine(name, text, tag, mode = 'keyboard') {
  const t = String(tag || '').toLowerCase();
  const rare = t.includes('hiếm') ? 'Thẻ hiếm' : 'Thẻ thường';
  const stack = t.includes('chồng 2') ? ' · lắp được 2 lần' : '';
  return {title: name, line: text, note: `${rare}${stack} · ${mode === 'camera' ? 'nắm tay phải' : 'Enter'}: lắp thẻ`};
}

function watchCards(doc) {
  const box = doc.getElementById('cpCards'), say = doc.querySelector('#cardPick .tc-say');
  if (!box || !say || typeof MutationObserver === 'undefined') return;
  const sync = () => {
    const c = box.querySelector('.pcard.sel') ?? box.querySelector('.pcard');
    if (!c) return;
    const mode = doc.body?.dataset.mode === 'camera' ? 'camera' : 'keyboard';
    const d = cardLine(c.querySelector('b')?.textContent, c.querySelector('span')?.textContent, c.querySelector('em')?.textContent, mode);
    say.querySelector('b').textContent = d.title;
    say.querySelector('p').textContent = d.line;
    say.querySelector('em').textContent = d.note;
  };
  new MutationObserver(sync).observe(box, {subtree: true, childList: true, attributes: true, attributeFilter: ['class']});
}

// Gọi một lần ở đầu app.js, TRƯỚC khi app.js gắn onclick cho các nút trong hai bảng.
export function applyPanelsB(doc = document) {
  css(doc, './station-b.css');
  css(doc, './bang-b.css');
  const inv = doc.getElementById('invPanel'), cards = doc.getElementById('cardPick');
  inv.classList.add('tram-b', 'kho-b'); inv.innerHTML = KHO_HTML;
  cards.classList.add('tram-b', 'the-b'); cards.innerHTML = THE_HTML;
  watchCards(doc);
}
