// Lớp chuyển động cho nhân vật (18/12/2026, cách A làm mượt hoạt ảnh). Hình nhân vật chỉ có 4–6 khung mỗi động tác
// (lính khiên/liên hoàn/súng/nặng chỉ 6 tư thế), nên thêm chuyển động cả người bằng code: nhấp nhô và lún theo
// bước chân, nghiêng người khi đi, thở khi đứng, lấy đà trước đòn, lao tới khi đánh, giật lùi khi trúng đòn.
// Kết quả là độ lệch so với cỡ nhân vật: dx, dy (phần của size), lean (radian), sx, sy (co giãn quanh bàn chân).

export const NEUTRAL = Object.freeze({dx: 0, dy: 0, lean: 0, sx: 1, sy: 1});
export const BLEND_TIME = 0.08;   // giây hoà hai khung khi đổi tư thế

// Số bước chân mỗi giây; khung đi bộ vẽ tay (enemy-cycle.js) dùng cùng nhịp này để chân chạm đất đúng lúc người lún.
export function stepRate(heavy = false, speed = 1) { return (heavy ? 2.4 : 3.2) * speed; }

// t: đồng hồ (giây) · moving: đang đi · speed: nhịp bước (1 = đi thường) · act: 'windup' | 'attack' | 'hurt' | null
// actAge: giây kể từ khi bắt đầu act · phase: lệch pha riêng từng người · facing: +1 quay phải, -1 quay trái
// heavy: người to nặng (bước chậm, lún sâu hơn) · reduced: người chơi chọn giảm chuyển động.
export function bodyMotion({t = 0, moving = false, speed = 1, act = null, actAge = 0, phase = 0, facing = 1, heavy = false, reduced = false} = {}) {
  const m = {dx: 0, dy: 0, lean: 0, sx: 1, sy: 1};
  const amp = reduced ? 0.35 : 1;
  if (moving) {
    const rate = stepRate(heavy, speed);                  // bước mỗi giây
    const step = Math.abs(Math.sin(t * Math.PI * rate + phase));   // 0 lúc chạm đất, 1 lúc giữa bước
    const land = (1 - step) ** 3;
    m.dy = -(heavy ? 0.022 : 0.03) * step * amp;
    m.sy = 1 - (heavy ? 0.045 : 0.032) * land * amp;
    m.sx = 1 + (heavy ? 0.028 : 0.02) * land * amp;
    m.lean = facing * (0.045 + 0.018 * Math.sin(t * Math.PI * rate / 2 + phase)) * amp;
  } else {
    const b = Math.sin(t * (heavy ? 1.6 : 2.1) + phase);
    m.sy = 1 + 0.012 * b * amp;
    m.sx = 1 - 0.006 * b * amp;
    m.lean = 0.008 * Math.sin(t * 0.9 + phase * 1.7) * amp;
  }
  if (act === 'windup') {
    m.lean += -facing * 0.07 * amp;
    m.dx += -facing * 0.03 * amp;
    m.sy *= 1 - 0.035 * amp; m.sx *= 1 + 0.02 * amp;
  } else if (act === 'attack' && actAge < 0.3) {
    const k = Math.sin(actAge / 0.3 * Math.PI) * amp;
    m.dx += facing * 0.08 * k;
    m.lean += facing * 0.08 * k;
    m.sx *= 1 + 0.03 * k;
  } else if (act === 'hurt' && actAge < 0.25) {
    const k = (1 - actAge / 0.25) * amp;
    m.dx += (-facing * 0.07 + 0.012 * Math.sin(actAge * 90)) * k;
    m.lean += -facing * 0.1 * k;
  }
  return m;
}

// Nhớ khung đang vẽ của từng nhân vật để hoà khung cũ vào khung mới trong BLEND_TIME khi đổi tư thế.
// mem: Map id → {key, data, prev, at}. Trả {prev, p}: prev là dữ liệu khung cũ (hoặc null), p tiến độ 0..1.
export function trackFrame(mem, id, key, data, now, blend = BLEND_TIME) {
  let s = mem.get(id);
  if (!s) { s = {key, data, prev: null, at: -1e9}; mem.set(id, s); }
  else if (s.key !== key) { s.prev = s.data; s.key = key; s.at = now; }
  s.data = data;
  const p = (now - s.at) / blend;
  return p >= 1 || !s.prev ? {prev: null, p: 1} : {prev: s.prev, p: Math.max(0, p)};
}
