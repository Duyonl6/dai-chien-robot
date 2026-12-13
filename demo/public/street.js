// Đi phố có việc để làm (kịch bản v2.0 mục 4.6): thùng, xe hỏng, dân bị kẹt, lính tuần tra lẻ,
// lẻn và hạ gọn, rương ẩn, trạm tiếp tế AN. Không đụng DOM để chạy được trong test.
// Toạ độ theo ô của bản đồ màn 1 (110×70); kiểm chỗ đặt ở tests/street.test.js.

export const PUNCH_RANGE = 1.5;        // đấm trúng vật hay người trong 1,5 ô trước mặt
export const TAKEDOWN_RANGE = 1.5;     // đứng sau lưng lính tuần trong 1,5 ô thì hạ gọn được
export const SNEAK_SPEED = 0.55;       // lẻn đi 55% tốc độ
export const CONE = Object.freeze({range: 6, sneakRange: 4, half: Math.PI / 6});   // đèn pin: dài 6 ô, góc 60°
export const DETECT = Object.freeze({walk: 0.8, close: 0.4, closeRange: 2, sneak: 1.6, decay: 0.5});
export const CHEST_SIGHT = 3;          // rương ẩn hiện khi đứng trong 3 ô
export const CIVILIAN_SIGNAL = 12;     // dân kẹt hiện trên bản đồ nhỏ khi tới gần 12 ô
export const FIRE_WINDOW = 4;          // dân dưới xe cháy: đủ 3 cú trong 4 giây trước khi lửa bùng lại
export const STATION_RANGE = 2.2;
export const BAG_SLOTS = 6, STACK = 3;

// Vật phẩm (mục 4.7). Đợt 4 chỉ mua và cất vào túi; dùng trong trận ở đợt 5 (kho đồ, ô nhanh).
export const ITEMS = Object.freeze({
  'sua-chua': {name: 'Bình sửa chữa', icon: '✚', price: 15, text: 'Hồi 30 máu, không vượt máu tối đa'},
  emp: {name: 'Lựu đạn EMP', icon: '✺', price: 20, text: 'Mọi địch khựng 2,5 giây, khiên vỡ, loạt đạn bị hủy'},
  'pin-qua-tai': {name: 'Pin quá tải', icon: 'ϟ', price: 18, text: 'Ba kỹ năng sẵn sàng ngay, rồi hồi nhanh gấp đôi 6 giây'},
  'chan-ion': {name: 'Tấm chắn ion', icon: '⬡', price: 12, text: 'Chặn trọn đòn kế tiếp trong tối đa 8 giây'},
  'loi-tinh-khiet': {name: 'Lõi tinh khiết', icon: '◈', price: null, text: 'Lần chọn thẻ kế tiếp được xem 4 thẻ'}
});
export const SHOP = Object.freeze(['sua-chua', 'emp', 'pin-qua-tai', 'chan-ion']);
const CHEST_ITEMS = ['sua-chua', 'emp', 'pin-qua-tai', 'chan-ion', 'loi-tinh-khiet'];

const crate = (id, x, y, kind = 'crate') => ({id, x, y, kind, r: 0.38});
// 24 thùng gỗ và thùng phuy, rải đều bốn khu.
export const CRATES = Object.freeze([
  crate('thung-a1', 9.6, 19.6), crate('thung-a2', 20.6, 21.2, 'barrel'), crate('thung-a3', 4.6, 31.4),
  crate('thung-a4', 13.4, 44.6, 'barrel'), crate('thung-a5', 9.6, 55.2), crate('thung-a6', 21.8, 62.6, 'barrel'),
  crate('thung-a7', 19.4, 9.6),
  crate('thung-b1', 32.4, 9.6, 'barrel'), crate('thung-b2', 41.0, 13.6), crate('thung-b3', 50.8, 21.6, 'barrel'),
  crate('thung-b4', 34.0, 41.4), crate('thung-b5', 42.6, 52.6, 'barrel'), crate('thung-b6', 55.8, 58.4),
  crate('thung-b7', 57.8, 12.8),
  crate('thung-c1', 62.6, 28.6, 'barrel'), crate('thung-c2', 71.2, 26.8), crate('thung-c3', 76.4, 12.4, 'barrel'),
  crate('thung-c4', 62.6, 51.0), crate('thung-c5', 76.4, 58.6, 'barrel'), crate('thung-c6', 69.6, 60.8),
  crate('thung-d1', 89.4, 21.6), crate('thung-d2', 95.0, 45.6, 'barrel'), crate('thung-d3', 101.4, 58.6),
  crate('thung-d4', 99.6, 12.0, 'barrel')
]);

