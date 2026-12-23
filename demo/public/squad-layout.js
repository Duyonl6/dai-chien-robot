// Chỗ đứng của từng lính trong một cụm địch dọc đường, so với điểm gốc của cụm (18/12/2026).
// Dùng chung cho lúc vẽ trên phố (sprite-scene roadDrawables) và lúc vào trận (stage1-arena placeEnemy): trước đây hai chỗ
// lệch nhau (vẽ ở −0,45/+0,3 và +0,5/−0,35, vào trận đặt ở 0/0 và +1,2/−1,0) nên lính giật 0,5–1 ô ngay khi bắt đầu đánh.
export function squadOffset(index, count) {
  if (count <= 1) return {x: 0, y: 0};
  return index === 0 ? {x: -0.45, y: 0.3} : {x: 0.5, y: -0.35};
}
