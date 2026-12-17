// Tìm đường khi Ronaldo đứng ở góc nhà (17/12/2026).
// city-map.js (khoá) tìm đường từ tâm ô đang đứng và chỉ đi 4 hướng. Khi tâm ô đó và cả 4 ô kề đều bị chặn
// (Ronaldo đứng sát góc nhà), nó báo không có đường: nút "Đến chốt kế" và nhấp chuột để đi không làm gì.
// Ở đây: thử đường gốc trước; thất bại thì xuất phát từ ô trống gần nhất mà Ronaldo đi tới được
// bằng đúng cách city.move trượt theo từng trục, rồi đi tới ô đó trước.

const STEP = 0.1;

// Đi thử từ p tới s như city.move (trượt theo trục x rồi y), không chạm vào city.player.
function reachable(city, p, s) {
  const q = {x: p.x, y: p.y};
  for (let i = 0; i < 60; i++) {
    const dx = s.x - q.x, dy = s.y - q.y, len = Math.hypot(dx, dy);
    if (len < 0.09) return true;
    const step = Math.min(len, STEP);
    const nx = q.x + dx / len * step, ny = q.y + dy / len * step;
    const bx = q.x, by = q.y;
    if (!city.blocked(nx, q.y)) q.x = nx;
    if (!city.blocked(q.x, ny)) q.y = ny;
    if (Math.abs(q.x - bx) + Math.abs(q.y - by) < 1e-5) return false;
  }
  return false;
}

// route: hàm gọi tìm đường gốc với city.player hiện tại (vd () => city.routeToObjective()).
export function routeFromNearby(city, route, radius = 2) {
  if (route()) return true;
  const p = city.player, start = {x: p.x, y: p.y};
  const fx = Math.floor(start.x), fy = Math.floor(start.y);
  const spots = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const s = {x: fx + dx + 0.5, y: fy + dy + 0.5};
      if (!city.blocked(s.x, s.y)) spots.push(s);
    }
  }
  spots.sort((a, b) => Math.hypot(a.x - start.x, a.y - start.y) - Math.hypot(b.x - start.x, b.y - start.y));
  for (const s of spots) {
    if (!reachable(city, start, s)) continue;
    p.x = s.x; p.y = s.y;
    let ok = false;
    try { ok = route(); } finally { p.x = start.x; p.y = start.y; }
    if (ok) {
      const first = city.path[0];
      if (!first || Math.hypot(first.x - s.x, first.y - s.y) > 1e-6) city.path.unshift({x: s.x, y: s.y});
      return true;
    }
  }
  return false;
}