// 8 xe hỏng: 3 cú, mỗi cú lún xuống, cú cuối bốc cháy rồi tắt. Hai xe chặn hai lối tắt.
const car = (id, x, y, vertical = false, shortcut = null) =>
  ({id, x, y, vertical, shortcut, rx: vertical ? 0.48 : 1.3, ry: vertical ? 1.3 : 0.48});
export const CARS = Object.freeze([
  car('xe-a1', 12.6, 26.4), car('xe-a2', 19.6, 50.0),
  car('xe-b-khe', 44.6, 28.2, false, 'khe khán đài nam'), car('xe-b2', 48.8, 39.3),
  car('xe-c-xetang', 68.2, 44.7, true, 'lối giữa bãi xe tăng'), car('xe-c2', 68.6, 34.9),
  car('xe-d1', 86.6, 39.0), car('xe-d2', 95.6, 26.6)
]);

// Rương ẩn: chỉ hiện trong 3 ô hoặc khi được dân chỉ chỗ. Rương sân vận động mở lần đầu: Găng Búa Thủy Lực.
export const CHESTS = Object.freeze([
  {id: 'ruong-khan-dai', x: 34.2, y: 16.2, label: 'sau khán đài tây', stadium: true, r: 0.34},
  {id: 'ruong-container', x: 73.2, y: 54.5, label: 'giữa hai container', r: 0.34},
  {id: 'ruong-leu', x: 85.6, y: 18.8, label: 'sau lều chỉ huy', r: 0.34},
  {id: 'ruong-quan-ruou', x: 22.6, y: 48.2, label: 'ngõ sau quán rượu', r: 0.34}
]);

// Dân bị kẹt (nhiệm vụ phụ “Không bỏ ai lại”), mỗi khu một người, 3 cú vào đống đổ nát.
export const CIVILIANS = Object.freeze([
  {id: 'dan-a', zone: 'A', x: 20.6, y: 55.4, r: 0.45, where: 'dưới biển quảng cáo đổ', chest: 'ruong-quan-ruou'},
  {id: 'dan-b', zone: 'B', x: 44.5, y: 26.4, r: 0.4, where: 'kẹt trong khán đài nam', chest: 'ruong-khan-dai'},
  {id: 'dan-c', zone: 'C', x: 69.4, y: 21.1, r: 0.4, where: 'bị trói gần lều', chest: 'ruong-leu', tied: true},
  {id: 'dan-d', zone: 'D', x: 99.0, y: 51.8, r: 0.5, where: 'dưới xe cháy', chest: 'ruong-container', timed: true}
]);

// 5 lính tuần: 2 ở khu A–B (Binh xung kích), 3 ở khu C (Lính súng). Đi theo tuyến cố định.
export const PATROLS = Object.freeze([
  {id: 'tuan-1', type: 'xung-kich', zone: 'A', speed: 1.5, pts: [[5.2, 19.8], [24.0, 19.8]]},
  {id: 'tuan-2', type: 'xung-kich', zone: 'B', speed: 1.4, pts: [[41.4, 20.6], [51.0, 20.6]]},
  {id: 'tuan-3', type: 'sung', zone: 'C', speed: 1.5, loop: true, pts: [[62.4, 9.8], [76.6, 9.8], [76.6, 26.9], [62.4, 26.9]]},
  {id: 'tuan-4', type: 'sung', zone: 'C', speed: 1.3, pts: [[63.4, 19.6], [76.4, 19.6]]},
  {id: 'tuan-5', type: 'sung', zone: 'C', speed: 1.5, loop: true, pts: [[62.6, 47.2], [77.0, 47.2], [77.0, 61.4], [62.6, 61.4]]}
]);

