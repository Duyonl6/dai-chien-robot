// Bóng tiếp đất (18/12/2026, bước 1 làm cho cảnh "chạm đất"). Mỗi đồ vật đổ một vùng tối mềm sát đế, theo đúng
// chân đế trên bản đồ (minX..maxX, minY..maxY), nới thêm một chút và lệch nhẹ về phía Đông Nam như bóng nhân vật.
// sprite-scene vẽ các đa giác này vào một lớp nhỏ rồi làm nhoè một lần, nằm giữa nền đất và đồ vật.

export const SHADOW_PAD = 0.32;     // ô, nới ra quanh chân đế
export const SHADOW_SHIFT = 0.22;   // ô, lệch về Đông Nam (+x, +y)
const MIN_HALF = 0.22;              // vật nhỏ (cột, lò lửa) vẫn có vệt bóng tối thiểu

// Trả 4 góc (toạ độ bản đồ) của vùng bóng dưới một đồ vật.
export function footprintCorners(prop, {pad = SHADOW_PAD, shift = SHADOW_SHIFT} = {}) {
  const cx = (prop.minX + prop.maxX) / 2, cy = (prop.minY + prop.maxY) / 2;
  const hx = Math.max(MIN_HALF, (prop.maxX - prop.minX) / 2) + pad;
  const hy = Math.max(MIN_HALF, (prop.maxY - prop.minY) / 2) + pad;
  const x0 = cx - hx + shift, x1 = cx + hx + shift, y0 = cy - hy + shift, y1 = cy + hy + shift;
  return [{x: x0, y: y0}, {x: x1, y: y0}, {x: x1, y: y1}, {x: x0, y: y1}];
}

// Độ đậm theo loại: nhà, tường, cổng, xe đậm nhất; cây, cột đèn nhạt hơn (thân mảnh, bóng ít).
export function shadowStrength(prop) {
  if (['building', 'wall', 'gate', 'tower', 'ruin', 'vehicle', 'checkpoint'].includes(prop.kind)) return 1;
  if (['tree', 'lamp', 'alarm'].includes(prop.kind)) return 0.55;
  return 0.8;
}
