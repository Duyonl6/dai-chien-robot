// Thẻ nâng cấp màn 1 (kịch bản v2.0, mục 4.5). Chỉ có hiệu lực trong một lần chơi.
// File này không đụng tới giao diện: bộ thẻ, cách rút thẻ và bảng chỉ số mà Combat đọc.

export const CARDS = Object.freeze([
  {id: 'nam-dam-thep',   name: 'Nắm đấm thép',   rare: false, stack: 2, icon: '✊', text: 'Đấm thường +3 sát thương'},
  {id: 'phan-kich-sam',  name: 'Phản kích sấm',  rare: true,  stack: 1, icon: '⚡', text: 'Cú phản kích gây 30 thay vì 20'},
  {id: 'nhip-tim',       name: 'Nhịp tim robot', rare: false, stack: 1, icon: '♥', text: 'Cửa sổ đỡ hoàn hảo +0,12 giây'},
  {id: 'luot-gio',       name: 'Lướt gió',       rare: false, stack: 1, icon: '⇆', text: 'Hồi lướt 1,8 → 1,2 giây'},
  {id: 'luot-phan-don',  name: 'Lướt phản đòn',  rare: true,  stack: 1, icon: '↯', text: 'Lướt né đòn đỏ hoặc loạt đạn cũng được phản kích ×2'},
  {id: 'song-rong',      name: 'Sóng rộng',      rare: false, stack: 1, icon: '≋', text: 'Tầm đẩy 4,5 → 6, hồi sóng 5 → 4 giây'},
  {id: 'song-dien',      name: 'Sóng điện',      rare: true,  stack: 1, icon: 'ϟ', text: 'Sóng gây 8 sát thương mỗi địch trúng và làm vỡ khiên'},
  {id: 'loi-nap-nhanh',  name: 'Lõi nạp nhanh',  rare: false, stack: 1, icon: '✦', text: 'Giữ nạp 1,0 → 0,7 giây; hồi đấm nạp lực 4 → 3 giây'},
  {id: 'combo-dai',      name: 'Combo dài',      rare: false, stack: 1, icon: '⟳', text: 'Cửa sổ combo 1,6 → 2,0 giây; địch khựng 0,45 → 0,7 giây'},
  {id: 'tai-che-giap',   name: 'Tái chế giáp',   rare: false, stack: 1, icon: '♻', text: 'Hạ mỗi địch hồi 3 máu'},
  {id: 'khung-gia-co',   name: 'Khung gia cố',   rare: true,  stack: 1, icon: '⛨', text: 'Máu tối đa +20 và hồi ngay 20'},
  {id: 'nam-cham-loi',   name: 'Nam châm lõi',   rare: false, stack: 1, icon: '◈', text: 'Lõi rơi +50%'},
  {id: 'do-thep',        name: 'Đỡ thép',        rare: false, stack: 1, icon: '▣', text: 'Đỡ đòn vàng còn mất 2 máu; đỡ đạn không mất máu'},
  {id: 'khien-gai',      name: 'Khiên gai',      rare: true,  stack: 1, icon: '✷', text: 'Đỡ hoàn hảo trả ngược 6 sát thương'},
  {id: 'bua-pha-khien',  name: 'Búa phá khiên',  rare: false, stack: 1, icon: '⚒', text: 'Đấm nạp lực +10 sát thương lên lính nặng và trùm'},
  {id: 'cuong-no',       name: 'Cuồng nộ',       rare: true,  stack: 1, icon: '☄', text: 'Máu dưới 30 thì mọi cú đấm +50%'}
]);
export const CARD_BY_ID = Object.freeze(Object.fromEntries(CARDS.map(c => [c.id, c])));

export const RARE_CHANCE = 0.3;
export const HAND_SIZE = 3;
// Đổi bộ thẻ: lần đầu trong lần chơi 10 lõi, các lần sau 20 lõi.
export const rerollCost = rerollsUsed => (rerollsUsed > 0 ? 20 : 10);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const countOf = (perks, id) => perks.reduce((n, p) => n + (p === id), 0);

// Rút một bộ thẻ khác nhau: mỗi ô Thường 70% / Hiếm 30% (hết loại nào thì lấy loại kia).
// Thẻ đã lấy không ra lại, trừ thẻ "chồng 2" chưa đủ 2 lần.
export function drawHand(rng, perks = [], size = HAND_SIZE) {
  const open = CARDS.filter(c => countOf(perks, c.id) < c.stack);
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

// Bảng chỉ số mà Combat đọc. Không có thẻ nào thì đúng số gốc.
export function perkMods(perks = []) {
  const has = id => perks.includes(id);
  return {
    punchBonus: 3 * countOf(perks, 'nam-dam-thep'),
    counterDamage: has('phan-kich-sam') ? 30 : 20,
    perfectBonus: has('nhip-tim') ? 0.12 : 0,
    dashCooldown: has('luot-gio') ? 1.2 : 1.8,
    dashCounter: has('luot-phan-don'),
    pulseRange: has('song-rong') ? 6 : 4.5,
    pulseCooldown: has('song-rong') ? 4 : 5,
    pulseShock: has('song-dien') ? 8 : 0,
    chargeHold: has('loi-nap-nhanh') ? 0.7 : 1,
    powerCooldown: has('loi-nap-nhanh') ? 3 : 4,
    comboWindow: has('combo-dai') ? 2 : 1.6,
    comboStagger: has('combo-dai') ? 0.7 : 0.45,
    healOnKill: has('tai-che-giap') ? 3 : 0,
    maxHp: has('khung-gia-co') ? 120 : 100,
    coreMul: has('nam-cham-loi') ? 1.5 : 1,
    guardYellow: has('do-thep') ? 2 : null,
    guardBullet: has('do-thep') ? 0 : null,
    thorns: has('khien-gai') ? 6 : 0,
    powerHeavyBonus: has('bua-pha-khien') ? 10 : 0,
    rage: has('cuong-no')
  };
}