// Trạm tiếp tế AN: ngay sau barie mỗi chốt. Xe tải nhỏ có đèn xanh.
export const STATIONS = Object.freeze([
  {id: 'tram-1', after: 'chot-1', x: 34.0, y: 41.5, rx: 0.8, ry: 0.55},
  {id: 'tram-2', after: 'chot-2', x: 64.6, y: 32.6, rx: 0.8, ry: 0.55},
  {id: 'tram-3', after: 'chot-3', x: 83.0, y: 42.2, rx: 0.8, ry: 0.55}
]);

// ---------------- tiện ích hình học ----------------
const routeLen = (pts, loop) => {
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) s += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  if (loop) s += Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]);
  return s;
};
function routeAt(pts, loop, d) {
  const segs = pts.map((p, i) => [p, pts[i + 1] ?? (loop ? pts[0] : null)]).filter(s => s[1]);
  for (const [a, b] of segs) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= len || b === segs.at(-1)[1]) {
      const k = len ? Math.min(1, Math.max(0, d / len)) : 0;
      return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / (len || 1), dy: (b[1] - a[1]) / (len || 1)};
    }
    d -= len;
  }
  return {x: pts[0][0], y: pts[0][1], dx: 1, dy: 0};
}
// Khoảng cách từ điểm tới mép hộp (rx, ry) quanh tâm vật; 0 nếu ở trong.
export function boxDistance(o, p) {
  const rx = o.rx ?? o.r ?? 0, ry = o.ry ?? o.r ?? 0;
  const dx = Math.max(0, Math.abs(p.x - o.x) - rx), dy = Math.max(0, Math.abs(p.y - o.y) - ry);
  return Math.hypot(dx, dy);
}
const angleDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function emptyStreetState() {
  return {broken: [], cars: {}, rescued: [], rescue: {}, opened: [], revealed: [], patrols: {}, alarms: [], bag: []};
}

// Kiểm và sửa trạng thái phố đọc từ bản lưu: bỏ mã lạ, kẹp số.
export function sanitizeStreet(raw) {
  const s = emptyStreetState();
  if (!raw || typeof raw !== 'object') return s;
  const ids = list => new Set(list.map(o => o.id));
  const pick = (arr, set) => [...new Set((Array.isArray(arr) ? arr : []).filter(id => set.has(id)))];
  s.broken = pick(raw.broken, ids(CRATES));
  for (const c of CARS) { const n = Math.round(Number(raw.cars?.[c.id]) || 0); if (n > 0) s.cars[c.id] = Math.min(3, n); }
  s.rescued = pick(raw.rescued, ids(CIVILIANS));
  s.opened = pick(raw.opened, ids(CHESTS));
  s.revealed = pick(raw.revealed, ids(CHESTS));
  for (const p of PATROLS) if (['down', 'beaten'].includes(raw.patrols?.[p.id])) s.patrols[p.id] = raw.patrols[p.id];
  s.alarms = [...new Set((Array.isArray(raw.alarms) ? raw.alarms : []).filter(id => typeof id === 'string'))];
  for (const slot of Array.isArray(raw.bag) ? raw.bag : []) {
    if (s.bag.length >= BAG_SLOTS || !ITEMS[slot?.id]) continue;
    const n = Math.min(STACK, Math.max(0, Math.round(Number(slot.n) || 0)));
    if (n) s.bag.push({id: slot.id, n});
  }
  return s;
}

// Thêm một vật phẩm vào túi: xếp vào ô cùng loại còn chỗ, không thì ô trống. Túi đầy trả false.
export function addToBag(bag, id) {
  const slot = bag.find(s => s.id === id && s.n < STACK);
  if (slot) { slot.n++; return true; }
  if (bag.length >= BAG_SLOTS) return false;
  bag.push({id, n: 1});
  return true;
}
export function takeFromBag(bag, id) {
  const i = bag.findIndex(s => s.id === id);
  if (i < 0) return false;
  if (--bag[i].n <= 0) bag.splice(i, 1);
  return true;
}
export const bagCount = (bag, id) => bag.filter(s => s.id === id).reduce((n, s) => n + s.n, 0);

// ---------------- Phố ----------------
// state: trạng thái lưu được (giữ ở Stage1Run). Phần chạy (lính tuần đang đi đâu, thanh "!") không lưu.
export class Street {
  constructor(state = emptyStreetState(), {rng = Math.random, los = null} = {}) {
    this.rng = rng;
    this.los = los;          // los(x0, y0, x1, y1): true nếu có vật che giữa hai điểm (nhà, tường…)
    this.time = 0;
    this.load(state);
  }

