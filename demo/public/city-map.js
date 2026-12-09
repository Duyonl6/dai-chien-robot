// Bản đồ màn 1 (Manchester United — Cổng thành, 2046), phong cách nhập vai 2.5D vẽ tay.
// 1. Nền liền một tấm (ground-painter.js): texture đất / đá lát / nhựa đường / cỏ khô vẽ tay, mép răng cưa, vết cháy, nứt, gạch vụn
// 2. Đồ vật rời từ atlas m1-props.webp (+ json đo chân hình thoi), mỗi món có trạng thái (cổng đóng/mở, cầu kéo/hạ, hầm đóng/mở)
// 3. Sắp chiều sâu topo, va chạm theo ô, đường BFS tới cổng, điểm sinh địch và mốc cốt truyện v1.6
// 4. Map mở: đại lộ, quảng trường trước cổng, khu đất trống; nhà gạch dồn ra mép khối phố

import {WORLD_PX, buildGroundCanvas, planScatter, hash2} from './ground-painter.js';

export const MAP_WIDTH = 76;
export const MAP_HEIGHT = 48;
export const TILE_WIDTH = 96;
export const TILE_HEIGHT = 48;
const REFERENCE_UNIT = 132;
const WALK_SPEED = 7.4;
const WALK_RADIUS = 0.28;

export const MATERIALS = Object.freeze({
  ASPHALT: 0,
  SIDEWALK: 1,
  DIRT: 2,
  GRASS: 3
});

export const STAGE1_MARKERS = Object.freeze({
  playerStart: {x: 10.2, y: 23.0, label: 'Điểm xuất phát Ronaldo'},
  gateZone: {x: 58.6, y: 22.8, label: 'Cổng thành phố MU'},
  cargoBridge: {x: 63.9, y: 13.7, label: 'Cầu hàng · Đội kỹ sư'},
  evacTunnel: {x: 63.9, y: 31.2, label: 'Đường hầm sơ tán'},
  occlusionTree: {x: 12.8, y: 26.8, label: 'Cây khô thử che khuất'},
  occlusionWall: {x: 23.6, y: 28.2, label: 'Góc tường thử che khuất'},
  enemySpawns: [
    {id: 'enemy-1', x: 61.9, y: 21.6, label: 'Địch 1 · Xung kích'},
    {id: 'enemy-2', x: 61.9, y: 24.2, label: 'Địch 2 · Xung kích'},
    {id: 'enemy-3', x: 60.9, y: 19.4, label: 'Địch 3 · Sau lựa chọn'},
    {id: 'enemy-4', x: 60.9, y: 26.2, label: 'Địch 4 · Đợt cuối'}
  ]
});

