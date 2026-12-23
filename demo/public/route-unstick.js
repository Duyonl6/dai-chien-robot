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

// Đường gốc chỉ kiểm tâm từng ô, không kiểm đoạn nối giữa hai ô (23/12/2026). Cột đèn hay thùng nằm giữa hai ô
// thì Ronaldo đâm vào rồi dừng, bấm lại vẫn ra đúng đường đó, kẹt mãi (vd ô 42,4; 40,5 cạnh cột đèn lamp-b3).
function walkable(city) {
  let from = city.player;
  for (const to of city.path) {
    if (!reachable(city, from, to)) return false;
    from = to;
  }
  return true;
}

function clearBetween(city, a, b) {
  for (let i = 1; i < 20; i++) {
    if (city.blocked(a.x + (b.x - a.x) * i / 20, a.y + (b.y - a.y) * i / 20)) return false;
  }
  return true;
}

function freeSpots(city, start, radius) {
  const fx = Math.floor(start.x), fy = Math.floor(start.y), spots = [];
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const s = {x: fx + dx + 0.5, y: fy + dy + 0.5};
      if (!city.blocked(s.x, s.y)) spots.push(s);
    }
  }
  const far = s => Math.hypot(s.x - start.x, s.y - start.y);
  return spots.sort((a, b) => far(a) - far(b));
}

// Tìm lại từ đích về, chỉ đi qua đoạn nối thật sự trống, rồi vào đường từ ô gần Ronaldo nhất.
function detour(city, target, radius) {
  const w = city.width, h = city.height;
  const center = k => ({x: k % w + 0.5, y: Math.floor(k / w) + 0.5});
  const key = p => Math.floor(p.y) * w + Math.floor(p.x);
  const end = key(target), next = new Int32Array(w * h).fill(-1), queue = [end];
  next[end] = end;
  for (let i = 0; i < queue.length; i++) {
    const at = center(queue[i]);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = {x: at.x + dx, y: at.y + dy};
      if (n.x < 0 || n.y < 0 || n.x >= w || n.y >= h || next[key(n)] !== -1) continue;
      if (city.blocked(n.x, n.y) || !clearBetween(city, n, at)) continue;
      next[key(n)] = queue[i];
      queue.push(key(n));
    }
  }
  for (const s of freeSpots(city, city.player, radius)) {
    if (next[key(s)] === -1 || !reachable(city, city.player, s)) continue;
    const path = [s];
    for (let k = key(s); k !== end; k = next[k]) path.push(center(next[k]));
    path.push({x: target.x, y: target.y});
    return path;
  }
  return null;
}

// Giữ nguyên đường gốc khi nó đi được; không thì thay bằng đường vòng.
function fixPath(city, radius) {
  if (walkable(city)) return true;
  const path = detour(city, city.path[city.path.length - 1], radius);
  if (path) city.path = path;
  return true;
}

// route: hàm gọi tìm đường gốc với city.player hiện tại (vd () => city.routeToObjective()).
export function routeFromNearby(city, route, radius = 2) {
  if (route()) return fixPath(city, radius);
  const p = city.player, start = {x: p.x, y: p.y};
  const spots = freeSpots(city, start, radius);
  for (const s of spots) {
    if (!reachable(city, start, s)) continue;
    p.x = s.x; p.y = s.y;
    let ok = false;
    try { ok = route(); } finally { p.x = start.x; p.y = start.y; }
    if (ok) {
      const first = city.path[0];
      if (!first || Math.hypot(first.x - s.x, first.y - s.y) > 1e-6) city.path.unshift({x: s.x, y: s.y});
      return fixPath(city, radius);
    }
  }
  return false;
}
