// Chỗ đứng bị tường thành che (18/12/2026, Duy chọn phương án 2). Máy quay nhìn từ ngoài thành vào; tháp và tường
// cổng vẽ cao tới vài ô, nên ai đứng phía sau (phía thành phố) mà thân nằm trong phần hình đặc của tháp/tường thì
// bị che chân, trông như đứng trên đỉnh tháp. Trong trận, những chỗ đó tính như vật cản cho cả lính lẫn Ronaldo.
// Kiểm trên chính hình: lấy mẫu vài điểm trên thân người, xem có rơi vào điểm ảnh đặc của tháp/tường không.

export const PICK_CITY_WALL = p => p.kind === 'gate' || /^gate-wall/.test(p.id ?? '');
// Điểm mẫu trên thân: lệch ngang (theo cỡ người) × độ cao trên bàn chân. Tính cả chân: đứng sau tường thấp mà
// tường che chân thì trông như đứng trên mép tường (ảnh Duy gửi 18/12/2026).
const COLS = [-0.17, 0, 0.17];
const ROWS = [0.06, 0.25, 0.45, 0.65, 0.85];
const SOLID = 100;

// props: đồ vật cao cần xét · screenOf({x,y}) → điểm màn hình của bàn chân · rectOf(prop) → {meta,left,top,drawW,drawH}
// alphaAt(meta, flip, u, v) → độ đặc 0–255 tại toạ độ hình 0..1 · behind({x,y}, prop) → người đứng sau vật
// bodySize() → cỡ hình nhân vật (điểm ảnh màn hình).
export function makeCoverTest({props, screenOf, rectOf, alphaAt, behind, bodySize}) {
  return (x, y) => {
    const size = bodySize();
    if (!size) return false;
    const foot = screenOf({x, y});
    const l = foot.x + COLS[0] * size, r = foot.x + COLS[2] * size;
    const t = foot.y - ROWS[ROWS.length - 1] * size, b = foot.y - ROWS[0] * size;
    for (const prop of props) {
      const rect = rectOf(prop);
      if (!rect || r < rect.left || l > rect.left + rect.drawW || b < rect.top || t > rect.top + rect.drawH) continue;
      if (!behind({x, y}, prop)) continue;
      for (const c of COLS) for (const h of ROWS) {
        const u = (foot.x + c * size - rect.left) / rect.drawW, v = (foot.y - h * size - rect.top) / rect.drawH;
        if (u < 0 || u > 1 || v < 0 || v > 1) continue;
        if (alphaAt(rect.meta, !!prop.flip, u, v) > SOLID) return true;
      }
    }
    return false;
  };
}

// Sau một bước đi của Ronaldo trong trận: bước vào chỗ bị che thì trượt theo một trục, không được thì đứng lại.
// Đang sẵn trong vùng (vd vào trận ngay sát tường) thì không giam, để tự đi ra.
export function keepOutOfShadow(player, before, shadow) {
  if (!shadow(player.x, player.y) || shadow(before.x, before.y)) return false;
  if (!shadow(player.x, before.y)) { player.y = before.y; return true; }
  if (!shadow(before.x, player.y)) { player.x = before.x; return true; }
  player.x = before.x; player.y = before.y;
  return true;
}
