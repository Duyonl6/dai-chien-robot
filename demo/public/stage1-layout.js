// Bố cục màn 1 mở rộng (kịch bản v1.9, 10/12): 110×70 ô, đi từ tây sang đông theo đại lộ Chester.
// A · Phố Stretford (x 3–27) → Chốt 1 (x 28–30.6) → B · Sân vận động đổ nát (x 31–58) → Chốt 2 cổng trại (x 59.4–61.4)
// → C · Trại quân MU2026 (x 62–90, chốt 3 ở x 77.8–80.2) → D · Quảng trường cổng thành (x 91–103), cổng ở x 104.
// Mỗi chốt là một dải chặn cả chiều ngang map, chỉ chừa khe ở barie trên đại lộ (y 34–40), khe mở khi phá chốt.

export const MAP_WIDTH = 110;
export const MAP_HEIGHT = 70;
export const BOUNDS = Object.freeze({minX: 3, minY: 5, maxX: 103.5, maxY: 65.5});

export const MATERIALS = Object.freeze({
  ASPHALT: 0,
  SIDEWALK: 1,
  DIRT: 2,
  GRASS: 3,
  PITCH: 4,   // sân cỏ cháy
  MUD: 5      // bùn đất trại quân
});
const {ASPHALT, SIDEWALK, DIRT, GRASS, PITCH, MUD} = MATERIALS;

// Sân bóng (để vẽ vạch vôi): ô x 39..53, y 12..26
export const PITCH_RECT = Object.freeze({x0: 39.3, y0: 12.3, x1: 53.1, y1: 26.1});

const BOULEVARD = {y0: 34, y1: 39};
const inR = (v, a, b) => v >= a && v <= b;

export function baseMaterialAt(x, y) {
  if (x <= 1 || x >= 107 || y <= 2 || y >= 68) return GRASS;
  if (inR(y, BOULEVARD.y0, BOULEVARD.y1) && inR(x, 1, 103)) return ASPHALT;
  // Vỉa hè hai bên đại lộ (trừ trong trại quân)
  const boulevardWalk = (y === 32 || y === 33 || y === 40 || y === 41) && inR(x, 2, 60);

  // A · Phố Stretford
  if (x <= 27) {
    if ((inR(x, 11, 13) || inR(x, 20, 22)) && inR(y, 7, 63)) return ASPHALT;
    if ((inR(y, 19, 21) || inR(y, 52, 54)) && x >= 3) return ASPHALT;
    const walk = ([10, 14, 19, 23].includes(x) && inR(y, 6, 64)) || ([18, 22, 51, 55].includes(y) && inR(x, 3, 27));
    if (walk || boulevardWalk) return SIDEWALK;
    if ((inR(x, 4, 9) && inR(y, 24, 31)) || (inR(x, 15, 18) && inR(y, 42, 49))) return GRASS;
    return DIRT;
  }
  if (x <= 30) return boulevardWalk ? SIDEWALK : DIRT; // dải chốt 1

  // B · Sân vận động đổ nát
  if (x <= 58) {
    if (inR(x, 39, 53) && inR(y, 12, 26)) return PITCH;
    if (inR(y, 5, 31)) {
      // bồn cỏ khô hai góc quảng trường
      if ((x - 33) ** 2 / 4 + (y - 16) ** 2 / 14 < 1 || (x - 57) ** 2 / 3 + (y - 30) ** 2 / 3 < 1) return GRASS;
      return SIDEWALK;
    }
    if (boulevardWalk) return SIDEWALK;
    if (inR(x, 41, 42) && inR(y, 42, 64)) return ASPHALT;
    if ((x === 40 || x === 43) && inR(y, 42, 64)) return SIDEWALK;
    if (inR(x, 33, 38) && inR(y, 59, 64)) return GRASS;
    return DIRT;
  }
  if (x <= 61) return boulevardWalk ? SIDEWALK : DIRT; // dải chốt 2

  // C · Trại quân MU2026
  if (x <= 90) {
    if (inR(x, 81, 89) && inR(y, 26, 48)) return SIDEWALK;   // sân tập trung
    if (inR(y, 9, 62)) return MUD;
    return DIRT;
  }

  // D · Quảng trường cổng thành
  if (inR(x, 91, 103) && inR(y, 18, 56)) {
    if ((x - 96) ** 2 / 9 + (y - 25.5) ** 2 / 10 < 1 || (x - 96) ** 2 / 9 + (y - 48.5) ** 2 / 10 < 1) return GRASS;
    return SIDEWALK;
  }
  return DIRT;
}

