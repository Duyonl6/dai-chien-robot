// Bản đồ màn 1 (Manchester United — Cổng thành, 2046), phong cách nhập vai 2.5D vẽ tay.
// 1. Nền liền một tấm (ground-painter.js): texture đất / đá lát / nhựa đường / cỏ khô / sân cỏ cháy / bùn trại vẽ tay
// 2. Đồ vật rời từ atlas m1-props.webp + m1-props2.webp (+ json đo chân hình thoi), có trạng thái (cổng, cầu hàng, hầm, barie)
// 3. Sắp chiều sâu topo, va chạm theo ô (lưới tra nhanh), đường BFS, 4 trận: 3 chốt chặn + cổng thành (v1.9)
// 4. Bố cục 110×70 ô ở stage1-layout.js: phố Stretford → sân vận động đổ nát → trại quân MU2026 → cổng thành

import {WORLD_PX, buildGroundCanvas, planScatter, hash2} from './ground-painter.js';
import {MAP_WIDTH, MAP_HEIGHT, BOUNDS, MATERIALS, PITCH_RECT, ENCOUNTER_GEOMETRY, STAGE1_MARKERS,
  baseMaterialAt, roadMarkingAt, placeProps} from './stage1-layout.js';

export {MAP_WIDTH, MAP_HEIGHT, MATERIALS, STAGE1_MARKERS, ENCOUNTER_GEOMETRY};
export const TILE_WIDTH = 96;
export const TILE_HEIGHT = 48;
const REFERENCE_UNIT = 132;
const WALK_SPEED = 7.4;
const WALK_RADIUS = 0.28;
export const ENCOUNTER_ORDER = Object.freeze(Object.keys(ENCOUNTER_GEOMETRY));

