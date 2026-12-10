import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CityMap,
  ENCOUNTER_ORDER,
  MAP_HEIGHT,
  MAP_WIDTH,
  MATERIALS,
  buildStage1Layout,
  occlusionRelation,
  sortIsometricDrawables
} from '../public/city-map.js';

test('expanded stage 1 ground layer builds asphalt, 3D curbs & corners, grass transitions, and crosswalks', () => {
  const {width, height, layers} = buildStage1Layout();
  assert.equal(width, MAP_WIDTH);
  assert.equal(height, MAP_HEIGHT);
  assert.ok(width >= 70 && height >= 44, 'map should be spacious enough for full urban blocks');

  const tiles = layers.ground.flat();
  const materials = new Set(tiles.map(t => t.material));
  assert.ok(materials.has(MATERIALS.ASPHALT));
  assert.ok(materials.has(MATERIALS.SIDEWALK));
  assert.ok(materials.has(MATERIALS.DIRT));
  assert.ok(materials.has(MATERIALS.GRASS));

  const curbTiles = tiles.filter(t => t.curbMask > 0);
  const cornerCurbs = tiles.filter(t => t.curbCorner > 0 || (t.curbMask & (t.curbMask - 1)) !== 0);
  const grassTransitions = tiles.filter(t => t.grassMask > 0);
  const crosswalks = tiles.filter(t => t.marking === 'crosswalkX' || t.marking === 'crosswalkY');
  const hazardTiles = tiles.filter(t => t.marking === 'hazard');

  assert.ok(curbTiles.length > 120);
  assert.ok(cornerCurbs.length > 16);
  assert.ok(grassTransitions.length > 30);
  assert.ok(crosswalks.length >= 24);
  assert.ok(hazardTiles.length >= 12);
});

test('architectural alignment: no two solid props clip into each other and buildings never spill onto asphalt roads', () => {
  const {layers} = buildStage1Layout();
  const props = layers.props;
  const eps = 0.02;

  for (let i = 0; i < props.length; i++) {
    for (let j = i + 1; j < props.length; j++) {
      const a = props[i], b = props[j];
      const overlapX = a.minX + eps < b.maxX && b.minX + eps < a.maxX;
      const overlapY = a.minY + eps < b.maxY && b.minY + eps < a.maxY;
      assert.equal(overlapX && overlapY, false, `Props overlap: ${a.id} and ${b.id}`);
    }
  }

  for (const b of props.filter(p => p.kind === 'building')) {
    for (let y = Math.floor(b.minY + 0.15); y <= Math.floor(b.maxY - 0.15); y++) {
      for (let x = Math.floor(b.minX + 0.15); x <= Math.floor(b.maxX - 0.15); x++) {
        const tile = layers.ground[y]?.[x];
        assert.notEqual(tile?.material, MATERIALS.ASPHALT, `Building ${b.id} spills onto asphalt at (${x},${y})`);
      }
    }
  }
});

test('collision layer allows sidewalks and boulevard while blocking building/wall/tree footprints and routing to gate', () => {
  const map = new CityMap({headless: true});
  assert.equal(map.blocked(map.markers.playerStart.x, map.markers.playerStart.y), false);
  assert.equal(map.blocked(map.markers.gateZone.x, map.markers.gateZone.y), false);

  const tree = map.props.find(p => p.id === 'demo-tree-1');
  assert.ok(tree);
  assert.equal(map.blocked(tree.x, tree.y), true);
  assert.equal(map.blocked(tree.x, tree.y - 1.1), false);
  assert.equal(map.blocked(tree.x, tree.y + 1.0), false);

  const wall = map.props.find(p => p.id === 'demo-wall-se');
  assert.ok(wall);
  assert.equal(map.blocked(wall.x, wall.y), true);
  assert.equal(map.blocked(wall.x, wall.y - 1.0), false);
  assert.equal(map.blocked(wall.x, wall.y + 1.0), false);

  // cổng chỉ tới được khi đã phá đủ 3 chốt
  assert.equal(map.routeToGate(), false);
  for (const id of ENCOUNTER_ORDER.slice(0, 3)) map.clearEncounter(id);
  assert.equal(map.routeToGate(), true);
  assert.ok(map.path.length > 90, 'đường từ xuất phát tới cổng dài cỡ cả map');
});

test('expanded map is ~2x the old 76×48 and has the stadium, the MU2026 camp and a branch in every zone', () => {
  assert.equal(MAP_WIDTH, 110);
  assert.equal(MAP_HEIGHT, 70);
  assert.ok(MAP_WIDTH * MAP_HEIGHT >= 2 * 76 * 48);
  const map = new CityMap({headless: true});
  const tiles = map.ground.flat();
  assert.ok(tiles.filter(t => t.material === MATERIALS.PITCH).length > 150, 'sân cỏ cháy');
  assert.ok(tiles.filter(t => t.material === MATERIALS.MUD).length > 800, 'bùn đất trại quân');
  const count = type => map.props.filter(p => p.type === type).length;
  assert.equal(count('stand') + count('standW'), 4, 'khán đài nguyên bắc + tây');
  assert.equal(count('standRuin') + count('standRuinE'), 4, 'khán đài sập nam + đông');
  assert.equal(count('floodlight'), 4);
  assert.ok(count('tent') >= 8);
  assert.ok(count('tower') >= 4);
  assert.ok(count('tank') + count('tankSE') >= 4);
  assert.ok(count('fence') + count('fenceSE') >= 30, 'hàng rào thép gai quanh trại');
  assert.ok(map.props.filter(p => p.spot).length >= 6, 'đèn pha quét');
  // rẽ nhánh: xuyên sân vận động (vào khe nam, ra khe đông) đi được; ở trại, cả khu lều lẫn bãi xe tăng đều tới chốt 3
  map.clearEncounter('chot-1');
  map.player = {x: 44.9, y: 31.0};
  assert.equal(map.routeTo(46.0, 19.0), true, 'vào sân cỏ qua khe khán đài nam');
  map.player = {x: 46.0, y: 19.0};
  assert.equal(map.routeTo(57.6, 18.0), true, 'ra khe khán đài đông');
  assert.ok(map.path.every(p => p.y < 26), 'đi ra phía đông, không vòng xuống đại lộ');
  map.clearEncounter('chot-2');
  for (const [from, label] of [[[70.0, 14.4], 'khu lều'], [[70.0, 51.0], 'bãi xe tăng']]) {
    map.player = {x: from[0], y: from[1]};
    assert.equal(map.routeTo(75.8, 37.0), true, label);
  }
});

