// Bố cục Màn 3 · Quảng trường trung tâm (kịch bản 6.2), 56×40 ô, đi từ nam lên bắc:
// H · đại lộ phố thương mại → I · hàng rào (barie, ụ súng, xe tăng hỏng) → J · quảng trường (thiết bị gây nhiễu ở giữa,
// tòa thị chính phía bắc, bảng điều khiển độc lập ở tây bắc, cửa hầm sơ tán ở đông). Kiểm chỗ đặt ở tests/stage3-map.test.js.
import {MATERIALS} from './city-map.js';

const {ASPHALT, SIDEWALK, DIRT, GRASS} = MATERIALS;
const inR = (v, a, b) => v >= a && v <= b;
export const RING = Object.freeze({x: 28, y: 13.6, r: 5.6});      // vòng đá lát giữa quảng trường
export const BOSS_START = Object.freeze({x: 28, y: 12.0});
export const RON_START = Object.freeze({x: 28, y: 15.4});
export const JAMMER = Object.freeze({x: 28, y: 8.6});
export const PANEL_AT = Object.freeze({x: 15.4, y: 8.8});
export const HATCH_AT = Object.freeze({x: 41.4, y: 11.4});
export const WAITERS = Object.freeze([{x: 18.4, y: 16.0}, {x: 17.4, y: 17.2}]);   // đội kỹ sư hoặc hai người hướng dẫn

const row = (type, xs, y, extra) => xs.map((x, i) => ({id: `${type}-${y}-${i}`, type, x, y, ...extra}));
const pin = (type, list, extra) => list.map(([x, y], i) => ({id: `${type}-${i}`, type, x, y, ...extra}));

const props = [
  {id: 'thi-chinh', type: 'townHall', x: 28, y: 3.2, state: 'on'},
  {id: 'gay-nhieu', type: 'jammer', ...JAMMER, state: 'on'},
  {id: 'bang', type: 'panel', ...PANEL_AT, state: 'off'},
  {id: 'ham', type: 'hatch', ...HATCH_AT, state: 'off'},
  {id: 'phun-nuoc', type: 'fountain', x: 39.6, y: 16.8},
  {id: 'tuong', type: 'statue', x: 16.4, y: 13.2},
  // nhà quanh quảng trường
  {id: 'nha-t1', type: 'store', x: 9.2, y: 7.0}, {id: 'nha-t2', type: 'grandHouseSE', x: 8.6, y: 12.6}, {id: 'nha-t3', type: 'houseSE', x: 8.2, y: 17.2},
  {id: 'nha-d1', type: 'grandHouse', x: 47.6, y: 6.4}, {id: 'nha-d2', type: 'store', x: 48.4, y: 12.2}, {id: 'nha-d3', type: 'houseSE', x: 48.6, y: 17.4},
  // I · hàng rào
  {id: 'barie-qt', type: 'barieSE', x: 28, y: 20.6, encounter: 'hang-rao'},
  ...row('wireWall', [21.7, 18.1, 14.5, 10.9, 7.3, 34.3, 37.9, 41.5, 45.1, 48.7], 20.6),
  ...pin('gunPit', [[22.6, 18.6], [33.4, 18.6]]),
  {id: 'xe-tang', type: 'tank', x: 37.8, y: 23.8},
  // H · đại lộ
  {id: 'xe-dien', type: 'tram', x: 26.6, y: 30.4},
  {id: 'quang-cao', type: 'billboard', x: 34.6, y: 26.6},
  {id: 'xe-chay', type: 'armoredVanSE', x: 29.6, y: 33.8}, {id: 'lua-xe', type: 'fireBarrel', x: 31.4, y: 34.4},
  {id: 'pho-t1', type: 'shopsSE', x: 15.6, y: 26.2}, {id: 'pho-t2', type: 'shopsSE', x: 15.6, y: 34.2},
  {id: 'pho-d1', type: 'store', x: 41.0, y: 29.4}, {id: 'pho-d2', type: 'grandHouse', x: 40.6, y: 35.4},
  ...pin('speaker', [[22.0, 26.8], [33.4, 31.6], [13.2, 17.6], [43.6, 8.2]]),
  ...pin('lamp', [[22.6, 36.0], [33.6, 22.6], [22.2, 23.4], [36.0, 32.2]]),
  ...pin('brazier', [[20.6, 10.8], [35.6, 10.6], [24.0, 26.6]]),
  ...pin('deadLamp', [[19.6, 13.6], [36.6, 13.6], [21.2, 8.4], [35.4, 17.4]]),
  ...pin('hedgehog', [[24.4, 22.8], [31.6, 22.6]]),
  ...pin('concrete', [[20.2, 24.8], [30.8, 37.4]])
];