// sprite: tên trong m1-props.json / m1-props2.json; flip: lật ngang (đổi trục dài x <-> y).
// Công trình: chân hình thoi khớp đúng ô (wTiles theo trục x, hTiles theo trục y).
// Vật nhỏ (point): rộng cố định theo điểm ảnh ở tỉ lệ chuẩn, đặt theo tâm chân.
// light: nguồn sáng {color, r (ô), power, flicker, ox, oy (tỉ lệ trong ảnh)}; fire: có lửa động; spot: đèn pha quét.
const FIRE = {color: [255, 150, 64], r: 5.2, power: 1, flicker: 1};
const LAMP = {color: [255, 186, 100], r: 3.8, power: 0.8, flicker: 0.25};
const SPOT = {color: [236, 240, 255], r: 1.6, power: 0.55, flicker: 0};
export const PROP_TYPES = Object.freeze({
  house: {sprite: 'house', wTiles: 5.4, hTiles: 2.0, solid: true, kind: 'building', label: 'Dãy nhà gạch đỏ'},
  houseSE: {sprite: 'house', flip: true, wTiles: 2.0, hTiles: 5.4, solid: true, kind: 'building', label: 'Dãy nhà gạch đỏ'},
  grandHouse: {sprite: 'grand', wTiles: 3.6, hTiles: 3.0, solid: true, kind: 'building', label: 'Tòa góc 3 tầng'},
  grandHouseSE: {sprite: 'grand', flip: true, wTiles: 3.0, hTiles: 3.6, solid: true, kind: 'building', label: 'Tòa góc 3 tầng'},
  workshop: {sprite: 'workshop', wTiles: 5.4, hTiles: 2.0, solid: true, kind: 'building', label: 'Xưởng gạch cũ'},
  workshopSE: {sprite: 'workshop', flip: true, wTiles: 2.0, hTiles: 5.4, solid: true, kind: 'building', label: 'Xưởng gạch cũ'},
  pub: {sprite: 'pub', wTiles: 3.6, hTiles: 3.0, solid: true, kind: 'building', label: 'Quán rượu góc phố'},
  gate: {sprite: 'gate', openSprite: 'gateOpen', flip: true, wTiles: 1.5, hTiles: 6.2, solid: true, kind: 'gate', label: 'Cổng thành MU'},
  wall: {sprite: 'wall', flip: true, wTiles: 0.45, hTiles: 3.55, solid: true, kind: 'wall', label: 'Tường thành gạch'},
  wallSE: {sprite: 'wall', wTiles: 3.55, hTiles: 0.45, solid: true, kind: 'wall', label: 'Tường thành gạch'},
  cargoDock: {sprite: 'dock', openSprite: 'dockDown', flip: true, wTiles: 1.4, hTiles: 4.6, solid: true, kind: 'story', animated: true, label: 'Cầu hàng · Đội kỹ sư'},
  tunnelHatch: {sprite: 'tunnel', openSprite: 'tunnelOpen', wTiles: 2.5, hTiles: 3.0, solid: true, kind: 'story', animated: true, label: 'Cửa hầm sơ tán'},
  // Sân vận động đổ nát
  stand: {sprite: 'stand', wTiles: 7.0, hTiles: 2.8, solid: true, kind: 'building', light: {...FIRE, r: 3.2, power: 0.6, ox: 0.44, oy: 0.52}, label: 'Khán đài sân vận động'},
  standW: {sprite: 'stand', flip: true, wTiles: 2.8, hTiles: 7.0, solid: true, kind: 'building', light: {...FIRE, r: 3.2, power: 0.6, ox: 0.44, oy: 0.52}, label: 'Khán đài sân vận động'},
  standRuin: {sprite: 'standRuin', wTiles: 7.0, hTiles: 2.8, solid: true, kind: 'ruin', label: 'Khán đài sập'},
  standRuinE: {sprite: 'standRuin', flip: true, wTiles: 2.8, hTiles: 7.0, solid: true, kind: 'ruin', label: 'Khán đài sập'},
  floodlight: {sprite: 'floodlight', point: 150, wTiles: 0.9, hTiles: 0.9, solid: true, kind: 'lamp', label: 'Cột đèn pha sân vận động đã tắt'},
  goal: {sprite: 'goal', point: 150, wTiles: 0.7, hTiles: 0.7, solid: true, kind: 'debris', label: 'Khung cầu môn cong vênh'},
  seats: {sprite: 'seats', point: 120, wTiles: 0.8, hTiles: 0.8, solid: true, kind: 'debris', label: 'Đống ghế khán đài'},
  girder: {sprite: 'girder', point: 150, wTiles: 0.9, hTiles: 0.9, solid: true, kind: 'debris', label: 'Dầm thép gãy'},
  scoreboard: {sprite: 'scoreboard', point: 170, wTiles: 1.0, hTiles: 1.0, solid: true, kind: 'debris', label: 'Bảng tỉ số vỡ'},
  // Trại quân MU2026
  tent: {sprite: 'tent', flip: true, wTiles: 3.0, hTiles: 2.4, solid: true, kind: 'building', light: {...LAMP, r: 2.2, power: 0.45, oy: 0.55}, label: 'Lều quân sự MU2026'},
  tower: {sprite: 'tower', wTiles: 1.6, hTiles: 1.6, solid: true, kind: 'tower', spot: {angle: 2.6, sweep: 0.8, speed: 0.5, len: 7}, label: 'Tháp canh MU2026'},
  spotlight: {sprite: 'spotlight', point: 110, wTiles: 0.8, hTiles: 0.8, solid: true, kind: 'lamp', label: 'Đèn pha di động'},
  fence: {sprite: 'fence', wTiles: 3.2, hTiles: 0.4, solid: true, kind: 'fence', label: 'Hàng rào thép gai'},
  fenceSE: {sprite: 'fence', flip: true, wTiles: 0.4, hTiles: 3.2, solid: true, kind: 'fence', label: 'Hàng rào thép gai'},
  tank: {sprite: 'tank', wTiles: 4.0, hTiles: 2.2, solid: true, kind: 'vehicle', label: 'Xe tăng MU2026'},
  tankSE: {sprite: 'tank', flip: true, wTiles: 2.2, hTiles: 4.0, solid: true, kind: 'vehicle', label: 'Xe tăng MU2026'},
  barie: {sprite: 'barie', openSprite: 'barieOpen', flip: true, wTiles: 1.4, hTiles: 8.6, solid: false, kind: 'checkpoint', label: 'Barie chốt MU2026'},
  container: {sprite: 'container', wTiles: 3.6, hTiles: 1.4, solid: true, kind: 'depot', label: 'Container quân sự'},
  generator: {sprite: 'generator', point: 104, wTiles: 0.7, hTiles: 0.7, solid: true, kind: 'depot', label: 'Máy phát điện'},
  ammo: {sprite: 'ammo', point: 112, wTiles: 0.8, hTiles: 0.8, solid: true, kind: 'depot', label: 'Chồng thùng đạn'},
  gunPit: {sprite: 'gunPit', wTiles: 1.8, hTiles: 1.8, solid: true, kind: 'barrier', label: 'Ụ súng bao cát'},
  // Đồ cũ (bản 09/12)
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
export {SPOT};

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

const STAGE1_PROPS = placeProps(PROP_TYPES);

// Dải chặn của chốt chưa phá (cả dải), hoặc phần ngoài khe barie (luôn chặn).
export function stripBlocks(strip, cleared, x, y, r = WALK_RADIUS) {
  if (!strip || x + r <= strip.x0 || x - r >= strip.x1) return false;
  return !cleared || y - r < strip.y0 || y + r > strip.y1;
}

function outOfBounds(x, y, r = WALK_RADIUS) {
  return x < BOUNDS.minX + r || y < BOUNDS.minY + r || x > BOUNDS.maxX - r || y > BOUNDS.maxY - r;
}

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
  const propGrid = buildPropGrid(props);

  // Lớp đi được tĩnh (chốt coi như đóng): chỉ để xem lớp và kiểm thử
  const walkable = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => {
      const cx = x + 0.5, cy = y + 0.5;
      if (outOfBounds(cx, cy)) return false;
      if (Object.values(ENCOUNTER_GEOMETRY).some(g => stripBlocks(g.strip, false, cx, cy))) return false;
      return !gridHit(propGrid, props, cx, cy, false);
    }));

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    layers: {ground, props, walkable, propGrid, animated: props.filter(p => p.animated), markers: STAGE1_MARKERS}
  };
}