export function roadMarkingAt(x, y, material) {
  if (material !== ASPHALT) return null;
  const inBoulevard = inR(y, BOULEVARD.y0, BOULEVARD.y1);
  // vạch vàng đen trước mỗi barie và trước cổng
  if (inBoulevard && [27, 58, 77, 102, 103].includes(x)) return 'hazard';
  const crossX = (inR(x, 11, 13) || inR(x, 20, 22)) && x <= 27;
  if (inBoulevard && [10, 14, 19, 23].includes(x)) return 'crosswalkX';
  if ((y === 33 || y === 40) && crossX) return 'crosswalkY';
  if (crossX && (y === 18 || y === 22 || y === 51 || y === 55)) return 'crosswalkY';
  if (inBoulevard && !crossX) {
    if (y === 36 && x % 2 === 1 && x < 100 && ![27, 58, 77].includes(x)) return 'dashX';
    if (y === 39 && [6, 17, 33, 49, 66, 86, 95].includes(x)) return 'manhole';
  }
  if ([12, 21].includes(x) && x <= 27 && y % 2 === 0 && !inBoulevard && ![18, 19, 20, 21, 22, 52, 54].includes(y)) return 'dashY';
  return null;
}

// ---- Các trận: vùng vào trận, dải chặn, khe barie, binh gác đứng sẵn ----
const OPEN = {y0: 34, y1: 40};
export const ENCOUNTER_GEOMETRY = Object.freeze({
  'chot-1': {zone: {x: 26.2, y: 37}, trigger: {x0: 25.4, x1: 28, y0: 33.6, y1: 40.4}, strip: {x0: 28, x1: 30.6, ...OPEN},
    guards: [[32.2, 35.6], [32.2, 38.4]]},
  'chot-2': {zone: {x: 57.2, y: 37}, trigger: {x0: 56.4, x1: 59.4, y0: 33.6, y1: 40.4}, strip: {x0: 59.4, x1: 61.4, ...OPEN},
    guards: [[63.0, 35.6], [63.0, 38.4]]},
  'chot-3': {zone: {x: 75.8, y: 37}, trigger: {x0: 75.0, x1: 77.8, y0: 33.6, y1: 40.4}, strip: {x0: 77.8, x1: 80.2, ...OPEN},
    guards: [[82.2, 35.0], [82.6, 37.0], [82.2, 39.0]]},
  'cong': {zone: {x: 99.4, y: 37}, trigger: {x0: 98.6, x1: 103.6, y0: 33.4, y1: 40.6}, strip: null,
    guards: [[102.6, 34.4], [103.0, 36.0], [103.0, 38.0], [102.6, 39.6]]}
});

export const STAGE1_MARKERS = Object.freeze({
  playerStart: {x: 6.2, y: 37.0, label: 'Điểm xuất phát Ronaldo'},
  gateZone: {x: 99.4, y: 37.0, label: 'Cổng thành phố MU'},
  cargoBridge: {x: 101.9, y: 27.7, label: 'Cầu hàng · Đội kỹ sư'},
  evacTunnel: {x: 101.9, y: 45.4, label: 'Đường hầm sơ tán'},
  occlusionTree: {x: 8.6, y: 30.8, label: 'Cây khô thử che khuất'},
  occlusionWall: {x: 16.4, y: 29.4, label: 'Góc tường thử che khuất'},
  stadium: {x: 46, y: 19, label: 'Sân vận động đổ nát'},
  camp: {x: 76, y: 20, label: 'Trại quân MU2026'},
  // binh gác đứng sẵn ở mỗi chốt (đánh từng tên khi vào trận)
  enemySpawns: Object.entries(ENCOUNTER_GEOMETRY).flatMap(([id, g]) =>
    g.guards.map(([x, y], i) => ({id: `${id}-${i + 1}`, encounter: id, x, y, label: `${id === 'cong' ? 'Cổng' : 'Chốt ' + id.slice(-1)} · Binh ${i + 1}`})))
});