// sprite: tên trong m1-props.json; flip: lật ngang (đổi trục dài x <-> y).
// Công trình: chân hình thoi khớp đúng ô (wTiles theo trục x, hTiles theo trục y).
// Vật nhỏ (point): rộng cố định theo điểm ảnh ở tỉ lệ chuẩn, đặt theo tâm chân.
// light: nguồn sáng {color, r (ô), power, flicker, ox, oy (tỉ lệ trong ảnh)}; fire: có lửa động.
const FIRE = {color: [255, 150, 64], r: 5.2, power: 1, flicker: 1};
const LAMP = {color: [255, 186, 100], r: 3.8, power: 0.8, flicker: 0.25};
export const PROP_TYPES = Object.freeze({
  house: {sprite: 'house', wTiles: 5.4, hTiles: 2.0, solid: true, kind: 'building', label: 'Dãy nhà gạch đỏ'},
  houseSE: {sprite: 'house', flip: true, wTiles: 2.0, hTiles: 5.4, solid: true, kind: 'building', label: 'Dãy nhà gạch đỏ'},
  grandHouse: {sprite: 'grand', wTiles: 3.6, hTiles: 3.0, solid: true, kind: 'building', label: 'Tòa góc 3 tầng'},
  grandHouseSE: {sprite: 'grand', flip: true, wTiles: 3.0, hTiles: 3.6, solid: true, kind: 'building', label: 'Tòa góc 3 tầng'},
  workshop: {sprite: 'workshop', wTiles: 5.4, hTiles: 2.0, solid: true, kind: 'building', label: 'Xưởng gạch cũ'},
  workshopSE: {sprite: 'workshop', flip: true, wTiles: 2.0, hTiles: 5.4, solid: true, kind: 'building', label: 'Xưởng gạch cũ'},
  gate: {sprite: 'gate', openSprite: 'gateOpen', flip: true, wTiles: 1.5, hTiles: 6.2, solid: true, kind: 'gate', label: 'Cổng thành MU'},
  wall: {sprite: 'wall', flip: true, wTiles: 0.45, hTiles: 3.55, solid: true, kind: 'wall', label: 'Tường thành gạch'},
  wallSE: {sprite: 'wall', wTiles: 3.55, hTiles: 0.45, solid: true, kind: 'wall', label: 'Tường thành gạch'},
  cargoDock: {sprite: 'dock', openSprite: 'dockDown', flip: true, wTiles: 1.4, hTiles: 4.6, solid: true, kind: 'story', animated: true, label: 'Cầu hàng · Đội kỹ sư'},
  tunnelHatch: {sprite: 'tunnel', openSprite: 'tunnelOpen', wTiles: 2.5, hTiles: 3.0, solid: true, kind: 'story', animated: true, label: 'Cửa hầm sơ tán'},
  armoredVan: {sprite: 'van', wTiles: 1.6, hTiles: 2.4, solid: true, kind: 'vehicle', label: 'Xe thiết giáp MU2026'},
  armoredVanSE: {sprite: 'van', flip: true, wTiles: 2.4, hTiles: 1.6, solid: true, kind: 'vehicle', label: 'Xe thiết giáp MU2026'},
  carWreck: {sprite: 'car', wTiles: 2.6, hTiles: 0.95, solid: true, kind: 'vehicle', light: {...FIRE, r: 3.6, ox: 0.6, oy: 0.45}, fire: {ox: 0.6, oy: 0.5, size: 0.3}, label: 'Xe con cháy'},
  carWreckSE: {sprite: 'car', flip: true, wTiles: 0.95, hTiles: 2.6, solid: true, kind: 'vehicle', light: {...FIRE, r: 3.6, ox: 0.6, oy: 0.45}, fire: {ox: 0.6, oy: 0.5, size: 0.3}, label: 'Xe con cháy'},
  busWreck: {sprite: 'bus', wTiles: 2.2, hTiles: 4.6, solid: true, kind: 'vehicle', light: {...FIRE, r: 4.4, ox: 0.5, oy: 0.4, power: 0.8}, fire: {ox: 0.45, oy: 0.42, size: 0.2}, label: 'Xe buýt hai tầng lật cháy'},
  sandbags: {sprite: 'sandbagLong', flip: true, span: 0.98, wTiles: 3.0, hTiles: 0.66, solid: true, kind: 'barrier', label: 'Rào bao cát MU2026'},
  sandbagsSE: {sprite: 'sandbagLong', span: 0.98, wTiles: 0.66, hTiles: 3.0, solid: true, kind: 'barrier', label: 'Rào bao cát MU2026'},
  barrier: {sprite: 'sandbagShort', wTiles: 0.45, hTiles: 1.7, solid: true, kind: 'barrier', label: 'Rào bao cát MU2026'},
  barrierSE: {sprite: 'sandbagShort', flip: true, wTiles: 1.7, hTiles: 0.45, solid: true, kind: 'barrier', label: 'Rào bao cát MU2026'},
  concrete: {sprite: 'concrete', flip: true, wTiles: 1.45, hTiles: 0.45, solid: true, kind: 'barrier', label: 'Khối bê tông chặn đường'},
  hedgehog: {sprite: 'hedgehog', point: 120, wTiles: 0.8, hTiles: 0.8, solid: true, kind: 'barrier', label: 'Chông sắt chống xe'},
  fireBarrel: {sprite: 'fireBarrel', point: 58, wTiles: 0.5, hTiles: 0.5, solid: true, kind: 'fire', light: {...FIRE, oy: 0.3}, fire: {ox: 0.5, oy: 0.3, size: 0.62}, label: 'Thùng phuy lửa'},
  barrelGroup: {sprite: 'barrels', point: 110, wTiles: 0.9, hTiles: 0.9, solid: true, kind: 'fire', light: {...FIRE, oy: 0.3}, fire: {ox: 0.6, oy: 0.36, size: 0.4}, label: 'Thùng phuy'},
  tyres: {sprite: 'tyres', point: 74, wTiles: 0.6, hTiles: 0.6, solid: true, kind: 'debris', label: 'Chồng lốp xe'},
  crates: {sprite: 'crates', point: 110, wTiles: 0.9, hTiles: 0.9, solid: true, kind: 'debris', label: 'Hòm gỗ'},
  lamp: {sprite: 'oilLamp', point: 70, wTiles: 0.36, hTiles: 0.36, solid: true, animated: true, kind: 'lamp', light: {...LAMP, oy: 0.18}, label: 'Cột đèn dầu'},
  deadLamp: {sprite: 'deadLamp', point: 70, wTiles: 0.36, hTiles: 0.36, solid: true, kind: 'lamp', label: 'Cột đèn điện đã tắt'},
  brazier: {sprite: 'brazier', point: 70, wTiles: 0.5, hTiles: 0.5, solid: true, kind: 'fire', light: {...FIRE, oy: 0.25}, fire: {ox: 0.5, oy: 0.34, size: 0.62}, label: 'Chậu lửa'},
  alarm: {sprite: 'alarm', point: 76, wTiles: 0.48, hTiles: 0.48, solid: true, animated: true, kind: 'alarm', label: 'Trụ còi báo động MU2026'},
  tree: {sprite: 'treeBare', point: 140, wTiles: 0.56, hTiles: 0.56, solid: true, kind: 'tree', label: 'Cây khô trụi lá'},
  treeBurnt: {sprite: 'treeBurnt', point: 118, wTiles: 0.56, hTiles: 0.56, solid: true, kind: 'tree', label: 'Cây cháy đen'},
  treeAutumn: {sprite: 'treeAutumn', point: 146, wTiles: 0.56, hTiles: 0.56, solid: true, kind: 'tree', label: 'Cây lá úa'}
});

export function propBox(item) {
  const def = PROP_TYPES[item.type];
  return {minX: item.x - def.wTiles / 2, maxX: item.x + def.wTiles / 2, minY: item.y - def.hTiles / 2, maxY: item.y + def.hTiles / 2};
}

export function project(x, y) {
  return {x: (x - y) * TILE_WIDTH / 2, y: (x + y) * TILE_HEIGHT / 2};
}

export function unproject(x, y) {
  return {x: x / TILE_WIDTH + y / TILE_HEIGHT, y: y / TILE_HEIGHT - x / TILE_WIDTH};
}



function hashTile(x, y) {
  return Math.abs((x * 37 + y * 53 + x * y * 13 + 7) % 6);
}