// Ray xe điện dọc đại lộ và vòng đá lát hoa văn tròn giữa quảng trường.
function paintSquare(ctx, px, imgs) {
  ctx.save();
  for (const c of [26.2, 29.8]) for (const d of [-0.42, 0.42]) {
    const x = (c + d) * px;
    ctx.fillStyle = '#17140f'; ctx.fillRect(x - 4, 22 * px, 8, 18 * px);
    ctx.fillStyle = '#6d665b'; ctx.fillRect(x - 2, 22 * px, 3, 18 * px);
  }
  const {x, y, r} = RING, R = r * px;
  if (imgs.ring) ctx.drawImage(imgs.ring, x * px - R, y * px - R, 2 * R, 2 * R);
  else {
    ctx.translate(x * px, y * px);
    for (let i = 5; i > 0; i--) {
      ctx.fillStyle = i % 2 ? 'rgba(30,34,44,0.34)' : 'rgba(150,152,160,0.16)';
      ctx.beginPath(); ctx.arc(0, 0, R * i / 5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export const STAGE3_LAYOUT = Object.freeze({
  id: 'stage3', width: 56, height: 40, gateOpen: false,
  bounds: Object.freeze({minX: 6, minY: 4, maxX: 50, maxY: 38}),
  start: Object.freeze({x: 27.6, y: 36.4}),
  material(x, y) {
    if (y <= 0 || y >= 39 || x <= 4 || x >= 51) return GRASS;
    if (y <= 21) return SIDEWALK;
    if (inR(x, 24, 31)) return ASPHALT;
    if (inR(x, 18, 23) || inR(x, 32, 37)) return SIDEWALK;
    return DIRT;
  },
  marking(x, y, m) {
    if (m !== ASPHALT) return null;
    if (y === 22) return 'hazard';
    if (x === 28 && y % 2 === 0 && y > 23) return 'dashY';
    if (y === 36) return 'crosswalkY';
    return null;
  },
  props: Object.freeze(props),
  zones: Object.freeze({
    'hang-rao': Object.freeze({zone: {x: 28, y: 23.8}, trigger: {x0: 22.4, x1: 33.4, y0: 21.6, y1: 24.6},
      strip: Object.freeze({axis: 'y', y0: 19.8, y1: 21.4, x0: 25, x1: 31}), label: 'Hàng rào quảng trường', guards: [[26.4, 18.6], [29.6, 18.6]]}),
    'quang-truong': Object.freeze({zone: {x: 28, y: 16.4}, trigger: {x0: 20.6, x1: 35.4, y0: 6, y1: 17.0}, strip: null, label: 'Thiết bị gây nhiễu', guards: []})
  }),
  markers: Object.freeze({gateZone: {x: 28, y: 16.4}}),
  textures: Object.freeze({}),
  atlases: Object.freeze(['m3-props', 'm3-props2']),   // m3-props2 (phiếu 12, Flow) đè tên trùng của bản ghép tạm
  filter: 'contrast(1.2) saturate(0.5) hue-rotate(20deg) brightness(1.1)',
  paint: paintSquare
});

const crate = (id, x, y, kind = 'crate') => ({id, x, y, kind, r: 0.38});
export const STAGE3_YARD = Object.freeze({
  crates: [crate('m3-thung-1', 20.0, 36.4), crate('m3-thung-2', 35.4, 34.0, 'barrel'), crate('m3-thung-3', 22.6, 33.8), crate('m3-thung-4', 35.6, 30.4),
    crate('m3-thung-5', 19.4, 28.0, 'barrel'), crate('m3-thung-6', 30.8, 27.4), crate('m3-thung-7', 34.8, 24.4), crate('m3-thung-8', 19.0, 23.0, 'barrel')],
  cars: [{id: 'm3-xe-1', x: 20.6, y: 31.4, vertical: true, shortcut: null, rx: 0.48, ry: 1.3},
    {id: 'm3-xe-2', x: 27.4, y: 27.2, vertical: false, shortcut: null, rx: 1.3, ry: 0.48}],
  chests: [{id: 'm3-ruong', x: 15.8, y: 30.2, label: 'ngõ giữa hai cửa hàng', r: 0.34}],
  civilians: [
    {id: 'm3-dan-1', zone: 'H', x: 34.6, y: 28.2, r: 0.45, where: 'dưới biển quảng cáo rơi', chest: 'm3-ruong'},
    {id: 'm3-dan-2', zone: 'H', x: 24.4, y: 32.2, r: 0.45, where: 'kẹt dưới toa xe điện', chest: 'm3-ruong'}],
  patrols: [
    {id: 'm3-tuan-1', type: 'xung-kich', zone: 'H', speed: 1.4, pts: [[19.0, 29.0], [32.8, 28.8]]},
    {id: 'm3-tuan-2', type: 'sung', zone: 'H', speed: 1.3, pts: [[20.4, 25.6], [32.6, 25.4]]}],
  stations: [{id: 'm3-tram-1', after: null, x: 33.0, y: 36.0, rx: 0.8, ry: 0.55}, {id: 'm3-tram-2', after: 'hang-rao', x: 20.4, y: 18.4, rx: 0.8, ry: 0.55}]
});