test('checkpoints seal the whole map width until cleared; only the barrier gap opens', () => {
  const map = new CityMap({headless: true});
  for (const id of ENCOUNTER_ORDER.slice(0, 3)) {
    const {strip} = map.encounters[id];
    const mid = (strip.x0 + strip.x1) / 2;
    for (let y = 5.5; y < 65.5; y += 0.5) assert.equal(map.blocked(mid, y), true, `${id} kín ở y ${y}`);
    // không có đường vòng: từ trước chốt không tới được sau chốt
    const z = map.encounters[id].zone;
    map.player = {x: z.x, y: z.y};
    assert.equal(map.routeTo(strip.x1 + 1.2, 37), false, `${id} đóng`);
    map.clearEncounter(id);
    assert.equal(map.blocked(mid, 37), false);
    assert.equal(map.blocked(mid, 30), true, 'ngoài khe barie vẫn chặn');
    assert.equal(map.routeTo(strip.x1 + 1.2, 37), true, `${id} mở`);
  }
  // vùng vào trận chỉ tính cho chốt kế tiếp
  map.reset();
  const z2 = map.encounters['chot-2'].zone;
  map.player = {x: z2.x, y: z2.y};
  assert.equal(map.atEncounter(), null);
  const z1 = map.encounters['chot-1'].zone;
  map.player = {x: z1.x, y: z1.y + 2};
  assert.equal(map.atEncounter(), 'chot-1');
  map.snapToEncounter('chot-1');
  assert.deepEqual(map.player, {x: z1.x, y: z1.y});
});

test('depth occlusion places Ronaldo behind a tree/wall when north and in front when south', () => {
  const map = new CityMap({headless: true});
  const tree = map.props.find(p => p.id === 'demo-tree-1');
  assert.equal(occlusionRelation({x: tree.x, y: tree.y - 1.0}, tree), 'behind');
  assert.equal(occlusionRelation({x: tree.x, y: tree.y + 1.0}, tree), 'front');

  const wall = map.props.find(p => p.id === 'demo-wall-se');
  assert.equal(occlusionRelation({x: wall.maxX - 0.1, y: wall.minY - 0.5}, wall), 'behind');
  assert.equal(occlusionRelation({x: wall.minX + 0.1, y: wall.maxY + 0.5}, wall), 'front');

  const sortedBehind = sortIsometricDrawables([
    {id: 'wall', minX: wall.minX, maxX: wall.maxX, minY: wall.minY, maxY: wall.maxY, sortY: wall.x + wall.y},
    {id: 'ronaldo', minX: wall.maxX - 0.3, maxX: wall.maxX + 0.1, minY: wall.minY - 0.7, maxY: wall.minY - 0.3, sortY: wall.maxX + wall.minY - 0.6}
  ]);
  assert.deepEqual(sortedBehind.map(i => i.id), ['ronaldo', 'wall']);
});

test('stage 1 layout includes both sprite atlases, streetlamps, animated alarms, armored vans, spawns, and v1.6 gate landmarks', () => {
  const map = new CityMap({headless: true});
  // Đồ vật rời lấy từ atlas vẽ tay m1-props theo tên sprite, đủ các nhóm: nhà, xe, chướng ngại, lửa, đèn, cây
  assert.ok(map.props.every(p => typeof p.sprite === 'string'));
  for (const kind of ['building', 'vehicle', 'barrier', 'fire', 'lamp', 'tree', 'wall', 'gate', 'story']) {
    assert.ok(map.props.some(p => p.kind === kind), `thiếu nhóm đồ vật ${kind}`);
  }
  assert.ok(map.props.filter(p => p.type === 'grandHouse').length >= 4);
  assert.ok(map.props.filter(p => p.type === 'lamp').length >= 10);
  assert.ok(map.props.filter(p => p.type === 'armoredVan' || p.type === 'armoredVanSE').length >= 2);
  const alarms = map.layers.animated.filter(p => p.type === 'alarm');
  assert.ok(alarms.length >= 3);
  assert.equal(map.markers.enemySpawns.length, 11, '2 + 2 + 3 binh gác ở chốt + 4 ở cổng');
  assert.equal(map.props.filter(p => p.type === 'barie').length, 3);
  assert.ok(map.props.some(p => p.type === 'cargoDock'));
  assert.ok(map.props.some(p => p.type === 'tunnelHatch'));
  assert.ok(map.props.some(p => p.type === 'gate'));

  const t0 = map.alarmPulse(alarms[0], 0);
  const t1 = map.alarmPulse(alarms[0], 0.35);
  assert.notEqual(t0, t1);
});