  load(state) {
    this.state = state;
    this.patrols = PATROLS.map((p, i) => {
      const length = routeLen(p.pts, p.loop);
      return {...p, length, d: (i * 3.7) % length, dir: 1, pause: 0, meter: 0, alert: false,
        status: state.patrols[p.id] ?? 'patrol', x: p.pts[0][0], y: p.pts[0][1], facing: 0, sweep: 0};
    });
    for (const p of this.patrols) this.placePatrol(p);
    this.fx = [];            // hiệu ứng cho cảnh: {type, x, y, ...}
  }

  // ---- đọc trạng thái ----
  crateAlive(c) { return !this.state.broken.includes(c.id); }
  carHits(c) { return this.state.cars[c.id] ?? 0; }
  carAlive(c) { return this.carHits(c) < 3; }
  rescued(v) { return this.state.rescued.includes(v.id); }
  rescueHits(v) { return this.state.rescue[v.id]?.hits ?? 0; }
  chestOpened(c) { return this.state.opened.includes(c.id); }
  chestKnown(c) { return this.state.revealed.includes(c.id); }
  chestVisible(c, player) { return !this.chestOpened(c) && (this.chestKnown(c) || Math.hypot(player.x - c.x, player.y - c.y) <= CHEST_SIGHT); }
  get rescuedCount() { return this.state.rescued.length; }
  get bag() { return this.state.bag; }
  activePatrols() { return this.patrols.filter(p => p.status === 'patrol'); }

  // Va chạm của đồ vật phố (thùng, xe, đống đổ nát, rương, xe tiếp tế). Lính tuần không chặn đường.
  blocks(x, y, r = 0.28) {
    const hit = o => Math.abs(x - o.x) < (o.rx ?? o.r) + r && Math.abs(y - o.y) < (o.ry ?? o.r) + r;
    for (const c of CRATES) if (this.crateAlive(c) && hit(c)) return true;
    for (const c of CARS) if (this.carAlive(c) && hit(c)) return true;
    for (const v of CIVILIANS) if (!this.rescued(v) && hit(v)) return true;
    for (const c of CHESTS) if (!this.chestOpened(c) && hit(c)) return true;
    for (const s of STATIONS) if (hit(s)) return true;
    return false;
  }