// Map mở: đại lộ chính chạy tới cổng, hai phố ngang, hai phố dọc phía tây, còn lại là quảng trường
// đá lát trước cổng và các bãi đất trống, bãi cỏ khô; nhà gạch dồn ra mép khối phố.
function baseMaterialAt(x, y) {
  const mainBoulevard = y >= 20 && y <= 25 && x >= 1 && x <= 65;
  const westCross = x >= 16 && x <= 19 && y >= 4 && y <= 43;
  const parkCross = x >= 34 && x <= 37 && y >= 4 && y <= 43;
  const gateCross = x >= 60 && x <= 62 && y >= 11 && y <= 34;
  const northStreet = y >= 8 && y <= 10 && x >= 3 && x <= 44;
  const southStreet = y >= 35 && y <= 37 && x >= 3 && x <= 44;
  if (mainBoulevard || westCross || parkCross || gateCross || northStreet || southStreet) return MATERIALS.ASPHALT;

  // Vỉa hè đá lát dọc đại lộ và phố; quảng trường đá lát trước cổng.
  const boulevardWalk = (y === 18 || y === 19 || y === 26 || y === 27) && x >= 2 && x <= 45;
  const crossWalk =
    ([14, 15, 20, 21, 32, 33, 38, 39].includes(x) && y >= 4 && y <= 43) ||
    ((y === 7 || y === 11 || y === 34 || y === 38) && x >= 3 && x <= 44);
  const gatePlaza = x >= 46 && x <= 65 && y >= 12 && y <= 33 &&
    !((x - 52) ** 2 / 30 + (y - 15) ** 2 / 6 < 1) && !((x - 51) ** 2 / 26 + (y - 30) ** 2 / 7 < 1);
  if (boulevardWalk || crossWalk || gatePlaza) {
    if (x === 12 && y === 26) return MATERIALS.GRASS;
    return MATERIALS.SIDEWALK;
  }

  // Bãi cỏ khô: công viên cũ, khoảnh vườn, ngoại ô.
  const southPark = x >= 22 && x <= 31 && y >= 29 && y <= 33;
  const northPark = x >= 40 && x <= 45 && y >= 12 && y <= 17;
  const westGarden = x >= 4 && x <= 9 && y >= 31 && y <= 33;
  const plazaLawn = (x - 52) ** 2 / 30 + (y - 15) ** 2 / 6 < 1 || (x - 51) ** 2 / 26 + (y - 30) ** 2 / 7 < 1;
  const outskirts = x <= 2 || x >= 68 || y <= 2 || y >= 44;
  if (southPark || northPark || westGarden || plazaLawn || outskirts) return MATERIALS.GRASS;

  // Còn lại: bãi đất nện trống (đất mở, đi lại tự do).
  return MATERIALS.DIRT;
}

function roadMarkingAt(x, y, material) {
  if (material !== MATERIALS.ASPHALT) return null;
  if ((x === 64 || x === 65) && y >= 20 && y <= 25) return 'hazard';
  const inCrossX = (x >= 16 && x <= 19) || (x >= 34 && x <= 37) || (x >= 60 && x <= 62);
  const inBoulevard = y >= 20 && y <= 25;
  if ([15, 20, 33, 38, 59].includes(x) && inBoulevard) return 'crosswalkX';
  if ((y === 19 || y === 26) && inCrossX) return 'crosswalkY';
  if (!(inCrossX && inBoulevard)) {
    if (y === 22 && x >= 3 && x <= 58 && x % 2 === 1 && ![15, 20, 33, 38].includes(x)) return 'dashX';
    if ([17, 35].includes(x) && y >= 5 && y <= 42 && y % 2 === 0 && (y < 19 || y > 26)) return 'dashY';
    if (y === 25 && [8, 25, 43, 57].includes(x)) return 'manhole';
  }
  return null;
}

function lot(id, type, x0, y0, extra = {}) {
  const def = PROP_TYPES[type];
  return {id, type, x: x0 + def.wTiles / 2, y: y0 + def.hTiles / 2, ...extra};
}

function pin(id, type, cx, cy, extra = {}) {
  return {id, type, x: cx, y: cy, ...extra};
}

