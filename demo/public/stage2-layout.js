// Bố cục Màn 2 · Trạm năng lượng (kịch bản 5.2), 64×44 ô, đi từ tây sang đông:
// E · cổng trạm và Trạm tiếp tế AN → F · bãi biến áp (dãy container chắn giữa, vòng lên bắc hoặc phá xe ở khe đường nhựa)
// → G · sân máy phát. Đồ vật phố, tuyến lính tuần ở cuối file. Kiểm chỗ đặt ở tests/stage2-map.test.js.
import {MATERIALS} from './city-map.js';
import {FUSE} from './stage2-perks.js';

const {ASPHALT, SIDEWALK, DIRT, GRASS, MUD} = MATERIALS;
const inR = (v, a, b) => v >= a && v <= b;
export const PLINTH = Object.freeze({x: 49.5, y: 25});       // bệ chắn; máy phát ở x 46,5 (cách 3 ô, mục 5.3)
export const RAIL_Y = 19;                                    // đường ray phía bắc: pháo thủ và xe pháo đứng ở đây

const row = (type, xs, y, extra) => xs.map((x, i) => ({id: `${type}-${y}-${i}`, type, x, y, ...extra}));
const col = (type, x, ys, extra) => ys.map((y, i) => ({id: `${type}-x${x}-${i}`, type, x, y, ...extra}));
const pin = (type, list) => list.map(([x, y], i) => ({id: `${type}-${i}`, type, x, y}));

const props = [
  {id: 'cong-tram', type: 'gate', x: 2.4, y: 25},
  ...col('wall', 2.4, [20.1, 16.5, 12.9, 9.3, 5.7, 29.9, 33.4, 37.0]),
  ...row('fence', [5.4, 8.6, 11.8, 15, 18.2, 21.4, 24.6, 27.8, 31, 34.2, 37.4, 41.0, 44.2, 53.8, 61], 3.2),
  ...row('fence', [5.4, 8.6, 11.8, 15, 18.2, 21.4, 24.6, 27.8, 31, 34.2, 37.4, 41.0, 44.2, 47.2, 50.4, 53.6, 56.8, 60], 40.9),
  // F · bãi biến áp
  ...pin('transformer', [[13.6, 8.6], [18.8, 8.6], [24.0, 8.6], [13.6, 14.2], [19.4, 14.2], [13.6, 33.2], [19.2, 32.4], [25.0, 37.6], [53.6, 34.6], [57.8, 34.6], [35.6, 31.6]]),
  ...pin('switchgear', [[32.6, 6.6], [32.2, 36.4]]),
  {id: 'switchgear-g', type: 'switchgearSE', x: 47.4, y: 35.6},
  // dãy container chắn giữa bãi; khe trên đường nhựa bị một chiếc xe hỏng chặn (lối tắt)
  ...col('containerY', 28, [14.8, 18.4, 22.0, 28.0, 31.6, 35.2, 38.8]),
  {id: 'bon-nuoc', type: 'waterTank', x: 36.4, y: 36.2},
  ...pin('pylon', [[8.4, 11.6], [36.6, 6.2], [60.4, 31.2], [41.6, 37.4]]),
  ...col('fenceSE', 39.3, [5.1, 8.3, 11.5, 14.7, 17.9, 21.1, 29.8, 33.0, 36.2, 39.1]),
  // G · sân máy phát
  {id: 'nha-tua-bin', type: 'turbineHall', x: 49.4, y: 11.6},
  {id: 'thap-1', type: 'coolingTower', x: 58.4, y: 11.6},
  {id: 'phong-dieu-khien', type: 'controlHouse', x: 42.6, y: 17.4},
  {id: 'toa-cap', type: 'wagonSE', x: 59.6, y: 19},
  {id: 'bao-cat-1', type: 'sandbagsSE', x: 58.6, y: 28.6}, {id: 'bao-cat-2', type: 'sandbagsSE', x: 58.6, y: 22.2},
  ...pin('hedgehog', [[60.4, 25.6], [30.6, 27.6]]),
  ...pin('crates', [[45.2, 31.2], [10.6, 36.4]]),
  ...pin('yardLamp', [[44.4, 29.6], [54.6, 30.4], [53.2, 15.8], [41.2, 21.4]]),
  ...pin('lamp', [[10.4, 22.2], [17.4, 27.6], [24.4, 22.2], [33.4, 27.8], [6.4, 29.4]]),
  ...pin('alarm', [[40.6, 28.8], [57.0, 31.6], [25.6, 11.6]]),
  ...pin('fireBarrel', [[12.4, 27.8], [34.8, 14.8], [46.6, 15.6]]),
  ...pin('deadLamp', [[22.8, 27.6], [37.4, 21.6]])
];