// ---- Đồ vật ----
// lot(): đặt theo góc (x0, y0) của chân; pin(): đặt theo tâm. Kích thước chân lấy từ PROP_TYPES.
export function placeProps(PROP_TYPES) {
  const lot = (id, type, x0, y0, extra = {}) => {
    const def = PROP_TYPES[type];
    return {id, type, x: x0 + def.wTiles / 2, y: y0 + def.hTiles / 2, ...extra};
  };
  const pin = (id, type, cx, cy, extra = {}) => ({id, type, x: cx, y: cy, ...extra});
  // hàng rào chạy dọc trục y (x cố định) từ y0 tới y1, đoạn dài đúng PROP_TYPES.fenceSE.hTiles
  const fenceY = (id, x, y0, y1) => {
    const len = PROP_TYPES.fenceSE.hTiles, out = [];
    for (let i = 0, y = y0; y + len <= y1 + 1e-6; i++, y += len) out.push(lot(`${id}-${i}`, 'fenceSE', x, y));
    return out;
  };
  const fenceX = (id, y, x0, x1) => {
    const len = PROP_TYPES.fence.wTiles, out = [];
    for (let i = 0, x = x0; x + len <= x1 + 1e-6; i++, x += len) out.push(lot(`${id}-${i}`, 'fence', x, y));
    return out;
  };

  return [
    // ===================== A · PHỐ STRETFORD =====================
    lot('a-n1', 'house', 3.4, 7.0),
    lot('a-n2', 'grandHouseSE', 15.2, 6.4),
    lot('a-n3', 'grandHouse', 24.0, 6.6),
    lot('a-n4', 'houseSE', 3.4, 10.6),
    lot('a-n5', 'workshopSE', 15.6, 11.2),
    lot('a-n6', 'grandHouseSE', 24.2, 12.6),
    pin('a-n-tree', 'tree', 7.6, 15.2),
    lot('a-n-crates', 'crates', 6.4, 12.2),
    // khối giữa bắc: vườn cỏ + cây thử che khuất, góc tường thử che khuất
    pin('demo-tree-1', 'tree', 8.6, 30.8),
    pin('a-park-1', 'treeBurnt', 5.2, 25.6),
    pin('a-park-2', 'treeAutumn', 8.2, 25.2),
    lot('demo-wall-se', 'wallSE', 15.2, 28.0),
    lot('demo-wall-sw', 'wall', 15.2, 28.45),
    pin('demo-tree-2', 'treeAutumn', 17.4, 24.6),
    lot('a-m3', 'grandHouse', 24.0, 23.4),
    lot('a-m4', 'barrelGroup', 25.0, 29.4),
    // khối giữa nam
    lot('a-s1', 'house', 3.4, 42.4),
    lot('a-s2', 'grandHouse', 3.8, 46.0),
    pin('a-s-tree1', 'tree', 16.0, 43.6),
    pin('a-s-tree2', 'treeBurnt', 17.6, 47.6),
    lot('a-s3', 'grandHouseSE', 24.2, 42.6),
    lot('a-s4', 'pub', 24.0, 46.6),
    // khối nam
    lot('a-f1', 'house', 3.4, 57.0),
    lot('a-f2', 'workshop', 3.4, 60.6),
    lot('a-f3', 'houseSE', 15.6, 57.0),
    lot('a-f4', 'grandHouse', 24.0, 57.2),
    pin('a-f-tree', 'treeAutumn', 9.4, 58.4),
    // đèn dầu, lửa, xe cháy dọc đại lộ khu A
    pin('lamp-a1', 'lamp', 8.2, 33.1), pin('lamp-a2', 'deadLamp', 16.4, 33.1), pin('lamp-a3', 'lamp', 25.2, 33.1),
    pin('lamp-a4', 'lamp', 4.6, 40.9), pin('lamp-a5', 'lamp', 17.0, 40.9), pin('lamp-a6', 'deadLamp', 25.0, 40.9),
    lot('wreck-a1', 'carWreck', 5.2, 17.2),
    lot('wreck-a2', 'carWreckSE', 16.2, 35.2),
    pin('fire-a1', 'fireBarrel', 9.0, 22.6),
    pin('fire-a2', 'fireBarrel', 18.0, 33.4),
    pin('fire-a3', 'barrelGroup', 6.8, 50.4),
    pin('tyres-a1', 'tyres', 26.2, 18.0),
    lot('concrete-a1', 'concrete', 25.6, 20.6),
    pin('tree-out-a1', 'tree', 1.6, 12.4), pin('tree-out-a2', 'treeBurnt', 1.4, 48.0), pin('tree-out-a3', 'tree', 12.0, 67.2),

    // ===================== CHỐT 1 · TRẠM KIỂM SOÁT (x 28–30.6) =====================
    lot('c1-n1', 'houseSE', 28.3, 5.0),
    lot('c1-n2', 'grandHouseSE', 28.0, 10.6),
    lot('c1-n3', 'houseSE', 28.3, 14.4),
    lot('c1-n4', 'workshopSE', 28.3, 20.0),
    lot('c1-n5', 'houseSE', 28.3, 25.6),
    lot('c1-n6', 'barrier', 28.4, 31.2),
    lot('c1-s1', 'barrier', 28.4, 40.8),
    lot('c1-s2', 'barrier', 29.1, 40.8),
    lot('c1-s3', 'houseSE', 28.3, 42.6),
    lot('c1-s4', 'grandHouseSE', 28.0, 48.2),
    lot('c1-s5', 'houseSE', 28.3, 52.0),
    lot('c1-s6', 'workshopSE', 28.3, 57.6),
    lot('c1-s7', 'barrier', 28.6, 63.2),
    lot('barie-1', 'barie', 28.9, 31.4, {encounter: 'chot-1'}),
    lot('c1-van', 'armoredVan', 31.4, 28.6),
    pin('c1-alarm-n', 'alarm', 31.4, 32.6, {phase: 0.4}),
    pin('c1-alarm-s', 'alarm', 31.4, 41.2, {phase: 1.7}),
    lot('c1-bags', 'sandbags', 31.0, 31.4),
    pin('c1-fire', 'brazier', 27.2, 32.4),
    pin('c1-fire2', 'brazier', 27.2, 41.4),

    // ===================== B · SÂN VẬN ĐỘNG ĐỔ NÁT =====================
    lot('st-n1', 'stand', 39.0, 9.2),
    lot('st-n2', 'stand', 46.0, 9.2),
    lot('st-w1', 'standW', 36.2, 12.0),
    lot('st-w2', 'standW', 36.2, 19.0),
    lot('st-s1', 'standRuin', 36.2, 26.4),
    lot('st-s2', 'standRuin', 46.4, 26.4),
    lot('st-e1', 'standRuinE', 53.4, 9.2),
    lot('st-e2', 'standRuinE', 53.4, 19.8),
    pin('st-light-1', 'floodlight', 37.7, 10.7),
    pin('st-light-2', 'floodlight', 55.2, 7.4),
    pin('st-light-3', 'floodlight', 35.0, 30.2),
    pin('st-light-4', 'floodlight', 57.2, 29.2),
    pin('st-goal-w', 'goal', 40.4, 19.2),
    pin('st-goal-e', 'goal', 52.0, 19.6),
    pin('st-seats-1', 'seats', 44.2, 14.4),
    pin('st-seats-2', 'seats', 49.6, 23.6),
    pin('st-girder-1', 'girder', 47.8, 16.0),
    pin('st-girder-2', 'girder', 42.0, 24.4),
    pin('st-board', 'scoreboard', 33.2, 8.4),
    pin('st-fire-1', 'fireBarrel', 45.2, 21.2),
    pin('st-fire-2', 'brazier', 44.8, 30.4),
    lot('st-wreck', 'carWreck', 33.0, 21.2),
    pin('st-tree-1', 'treeBurnt', 32.6, 14.2),
    pin('st-tree-2', 'tree', 33.6, 18.0),
    pin('lamp-b1', 'lamp', 35.4, 32.8), pin('lamp-b2', 'lamp', 50.6, 32.8), pin('lamp-b3', 'deadLamp', 43.0, 40.9),
    pin('lamp-b4', 'lamp', 55.6, 40.9),
    // phía nam đại lộ: dãy nhà, phố nhỏ, xe buýt cháy
    lot('b-s1', 'house', 32.0, 42.6),
    lot('b-s2', 'grandHouse', 35.2, 46.0),
    lot('b-s3', 'workshop', 47.6, 42.6),
    lot('b-s4', 'houseSE', 32.2, 51.4),
    lot('bus-1', 'busWreck', 44.8, 47.6),
    lot('b-s5', 'pub', 51.4, 48.0),
    lot('b-s6', 'house', 44.6, 57.6),
    lot('b-s7', 'grandHouseSE', 51.6, 55.4),
    pin('b-fire-1', 'fireBarrel', 38.6, 51.6),
    pin('b-fire-2', 'barrelGroup', 55.4, 44.0),
    lot('b-wreck', 'carWreckSE', 38.0, 41.6),
    pin('b-tree-1', 'tree', 35.0, 60.6),
    pin('b-tree-2', 'treeAutumn', 37.4, 62.4),
    pin('b-tyres', 'tyres', 48.2, 52.6),

    // ===================== CHỐT 2 · CỔNG TÂY TRẠI QUÂN (x 59.4–61.4) =====================
    ...fenceY('c2-fn', 60.2, 7.2, 29.6),
    lot('c2-tower-n', 'tower', 59.6, 29.7),
    lot('barie-2', 'barie', 59.9, 31.4, {encounter: 'chot-2'}),
    lot('c2-bar-s', 'barrier', 60.0, 40.0),
    lot('c2-tower-s', 'tower', 59.6, 41.8),
    ...fenceY('c2-fs', 60.2, 43.6, 62.8),
    lot('c2-bags', 'sandbagsSE', 57.8, 42.6),
    pin('c2-fire', 'brazier', 58.2, 32.2),
    // hàng rào thép gai quanh trại (bắc, nam)
    ...fenceX('camp-n', 8.0, 61.0, 77.4),
    ...fenceX('camp-n2', 8.0, 80.4, 90.0),
    ...fenceX('camp-s', 62.8, 61.0, 77.4),
    ...fenceX('camp-s2', 62.8, 80.4, 90.0),

    // ===================== C · TRẠI QUÂN MU2026 =====================
    // khu lều (bắc)
    lot('tent-1', 'tent', 63.0, 11.0), lot('tent-2', 'tent', 67.6, 11.0), lot('tent-3', 'tent', 72.2, 11.0),
    lot('tent-4', 'tent', 63.0, 16.6), lot('tent-5', 'tent', 72.2, 16.6),
    lot('tent-6', 'tent', 63.0, 22.2), lot('tent-7', 'tent', 67.6, 22.2), lot('tent-8', 'tent', 72.2, 22.2),
    pin('camp-fire-1', 'brazier', 69.0, 17.6),
    pin('camp-fire-2', 'fireBarrel', 66.4, 28.0),
    pin('camp-spot-1', 'spotlight', 74.6, 29.4, {spot: {angle: 2.4, sweep: 0.9, speed: 0.55, len: 7}}),
    lot('camp-crates-1', 'crates', 70.2, 27.6),
    // bãi xe (nam)
    lot('tank-1', 'tank', 63.0, 43.6),
    lot('tank-2', 'tank', 69.4, 43.6),
    lot('camp-van-1', 'armoredVanSE', 63.2, 48.6),
    lot('camp-van-2', 'armoredVanSE', 67.4, 48.6),
    lot('cont-1', 'container', 71.4, 52.0),
    lot('cont-2', 'container', 71.4, 55.6),
    lot('cont-3', 'container', 63.2, 57.6),
    pin('camp-gen', 'generator', 68.6, 58.4),
    pin('camp-ammo-1', 'ammo', 66.8, 53.4),
    pin('camp-ammo-2', 'ammo', 75.6, 48.2),
    pin('camp-spot-2', 'spotlight', 74.6, 44.4, {spot: {angle: -2.2, sweep: 0.8, speed: 0.48, len: 7}}),
    pin('camp-fire-3', 'fireBarrel', 61.8, 53.6),

    // ===================== CHỐT 3 · PHÒNG TUYẾN TRONG TRẠI (x 77.8–80.2) =====================
    ...fenceY('c3-fn', 78.8, 8.4, 27.6),
    lot('c3-bar-n', 'barrier', 78.6, 27.8),
    lot('c3-tower-b', 'tower', 78.2, 29.6),
    lot('barie-3', 'barie', 78.6, 31.4, {encounter: 'chot-3'}),
    lot('c3-tank-s', 'tankSE', 77.9, 40.2),
    ...fenceY('c3-fs', 78.8, 44.6, 60.6),
    lot('c3-bar-s', 'barrier', 78.6, 60.8),
    lot('c3-pit', 'gunPit', 75.2, 30.0),
    // sân tập trung, kho đạn, tháp canh, đèn pha
    lot('c3-tower-n', 'tower', 81.4, 25.4),
    lot('c3-tower-s', 'tower', 81.4, 47.2),
    lot('c3-tower-ne', 'tower', 87.6, 9.4),
    lot('c3-tower-se', 'tower', 87.6, 60.6),
    lot('depot-1', 'container', 82.8, 12.0),
    lot('depot-2', 'container', 82.8, 16.0),
    lot('tank-3', 'tank', 82.8, 9.5),
    lot('depot-3', 'container', 82.8, 52.0),
    lot('depot-4', 'container', 82.8, 56.0),
    lot('tent-9', 'tent', 84.0, 20.0),
    pin('c3-ammo', 'ammo', 88.0, 28.4),
    pin('c3-gen', 'generator', 87.8, 45.6),
    pin('c3-spot-1', 'spotlight', 85.4, 27.6, {spot: {angle: 1.0, sweep: 1.0, speed: 0.6, len: 8}}),
    pin('c3-spot-2', 'spotlight', 85.4, 46.4, {spot: {angle: -0.9, sweep: 1.0, speed: 0.52, len: 8}}),
    pin('c3-fire-1', 'brazier', 84.6, 32.6),
    pin('c3-fire-2', 'brazier', 84.6, 41.6),
    pin('c3-alarm', 'alarm', 81.0, 33.0, {phase: 0.9}),
    // hàng rào đông, chừa lối ra trên đại lộ
    ...fenceY('camp-e', 90.2, 8.4, 33.0),
    ...fenceY('camp-e2', 90.2, 41.0, 62.8),

    // ===================== D · QUẢNG TRƯỜNG CỔNG THÀNH =====================
    pin('lamp-d1', 'lamp', 92.4, 30.4), pin('lamp-d2', 'lamp', 92.4, 43.6),
    pin('lamp-d3', 'lamp', 99.0, 19.6), pin('lamp-d4', 'lamp', 99.0, 54.4),
    pin('lamp-d5', 'deadLamp', 95.6, 33.2), pin('lamp-d6', 'lamp', 95.6, 41.0),
    pin('fire-d1', 'brazier', 97.4, 32.6),
    pin('fire-d2', 'brazier', 97.4, 41.4),
    pin('fire-d3', 'fireBarrel', 93.0, 22.0),
    pin('fire-d4', 'barrelGroup', 93.2, 52.6),
    pin('hog-d1', 'hedgehog', 100.6, 31.6),
    pin('hog-d2', 'hedgehog', 100.6, 42.4),
    lot('van-gate', 'armoredVan', 96.6, 20.4),
    lot('crates-d1', 'crates', 92.0, 45.4),
    lot('wreck-d1', 'carWreck', 92.2, 55.6),
    lot('bar-gate-n', 'barrier', 102.4, 31.6),
    lot('bar-gate-s', 'barrier', 102.4, 41.0),
    pin('alarm-gate-n', 'alarm', 103.4, 33.2, {phase: 0.0}),
    pin('alarm-gate-s', 'alarm', 103.4, 41.0, {phase: 1.5}),
    lot('story-bridge', 'cargoDock', 101.0, 25.4),
    lot('story-tunnel', 'tunnelHatch', 100.6, 43.8),
    pin('tree-d1', 'treeBurnt', 96.0, 25.6), pin('tree-d2', 'tree', 96.4, 48.6),
    // tường thành và cổng
    ...[5.5, 9.05, 12.6, 16.15, 19.7, 23.25, 26.8, 30.35].map((y, i) => lot(`gate-wall-n${i}`, 'wall', 104.25, y)),
    lot('city-gate', 'gate', 104.0, 33.9),
    ...[40.1, 43.65, 47.2, 50.75, 54.3, 57.85, 61.4].map((y, i) => lot(`gate-wall-s${i}`, 'wall', 104.25, y)),
    pin('tree-out-d1', 'tree', 107.6, 18.0), pin('tree-out-d2', 'treeAutumn', 108.0, 52.0)
  ];
}