const STAGE1_PROPS = [
  // === Rìa bắc (sau phố Bắc, y 2..6): dãy nhà nhìn ra phố ===
  lot('sky-n1', 'house', 3.4, 4.4),
  lot('sky-n2', 'grandHouse', 9.4, 3.2),
  lot('sky-n3', 'house', 22.2, 4.4),
  lot('sky-n4', 'grandHouse', 27.8, 3.2),
  lot('sky-n5', 'workshop', 39.6, 4.4),
  // === Rìa nam (sau phố Nam, y 39..43) ===
  lot('sky-s1', 'house', 3.4, 39.4),
  lot('sky-s2', 'grandHouse', 9.4, 39.4),
  lot('sky-s3', 'workshop', 22.2, 39.4),
  lot('sky-s4', 'house', 27.8, 41.6),
  lot('sky-s5', 'house', 39.6, 39.4),

  // === Khối tây bắc (x 4..13, y 12..17): một dãy nhà, còn lại là bãi đất ===
  lot('b-wn-house', 'house', 4.4, 12.2),
  pin('tree-wn-1', 'tree', 11.6, 13.2),
  lot('crates-wn', 'crates', 9.2, 15.2),
  // === Khối tây nam (x 4..13, y 28..33): tòa góc + cây thử che khuất ===
  lot('b-ws-grand', 'grandHouse', 9.6, 29.2),
  pin('demo-tree-1', 'tree', 12.8, 26.8),
  pin('tree-ws-yard', 'treeBurnt', 6.2, 30.0),
  // === Khối giữa bắc (x 22..31, y 12..17): xưởng cũ, bãi đất trống phía trước ===
  lot('b-mn-work', 'workshop', 24.4, 12.2),
  pin('tree-mn-1', 'treeAutumn', 22.8, 16.4),
  pin('tree-mn-2', 'tree', 30.4, 16.2),
  // === Khối giữa nam: góc tường thử che khuất + vườn cỏ khô ===
  lot('demo-wall-se', 'wallSE', 22.0, 28.0),
  lot('demo-wall-sw', 'wall', 22.0, 28.45),
  pin('demo-tree-2', 'treeAutumn', 24.4, 30.4),
  pin('tree-park-2', 'tree', 27.4, 31.4),
  lot('b-ms-grand', 'grandHouse', 27.9, 29.0),
  // === Bãi cỏ bắc trạm kiểm soát (x 40..45) ===
  pin('tree-cn-1', 'treeBurnt', 41.4, 13.6),
  pin('tree-cn-2', 'tree', 44.2, 16.4),
  lot('b-cs-grand', 'grandHouseSE', 40.4, 29.0),

  // === Ngoại ô ===
  pin('tree-out-w1', 'tree', 1.6, 17.6),
  pin('tree-out-w2', 'treeBurnt', 1.6, 28.4),
  pin('tree-out-e1', 'tree', 69.5, 7.5),
  pin('tree-out-e2', 'treeAutumn', 70.5, 42.5),

  // === Đèn dầu dọc đại lộ (mất điện: đèn điện tắt, chỉ còn đèn dầu) ===
  pin('lamp-1', 'lamp', 8.2, 19.1),
  pin('lamp-2', 'lamp', 14.6, 19.1),
  pin('lamp-3', 'deadLamp', 21.4, 19.1),
  pin('lamp-4', 'lamp', 28.0, 19.1),
  pin('lamp-5', 'lamp', 39.4, 19.1),
  pin('lamp-6', 'lamp', 47.0, 18.6),
  pin('lamp-7', 'lamp', 55.2, 18.6),
  pin('lamp-8', 'deadLamp', 8.2, 26.8),
  pin('lamp-9', 'lamp', 21.0, 26.8),
  pin('lamp-10', 'lamp', 32.6, 26.8),
  pin('lamp-11', 'lamp', 39.2, 26.8),
  pin('lamp-12', 'lamp', 55.2, 27.2),
  pin('lamp-13', 'lamp', 49.0, 13.0),
  pin('lamp-14', 'lamp', 49.0, 32.6),

  // === Đống đổ nát dọc đường: xe cháy, thùng lửa, chậu lửa ===
  lot('wreck-1', 'carWreck', 5.0, 16.0),
  lot('wreck-2', 'carWreckSE', 30.6, 22.3),
  lot('wreck-3', 'carWreck', 42.0, 23.8),
  lot('bus-1', 'busWreck', 46.6, 26.8),
  pin('fire-1', 'fireBarrel', 13.6, 17.4),
  pin('fire-2', 'fireBarrel', 24.0, 26.2),
  pin('fire-3', 'barrelGroup', 31.0, 17.4),
  pin('fire-4', 'brazier', 47.6, 19.2),
  pin('fire-5', 'fireBarrel', 52.6, 27.0),
  pin('fire-6', 'brazier', 58.0, 18.2),
  pin('fire-7', 'fireBarrel', 58.2, 27.8),
  pin('fire-8', 'barrelGroup', 6.4, 34.2),
  pin('fire-9', 'brazier', 56.2, 19.6),
  pin('fire-10', 'brazier', 56.2, 26.2),
  pin('tyres-1', 'tyres', 27.0, 17.0),
  pin('tyres-2', 'tyres', 45.2, 29.6),
  lot('crates-1', 'crates', 52.4, 17.6),

  // === Trạm kiểm soát MU2026 giữa đại lộ ===
  lot('van-check', 'armoredVanSE', 43.6, 18.6),
  lot('bar-mid-n', 'barrierSE', 29.6, 19.0),
  lot('bar-mid-s', 'sandbags', 41.0, 26.9),
  lot('concrete-1', 'concrete', 36.8, 17.6),
  pin('alarm-check', 'alarm', 49.8, 26.6, {phase: 0.5}),
  pin('alarm-mid', 'alarm', 38.4, 18.7, {phase: 1.9}),
  pin('hog-1', 'hedgehog', 53.6, 20.2),
  pin('hog-2', 'hedgehog', 53.6, 25.8),

  // === Cổng thành, cầu hàng (đội kỹ sư) và đường hầm (đoàn dân) ===
  lot('story-bridge', 'cargoDock', 63.0, 11.4),
  lot('story-tunnel', 'tunnelHatch', 62.6, 29.8),
  lot('van-gate', 'armoredVan', 58.6, 13.6),
  lot('bar-gate-n', 'barrier', 63.8, 17.4),
  lot('bar-gate-s', 'barrier', 63.8, 26.8),
  pin('alarm-gate-n', 'alarm', 64.9, 19.0, {phase: 0.0}),
  pin('alarm-gate-s', 'alarm', 64.9, 26.9, {phase: 1.5}),
  lot('gate-wall-n2', 'wall', 66.25, 12.8),
  lot('gate-wall-n1', 'wall', 66.25, 16.35),
  lot('city-gate', 'gate', 66.0, 19.9),
  lot('gate-wall-s1', 'wall', 66.25, 26.1),
  lot('gate-wall-s2', 'wall', 66.25, 29.65)
];

export function buildStage1Layout() {
  const materials = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => baseMaterialAt(x, y)));
  const matAt = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return MATERIALS.GRASS;
    return materials[y][x];
  };

  const ground = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => {
      const material = materials[y][x];
      let curbMask = 0, curbCorner = 0, grassMask = 0;
      if (material === MATERIALS.SIDEWALK) {
        if (matAt(x, y - 1) === MATERIALS.ASPHALT) curbMask |= 1;
        if (matAt(x + 1, y) === MATERIALS.ASPHALT) curbMask |= 2;
        if (matAt(x, y + 1) === MATERIALS.ASPHALT) curbMask |= 4;
        if (matAt(x - 1, y) === MATERIALS.ASPHALT) curbMask |= 8;
        if (!(curbMask & 1) && !(curbMask & 2) && matAt(x + 1, y - 1) === MATERIALS.ASPHALT) curbCorner |= 1;
        if (!(curbMask & 2) && !(curbMask & 4) && matAt(x + 1, y + 1) === MATERIALS.ASPHALT) curbCorner |= 2;
        if (!(curbMask & 4) && !(curbMask & 8) && matAt(x - 1, y + 1) === MATERIALS.ASPHALT) curbCorner |= 4;
        if (!(curbMask & 8) && !(curbMask & 1) && matAt(x - 1, y - 1) === MATERIALS.ASPHALT) curbCorner |= 8;
      }
      if (material === MATERIALS.SIDEWALK || material === MATERIALS.DIRT) {
        if (matAt(x, y - 1) === MATERIALS.GRASS) grassMask |= 1;
        if (matAt(x + 1, y) === MATERIALS.GRASS) grassMask |= 2;
        if (matAt(x, y + 1) === MATERIALS.GRASS) grassMask |= 4;
        if (matAt(x - 1, y) === MATERIALS.GRASS) grassMask |= 8;
      }
      return {x, y, material, variant: hashTile(x, y), curbMask, curbCorner, grassMask, marking: roadMarkingAt(x, y, material)};
    }));

  const props = STAGE1_PROPS.map(item => {
    const def = PROP_TYPES[item.type];
    const rx = def.wTiles / 2, ry = def.hTiles / 2;
    return {...def, ...item, rx, ry, minX: item.x - rx, maxX: item.x + rx, minY: item.y - ry, maxY: item.y + ry};
  });

  const walkable = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => {
      if (x < 3 || y < 6 || x > 65 || y > 39) return false;
      const cx = x + 0.5, cy = y + 0.5;
      return !props.some(p => p.solid && Math.abs(cx - p.x) < p.rx + WALK_RADIUS && Math.abs(cy - p.y) < p.ry + WALK_RADIUS);
    }));

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    layers: {ground, props, walkable, animated: props.filter(p => p.animated), markers: STAGE1_MARKERS}
  };
}

