// Trùm và tượng Tướng Gác Cổng vẽ sau mọi đồ vật để tường cổng không che nửa người (sprite-scene.js).
// Nhân vật chồng lên trùm phải vẽ lại lên trên: Ronaldo luôn vẽ lại (như cũ); lính địch chỉ khi đứng trước
// trùm (gần máy quay hơn). 17/12/2026: tượng ở cổng trước đây thiếu screenBox nên không vẽ lại được ai.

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