// Lưới tra nhanh: mỗi ô giữ chỉ số các đồ vật đặc mà chân (nở thêm bán kính đi) chạm tới.
function buildPropGrid(props) {
  const grid = Array.from({length: MAP_WIDTH * MAP_HEIGHT}, () => []);
  props.forEach((p, i) => {
    if (!p.solid) return;
    const x0 = Math.max(0, Math.floor(p.minX - WALK_RADIUS)), x1 = Math.min(MAP_WIDTH - 1, Math.floor(p.maxX + WALK_RADIUS));
    const y0 = Math.max(0, Math.floor(p.minY - WALK_RADIUS)), y1 = Math.min(MAP_HEIGHT - 1, Math.floor(p.maxY + WALK_RADIUS));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * MAP_WIDTH + x].push(i);
  });
  return grid;
}

function gridHit(grid, props, x, y, gateOpen) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= MAP_WIDTH || cy >= MAP_HEIGHT) return false;
  for (const i of grid[cy * MAP_WIDTH + cx]) {
    const p = props[i];
    if (p.type === 'gate' && gateOpen) continue;
    if (Math.abs(x - p.x) < p.rx + WALK_RADIUS && Math.abs(y - p.y) < p.ry + WALK_RADIUS) return true;
  }
  return false;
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

const GROUND_FILES = {dirt: ['m1-dat.webp', 'm1-dat-2.webp'], cobble: ['m1-da-lat.webp'], asphalt: ['m1-nhua.webp'], grass: ['m1-co.webp'],
  pitch: ['m1-san-co.webp'], mud: ['m1-bun-trai.webp']};
