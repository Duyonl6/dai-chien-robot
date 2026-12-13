// Găng của Ronaldo (kịch bản v2.0 mục 4.7). Mỗi lần chỉ đeo một đôi; găng đã mở giữ vĩnh viễn.
// Đổi găng ở kho đồ hoặc trạm tiếp tế, không đổi trong trận.

export const BASE_COMBO = 1.6;

export const GLOVES = Object.freeze([
  {id: 'tieu-chuan', name: 'Găng Tiêu Chuẩn', how: 'Có sẵn', icon: '✊', color: '#ffd27a',
    punch: 10, gap: 0.30, power: 20, hold: 1.0, combo: null,
    text: 'Cân bằng.'},
  {id: 'bua-thuy-luc', name: 'Găng Búa Thủy Lực', how: 'Rương ẩn sân vận động', icon: '⚒', color: '#ff9a4a',
    punch: 14, gap: 0.45, power: 30, hold: 1.2, combo: 1.3, heavyStagger: 1.2,
    text: 'Đấm nạp lực vỡ khiên và làm lính nặng khựng 1,2 giây. Cửa sổ combo ngắn còn 1,3 giây.'},
  {id: 'tesla', name: 'Găng Tesla', how: 'Cứu đủ 4 dân trong một lần chơi', icon: 'ϟ', color: '#7fe6ff',
    punch: 8, gap: 0.28, power: 18, hold: 1.0, combo: null, tesla: true,
    text: 'Mỗi cú trúng tích 1 điện. Đủ 5 điện thì cú kế phóng điện: địch khựng 0,8 giây (kể cả lính nặng), tia điện nhảy sang tên còn lại gây 6.'},
  {id: 'phan-luc', name: 'Găng Phản Lực', how: 'Hạ gọn 5 lính tuần (cộng dồn)', icon: '➶', color: '#b28cff',
    punch: 9, gap: 0.22, power: 20, hold: 1.0, combo: 2.0, comboDash: 0.5,
    text: 'Cửa sổ combo 2,0 giây. Mỗi combo đổi tay giảm 0,5 giây hồi lướt.'},
  {id: 'gac-cong', name: 'Găng Gác Cổng', how: 'Hạ TƯỚNG GÁC CỔNG lần đầu', icon: '⛨', color: '#8dffb0',
    punch: 12, gap: 0.32, power: 24, hold: 1.0, combo: null, guardWave: true,
    text: 'Đỡ hoàn hảo bắn ra sóng nhỏ đẩy địch lùi 1 ô, không tốn hồi sóng xung kích.'}
]);
export const GLOVE_BY_ID = Object.freeze(Object.fromEntries(GLOVES.map(g => [g.id, g])));
export const DEFAULT_GLOVE = 'tieu-chuan';
export const TESLA_CHARGES = 5;
export const TESLA_STAGGER = 0.8;
export const TESLA_ARC = 6;

// Gộp găng vào bảng chỉ số của thẻ. Thẻ tính theo tỉ lệ so với găng: Lõi nạp nhanh rút thời gian giữ ×0,7,
// Combo dài cộng thêm 0,4 giây vào cửa sổ combo của găng, phản kích gấp đôi đấm thường của găng (Phản kích sấm ×3).
export function gloveMods(mods, id = DEFAULT_GLOVE) {
  const g = GLOVE_BY_ID[id] ?? GLOVE_BY_ID[DEFAULT_GLOVE];
  return {
    ...mods,
    glove: g.id,
    punch: g.punch,
    punchGap: g.gap,
    powerDamage: g.power,
    chargeHold: +(g.hold * mods.chargeHold).toFixed(3),
    comboWindow: +((g.combo ?? BASE_COMBO) + (mods.comboWindow - BASE_COMBO)).toFixed(3),
    counterDamage: Math.round(mods.counterDamage * g.punch / 10),
    heavyStagger: g.heavyStagger ?? 0.8,
    tesla: !!g.tesla,
    comboDash: g.comboDash ?? 0,
    guardWave: !!g.guardWave
  };
}
