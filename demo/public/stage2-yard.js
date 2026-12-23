// Sân đi bộ dựng theo dữ liệu, dùng cho Màn 2 (bãi biến áp) và Màn 3 (đại lộ). street.js bị khoá và gắn cứng đồ vật
// Màn 1, nên lớp này kế thừa Street và chỉ thay các hàm đọc danh sách. Luật giữ nguyên: thùng 1–2 lõi, xe 3 cú,
// cứu người 3 cú +5 lõi và chỉ chỗ rương, lính tuần đi tuyến có đèn pin, lẻn và hạ gọn.
import {Street, boxDistance, addToBag, PUNCH_RANGE, FIRE_WINDOW, DETECT, STATION_RANGE} from './street.js';

const CHEST_ITEMS = ['sua-chua', 'emp', 'pin-qua-tai', 'chan-ion', 'loi-tinh-khiet'];
const routeLen = (pts, loop) => pts.reduce((s, p, i) => {
  const q = pts[i + 1] ?? (loop ? pts[0] : null);
  return q ? s + Math.hypot(q[0] - p[0], q[1] - p[1]) : s;
}, 0);

export const YARD_EMPTY = Object.freeze({crates: [], cars: [], chests: [], civilians: [], patrols: [], stations: []});

export class Yard extends Street {
  constructor(state, data, options = {}) {
    super(state, options);
    this.data = data;
    this.load(state);
  }
  load(state) {
    if (!this.data) { super.load(state); this.patrols = []; return; }
    this.state = state;
    const keep = (key, list) => { const ok = new Set(list.map(o => o.id)); state[key] = state[key].filter(id => ok.has(id)); };
    keep('broken', this.data.crates); keep('rescued', this.data.civilians); keep('opened', this.data.chests); keep('revealed', this.data.chests);
    this.patrols = this.data.patrols.map((p, i) => {
      const length = routeLen(p.pts, p.loop);
      return {...p, length, d: (i * 3.7) % length, dir: 1, pause: 0, meter: 0, alert: false,
        status: state.patrols[p.id] ?? 'patrol', x: p.pts[0][0], y: p.pts[0][1], facing: 0, sweep: 0};
    });
    for (const p of this.patrols) this.placePatrol(p);
    this.fx = [];
  }
  blocks(x, y, r = 0.28) {
    const hit = o => Math.abs(x - o.x) < (o.rx ?? o.r) + r && Math.abs(y - o.y) < (o.ry ?? o.r) + r;
    const d = this.data;
    return d.crates.some(c => this.crateAlive(c) && hit(c)) || d.cars.some(c => this.carAlive(c) && hit(c)) ||
      d.civilians.some(v => !this.rescued(v) && hit(v)) || d.chests.some(c => !this.chestOpened(c) && hit(c)) || d.stations.some(hit);
  }
  // Street.update chỉ dùng danh sách dân của Màn 1 cho phần lửa bùng; Màn 2–3 không có xe cháy hẹn giờ.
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
    const d = this.data;
    for (const c of d.crates) if (this.crateAlive(c)) consider('crate', c, boxDistance(c, player));
    for (const c of d.cars) if (this.carAlive(c)) consider('car', c, boxDistance(c, player));
    for (const v of d.civilians) if (!this.rescued(v)) consider('civilian', v, boxDistance(v, player));
    for (const c of d.chests) if (this.chestVisible(c, player)) consider('chest', c, boxDistance(c, player));
    for (const p of this.activePatrols()) consider('patrol', p, Math.hypot(p.x - player.x, p.y - player.y));
    cands.sort((a, b) => a.score - b.score);
    return cands[0] ?? null;
  }
  punch(player, facing) {
    const t = this.target(player, facing);
    if (!t) return {hit: null, events: []};
    const {kind, obj} = t, at = {x: obj.x, y: obj.y}, events = [];
    // Thùng, xe, lính tuần giống hệt Màn 1 (không đọc danh sách) nên giao lại cho lớp gốc.
    if (kind !== 'civilian' && kind !== 'chest') return super.punch(player, facing);
    if (kind === 'civilian') {
      const r = this.state.rescue[obj.id] ?? {hits: 0, start: this.time};
      r.hits++;
      this.state.rescue[obj.id] = r;
      this.fx.push({type: 'rubble', ...at});
      events.push({type: 'rescueHit', id: obj.id, hits: r.hits, ...at});
      if (r.hits >= 3) {
        delete this.state.rescue[obj.id];
        this.state.rescued.push(obj.id);
        events.push({type: 'rescue', civilian: obj, ...at}, {type: 'cores', n: 5, ...at});
        if (obj.chest && !this.state.revealed.includes(obj.chest) && !this.state.opened.includes(obj.chest)) {
          this.state.revealed.push(obj.chest);
          events.push({type: 'reveal', chest: this.data.chests.find(c => c.id === obj.chest)});
        }
        if (this.state.rescued.length === this.data.civilians.length) {
          events.push({type: 'allRescued'});
          if (this.data.rescueGift) this.gift(this.data.rescueGift, at, events);
        }
        this.fx.push({type: 'rescued', id: obj.id, ...at});
      }
      return {hit: kind, events};
    }
    this.state.opened.push(obj.id);
    const n = 10 + Math.floor(this.rng() * 6);
    events.push({type: 'chest', id: obj.id, ...at}, {type: 'cores', n, ...at});
    this.gift(CHEST_ITEMS[Math.floor(this.rng() * CHEST_ITEMS.length)], at, events);
    this.fx.push({type: 'chest', ...at});
    return {hit: kind, events};
  }
  gift(item, at, events) {
    if (addToBag(this.state.bag, item)) events.push({type: 'item', id: item, ...at});
    else events.push({type: 'bagFull', id: item}, {type: 'cores', n: 5, ...at});
  }
  stationAt(player) { return this.data.stations.find(s => boxDistance(s, player) <= STATION_RANGE) ?? null; }
}
export {FIRE_WINDOW, DETECT};
