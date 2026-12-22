// Hình vẽ tay (Google Flow) thay cho những chi tiết trước đây dựng bằng code (canvas): máy phát, bệ chắn, mìn,
// pháo thủ, kẻ phá hoại, xe pháo điện từ, đạn, khói nổ, vòng báo đòn, khung thanh máu, vệt sáng dưới chân,
// mũi tên cảnh báo, lửa, nón đèn pin, bong bóng "Cứu với!".
// Thiếu file nào thì đúng chỗ đó vẽ lại bằng code như cũ (sprite-scene.js kiểm tra từng món một).
// Các hàm ở đây không đụng DOM để test được trong Node.

export const HAND_ART = Object.freeze({
  // Màn 2 · vật thể
  generator: 'm2-may-phat.webp',     // lưới 3 cột × 2 hàng: cột = êm / tóe lửa / khói đen, hàng = đèn tắt / sáng
  plinth: 'm2-be-chan.webp',
  mineOff: 'm2-min-tat.webp',
  mineOn: 'm2-min-sang.webp',
  arrow: 'm2-mui-ten.webp',
  truck: 'xe-phao.webp',             // lưới 3 × 2, ô vuông, thứ tự TRUCK_CELL
  // Hiệu ứng (tách nền đen theo độ sáng)
  shot: 'fx-dan-vang.webp',
  shotBack: 'fx-dan-lam.webp',
  bigShot: 'fx-dan-lon.webp',
  aim: 'fx-tia-ngam.webp',
  boom: 'fx-no.webp',
  smokeA: 'fx-khoi-1.webp',
  smokeB: 'fx-khoi-2.webp',
  puff: 'fx-khoi-nho.webp',
  flame: 'fx-lua.webp',              // dải khung lửa, ô vuông, đọc số khung = rộng / cao
  torch: 'fx-den-pin.webp',
  // Dấu hiệu chơi
  ring: 'ui-vong-bao.webp',
  ringInner: 'ui-vong-trong.webp',
  groundMark: 'ui-vet-chan.webp',
  barFrame: 'ui-khung-mau.webp',
  bubble: 'ui-bong-bong.webp'
});

// Thông số tấm lưới (cols, rows, cellW, cellH, footX, footY, bodyW) ghi bởi tai-lieu/do-hoa-man1/cong-cu/ghep_luoi.py.
export const HAND_META = Object.freeze({generator: 'm2-may-phat.json', truck: 'xe-phao.json'});

// Cỡ trên màn hình, tính theo ô (unit). Đo 22/12 ở 1440×900: 1 ô = 96 px, Ronaldo cao ~119 px (1,24 ô).
export const HAND_SIZE = Object.freeze({
  generator: 2.0,            // bề ngang đế máy phát (hình tạm cũ: hộp 1,15 ô) — kịch bản gọi là "máy phát khổng lồ"
  generatorCore: [-0.207, -0.523],   // tâm ô kính lõi so với chân đế, tính theo bề ngang đế
  plinth: 1.6,               // bề ngang bệ chắn (elip cũ 1,24 ô)
  plinthAnchor: [0.5, 0.47], // điểm giữa mặt bệ trong hình (chỗ Ronaldo đứng)
  mine: 0.34,
  arrow: 0.34,               // chiều cao mũi tên đỏ trên đầu kẻ phá hoại
  truck: 2.3,                // bề ngang xích xe pháo (hình tạm cũ 1,45 ô)
  // Điểm trên xe so với chân, tính theo bề ngang xích, khi xe quay mặt sang phải (vẽ lật khi quay trái).
  truckMuzzle: [0.33, -0.70],    // miệng nòng lúc bắn (đạn lớn và loạt nhỏ bay ra từ đây)
  truckAimMuzzle: [0.39, -1.0],  // miệng nòng lúc ngắm (nòng giơ cao): tâm vòng báo đạn lớn
  truckRadiator: [-0.53, -0.41], // tâm két tản nhiệt khi mở
  barSlot: [0.0813, 0.9406, 0.2619, 0.7619]  // lòng khung thanh máu (đã khoét trong suốt): x0, x1, y0, y1 theo tỉ lệ hình
});

// Sprite địch Màn 2 vẽ riêng (bảng 3×2 ô 224 px như địch Màn 1). Thiếu file thì dùng sprite tạm cũ (def.sprite).
export const ENEMY_HAND_ART = Object.freeze({'phao-thu': 'dich-phao-thu.webp', 'pha-hoai': 'dich-pha-hoai.webp'});
// Kẻ phá hoại vẽ riêng đã gầy, nhỏ hơn binh thường trong hình, nên không thu nhỏ thêm nhiều như hình tạm (0,8).
export const ENEMY_ART_SCALE = Object.freeze({'pha-hoai': 0.92});

export const TRUCK_CELL = Object.freeze({drive: 0, aim: 1, fire: 2, ram: 3, planted: 4, wreck: 5});

// Máy phát: hình theo độ bền (>60% chạy êm, 30–60% tóe lửa, <30% khói đen, mục 5.4) và đèn theo tiến độ
// khởi động (≥50% đèn nhà máy bật, mục 5.2).
export function generatorCell(ratio, progress = 0) {
  const col = ratio > 0.6 ? 0 : ratio > 0.3 ? 1 : 2;
  return {col, row: progress >= 50 ? 1 : 0};
}

// Khung của xe pháo theo trạng thái trận (stage2-battle.js).
export function truckCell(e, time) {
  if (e.state === 'dead') return TRUCK_CELL.wreck;
  if (time < (e.radiatorUntil ?? -1)) return TRUCK_CELL.planted;
  if (e.truckPhase === 2) {
    if (e.state === 'windup' || e.state === 'charge') return TRUCK_CELL.ram;
    return TRUCK_CELL.drive;
  }
  if (e.state === 'windup') return TRUCK_CELL.aim;
  if (e.state === 'firing' || (e.state === 'recover' && e.clock < 0.3)) return TRUCK_CELL.fire;
  return TRUCK_CELL.drive;
}

// Tư thế kẻ phá hoại (ô theo POSE trong sprite-scene.js): ngã khi bị đấm, cúi đặt mìn 0,45 giây ngay khi tới máy phát.
export function saboteurPose(e, mines, time, fallback) {
  if (e.state === 'dead') return 'down';
  if (time < (e.staggerUntil ?? -1)) return 'crouch';
  const planted = mines?.find(m => m.uid === e.uid);
  if (planted && time - planted.plantedAt < 0.45) return 'attack';
  return fallback;
}

export function projectileArt(pr) {
  return pr.back ? 'shotBack' : pr.big ? 'bigShot' : 'shot';
}

// Khung lửa: mỗi ngọn lửa lệch pha theo seed để các thùng không cháy giống hệt nhau.
export function flameFrame(t, seed, frames, fps = 12) {
  if (!(frames > 0)) return 0;
  const i = Math.floor(t * fps + Math.abs(seed) * 7.3) % frames;
  return i < 0 ? i + frames : i;
}

// Tô màu cho hình trắng (vòng báo, vệt chân): giữ một phần lõi trắng để vẫn ra chất vẽ tay.
export const TINT_KEEP_WHITE = 0.3;