const OPTIONAL_GROUND = new Set(['pitch', 'mud']);

export class CityMap {
  constructor({headless = false} = {}) {
    const built = buildStage1Layout();
    this.width = built.width;
    this.height = built.height;
    this.layers = built.layers;
    this.ground = built.layers.ground;
    this.props = built.layers.props;
    this.walkable = built.layers.walkable;
    this.propGrid = built.layers.propGrid;
    this.markers = built.layers.markers;
    this.encounters = ENCOUNTER_GEOMETRY;
    this.cleared = new Set();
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
      // ảnh mới của bản mở rộng nạp kiểu "có thì dùng": thiếu ảnh nào thì món đó tạm không vẽ, game vẫn chạy
      const optional = promise => promise.catch(() => null);
      this.ready = Promise.all([
        Promise.all(entries.map(([key, files]) => Promise.all(files.map(f => OPTIONAL_GROUND.has(key) ? optional(load(f)) : load(f))))),
        load('m1-vet.webp'), loadJson('m1-vet.json'),
        load('m1-props.webp'), loadJson('m1-props.json'),
        optional(load('m1-props2.webp')), optional(loadJson('m1-props2.json')),
        optional(load('m1-vet2.webp')), optional(loadJson('m1-vet2.json')),
        // đồ vật đi phố vẽ bằng Flow (đợt 6): thùng vỡ, xe hỏng 3 mức, rương, đống đổ nát, xe tiếp tế, dân
        optional(load('m1-pho.webp')), optional(loadJson('m1-pho.json'))
      ]).then(([groundImages, decalSheet, decalMeta, propSheet, propMeta, propSheet2, propMeta2, decalSheet2, decalMeta2, propSheet3, propMeta3]) => {
        const textures = Object.fromEntries(entries.map(([key], i) => [key, groundImages[i].filter(Boolean)]));
        const cut = (sheet, meta) => Object.entries(meta || {}).map(([name, m]) => {
          const c = document.createElement('canvas');
          c.width = m.w; c.height = m.h;
          c.getContext('2d').drawImage(sheet, m.x, m.y, m.w, m.h, 0, 0, m.w, m.h);
          return {img: c, kind: name.split('-')[0]};
        });
        const decals = [...cut(decalSheet, decalMeta), ...(decalSheet2 ? cut(decalSheet2, decalMeta2) : [])];
        this.groundCanvas = buildGroundCanvas({
          ground: this.ground, width: this.width, height: this.height, materials: MATERIALS,
          textures, scatter: this.scatter, pitch: PITCH_RECT,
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
        // gộp hai atlas: mỗi mục nhớ tờ ảnh của nó
        this.propMeta = {};
        for (const [name, m] of Object.entries(propMeta)) this.propMeta[name] = {...m, sheet: propSheet};
        if (propSheet2 && propMeta2) for (const [name, m] of Object.entries(propMeta2)) this.propMeta[name] = {...m, sheet: propSheet2};
        if (propSheet3 && propMeta3) for (const [name, m] of Object.entries(propMeta3)) this.propMeta[name] = {...m, sheet: propSheet3};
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
    this.facing = {x: 1, y: 0};   // hướng nhìn theo ô (đấm ngoài phố trúng vật trước mặt)
    this.freeRoam = true;
    this.stageChoice = null;
    this.gateOpen = false;
    this.cleared = new Set();
  }

  // ---- Trận dọc đường (v1.9) ----
  activeEncounter() {
    return ENCOUNTER_ORDER.find(id => !this.cleared.has(id)) ?? null;
  }

  // Trận phải đánh nếu Ronaldo đang đứng trong vùng vào trận của chốt kế tiếp
  atEncounter() {
    const id = this.activeEncounter();
    if (!id) return null;
    const t = this.encounters[id].trigger, p = this.player;
    return p.x >= t.x0 && p.x <= t.x1 && p.y >= t.y0 && p.y <= t.y1 ? id : null;
  }

  // Đưa Ronaldo vào đúng chỗ đứng đánh của trận
  snapToEncounter(id) {
    const z = this.encounters[id].zone;
    this.player = {x: z.x, y: z.y};
    this.path = [];
    this.walking = false;
  }

  clearEncounter(id) {
    this.cleared.add(id);
    if (id === 'cong') this.gateOpen = true;
  }

  isCleared(id) {
    return this.cleared.has(id);
  }

  routeToObjective() {
    const id = this.activeEncounter();
    if (!id) return false;
    const z = this.encounters[id].zone;
    return this.routeTo(z.x, z.y);
  }

  setChoice(choice) {
    this.stageChoice = choice;
  }

  blocked(x, y) {
    if (outOfBounds(x, y)) return true;
    for (const id of ENCOUNTER_ORDER) {
      if (stripBlocks(this.encounters[id].strip, this.cleared.has(id), x, y)) return true;
    }
    if (this.extraBlock?.(x, y)) return true;   // đồ vật phố: thùng, xe hỏng, đống đổ nát, rương, xe tiếp tế
    return gridHit(this.propGrid, this.props, x, y, this.gateOpen);
  }

  // Có vật đặc che giữa hai điểm không (đèn pin lính tuần không chiếu xuyên nhà, tường).
  sightBlocked(x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.5);
    for (let i = 1; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (gridHit(this.propGrid, this.props, x, y, this.gateOpen)) return true;
    }
    return false;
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

  move(dt, horizontal, vertical, speed = 1) {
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
    const step = horizontal || vertical ? WALK_SPEED * speed * dt : Math.min(len, WALK_SPEED * speed * dt);
    const nx = this.player.x + dx * step / len;
    const ny = this.player.y + dy * step / len;
    const before = {...this.player};
    if (!this.blocked(nx, this.player.y)) this.player.x = nx;
    if (!this.blocked(this.player.x, ny)) this.player.y = ny;
    const deltaX = this.player.x - before.x;
    const deltaY = this.player.y - before.y;
    this.walking = Math.abs(deltaX) + Math.abs(deltaY) > 1e-5;
    if (this.walking) {
      this.walkClock += dt * speed;
      const m = Math.hypot(deltaX, deltaY);
      this.facing = {x: deltaX / m, y: deltaY / m};
      if (Math.abs(deltaX - deltaY) > 0.001) this.facingLeft = deltaX < deltaY;
    } else {
      this.path.length = 0;
    }
  }

  atGate() {
    return this.atEncounter() === 'cong';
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
    if (prop.type === 'barie') return this.cleared.has(prop.encounter);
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
            ctx.drawImage(meta.sheet, meta.x, meta.y, meta.w, meta.h, 0, 0, drawW, drawH);
          } else {
            ctx.drawImage(meta.sheet, meta.x, meta.y, meta.w, meta.h, left, top, drawW, drawH);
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
      if (prop.spot) {
        // đèn pha quét: vũng sáng trên đất chạy qua lại, tia sáng từ đầu đèn tới vũng
        const sp = prop.spot, seed = prop.x * 1.3 + prop.y * 0.7;
        const a = sp.angle + Math.sin(time * sp.speed + seed) * sp.sweep;
        const tip = this.screen({x: prop.x + Math.cos(a) * sp.len, y: prop.y + Math.sin(a) * sp.len}, width, height, unit);
        const rect = this.spriteRect(prop, width, height, unit);
        const src = rect ? {x: rect.left + rect.drawW * 0.5, y: rect.top + rect.drawH * 0.1} : this.screen(prop, width, height, unit);
        const pr = SPOT.r * TILE_WIDTH * 0.62 * scale;
        const onScreen = [tip, src].some(q => q.x > -pr && q.x < width + pr && q.y > -pr && q.y < height + pr);
        if (onScreen) out.push({x: tip.x, y: tip.y, sx: src.x, sy: src.y, r: pr, color: SPOT.color, power: SPOT.power, cone: true, prop});
      }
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