  // ---- lính tuần ----
  placePatrol(p) {
    const at = routeAt(p.pts, p.loop, p.d);
    p.x = at.x; p.y = at.y;
    if (p.pause <= 0) p.facing = Math.atan2(at.dy * p.dir, at.dx * p.dir);
  }
  coneHas(p, player, sneaking) {
    const dx = player.x - p.x, dy = player.y - p.y, dist = Math.hypot(dx, dy);
    const range = sneaking ? CONE.sneakRange : CONE.range;
    if (dist > range) return null;
    if (dist > 0.35 && angleDiff(Math.atan2(dy, dx), p.facing + p.sweep) > CONE.half) return null;
    if (this.los && this.los(p.x, p.y, player.x, player.y)) return null;
    return dist;
  }
  // Đứng sau lưng (ngoài nửa mặt trước của lính) trong 1,5 ô và lính chưa phát hiện.
  canTakedown(p, player) {
    if (p.status !== 'patrol' || p.meter >= 1) return false;
    const dx = player.x - p.x, dy = player.y - p.y;
    if (Math.hypot(dx, dy) > TAKEDOWN_RANGE) return false;
    return angleDiff(Math.atan2(dy, dx), p.facing + p.sweep) > Math.PI / 2;
  }
  takedownTarget(player) {
    let best = null, bestD = Infinity;
    for (const p of this.activePatrols()) {
      if (!this.canTakedown(p, player)) continue;
      const d = Math.hypot(player.x - p.x, player.y - p.y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  // Một bước thời gian ngoài phố. Trả các sự kiện: detected (bị phát hiện), flare (lửa bùng lại).
  update(dt, player, {sneaking = false, frozen = false} = {}) {
    this.time += dt;
    const events = [];
    for (const p of this.patrols) {
      if (p.status !== 'patrol') continue;
      if (!frozen && !p.hold) {
        if (p.pause > 0) {
          p.pause -= dt;
          p.sweep = Math.sin(this.time * 1.6 + p.length) * 0.5;   // đứng lại thì quét đèn qua lại
        } else {
          p.sweep *= Math.max(0, 1 - dt * 4);
          p.d += p.speed * dt * p.dir;
          if (p.loop) p.d = (p.d % p.length + p.length) % p.length;
          else if (p.d >= p.length || p.d <= 0) {
            p.d = Math.max(0, Math.min(p.length, p.d));
            p.dir *= -1; p.pause = 1.2;
          }
        }
        this.placePatrol(p);
        if (p.pause > 0 && !p.loop) {
          // vừa quay đầu: nhìn theo hướng sắp đi
          const at = routeAt(p.pts, false, p.d);
          p.facing = Math.atan2(at.dy * p.dir, at.dx * p.dir);
        }
      }
      const dist = frozen ? null : this.coneHas(p, player, sneaking);
      if (dist !== null) {
        const fill = sneaking ? DETECT.sneak : dist <= DETECT.closeRange ? DETECT.close : DETECT.walk;
        p.meter = Math.min(1, p.meter + dt / fill);
      } else {
        p.meter = Math.max(0, p.meter - dt * DETECT.decay);
      }
      if (p.meter >= 1 && !p.alert) {
        p.alert = true;
        events.push({type: 'detected', patrol: p});
      }
    }
    // Dân dưới xe cháy: quá 4 giây chưa đủ 3 cú thì lửa bùng lại, làm lại từ đầu.
    for (const v of CIVILIANS) {
      const r = this.state.rescue[v.id];
      if (!v.timed || !r?.hits || this.rescued(v)) continue;
      if (this.time - r.start > FIRE_WINDOW) {
        delete this.state.rescue[v.id];
        events.push({type: 'flare', civilian: v});
        this.fx.push({type: 'flare', x: v.x, y: v.y});
      }
    }
    return events;
  }

  // Lính tuần đã bị đánh bại trong trận nhỏ (hoặc đã hạ gọn).
  setPatrol(id, status) {
    const p = this.patrols.find(q => q.id === id);
    if (p) { p.status = status; p.alert = false; p.meter = 0; }
    if (status === 'patrol') delete this.state.patrols[id];
    else this.state.patrols[id] = status;
  }
  // Thua trận nhỏ rồi rời đi (không dùng ở đợt này): lính quay lại tuần, thanh “!” về 0.
  calmPatrol(id) {
    const p = this.patrols.find(q => q.id === id);
    if (p) { p.alert = false; p.meter = 0; }
  }

  addAlarm(encounterId) {
    if (!encounterId || this.state.alarms.includes(encounterId)) return false;
    this.state.alarms.push(encounterId);
    return true;
  }

  // ---- đấm ngoài phố ----
  // facing: hướng nhìn (vector theo ô). Chọn mục tiêu gần nhất trong 1,5 ô, ưu tiên phía trước mặt.
  target(player, facing = {x: 1, y: 0}) {
    const takedown = this.takedownTarget(player);
    if (takedown) return {kind: 'takedown', obj: takedown, d: 0};
    const cands = [];
    const consider = (kind, obj, d) => {
      if (d > PUNCH_RANGE) return;
      const vx = obj.x - player.x, vy = obj.y - player.y, len = Math.hypot(vx, vy) || 1;
      const front = (vx * facing.x + vy * facing.y) / len > -0.2 || d < 0.5;
      cands.push({kind, obj, d, score: d + (front ? 0 : 1)});
    };
    for (const c of CRATES) if (this.crateAlive(c)) consider('crate', c, boxDistance(c, player));
    for (const c of CARS) if (this.carAlive(c)) consider('car', c, boxDistance(c, player));
    for (const v of CIVILIANS) if (!this.rescued(v)) consider('civilian', v, boxDistance(v, player));
    for (const c of CHESTS) if (this.chestVisible(c, player)) consider('chest', c, boxDistance(c, player));
    for (const p of this.activePatrols()) consider('patrol', p, Math.hypot(p.x - player.x, p.y - player.y));
    cands.sort((a, b) => a.score - b.score);
    return cands[0] ?? null;
  }

  // Một cú đấm ngoài phố. Trả {hit, events[]} — sự kiện: cores, heal, item, bagFull, carHit, carWreck,
  // rescueHit, rescue, allRescued, reveal, chest, glove, takedown, detected, flare.
  punch(player, facing) {
    const t = this.target(player, facing);
    const events = [];
    if (!t) return {hit: null, events};
    const {kind, obj} = t;
    const at = {x: obj.x, y: obj.y};
    if (kind === 'crate') {
      this.state.broken.push(obj.id);
      const n = 1 + (this.rng() < 0.5 ? 1 : 0);
      events.push({type: 'crate', id: obj.id, ...at}, {type: 'cores', n, ...at});
      if (this.rng() < 0.15) events.push({type: 'heal', n: 10, ...at});
      this.fx.push({type: 'crate', kind: obj.kind, ...at});
    } else if (kind === 'car') {
      const hits = this.carHits(obj) + 1;
      this.state.cars[obj.id] = hits;
      events.push({type: 'carHit', id: obj.id, hits, ...at});
      this.fx.push({type: hits >= 3 ? 'carFire' : 'carHit', id: obj.id, ...at});
      if (hits >= 3) events.push({type: 'carWreck', id: obj.id, shortcut: obj.shortcut, ...at}, {type: 'cores', n: 4, ...at});
    } else if (kind === 'civilian') {
      let r = this.state.rescue[obj.id];
      if (obj.timed && r?.hits && this.time - r.start > FIRE_WINDOW) {
        r = null; events.push({type: 'flare', civilian: obj});
        this.fx.push({type: 'flare', ...at});
      }
      r = r ?? {hits: 0, start: this.time};
      r.hits++;
      this.state.rescue[obj.id] = r;
      this.fx.push({type: 'rubble', ...at});
      events.push({type: 'rescueHit', id: obj.id, hits: r.hits, ...at});
      if (r.hits >= 3) {
        delete this.state.rescue[obj.id];
        this.state.rescued.push(obj.id);
        events.push({type: 'rescue', civilian: obj, ...at}, {type: 'cores', n: 5, ...at});
        if (!this.state.revealed.includes(obj.chest) && !this.state.opened.includes(obj.chest)) {
          this.state.revealed.push(obj.chest);
          events.push({type: 'reveal', chest: CHESTS.find(c => c.id === obj.chest)});
        }
        if (this.state.rescued.length === CIVILIANS.length) events.push({type: 'allRescued'});
        this.fx.push({type: 'rescued', id: obj.id, ...at});
      }
    } else if (kind === 'chest') {
      this.state.opened.push(obj.id);
      const n = 10 + Math.floor(this.rng() * 6);
      const item = CHEST_ITEMS[Math.floor(this.rng() * CHEST_ITEMS.length)];
      events.push({type: 'chest', id: obj.id, ...at}, {type: 'cores', n, ...at});
      if (addToBag(this.state.bag, item)) events.push({type: 'item', id: item, ...at});
      else events.push({type: 'bagFull', id: item}, {type: 'cores', n: 5, ...at});
      if (obj.stadium) events.push({type: 'glove', id: 'bua-thuy-luc'});
      this.fx.push({type: 'chest', ...at});
    } else if (kind === 'takedown') {
      this.setPatrol(obj.id, 'down');
      events.push({type: 'takedown', patrol: obj, ...at}, {type: 'cores', n: 6, ...at});
      this.fx.push({type: 'takedown', ...at});
    } else if (kind === 'patrol') {
      obj.meter = 1; obj.alert = true;
      events.push({type: 'detected', patrol: obj, ...at});
    }
    return {hit: kind, events};
  }

  stationAt(player) {
    return STATIONS.find(s => boxDistance(s, player) <= STATION_RANGE) ?? null;
  }
}

// Báo động (mục 4.3): chốt bị báo động có thêm một Lính súng, ghép cặp với địch cận chiến đầu tiên
// đang đánh một mình; không còn ai đánh một mình thì đứng cuối hàng.
export function alarmWave(wave) {
  const out = wave.map(g => Array.isArray(g) ? [...g] : g);
  const i = out.findIndex(g => typeof g === 'string' && g !== 'sung' && g !== 'boss');
  if (i >= 0) out[i] = [out[i], 'sung'];
  else {
    const b = out.indexOf('boss');
    if (b >= 0) out.splice(b, 0, 'sung'); else out.push('sung');
  }
  return out;
}