// Topological isometric depth sort: handles point objects (trees, lamps) & rectangular structures (walls, houses, gate).
export function sortIsometricDrawables(items) {
  const n = items.length;
  if (n <= 1) return items.slice();
  const eps = 1e-4;
  const orderKey = item => item.sortY ?? ((item.minX + item.maxX) * 0.5 + (item.minY + item.maxY) * 0.5);
  const edges = Array.from({length: n}, () => []);
  const indeg = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    const a = items[i];
    for (let j = i + 1; j < n; j++) {
      const b = items[j];
      if (a.screenBox && b.screenBox) {
        if (a.screenBox.r < b.screenBox.l || b.screenBox.r < a.screenBox.l ||
            a.screenBox.b < b.screenBox.t || b.screenBox.b < a.screenBox.t) continue;
      }
      const aBehindX = a.maxX <= b.minX + eps;
      const aBehindY = a.maxY <= b.minY + eps;
      const bBehindX = b.maxX <= a.minX + eps;
      const bBehindY = b.maxY <= a.minY + eps;
      const aBehind = (aBehindX || aBehindY) && !(bBehindX || bBehindY);
      const bBehind = (bBehindX || bBehindY) && !(aBehindX || aBehindY);
      if (aBehind) {
        edges[i].push(j);
        indeg[j]++;
      } else if (bBehind) {
        edges[j].push(i);
        indeg[i]++;
      }
    }
  }

  const ready = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) ready.push(i);
  const result = [];
  const placed = new Uint8Array(n);

  while (result.length < n) {
    if (!ready.length) {
      let pick = -1;
      for (let i = 0; i < n; i++) {
        if (!placed[i] && (pick === -1 || orderKey(items[i]) < orderKey(items[pick]))) pick = i;
      }
      ready.push(pick);
    }
    ready.sort((i, j) => orderKey(items[i]) - orderKey(items[j]));
    const cur = ready.shift();
    if (placed[cur]) continue;
    placed[cur] = 1;
    result.push(items[cur]);
    for (const next of edges[cur]) {
      indeg[next]--;
      if (indeg[next] === 0) ready.push(next);
    }
  }
  return result;
}

export function occlusionRelation(actor, prop) {
  const r = WALK_RADIUS * 0.7;
  const actorBox = {id: '__actor', minX: actor.x - r, maxX: actor.x + r, minY: actor.y - r, maxY: actor.y + r, sortY: actor.x + actor.y};
  const propBox = {id: prop.id || '__prop', minX: prop.minX, maxX: prop.maxX, minY: prop.minY, maxY: prop.maxY, sortY: prop.x + prop.y};
  const sorted = sortIsometricDrawables([actorBox, propBox]);
  return sorted[0].id === '__actor' ? 'behind' : 'front';
}


function load(name) {
  const image = new Image();
  image.src = new URL('./assets/' + name, import.meta.url).href;
  return image.decode().then(() => image);
}

function loadJson(name) {
  return fetch(new URL('./assets/' + name, import.meta.url).href).then(r => r.json());
}

const GROUND_FILES = {dirt: ['m1-dat.webp', 'm1-dat-2.webp'], cobble: ['m1-da-lat.webp'], asphalt: ['m1-nhua.webp'], grass: ['m1-co.webp']};

export class CityMap {
  constructor({headless = false} = {}) {
    const built = buildStage1Layout();
    this.width = built.width;
    this.height = built.height;
    this.layers = built.layers;
    this.ground = built.layers.ground;
    this.props = built.layers.props;
    this.walkable = built.layers.walkable;
    this.markers = built.layers.markers;
    this.tileCache = new Map();
    this.showLayers = false;
    this.stageChoice = null; // null | 'engineers' | 'civilians'
    this.gateOpen = false;
    this.scatter = planScatter(this.ground, this.width, this.height, MATERIALS,
      this.props.filter(p => p.light && p.light.color === FIRE.color).map(p => ({x: p.x + 0.4, y: p.y + 0.5, size: p.kind === 'vehicle' ? 3.6 : 2.2})));

    if (headless || typeof Image === 'undefined') {
      this.ready = Promise.resolve();
    } else {
      const entries = Object.entries(GROUND_FILES);
      this.ready = Promise.all([
        Promise.all(entries.map(([, files]) => Promise.all(files.map(load)))),
        load('m1-vet.webp'), loadJson('m1-vet.json'),
        load('m1-props.webp'), loadJson('m1-props.json')
      ]).then(([groundImages, decalSheet, decalMeta, propSheet, propMeta]) => {
        const textures = Object.fromEntries(entries.map(([key], i) => [key, groundImages[i]]));
        const decals = Object.entries(decalMeta).map(([name, m]) => {
          const c = document.createElement('canvas');
          c.width = m.w; c.height = m.h;
          c.getContext('2d').drawImage(decalSheet, m.x, m.y, m.w, m.h, 0, 0, m.w, m.h);
          return {img: c, kind: name.split('-')[0]};
        });
        this.groundCanvas = buildGroundCanvas({
          ground: this.ground, width: this.width, height: this.height, materials: MATERIALS,
          textures, scatter: this.scatter,
          // vết dầu đen bị bỏ: ở tầm nhìn này trông như vũng mực
          decals: decals.filter(d => d.kind !== 'oil').map(d => ({...d, kind: d.kind === 'ash' ? 'scorch' : ['glass', 'paper', 'leaves'].includes(d.kind) ? 'debris' : d.kind}))
        });
        // nhấn vân vẽ tay một lần lúc dựng (rẻ hơn làm mỗi khung)
        const gctx = this.groundCanvas.getContext('2d');
        gctx.filter = 'contrast(1.25) saturate(0.78) hue-rotate(7deg) brightness(1.26)';
        gctx.drawImage(this.groundCanvas, 0, 0);
        gctx.filter = 'none';
        this.tileCache.set('ground', this.groundCanvas);
        this.outsideFill = true;
        this.propSheet = propSheet;
        this.propMeta = propMeta;
      });
    }
    this.reset();
  }

