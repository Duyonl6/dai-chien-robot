// Khung chuyển động vẽ thêm cho lính (18/12/2026, cách B làm mượt hoạt ảnh).
// Tấm gốc dich-<loại>.webp chỉ có 6 tư thế, nên đi bộ là nháy giữa 2 hình. Tấm dich-<loại>-dong.webp (Flow, Nano Banana 3)
// thêm 6 khung cùng cỡ ô 224: ô 0–3 là một vòng bước (chạm đất, qua chân, chạm đất, qua chân),
// ô 4 là khung giữa đòn (đập khiên / chém / búa đang giáng; lính súng: giật báng sau phát bắn), ô 5 là thu đòn về.
// Nguồn: lô Flow d640f8c3 (18/12/2026, ~/Movies/Flow MCP/images/), gỡ dấu sao rồi cắt bằng ghep_dich.py; khiên, súng ô 224,
// lính nặng và liên hoàn ô 288 (--o 288) để búa và khăn bay không bị thu nhỏ hay lệch chân, cùng tỉ lệ điểm ảnh.
// Hàm ở đây chỉ chọn ô; không vẽ gì.
import {stepRate} from './motion-layer.js';

export const MOTION_TYPES = Object.freeze(['khien', 'lien-hoan', 'sung', 'nang']);
export const CELL = Object.freeze({walk: [0, 1, 2, 3], mid: 4, recover: 5});

// Ô bước chân lúc t (giây). Cùng pha với bodyMotion: chạm đất (ô 0, 2) đúng lúc người lún thấp nhất,
// qua chân (ô 1, 3) lúc người lên cao nhất. Hai bước là một vòng 4 ô.
export function walkCell(t, {heavy = false, speed = 1, phase = 0} = {}) {
  const u = t * stepRate(heavy, speed) + phase / Math.PI;
  return ((Math.floor(2 * u + 0.5) % 4) + 4) % 4;
}

// Trả số ô trong tấm -dong, hoặc null nếu dùng tư thế cũ ở tấm gốc.
// state/clock/windup: trạng thái lính trong trận (game-core); ngoài trận thì để trống.
export function motionCell({type, moving = false, t = 0, heavy = false, speed = 1, phase = 0,
  state = null, clock = 0, windup = 0, dead = false, staggered = false, hurt = false} = {}) {
  if (!MOTION_TYPES.includes(type) || dead) return null;
  if (!staggered && !hurt) {
    if (type === 'sung') {
      // Súng: bắn (tư thế cũ có lửa nòng) → giật báng → hạ súng về.
      if (state === 'recover' && clock >= 0.12 && clock < 0.3) return CELL.mid;
      if (state === 'recover' && clock >= 0.3 && clock < 0.52) return CELL.recover;
    } else {
      // Cận chiến: lấy đà (tư thế cũ) → khung giữa đòn ở 18% cuối lấy đà → ra đòn (tư thế cũ) → thu đòn.
      if (state === 'windup' && windup > 0 && clock >= windup - Math.min(0.12, windup * 0.18)) return CELL.mid;
      if (state === 'recover' && clock >= 0.29 && clock < 0.52) return CELL.recover;
    }
  }
  if (moving && state !== 'windup' && !(state === 'recover' && clock < 0.29) && state !== 'firing')
    return CELL.walk[walkCell(t, {heavy, speed, phase})];
  return null;
}
