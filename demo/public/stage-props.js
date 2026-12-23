// Đồ vật thêm cho Màn 2 và Màn 3 (atlas m2-props, m3-props vẽ bằng Flow). Cùng dạng với PROP_TYPES của Màn 1:
// wTiles theo trục x, hTiles theo trục y; `point` là bề rộng điểm ảnh ở tỉ lệ chuẩn. `states` là các hình theo trạng thái,
// đổi bằng StageMap.setState(id, trạng thái). Thiếu atlas thì món đó không vẽ nhưng vẫn chặn đường.
import {PROP_TYPES} from './city-map.js';

const RED = {color: [255, 60, 40], r: 3.2, power: 0.55, flicker: 0.15};
const VIOLET = {color: [140, 110, 255], r: 5.4, power: 0.8, flicker: 0.3, oy: 0.35};
const GREEN = {color: [120, 255, 170], r: 3.4, power: 0.75, flicker: 0, oy: 0.45};
const WARM = {color: [255, 214, 120], r: 4.2, power: 0.75, flicker: 0, oy: 0.55};

export const STAGE_PROP_TYPES = Object.freeze({
  ...PROP_TYPES,
  // Màn 2
  transformer: {sprite: 'transformer', wTiles: 2.5, hTiles: 1.7, solid: true, kind: 'depot', label: 'Máy biến áp'},
  switchgear: {sprite: 'switchgear', wTiles: 2.7, hTiles: 3.4, solid: true, kind: 'depot', label: 'Dàn thiết bị đóng cắt'},
  switchgearSE: {sprite: 'switchgear', flip: true, wTiles: 3.4, hTiles: 2.7, solid: true, kind: 'depot', label: 'Dàn thiết bị đóng cắt'},
  coolingTower: {sprite: 'coolingTower', point: 330, wTiles: 4.4, hTiles: 4.4, solid: true, kind: 'building', label: 'Tháp làm mát'},
  pylon: {sprite: 'pylon', point: 250, wTiles: 1.7, hTiles: 1.7, solid: true, kind: 'tower', label: 'Cột điện cao thế'},
  wagon: {sprite: 'wagon', wTiles: 1.7, hTiles: 4.2, solid: true, kind: 'vehicle', label: 'Toa chở cáp'},
  wagonSE: {sprite: 'wagon', flip: true, wTiles: 4.2, hTiles: 1.7, solid: true, kind: 'vehicle', label: 'Toa chở cáp'},
  waterTank: {sprite: 'waterTank', wTiles: 1.7, hTiles: 2.9, solid: true, kind: 'depot', label: 'Bồn nước'},
  turbineHall: {sprite: 'turbineHall', wTiles: 9.4, hTiles: 4.2, solid: true, kind: 'building', label: 'Nhà tua-bin'},
  controlHouse: {sprite: 'controlHouse', wTiles: 3.2, hTiles: 3.2, solid: true, kind: 'building', light: {...RED, oy: 0.4}, label: 'Phòng điều khiển trạm'},
  containerY: {sprite: 'container', flip: true, wTiles: 1.4, hTiles: 3.6, solid: true, kind: 'depot', label: 'Container'},
  // Đèn sân trạm: tắt lúc mất điện, bật khi máy phát khởi động 50% (5.2).
  yardLamp: {sprite: 'spotlight', point: 110, wTiles: 0.8, hTiles: 0.8, solid: true, kind: 'lamp', label: 'Đèn sân trạm',
    states: {off: 'spotlight', on: 'spotlight'}, stateLight: {off: null, on: {color: [255, 206, 110], r: 6.2, power: 0.95, flicker: 0, oy: 0.2}}},
  // Màn 3
  barieSE: {...PROP_TYPES.barie, flip: false, wTiles: 8.6, hTiles: 1.4, label: 'Barie quảng trường'},
  townHall: {sprite: 'townHall', wTiles: 15, hTiles: 5.6, solid: true, kind: 'building', light: {...RED, r: 9, power: 0.8, oy: 0.6}, label: 'Tòa thị chính',
    states: {on: 'townHall', off: 'townHallOff'}, stateLight: {on: {...RED, r: 9, power: 0.8, oy: 0.6}, off: null}},
  jammer: {sprite: 'jammerOn', point: 210, wTiles: 2.6, hTiles: 2.6, solid: true, kind: 'tower', light: VIOLET, label: 'Thiết bị gây nhiễu',
    states: {on: 'jammerOn', overload: 'jammerOverload', down: 'jammerDown'},
    stateLight: {on: VIOLET, overload: {...VIOLET, color: [255, 180, 90], flicker: 1}, down: null}},
  panel: {sprite: 'panelOff', point: 150, wTiles: 1.7, hTiles: 1.2, solid: true, kind: 'depot', label: 'Bảng điều khiển độc lập',
    states: {on: 'panelOn', off: 'panelOff'}, stateLight: {on: GREEN, off: null}},
  hatch: {sprite: 'hatchOff', point: 250, wTiles: 2.6, hTiles: 2.6, solid: true, kind: 'depot', label: 'Cửa hầm sơ tán',
    states: {on: 'hatchOn', off: 'hatchOff'}, stateLight: {on: WARM, off: null}},
  fountain: {sprite: 'fountain', point: 300, wTiles: 3.6, hTiles: 3.6, solid: true, kind: 'depot', label: 'Bồn phun nước cạn'},
  tram: {sprite: 'tram', wTiles: 7.0, hTiles: 2.0, solid: true, kind: 'vehicle', label: 'Xe điện trật bánh'},
  billboard: {sprite: 'billboard', wTiles: 3.4, hTiles: 1.2, solid: true, kind: 'debris', label: 'Biển quảng cáo rơi'},
  speaker: {sprite: 'speaker', point: 74, wTiles: 0.42, hTiles: 0.42, solid: true, kind: 'lamp', label: 'Cột loa phát thanh'},
  wireWall: {sprite: 'wireWall', wTiles: 3.6, hTiles: 0.8, solid: true, kind: 'barrier', label: 'Khối bê tông thép gai'},
  statue: {sprite: 'statue', point: 120, wTiles: 1.2, hTiles: 1.2, solid: true, kind: 'debris', label: 'Tượng vỡ'},
  shops: {sprite: 'shops', wTiles: 6.4, hTiles: 3.2, solid: true, kind: 'building', label: 'Dãy cửa hàng'},
  shopsSE: {sprite: 'shops', flip: true, wTiles: 3.2, hTiles: 6.4, solid: true, kind: 'building', label: 'Dãy cửa hàng'},
  store: {sprite: 'store', wTiles: 4.6, hTiles: 4.6, solid: true, kind: 'building', label: 'Cửa hàng bách hóa'}
});