  reset() {
    this.player = {x: this.markers.playerStart.x, y: this.markers.playerStart.y};
    this.camera = project(this.player.x, this.player.y);
    this.path = [];
    this.facingLeft = false;
    this.walkClock = 0;
    this.walking = false;
    this.freeRoam = true;
    this.stageChoice = null;
    this.gateOpen = false;
  }

  setChoice(choice) {
    this.stageChoice = choice;
  }

  blocked(x, y) {
    if (x < 3 + WALK_RADIUS || y < 6 + WALK_RADIUS || x > 65.5 - WALK_RADIUS || y > 39.5 - WALK_RADIUS) {
      return true;
    }
    return this.props.some(prop =>
      prop.solid && !(prop.type === 'gate' && this.gateOpen) && Math.abs(x - prop.x) < prop.rx + WALK_RADIUS && Math.abs(y - prop.y) < prop.ry + WALK_RADIUS);
  }

  routeTo(x, y) {
    const targetX = Math.floor(x), targetY = Math.floor(y);
    if (this.blocked(x, y) || this.blocked(targetX + 0.5, targetY + 0.5)) return false;
    const start = Math.floor(this.player.y) * this.width + Math.floor(this.player.x);
    const end = targetY * this.width + targetX;
    const previous = new Int32Array(this.width * this.height).fill(-1);
    const queue = [start];
    previous[start] = start;
    for (let i = 0; i < queue.length && previous[end] === -1; i++) {
      const current = queue[i];
      const col = current % this.width, row = Math.floor(current / this.width);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = col + dx, ny = row + dy;
        if (nx < 0 || ny < 0 || nx >= this.width || ny >= this.height) continue;
        if (this.blocked(nx + 0.5, ny + 0.5)) continue;
        const next = ny * this.width + nx;
        if (previous[next] !== -1) continue;
        previous[next] = current;
        queue.push(next);
      }
    }
    if (previous[end] === -1) return false;
    const path = [];
    for (let current = end; current !== start; current = previous[current]) {
      path.push({x: current % this.width + 0.5, y: Math.floor(current / this.width) + 0.5});
    }
    const origin = {x: start % this.width + 0.5, y: Math.floor(start / this.width) + 0.5};
    this.path = path.reverse();
    if (this.path.length && !this.blocked(origin.x, origin.y)) this.path.unshift(origin);
    this.path.push({x, y});
    return true;
  }

  routeToGate() {
    return this.routeTo(this.markers.gateZone.x, this.markers.gateZone.y);
  }

  clickAt(x, y, width, height, unit) {
    const scale = unit / REFERENCE_UNIT;
    const world = unproject((x - width * 0.5) / scale + this.camera.x, (y - height * 0.57) / scale + this.camera.y);
    return this.routeTo(world.x, world.y);
  }

  move(dt, horizontal, vertical) {
    let dx = 0, dy = 0;
    if (horizontal || vertical) {
      const projected = unproject(horizontal, vertical);
      dx = projected.x;
      dy = projected.y;
      this.path.length = 0;
    } else {
      while (this.path.length && Math.hypot(this.path[0].x - this.player.x, this.path[0].y - this.player.y) < 0.09) {
        this.path.shift();
      }
      if (this.path.length) {
        dx = this.path[0].x - this.player.x;
        dy = this.path[0].y - this.player.y;
      }
    }
    const len = Math.hypot(dx, dy);
    this.walking = false;
    if (!len) return;
    const step = horizontal || vertical ? WALK_SPEED * dt : Math.min(len, WALK_SPEED * dt);
    const nx = this.player.x + dx * step / len;
    const ny = this.player.y + dy * step / len;
    const before = {...this.player};
    if (!this.blocked(nx, this.player.y)) this.player.x = nx;
    if (!this.blocked(this.player.x, ny)) this.player.y = ny;
    const deltaX = this.player.x - before.x;
    const deltaY = this.player.y - before.y;
    this.walking = Math.abs(deltaX) + Math.abs(deltaY) > 1e-5;
    if (this.walking) {
      this.walkClock += dt;
      if (Math.abs(deltaX - deltaY) > 0.001) this.facingLeft = deltaX < deltaY;
    } else {
      this.path.length = 0;
    }
  }

  atGate() {
    return Math.hypot(this.player.x - this.markers.gateZone.x, this.player.y - this.markers.gateZone.y) < 0.85;
  }

  nearestOcclusion() {
    let best = null;
    for (const prop of this.props) {
      const d = Math.hypot(this.player.x - prop.x, this.player.y - prop.y);
      if (d > 4.2) continue;
      if (!best || d < best.distance) {
        best = {
          id: prop.id,
          type: prop.type,
          label: prop.label,
          distance: Number(d.toFixed(2)),
          relation: occlusionRelation(this.player, prop)
        };
      }
    }
    return best;
  }

  alarmPulse(prop, time) {
    const wave = 0.5 + 0.5 * Math.sin(time * 5.2 + (prop.phase || 0));
    return Math.pow(wave, 1.8);
  }

  follow(dt) {
    const target = project(this.player.x, this.player.y);
    const blend = 1 - Math.exp(-dt * 9.5);
    this.camera.x += (target.x + (this.freeRoam ? 0 : 148) - this.camera.x) * blend;
    this.camera.y += (target.y - (this.freeRoam ? 0 : 22) - this.camera.y) * blend;
  }

  screen(world, width, height, unit) {
    const scale = unit / REFERENCE_UNIT;
    const at = project(world.x, world.y);
    return {x: width * 0.5 + (at.x - this.camera.x) * scale, y: height * 0.57 + (at.y - this.camera.y) * scale};
  }

  setGateOpen(open) {
    this.gateOpen = open;
  }

  // Trạng thái của món có hai hình (cổng, cầu hàng, cửa hầm)
  propOpen(prop) {
    if (prop.type === 'gate') return this.gateOpen;
    if (prop.type === 'cargoDock') return this.stageChoice === 'engineers';
    if (prop.type === 'tunnelHatch') return this.stageChoice === 'civilians';
    return false;
  }

  // Nền liền: chiếu canvas nhìn-từ-trên sang chéo 2:1 bằng một phép biến đổi.
  paintGround(ctx, width, height, unit, time = 0) {
    ctx.fillStyle = '#2b2417';
    ctx.fillRect(0, 0, width, height);
    if (!this.groundCanvas) return;
    const scale = unit / REFERENCE_UNIT;
    const o = this.screen({x: 0, y: 0}, width, height, unit);
    const k = scale / WORLD_PX;
    ctx.save();
    ctx.transform(TILE_WIDTH / 2 * k, TILE_HEIGHT / 2 * k, -TILE_WIDTH / 2 * k, TILE_HEIGHT / 2 * k, o.x, o.y);
    if (this.outsideFill) {
      // ngoài mép bản đồ: cỏ khô tối, để camera ở rìa không lộ khoảng trống
      const W = this.width * WORLD_PX, H = this.height * WORLD_PX;
      // lát nền lật gương ra 8 phía cho liền vân, rồi phủ tối nhẹ phần ngoài
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        if (!i && !j) continue;
        ctx.save();
        ctx.translate(i > 0 ? 2 * W : 0, j > 0 ? 2 * H : 0);
        ctx.scale(i ? -1 : 1, j ? -1 : 1);
        ctx.drawImage(this.groundCanvas, 0, 0);
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(14, 11, 8, 0.38)';
      ctx.beginPath();
      ctx.rect(-W, -H, W * 3, H * 3);
      ctx.rect(0, 0, W, H);
      ctx.fill('evenodd');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(this.groundCanvas, 0, 0);
    ctx.restore();
    if (this.showLayers) {
      const viewport = unproject(this.camera.x, this.camera.y);
      const span = Math.ceil(width / (TILE_WIDTH * scale) / 2 + height / (TILE_HEIGHT * scale) / 2) + 3;
      this.paintLayerInspector(ctx, width, height, unit,
        Math.floor(viewport.x - span), Math.ceil(viewport.x + span), Math.floor(viewport.y - span), Math.ceil(viewport.y + span));
    }
  }

  spriteRect(prop, width, height, unit) {
    const open = this.propOpen(prop) && prop.openSprite && this.propMeta?.[prop.openSprite];
    const meta = open || this.propMeta?.[prop.sprite];
    if (!meta) return null;
    const scale = unit / REFERENCE_UNIT;
    const span = prop.span || Math.max(0.2, meta.rightX - meta.leftX);
    const drawW = prop.point ? prop.point * scale : (prop.wTiles + prop.hTiles) * (TILE_WIDTH / 2) * scale / span;
    const drawH = drawW * meta.h / meta.w;
    const anchor = this.screen(prop.point ? {x: prop.x, y: prop.y} : {x: prop.maxX, y: prop.maxY}, width, height, unit);
    const bx = prop.point ? (meta.baseX ?? meta.botX) : meta.botX;
    const botX = prop.flip ? 1 - bx : bx;
    return {meta, left: anchor.x - drawW * botX, top: anchor.y - drawH * meta.botY, drawW, drawH};
  }

  // Lớp 2: đồ vật rời (sắp chiều sâu ở sprite-scene)
  drawables(ctx, width, height, unit, time = 0) {
    if (!this.propSheet) return [];
    const scale = unit / REFERENCE_UNIT;
    return this.props.flatMap(prop => {
      const rect = this.spriteRect(prop, width, height, unit);
      if (!rect) return [];
      const {meta, left, top, drawW, drawH} = rect;
      if (left + drawW < -40 || left > width + 40 || top + drawH < -40 || top > height + 40) return [];
      const centerScreen = this.screen(prop, width, height, unit);
      return [{
        id: prop.id,
        minX: prop.minX, maxX: prop.maxX, minY: prop.minY, maxY: prop.maxY,
        sortY: centerScreen.y,
        screenBox: {l: left, r: left + drawW, t: top, b: top + drawH},
        draw: () => {
          ctx.save();
          if (prop.flip) {
            ctx.translate(left + drawW, top);
            ctx.scale(-1, 1);
            ctx.drawImage(this.propSheet, meta.x, meta.y, meta.w, meta.h, 0, 0, drawW, drawH);
          } else {
            ctx.drawImage(this.propSheet, meta.x, meta.y, meta.w, meta.h, left, top, drawW, drawH);
          }
          ctx.restore();
          if (prop.type === 'alarm') {
            const pulse = this.alarmPulse(prop, time);
            const ax = left + drawW * 0.5, ay = top + drawH * 0.05;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const r = (14 + pulse * 26) * scale;
            const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, r);
            g.addColorStop(0, `rgba(255, 196, 158, ${(0.5 + pulse * 0.5).toFixed(3)})`);
            g.addColorStop(0.35, `rgba(255, 56, 38, ${(0.3 + pulse * 0.6).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 36, 24, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (prop.kind === 'story') {
            const active = this.propOpen(prop);
            const blink = 0.55 + 0.45 * Math.sin(time * (active ? 6 : 2.6));
            const bx = left + drawW * 0.5, by = top + drawH * 0.3;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const r = (active ? 40 : 18) * scale;
            const g = ctx.createRadialGradient(bx, by, 0, bx, by, r);
            g.addColorStop(0, active ? `rgba(136, 255, 198, ${(0.55 * blink).toFixed(3)})` : `rgba(255, 120, 80, ${(0.35 * blink).toFixed(3)})`);
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      }];
    });
  }

  // Nguồn sáng trên màn hình: lửa, đèn dầu, còi, mốc cốt truyện. r tính bằng điểm ảnh.
  lights(width, height, unit, time = 0) {
    const scale = unit / REFERENCE_UNIT;
    const out = [];
    for (const prop of this.props) {
      let light = prop.light;
      if (prop.type === 'alarm') light = {color: [255, 60, 40], r: 2.2, power: 0.25 + this.alarmPulse(prop, time) * 0.55, flicker: 0, oy: 0.1};
      if (prop.kind === 'story' && this.propOpen(prop)) light = {color: [120, 255, 190], r: 3.4, power: 0.7, flicker: 0, oy: 0.4};
      if (!light) continue;
      const rect = this.spriteRect(prop, width, height, unit);
      const foot = this.screen(prop, width, height, unit);
      const r = light.r * TILE_WIDTH * 0.62 * scale;
      if (foot.x + r < 0 || foot.x - r > width || foot.y + r < 0 || foot.y - r > height) continue;
      const seed = prop.x * 3.1 + prop.y * 1.7;
      const flick = light.flicker
        ? 1 - light.flicker * 0.22 * (0.5 + 0.5 * Math.sin(time * 9.3 + seed)) * (0.5 + 0.5 * Math.sin(time * 23.1 + seed * 2))
        : 1;
      const src = rect ? {x: rect.left + rect.drawW * (prop.flip ? 1 - (light.ox ?? 0.5) : (light.ox ?? 0.5)), y: rect.top + rect.drawH * (light.oy ?? 0.3)} : foot;
      out.push({x: foot.x, y: foot.y, sx: src.x, sy: src.y, r: r * (0.94 + 0.06 * flick), color: light.color, power: light.power * flick, fire: !!prop.fire, prop});
    }
    return out;
  }

  // Điểm lửa (để vẽ ngọn lửa động): vị trí trên ảnh đồ vật
  fires(width, height, unit) {
    const out = [];
    for (const prop of this.props) {
      if (!prop.fire) continue;
      const rect = this.spriteRect(prop, width, height, unit);
      if (!rect) continue;
      const ox = prop.flip ? 1 - prop.fire.ox : prop.fire.ox;
      const x = rect.left + rect.drawW * ox, y = rect.top + rect.drawH * prop.fire.oy;
      const foot = this.screen(prop, width, height, unit), scale = unit / REFERENCE_UNIT;
      out.push({id: prop.id, x, y, size: prop.fire.size * (prop.point ? rect.drawW : rect.drawH), seed: prop.x * 7 + prop.y,
        wx: prop.x, wy: prop.y, ox: (x - foot.x) / scale, oy: (y - foot.y) / scale});
    }
    return out;
  }

  paintLayerInspector(ctx, width, height, unit, minX, maxX, minY, maxY) {
    const scale = unit / REFERENCE_UNIT;
    const hw = TILE_WIDTH * scale * 0.48, hh = TILE_HEIGHT * scale * 0.48;
    ctx.save();
    for (let y = Math.max(0, minY); y < Math.min(this.height, maxY); y++) {
      for (let x = Math.max(0, minX); x < Math.min(this.width, maxX); x++) {
        const tile = this.ground[y][x];
        if (tile.material !== MATERIALS.ASPHALT && tile.material !== MATERIALS.SIDEWALK) continue;
        const at = this.screen({x: x + 0.5, y: y + 0.5}, width, height, unit);
        if (at.x + hw < 0 || at.x - hw > width || at.y + hh < 0 || at.y - hh > height) continue;
        const ok = this.walkable[y][x];
        ctx.fillStyle = ok ? 'rgba(116, 232, 168, 0.10)' : 'rgba(255, 96, 76, 0.22)';
        ctx.strokeStyle = ok ? 'rgba(116, 232, 168, 0.26)' : 'rgba(255, 96, 76, 0.48)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(at.x, at.y - hh); ctx.lineTo(at.x + hw, at.y);
        ctx.lineTo(at.x, at.y + hh); ctx.lineTo(at.x - hw, at.y);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }

    for (const prop of this.props) {
      if (!prop.solid) continue;
      const p1 = this.screen({x: prop.minX, y: prop.minY}, width, height, unit);
      const p2 = this.screen({x: prop.maxX, y: prop.minY}, width, height, unit);
      const p3 = this.screen({x: prop.maxX, y: prop.maxY}, width, height, unit);
      const p4 = this.screen({x: prop.minX, y: prop.maxY}, width, height, unit);
      if (Math.max(p1.x, p2.x, p3.x, p4.x) < 0 || Math.min(p1.x, p2.x, p3.x, p4.x) > width) continue;
      ctx.fillStyle = 'rgba(255, 92, 68, 0.16)';
      ctx.strokeStyle = 'rgba(255, 136, 98, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    const drawPin = (world, label, color) => {
      const at = this.screen(world, width, height, unit);
      if (at.x < -60 || at.x > width + 60 || at.y < -60 || at.y > height + 60) return;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.ellipse(at.x, at.y, 9 * scale, 4.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#1b140d'; ctx.lineWidth = 3;
      ctx.strokeText(label, at.x, at.y - 10);
      ctx.fillText(label, at.x, at.y - 10);
    };
    for (const spawn of this.markers.enemySpawns) drawPin(spawn, spawn.label, '#ff9c78');
    drawPin(this.markers.cargoBridge, this.markers.cargoBridge.label, '#f2d084');
    drawPin(this.markers.evacTunnel, this.markers.evacTunnel.label, '#8ce8b8');
    drawPin(this.markers.occlusionTree, 'Thử che khuất: Cây', '#a6f0df');
    drawPin(this.markers.occlusionWall, 'Thử che khuất: Góc tường', '#a6f0df');
    ctx.restore();
  }

  paintMarker(ctx, width, height, unit, time) {
    const {x, y} = this.screen(this.markers.gateZone, width, height, unit);
    const spread = 1 + 0.075 * Math.sin(time * 4);
    if (x >= 10 && x <= width - 10 && y >= 45 && y <= height - 60) {
      ctx.save();
      ctx.strokeStyle = '#ffdd8d';
      ctx.fillStyle = '#fbe4a5';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, unit * 0.56 * spread, unit * 0.24 * spread, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.font = 'bold 14px Georgia,serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#271c12'; ctx.lineWidth = 4;
      ctx.strokeText('Cổng thành MU', x, y - 24);
      ctx.fillText('Cổng thành MU', x, y - 24);
      ctx.restore();
    }
    if (this.path.length) {
      ctx.save();
      ctx.strokeStyle = 'rgba(184, 240, 206, 0.48)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      const start = this.screen(this.player, width, height, unit);
      ctx.moveTo(start.x, start.y);
      for (const wp of this.path) {
        const pt = this.screen(wp, width, height, unit);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      const dest = this.screen(this.path[this.path.length - 1], width, height, unit);
      ctx.setLineDash([]);
      ctx.strokeStyle = '#a7f0cb';
      ctx.beginPath(); ctx.ellipse(dest.x, dest.y, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}
