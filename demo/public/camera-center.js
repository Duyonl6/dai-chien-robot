// Camera bám thẳng vào Ronaldo cả lúc đánh (18/12/2026, Duy: "mỗi lần bắt đầu đánh hay đánh xong lập tức bị nhảy hình").
// city-map.follow (file khoá) lệch camera 148 sang phải, 22 lên trên khi freeRoam = false: chừa chỗ cho lính đứng bên phải
// trong kiểu trận ngang cũ. Trận Màn 1 giờ đánh ngay trên phố, địch vây quanh Ronaldo (stage1-arena.js), nên độ lệch ấy chỉ
// làm camera trượt khoảng 3 ô trong ~0,3 giây lúc vào trận và trượt về lúc thắng. Gọi follow như đang đi phố rồi trả lại cờ.
// keepOffset: giữ kiểu cũ (Màn 2 có sân riêng, chưa đổi).
export function followCentered(city, dt, keepOffset = false) {
  if (keepOffset || city.freeRoam) { city.follow(dt); return; }
  city.freeRoam = true;
  try { city.follow(dt); } finally { city.freeRoam = false; }
}
