// Thẻ và vật phẩm thêm từ Màn 2 trở đi (kịch bản mục 5.9 và 6.10). perks.js, street.js bị khoá nên để ở đây:
// 16 thẻ Màn 1 vẫn lấy từ perks.js, 4 thẻ Màn 2 và 2 thẻ Màn 3 nối thêm phía sau.
import {CARDS, HAND_SIZE, RARE_CHANCE, countOf} from './perks.js';
import {ITEMS} from './street.js';

export const STAGE2_CARDS = Object.freeze([
  {id: 'phan-dan-cuong-hoa', name: 'Phản đạn cường hóa', rare: true, stack: 1, icon: '⟲', art: 'the-do', from: 2, text: 'Phản đạn 30 → 45, đạn lớn 35 → 50. Ở quảng trường: mỗi lần phản tắt 2 đèn tụ'},
  {id: 'tu-bu-may-phat', name: 'Tụ bù máy phát', rare: false, stack: 1, icon: '▥', art: 'the-set', from: 2, only: 2, text: 'Máy phát tối đa +20 và đầy lại ngay; hồi thêm 10 sau mỗi đợt'},
  {id: 'cam-bien-dan', name: 'Cảm biến đạn', rare: false, stack: 1, icon: '◎', art: 'the-tim', from: 2, text: 'Cửa sổ đỡ hoàn hảo với đạn pháo +0,15 giây'},
  {id: 'luoi-chan', name: 'Lưới chặn', rare: false, stack: 1, icon: '▦', art: 'the-song', from: 2, only: 2, text: 'Sóng xung kích làm kẻ phá hoại ngã 2 giây và gỡ mìn đang đếm'}
]);
export const STAGE3_CARDS = Object.freeze([
  {id: 'loi-cham', name: 'Lõi chậm', rare: false, stack: 1, icon: '◍', art: 'the-sao', from: 3, text: 'Mỗi lần lõi KẺ PHÁ THÀNH mở kéo dài thêm 0,5 giây'},
  {id: 'nhip-doi', name: 'Nhịp đôi', rare: true, stack: 1, icon: '≣', art: 'the-vong', from: 3, text: 'Cú mở chuỗi vào giáp phản ứng gây 4 sát thương thay vì 0'}
]);
export const ALL_CARDS = Object.freeze([...CARDS, ...STAGE2_CARDS, ...STAGE3_CARDS]);
const BY_ID = Object.freeze(Object.fromEntries(ALL_CARDS.map(c => [c.id, c])));
export const cardInfo = id => BY_ID[id] ?? null;

// Vật phẩm mới: chỉ dùng trong trận ở Màn 2.
export const FUSE = 'cau-chi';
export const FUSE_REPAIR = 25;
export const FUSE_PRICE = 15;
export const FUSE_BUYBACK = 8;          // trạm Màn 3 mua lại (6.10)
export const CAMPAIGN_ITEMS = Object.freeze({
  ...ITEMS,
  [FUSE]: Object.freeze({name: 'Cầu chì dự phòng', icon: '▤', price: FUSE_PRICE, only: 2, text: 'Máy phát hồi 25. Chỉ dùng trong trận ở Màn 2'})
});
export const itemInfo = id => CAMPAIGN_ITEMS[id] ?? null;

// Thẻ rút được ở từng màn: thẻ mới chỉ có từ màn của nó, thẻ chỉ hợp Màn 2 không ra ở Màn 3.
export const cardPool = stage => ALL_CARDS.filter(c => (c.from ?? 1) <= stage && (!c.only || c.only === stage));

// Rút một bộ thẻ khác nhau, cùng luật 70/30 như drawHand của Màn 1.
export function drawCampaignHand(rng, perks = [], size = HAND_SIZE, stage = 2) {
  const open = cardPool(stage).filter(c => countOf(perks, c.id) < c.stack);
  const hand = [];
  while (hand.length < size) {
    const left = open.filter(c => !hand.includes(c.id));
    if (!left.length) break;
    const wantRare = rng() < RARE_CHANCE;
    let pool = left.filter(c => c.rare === wantRare);
    if (!pool.length) pool = left;
    hand.push(pool[Math.floor(rng() * pool.length)].id);
  }
  return hand;
}

// Chỉ số thêm mà trận Màn 2 và Màn 3 đọc (perkMods của Màn 1 bỏ qua các mã lạ).
export function campaignMods(perks = []) {
  const has = id => perks.includes(id);
  return {
    reflectBonus: has('phan-dan-cuong-hoa') ? 15 : 0,
    reflectLamps: has('phan-dan-cuong-hoa') ? 2 : 1,
    shellPerfect: has('cam-bien-dan') ? 0.15 : 0,
    generatorBonus: has('tu-bu-may-phat') ? 20 : 0,
    generatorHeal: has('tu-bu-may-phat') ? 10 : 0,
    pulseNet: has('luoi-chan') ? 2 : 0,
    coreOpenBonus: has('loi-cham') ? 0.5 : 0,
    openerDamage: has('nhip-doi') ? 4 : 0
  };
}
