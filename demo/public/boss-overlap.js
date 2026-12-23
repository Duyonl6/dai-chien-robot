// Thứ tự vẽ Tướng Gác Cổng so với tường, tháp và nhân vật khác (sprite-scene.js).
// 23/12/2026 (Duy báo): trước đây trùm vẽ sau mọi đồ vật để tường không che nửa người, nên đứng sau cổng thành mà
// hiện đè lên tháp và tường. Giờ trùm xếp chiều sâu như mọi vật (sortWithBoss): đứng sau tường thì tường che.

const isActor = id => id === '__player' || (typeof id === 'string' && id.startsWith('__enemy'));

// Thân nhân vật: phần giữa hộp hình (bỏ hai mép trống của ô sprite).
function body(box) {
  const w = box.r - box.l, cx = (box.l + box.r) / 2;
  return {l: cx - w * 0.28, r: cx + w * 0.28, t: box.t + (box.b - box.t) * 0.08, b: box.b};
}

export function actorsOverBoss(objects, bossItem) {
  const b = bossItem?.screenBox;
  if (!b) return [];
  return objects.filter(o => {
    if (o === bossItem || o.boss || !isActor(o.id) || !o.screenBox) return false;
    const a = body(o.screenBox);
    if (a.r < b.l || b.r < a.l || a.b < b.t || b.b < a.t) return false;
    // Trùm thật (nhảy xuống đánh) thì Ronaldo luôn hiện trên trùm như cũ; tượng gác cổng đứng yên thì theo chiều sâu.
    return (o.id === '__player' && !bossItem.guard) || o.sortY > bossItem.sortY;
  });
}

// Vẽ lại một lính lên trên trùm thì phải vẽ lại cả những thứ đứng trước lính (tường, rào…) để chúng
// che lính đúng như trước. Không có bước này lính hiện ra như đứng trên đỉnh tường (lỗi 17/12/2026).
// sorted: danh sách đã sắp chiều sâu (thứ tự vẽ). Trả các mục vẽ sau `item` và chồng lên khung của nó.
export function coversAfter(sorted, item) {
  const i = sorted.indexOf(item), a = item?.screenBox;
  if (i < 0 || !a) return [];
  return sorted.slice(i + 1).filter(o => {
    const b = o.screenBox;
    return b && !o.boss && !(a.r < b.l || b.r < a.l || a.b < b.t || b.b < a.t);
  });
}

// Sắp chiều sâu như sortIsometricDrawables (city-map.js, bị khoá), thêm một luật cho tường thành.
// Hàm gốc so hai khung chân; người đứng chếch bên trái tháp (y lớn hơn tháp, x nhỏ hơn) thì trục này bảo "sau", trục
// kia bảo "trước", nó bỏ qua và xếp theo độ cao trên màn, nên trùm to đè lên tháp (ảnh Duy gửi 23/12/2026).
// Tường thành chạy dài theo trục y: ai ở phía trong (x nhỏ hơn tường) thì luôn ở sau tường, bất kể y.
export function sortDepth(items, isCityWall = () => false) {
  const eps = 1e-4, n = items.length;
  const key = o => o.sortY ?? ((o.minX + o.maxX) * 0.5 + (o.minY + o.maxY) * 0.5);
  const apart = (a, b) => a && b && (a.r < b.l || b.r < a.l || a.b < b.t || b.b < a.t);
  const wall = items.map(o => !!isCityWall(o)), actor = items.map(o => isActor(o.id));
  const under = (i, j) => {                       // i nằm sau j?
    const a = items[i], b = items[j];
    if (actor[i] && wall[j] && a.maxX <= b.minX + eps) return true;
    if (wall[i] && actor[j] && b.maxX <= a.minX + eps) return false;
    const behind = a.maxX <= b.minX + eps || a.maxY <= b.minY + eps;
    return behind && !(b.maxX <= a.minX + eps || b.maxY <= a.minY + eps);
  };
  const edges = items.map(() => []), waits = new Int32Array(n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (apart(items[i].screenBox, items[j].screenBox)) continue;
    if (under(i, j)) { edges[i].push(j); waits[j]++; }
    else if (under(j, i)) { edges[j].push(i); waits[i]++; }
  }
  const byKey = (i, j) => key(items[i]) - key(items[j]);
  const placed = new Uint8Array(n), out = [];
  const ready = items.map((_, i) => i).filter(i => !waits[i]);
  while (out.length < n) {
    if (!ready.length) {                           // vòng lặp che nhau: lấy vật xa nhất còn lại
      let pick = -1;
      for (let i = 0; i < n; i++) if (!placed[i] && (pick < 0 || byKey(i, pick) < 0)) pick = i;
      ready.push(pick);
    }
    ready.sort(byKey);
    const at = ready.shift();
    if (placed[at]) continue;
    placed[at] = 1;
    out.push(items[at]);
    for (const next of edges[at]) if (--waits[next] === 0) ready.push(next);
  }
  return out;
}

// Sắp chiều sâu cả trùm lẫn đồ vật. Trùm to gấp đôi nên dễ che kín Ronaldo: Ronaldo chồng lên trùm thì vẽ ngay sau
// trùm để người chơi luôn thấy mình, nhưng vẫn trước tường và tháp đứng phía ngoài, nên cổng thành che cả hai.
// Giữa hai người có nhà/tường (isFacade) thì giữ đúng chiều sâu; lúc đó Ronaldo hiện bằng bóng mờ.
export function sortWithBoss(objects, sort, isFacade = () => false) {
  const sorted = sort(objects);
  const at = sorted.findIndex(o => o.boss), me = sorted.findIndex(o => o.id === '__player');
  if (at < 0 || me < 0 || me > at) return sorted;
  const boss = sorted[at], player = sorted[me];
  if (!actorsOverBoss([player], boss).length) return sorted;
  if (coversAfter(sorted.slice(0, at), player).some(isFacade)) return sorted;
  sorted.splice(me, 1);
  sorted.splice(at, 0, player);
  return sorted;
}