// Đường ray cụt phía bắc sân và vệt nối vào đại lộ, vẽ lên nền một lần lúc dựng.
function paintRail(ctx, px) {
  const x0 = 47 * px, x1 = 64 * px, y = RAIL_Y * px;
  ctx.save();
  ctx.fillStyle = 'rgba(38,34,30,0.55)';
  ctx.fillRect(x0, y - 0.75 * px, x1 - x0, 1.5 * px);
  for (let x = x0 + 6; x < x1; x += 0.42 * px) {
    ctx.fillStyle = (Math.round(x) % 3) ? '#3b2c1e' : '#46362a';
    ctx.fillRect(x, y - 0.62 * px, 0.2 * px, 1.24 * px);
  }
  for (const d of [-0.36, 0.36]) {
    ctx.fillStyle = '#1d1a18'; ctx.fillRect(x0, y + d * px - 3, x1 - x0, 6);
    ctx.fillStyle = '#7c7468'; ctx.fillRect(x0, y + d * px - 2, x1 - x0, 2);
  }
  ctx.restore();
}

export const STAGE2_LAYOUT = Object.freeze({
  id: 'stage2', width: 64, height: 44, gateOpen: true,
  bounds: Object.freeze({minX: 3.2, minY: 4, maxX: 61.6, maxY: 40.4}),
  start: Object.freeze({x: 5.4, y: 25}),
  material(x, y) {
    if (y <= 2 || y >= 42 || x <= 0 || x >= 63) return GRASS;
    if (inR(y, 23, 26)) return ASPHALT;
    if (x >= 40 && inR(y, 14, 32)) return SIDEWALK;                 // sân bê tông máy phát
    if (inR(x, 11, 26) && (inR(y, 6, 16) || inR(y, 30, 36))) return SIDEWALK;   // bệ máy biến áp
    if (inR(x, 30, 37) && (inR(y, 4, 9) || inR(y, 30, 38))) return SIDEWALK;
    if (inR(x, 6, 10) && inR(y, 18, 22)) return SIDEWALK;           // chỗ xe AN đỗ
    if ((x - 6) ** 2 / 9 + (y - 36) ** 2 / 14 < 1 || (x - 34) ** 2 / 8 + (y - 24) ** 2 / 2 < 1) return GRASS;
    if (x >= 40 && y >= 33) return MUD;
    return DIRT;
  },
  marking(x, y, m) {
    if (m !== ASPHALT) return null;
    if (x === 39 || x === 38) return 'hazard';
    if (y === 24 && x % 2 === 1 && x > 4 && x < 46) return 'dashX';
    if (y === 26 && [9, 22, 43].includes(x)) return 'manhole';
    return null;
  },
  props: Object.freeze(props),
  zones: Object.freeze({
    'san-may-phat': Object.freeze({zone: {x: 42.6, y: 25}, trigger: {x0: 41.2, x1: 44.6, y0: 20.6, y1: 30}, strip: null, label: 'Sân máy phát', guards: []})
  }),
  markers: Object.freeze({gateZone: {x: 42.6, y: 25}}),
  textures: Object.freeze({cobble: ['m2-san.webp']}),
  atlases: Object.freeze(['m2-props']),
  filter: 'contrast(1.22) saturate(0.62) hue-rotate(14deg) brightness(1.16)',
  paint: paintRail
});

// ---- Việc ở bãi biến áp (5.2): 10 thùng, 2 xe, 1 rương, 2 kỹ thuật viên, 2 lính tuần, 1 trạm ----
const crate = (id, x, y, kind = 'crate') => ({id, x, y, kind, r: 0.38});
export const STAGE2_YARD = Object.freeze({
  crates: [crate('m2-thung-1', 7.4, 31.6), crate('m2-thung-2', 10.8, 29.0, 'barrel'), crate('m2-thung-3', 10.8, 17.4), crate('m2-thung-4', 16.4, 19.6),
    crate('m2-thung-5', 23.0, 19.0, 'barrel'), crate('m2-thung-6', 24.8, 30.4), crate('m2-thung-7', 16.2, 38.4), crate('m2-thung-8', 33.4, 21.6),
    crate('m2-thung-9', 37.0, 28.6, 'barrel'), crate('m2-thung-10', 31.0, 32.0)],
  cars: [{id: 'm2-xe-khe', x: 28.0, y: 25.0, vertical: true, shortcut: 'khe giữa dãy container', rx: 0.48, ry: 1.3},
    {id: 'm2-xe-2', x: 20.8, y: 28.6, vertical: false, shortcut: null, rx: 1.3, ry: 0.48}],
  chests: [{id: 'm2-ruong', x: 37.4, y: 38.8, label: 'sau bồn nước', r: 0.34}],
  civilians: [
    {id: 'm2-ktv-1', zone: 'F', x: 21.6, y: 36.2, r: 0.45, where: 'dưới giá đỡ máy biến áp đổ', chest: 'm2-ruong'},
    {id: 'm2-ktv-2', zone: 'F', x: 35.8, y: 10.0, r: 0.45, where: 'kẹt dưới cáp cao thế', chest: 'm2-ruong'}],
  patrols: [
    {id: 'm2-tuan-1', type: 'xung-kich', zone: 'F', speed: 1.4, pts: [[12.4, 21.4], [25.4, 21.4]]},
    {id: 'm2-tuan-2', type: 'sung', zone: 'F', speed: 1.4, loop: true, pts: [[31.2, 11.6], [37.0, 11.6], [37.0, 19.8], [31.2, 19.8]]}],
  stations: [{id: 'm2-tram', after: null, x: 8.6, y: 20.2, rx: 0.8, ry: 0.55}],
  rescueGift: FUSE
});
