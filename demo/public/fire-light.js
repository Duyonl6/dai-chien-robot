// Ánh sáng có hướng (18/12/2026, bước 2): tìm nguồn sáng ảnh hưởng mạnh nhất tới một điểm trên màn hình, để
// sprite-scene vẽ viền sáng phía nguồn, bóng ngả ra xa nguồn và ánh màu nguồn lên vật ở gần.
// lights: danh sách của CityMap.lights() — {x, y: chân nguồn; sx, sy: chỗ phát sáng; r: bán kính (điểm ảnh);
// color: [r,g,b]; power; cone (đèn pha quét); hero (ánh quanh nhân vật)}.

const FLAT = 0.72;   // vùng sáng là elip dẹt như lớp sáng (ry = r*0.72)

export function lightInfluence(light, x, y) {
  const dx = x - light.x, dy = (y - light.y) / FLAT;
  const d = Math.hypot(dx, dy);
  if (!(light.r > 0) || d >= light.r) return 0;
  const t = 1 - d / light.r;
  return Math.min(1, light.power ?? 1) * t * t;
}

// Nguồn mạnh nhất tại (x, y) — chân nhân vật. Trả null nếu không nguồn nào chạm tới (hoặc yếu hơn minK).
// ux, uy: hướng từ ngực nhân vật (cy) tới chỗ phát sáng · ax, ay: hướng từ chân nguồn ra chân nhân vật (bóng ngả).
export function nearestFire(lights, x, y, cy = y, minK = 0.03) {
  let best = null, bestK = minK;
  for (const l of lights ?? []) {
    if (l.cone || l.hero) continue;
    const k = lightInfluence(l, x, y);
    if (k > bestK) { bestK = k; best = l; }
  }
  if (!best) return null;
  const vx = best.sx - x, vy = best.sy - cy, vl = Math.hypot(vx, vy) || 1;
  const ax = x - best.x, ay = y - best.y, al = Math.hypot(ax, ay) || 1;
  return {light: best, k: bestK, ux: vx / vl, uy: vy / vl, ax: ax / al, ay: ay / al};
}
