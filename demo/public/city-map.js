// Layered 2D isometric city map for Stage 1 (Manchester United — City Gate, 2046).
// Built in classic JX1 / Tiled layered style:
// 1. Auto-tiled isometric ground (asphalt, sidewalks, 3D curbs & corners, grass verges, crosswalks, variants)
// 2. Dual isometric sprite atlases (mu-urban-props.webp + mu-urban-props-2.webp) anchored by exact measured bottom vertex
// 3. Unified NW -> SE directional cast shadow pass + night blackout streetlamp & independent animated alarm pools
// 4. Topological isometric depth sorting (exact occlusion around trees, brick wall corners & buildings)
// 5. Explicit collision/walkability layer, BFS routing, enemy spawn markers, and v1.6 story landmarks (Cargo Bridge & Evac Tunnel)

export const MAP_WIDTH = 76;
export const MAP_HEIGHT = 48;
export const TILE_WIDTH = 96;
export const TILE_HEIGHT = 48;
const PROP_CELL = 320;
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
  gateZone: {x: 61.5, y: 22.8, label: 'Cổng thành phố MU'},
  cargoBridge: {x: 63.9, y: 13.7, label: 'Cầu hàng · Đội kỹ sư'},
  evacTunnel: {x: 63.9, y: 31.2, label: 'Đường hầm sơ tán'},
  occlusionTree: {x: 12.8, y: 26.8, label: 'Cây xanh thử che khuất'},
  occlusionWall: {x: 23.6, y: 28.2, label: 'Góc tường thử che khuất'},
  enemySpawns: [
    {id: 'enemy-1', x: 64.8, y: 21.6, label: 'Địch 1 · Xung kích'},
    {id: 'enemy-2', x: 64.8, y: 24.2, label: 'Địch 2 · Xung kích'},
    {id: 'enemy-3', x: 63.8, y: 19.4, label: 'Địch 3 · Sau lựa chọn'},
    {id: 'enemy-4', x: 63.8, y: 26.2, label: 'Địch 4 · Đợt cuối'}
  ]
});

// Measured pixel geometry from mu-urban-props.webp (atlas 1) & mu-urban-props-2.webp (atlas 2).
// Every rectangular structure snaps its exact bottom-most pixel (botX, botY) directly to screen(maxX, maxY),
// and computes drawW = ((wTiles + hTiles) * TILE_WIDTH / 2) / spanW so walls hug tile edges to the pixel.
export const PROP_TYPES = Object.freeze({
  house: {
    atlas: 1, cell: 0, flip: false, wTiles: 2.8, hTiles: 2.8,
    spanW: 0.606, botX: 0.491, botY: 0.897, solid: true,
    shadow: {rx: 1.9, ry: 1.05, ox: 28, oy: 10}, kind: 'building', label: 'Nhà gạch đỏ MU'
  },
  grandHouse: {
    atlas: 2, cell: 0, flip: false, wTiles: 3.1, hTiles: 3.1,
    spanW: 0.634, botX: 0.500, botY: 0.897, solid: true,
    shadow: {rx: 2.2, ry: 1.18, ox: 34, oy: 12}, kind: 'building', label: 'Tòa nhà góc 3 tầng MU'
  },
  workshop: {
    atlas: 1, cell: 1, flip: false, wTiles: 2.1, hTiles: 5.2,
    spanW: 0.941, botX: 0.284, botY: 0.897, solid: true,
    shadow: {rx: 2.2, ry: 1.15, ox: 30, oy: 11}, kind: 'building', label: 'Xưởng gạch MU'
  },
  workshopSE: {
    atlas: 1, cell: 1, flip: true, wTiles: 5.2, hTiles: 2.1,
    spanW: 0.941, botX: 0.284, botY: 0.897, solid: true,
    shadow: {rx: 2.2, ry: 1.15, ox: 30, oy: 11}, kind: 'building', label: 'Xưởng gạch MU'
  },
  gate: {
    atlas: 1, cell: 2, flip: false, wTiles: 1.0, hTiles: 6.2,
    spanW: 0.909, botX: 0.166, botY: 0.897, solid: true,
    shadow: {rx: 2.4, ry: 1.1, ox: 32, oy: 12}, kind: 'gate', label: 'Cổng thép MU'
  },
  tree: {
    atlas: 1, cell: 3, flip: false, wTiles: 0.56, hTiles: 0.56, fixedWidth: 248,
    spanW: 0.766, botX: 0.481, botY: 0.897, solid: true,
    shadow: {rx: 1.15, ry: 0.52, ox: 26, oy: 9}, kind: 'tree', label: 'Cây xanh đại lộ'
  },
  barrier: {
    atlas: 1, cell: 4, flip: false, wTiles: 0.55, hTiles: 2.6,
    spanW: 0.941, botX: 0.147, botY: 0.897, solid: true,
    shadow: {rx: 0.85, ry: 0.36, ox: 14, oy: 6}, kind: 'barrier', label: 'Rào chắn MU2026'
  },
  barrierSE: {
    atlas: 1, cell: 4, flip: true, wTiles: 2.6, hTiles: 0.55,
    spanW: 0.941, botX: 0.147, botY: 0.897, solid: true,
    shadow: {rx: 0.85, ry: 0.36, ox: 14, oy: 6}, kind: 'barrier', label: 'Rào chắn MU2026'
  },
  wall: {
    atlas: 1, cell: 5, flip: false, wTiles: 0.45, hTiles: 3.55,
    spanW: 0.941, botX: 0.119, botY: 0.897, solid: true,
    shadow: {rx: 1.1, ry: 0.42, ox: 18, oy: 7}, kind: 'wall', label: 'Tường gạch đỏ'
  },
  wallSE: {
    atlas: 1, cell: 5, flip: true, wTiles: 3.55, hTiles: 0.45,
    spanW: 0.941, botX: 0.119, botY: 0.897, solid: true,
    shadow: {rx: 1.1, ry: 0.42, ox: 18, oy: 7}, kind: 'wall', label: 'Tường gạch đỏ'
  },
  cargoDock: {
    atlas: 2, cell: 1, flip: false, wTiles: 1.8, hTiles: 4.6,
    spanW: 0.941, botX: 0.272, botY: 0.897, solid: true, animated: true,
    shadow: {rx: 2.0, ry: 0.95, ox: 26, oy: 10}, kind: 'story', label: 'Cầu hàng · Đội kỹ sư'
  },
  tunnelHatch: {
    atlas: 2, cell: 2, flip: false, wTiles: 2.6, hTiles: 2.8,
    spanW: 0.941, botX: 0.469, botY: 0.897, solid: true, animated: true,
    shadow: {rx: 1.55, ry: 0.72, ox: 22, oy: 8}, kind: 'story', label: 'Cửa hầm sơ tán'
  },
  lamp: {
    atlas: 2, cell: 3, flip: false, wTiles: 0.36, hTiles: 0.36, fixedWidth: 164,
    spanW: 0.241, botX: 0.431, botY: 0.897, solid: true, animated: true,
    shadow: {rx: 0.45, ry: 0.18, ox: 20, oy: 7}, kind: 'lamp', label: 'Đèn đường MU'
  },
  alarm: {
    atlas: 2, cell: 4, flip: false, wTiles: 0.48, hTiles: 0.48, fixedWidth: 172,
    spanW: 0.294, botX: 0.497, botY: 0.897, solid: true, animated: true,
    shadow: {rx: 0.46, ry: 0.20, ox: 20, oy: 7}, kind: 'alarm', label: 'Trụ còi báo động MU2026'
  },
  armoredVan: {
    atlas: 2, cell: 5, flip: false, wTiles: 1.5, hTiles: 2.4,
    spanW: 0.941, botX: 0.403, botY: 0.897, solid: true,
    shadow: {rx: 1.25, ry: 0.56, ox: 18, oy: 7}, kind: 'vehicle', label: 'Xe thiết giáp MU2026'
  },
  armoredVanSE: {
    atlas: 2, cell: 5, flip: true, wTiles: 2.4, hTiles: 1.5,
    spanW: 0.941, botX: 0.403, botY: 0.897, solid: true,
    shadow: {rx: 1.25, ry: 0.56, ox: 18, oy: 7}, kind: 'vehicle', label: 'Xe thiết giáp MU2026'
  }
});

export function project(x, y) {
  return {x: (x - y) * TILE_WIDTH / 2, y: (x + y) * TILE_HEIGHT / 2};
}

export function unproject(x, y) {
  return {x: x / TILE_WIDTH + y / TILE_HEIGHT, y: y / TILE_HEIGHT - x / TILE_WIDTH};
}

function hashTile(x, y) {
  return Math.abs((x * 37 + y * 53 + x * y * 13 + 7) % 6);
}

function baseMaterialAt(x, y) {
  // Grand 6-tile Manchester Main Boulevard running West -> East into the City Gate.
  const mainBoulevard = y >= 20 && y <= 25 && x >= 1 && x <= 74;
  // Three major cross-streets + Gate Service Road connecting Cargo Bridge (north) & Evac Tunnel (south).
  const westCross = x >= 16 && x <= 19 && y >= 4 && y <= 43;
  const parkCross = x >= 34 && x <= 37 && y >= 4 && y <= 43;
  const checkCross = x >= 50 && x <= 53 && y >= 6 && y <= 41;
  const gateCross = x >= 60 && x <= 62 && y >= 11 && y <= 34;
  // North & South back streets framing full urban blocks.
  const northStreet = y >= 8 && y <= 10 && x >= 3 && x <= 62;
  const southStreet = y >= 35 && y <= 37 && x >= 3 && x <= 62;

  if (mainBoulevard || westCross || parkCross || checkCross || gateCross || northStreet || southStreet) {
    return MATERIALS.ASPHALT;
  }

  // Wide paved sidewalks (2 tiles deep along the boulevard and cross-streets) + Gate Forecourt Plaza.
  const boulevardWalk = (y === 18 || y === 19 || y === 26 || y === 27) && x >= 2 && x <= 66;
  const crossWalk =
    ([14, 15, 20, 21, 32, 33, 38, 39, 48, 49, 54, 55].includes(x) && y >= 4 && y <= 43) ||
    ([59, 63, 64, 65].includes(x) && y >= 11 && y <= 34) ||
    ((y === 7 || y === 11 || y === 34 || y === 38) && x >= 3 && x <= 62);
  if (boulevardWalk || crossWalk) {
    // Dedicated grass tree-beds inset along the outer sidewalk edge for natural urban greenery.
    if (x === 12 && y === 26) return MATERIALS.GRASS;
    return MATERIALS.SIDEWALK;
  }

  // Urban pocket parks, courtyard gardens, and city outskirts.
  const southPark = x >= 22 && x <= 31 && y >= 28 && y <= 33;
  const northPark = x >= 40 && x <= 47 && y >= 15 && y <= 17;
  const westGarden = x >= 4 && x <= 13 && y >= 31 && y <= 33;
  const gateNorthYard = x >= 56 && x <= 58 && y >= 12 && y <= 17;
  const gateSouthYard = x >= 56 && x <= 58 && y >= 28 && y <= 33;
  const outskirts = x <= 2 || x >= 68 || y <= 3 || y >= 43;
  if (southPark || northPark || westGarden || gateNorthYard || gateSouthYard || outskirts) {
    return MATERIALS.GRASS;
  }

  // Cobble/packed earth building courtyards inside red-brick blocks.
  return MATERIALS.DIRT;
}

function roadMarkingAt(x, y, material) {
  if (material !== MATERIALS.ASPHALT) return null;
  // Yellow-black security hazard buffer directly in front of the MU City Gate.
  if ((x === 64 || x === 65) && y >= 20 && y <= 25) return 'hazard';

  const inCrossX = (x >= 16 && x <= 19) || (x >= 34 && x <= 37) || (x >= 50 && x <= 53) || (x >= 60 && x <= 62);
  const inBoulevard = y >= 20 && y <= 25;

  // Clean zebra crosswalks framing each intersection.
  if ([15, 20, 33, 38, 49, 54, 59].includes(x) && inBoulevard) return 'crosswalkX';
  if ((y === 19 || y === 26) && inCrossX) return 'crosswalkY';

  if (!(inCrossX && inBoulevard)) {
    // Boulevard centerline between lanes 22 and 23 (drawn cleanly on y = 22).
    if (y === 22 && x >= 3 && x <= 63 && x % 2 === 1 && ![15, 20, 33, 38, 49, 54, 59].includes(x)) return 'dashX';
    // Cross-street centerlines.
    if ([17, 35, 51].includes(x) && y >= 5 && y <= 42 && y % 2 === 0 && (y < 19 || y > 26)) return 'dashY';
    // Occasional cast-iron storm drain along curb lane.
    if (y === 25 && [8, 25, 43, 57].includes(x)) return 'manhole';
  }
  return null;
}

// Helper: define a prop by its exact top-left lot corner (x0, y0) so buildings & walls snap cleanly to grid lots.
function lot(id, type, x0, y0, extra = {}) {
  const def = PROP_TYPES[type];
  return {id, type, x: x0 + def.wTiles / 2, y: y0 + def.hTiles / 2, ...extra};
}

// Helper: define a centered point prop (tree, streetlamp, alarm tower) by exact foot coordinate (cx, cy).
function pin(id, type, cx, cy, extra = {}) {
  return {id, type, x: cx, y: cy, ...extra};
}

// Architecturally aligned Stage 1 Manchester United city blocks (76 x 48).
// Every building sits squarely inside its sidewalk-bounded parcel; every wall meets at exact 90-degree brick corners.
const STAGE1_PROPS = [
  // === BLOCK 1: WEST NORTH (x: 4..13, y: 12..17) ===
  lot('b-wn-grand', 'grandHouse', 10.6, 14.5),
  lot('b-wn-work', 'workshopSE', 4.6, 15.4),
  lot('b-wn-house', 'house', 5.0, 12.0),
  pin('tree-wn-1', 'tree', 9.2, 13.4),

  // === BLOCK 2: WEST SOUTH (x: 4..13, y: 28..33) + IMMEDIATE TREE OCCLUSION LANDMARK ===
  lot('b-ws-grand', 'grandHouse', 10.6, 28.2),
  lot('b-ws-work', 'workshopSE', 4.6, 28.3),
  pin('tree-ws-yard', 'tree', 6.4, 32.0),
  // Prominent oak right on the south sidewalk near spawn so player immediately tests behind/in-front occlusion!
  pin('demo-tree-1', 'tree', 12.8, 26.8),

  // === BLOCK 3: MID NORTH — MANCHESTER RED-BRICK ROW (x: 22..31, y: 12..17) ===
  lot('b-mn-1', 'house', 22.1, 14.8),
  lot('b-mn-2', 'house', 25.3, 14.8),
  lot('b-mn-grand', 'grandHouse', 28.6, 14.5),
  pin('tree-mn-1', 'tree', 23.8, 13.0),
  pin('tree-mn-2', 'tree', 27.6, 13.0),

  // === BLOCK 4: MID SOUTH — COURTYARD PARK & BRICK WALL CORNER OCCLUSION TEST (x: 22..31, y: 28..33) ===
  // Exact 90-degree brick corner wall (zero clipping into buildings!) with wide garden entry gap at x = 25.6..28.6.
  lot('demo-wall-se', 'wallSE', 22.0, 28.0),
  lot('demo-wall-sw', 'wall', 22.0, 28.45),
  pin('demo-tree-2', 'tree', 24.4, 30.2),
  pin('tree-park-2', 'tree', 27.2, 29.5),
  lot('b-ms-house', 'house', 28.9, 30.2),

  // === BLOCK 5: CHECKPOINT NORTH (x: 40..47, y: 12..17) ===
  lot('b-cn-work', 'workshopSE', 40.4, 12.2),
  pin('tree-cn-1', 'tree', 41.6, 16.4),
  pin('tree-cn-2', 'tree', 45.8, 16.2),
  lot('wall-cn-1', 'wallSE', 40.4, 17.3),

  // === BLOCK 6: CHECKPOINT SOUTH (x: 40..47, y: 28..33) ===
  lot('b-cs-grand', 'grandHouse', 40.4, 28.2),
  lot('b-cs-house', 'house', 44.4, 28.5),
  pin('tree-cs-1', 'tree', 43.2, 32.5),

  // === BLOCK 7: APPROACH TO GATE FLANKS (x: 56..58) ===
  pin('tree-gn-1', 'tree', 57.2, 14.5),
  pin('tree-gn-2', 'tree', 57.2, 17.2),
  pin('tree-gs-1', 'tree', 57.2, 28.4),
  pin('tree-gs-2', 'tree', 57.2, 31.6),

  // === OUTER SKYLINE BLOCKS (North y: 4..6, South y: 39..42) ===
  lot('sky-n1', 'house', 6.0, 4.0),
  lot('sky-n2', 'workshopSE', 9.6, 4.4),
  lot('sky-n3', 'grandHouse', 22.4, 3.8),
  lot('sky-n4', 'house', 26.6, 4.0),
  lot('sky-n5', 'workshopSE', 40.4, 4.4),
  lot('sky-n6', 'house', 46.2, 4.0),
  lot('sky-s1', 'house', 6.0, 39.0),
  lot('sky-s2', 'workshopSE', 10.0, 39.2),
  lot('sky-s3', 'house', 22.6, 39.0),
  lot('sky-s4', 'grandHouse', 27.6, 38.8),
  lot('sky-s5', 'workshopSE', 40.4, 39.2),
  lot('sky-s6', 'house', 46.2, 39.0),
  pin('tree-out-w1', 'tree', 2.4, 18.6),
  pin('tree-out-w2', 'tree', 2.4, 26.8),
  pin('tree-out-e1', 'tree', 69.5, 17.5),
  pin('tree-out-e2', 'tree', 69.5, 28.5),

  // === MANCHESTER CAST-IRON STREETLAMPS (2046 blackout: lit, flickering & unlit) ===
  pin('lamp-1', 'lamp', 8.2, 19.1, {lit: true, flicker: false}),
  pin('lamp-2', 'lamp', 14.8, 19.1, {lit: true, flicker: true}),
  pin('lamp-3', 'lamp', 21.2, 19.1, {lit: true, flicker: false}),
  pin('lamp-4', 'lamp', 32.8, 19.1, {lit: false, flicker: false}),
  pin('lamp-5', 'lamp', 39.2, 19.1, {lit: true, flicker: true}),
  pin('lamp-6', 'lamp', 48.8, 19.1, {lit: true, flicker: false}),
  pin('lamp-7', 'lamp', 55.2, 19.1, {lit: true, flicker: false}),
  pin('lamp-8', 'lamp', 8.2, 26.8, {lit: false, flicker: false}),
  pin('lamp-9', 'lamp', 21.0, 26.8, {lit: true, flicker: false}),
  pin('lamp-10', 'lamp', 32.8, 26.8, {lit: true, flicker: true}),
  pin('lamp-11', 'lamp', 39.2, 26.8, {lit: true, flicker: false}),
  pin('lamp-12', 'lamp', 55.2, 26.8, {lit: true, flicker: false}),

  // === MU2026 LOCKDOWN CHECKPOINT PROPS (Armored vans, sandbag barricades, siren towers) ===
  lot('van-check', 'armoredVanSE', 44.6, 19.4),
  lot('bar-mid-n', 'barrierSE', 30.0, 19.1),
  lot('bar-mid-s', 'barrierSE', 45.2, 26.7),
  pin('alarm-check', 'alarm', 49.0, 26.8, {phase: 0.5}),
  pin('alarm-mid', 'alarm', 38.4, 18.7, {phase: 1.9}),

  // === STAGE 1 CITY GATE FORTRESS & v1.6 STORY LANDMARKS (x: 60..67) ===
  // North flank: Cargo Bridge for Engineers (v1.6 Stage 1 choice #1)
  lot('story-bridge', 'cargoDock', 63.0, 11.4),
  // South flank: Concrete Evacuation Tunnel Portal for Civilians (v1.6 Stage 1 choice #2)
  lot('story-tunnel', 'tunnelHatch', 62.6, 29.8),

  // Armored patrol van & sandbag barricades guarding the gate forecourt
  lot('van-gate', 'armoredVan', 59.0, 15.8),
  lot('bar-gate-n', 'barrier', 63.8, 16.8),
  lot('bar-gate-s', 'barrier', 63.8, 26.8),

  // Flashing MU2026 lockdown siren towers flanking the City Gate
  pin('alarm-gate-n', 'alarm', 64.9, 19.0, {phase: 0.0}),
  pin('alarm-gate-s', 'alarm', 64.9, 26.9, {phase: 1.5}),

  // Fortified Brick Perimeter Walls seamlessly joining the MU Steel City Gate across the 6-tile boulevard!
  lot('gate-wall-n2', 'wall', 66.25, 12.8),
  lot('gate-wall-n1', 'wall', 66.25, 16.35),
  lot('city-gate', 'gate', 66.0, 19.9),
  lot('gate-wall-s1', 'wall', 66.25, 26.1),
  lot('gate-wall-s2', 'wall', 66.25, 29.65)
];

// Build the full 4-layer Stage 1 map data (pure JS, works in both Browser and Node tests).
export function buildStage1Layout() {
  const materials = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => baseMaterialAt(x, y)));

  const matAt = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return MATERIALS.GRASS;
    return materials[y][x];
  };

  // Layer 1: Ground tilemap with auto-tiled 3D curbs, corner bevels, grass verges, and road markings.
  const ground = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => {
      const material = materials[y][x];
      let curbMask = 0;
      let curbCorner = 0;
      let grassMask = 0;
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
      return {
        x, y, material,
        variant: hashTile(x, y),
        curbMask,
        curbCorner,
        grassMask,
        marking: roadMarkingAt(x, y, material)
      };
    }));

  // Layer 2: Props with exact ground footprint bounds.
  const props = STAGE1_PROPS.map(item => {
    const def = PROP_TYPES[item.type];
    const rx = def.wTiles / 2;
    const ry = def.hTiles / 2;
    return {
      ...def,
      ...item,
      rx,
      ry,
      minX: item.x - rx,
      maxX: item.x + rx,
      minY: item.y - ry,
      maxY: item.y + ry
    };
  });

  // Layer 3: Walkability & collision grid.
  const walkable = Array.from({length: MAP_HEIGHT}, (_, y) =>
    Array.from({length: MAP_WIDTH}, (_, x) => {
      if (x < 3 || y < 6 || x > 65 || y > 39) return false;
      const cx = x + 0.5, cy = y + 0.5;
      return !props.some(p => p.solid && Math.abs(cx - p.x) < p.rx + WALK_RADIUS && Math.abs(cy - p.y) < p.ry + WALK_RADIUS);
    }));

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    layers: {
      ground,
      props,
      walkable,
      animated: props.filter(p => p.animated),
      markers: STAGE1_MARKERS
    }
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

// Render one isometric ground tile with auto-tiled 3D curbs, corner stones, grass edges & crisp crosswalks.
function renderGroundTile(image, tile) {
  const canvas = document.createElement('canvas');
  canvas.width = TILE_WIDTH + 2;
  canvas.height = TILE_HEIGHT + 2;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const top = [cx, 1], right = [w - 1, cy], bottom = [cx, h - 1], left = [1, cy];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...top); ctx.lineTo(...right); ctx.lineTo(...bottom); ctx.lineTo(...left);
  ctx.closePath();
  ctx.clip();

  const halfW = image.width / 2;
  const halfH = image.height / 2;
  const patch = halfW * 0.45;
  const sx = (tile.material % 2) * halfW + ((tile.variant * 31) % 5) * (halfW - patch) / 5;
  const sy = Math.floor(tile.material / 2) * halfH + ((tile.variant * 19) % 5) * (halfH - patch) / 5;
  ctx.drawImage(image, sx, sy, patch, patch, 0, 0, w, h);

  // Consistent 2046 dusk-blackout grading with subtle per-tile variation to break repetition.
  const tints = ['#282c34', '#7d725f', '#46392a', '#324129'];
  ctx.fillStyle = tints[tile.material];
  ctx.globalAlpha = 0.27 + (tile.variant % 3) * 0.032;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;

  // Sidewalk flagstone seams.
  if (tile.material === MATERIALS.SIDEWALK) {
    ctx.strokeStyle = 'rgba(32, 26, 20, 0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.25); ctx.lineTo(w * 0.75, h * 0.75);
    ctx.moveTo(w * 0.75, h * 0.25); ctx.lineTo(w * 0.25, h * 0.75);
    ctx.stroke();
    if (tile.variant === 2) {
      ctx.strokeStyle = 'rgba(24, 20, 15, 0.40)';
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.44); ctx.lineTo(w * 0.50, h * 0.56); ctx.lineTo(w * 0.62, h * 0.49);
      ctx.stroke();
    }
  }

  // Asphalt wear & clean isometric road markings.
  if (tile.material === MATERIALS.ASPHALT) {
    if (tile.variant === 4) {
      ctx.fillStyle = 'rgba(16, 18, 24, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, cy + 2, 16, 7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tile.marking === 'dashX') {
      // Runs cleanly along the bottom-right (+x) lane seam of tile y=22.
      ctx.strokeStyle = 'rgba(228, 198, 122, 0.74)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.28, h * 0.56);
      ctx.lineTo(w * 0.58, h * 0.86);
      ctx.stroke();
    } else if (tile.marking === 'dashY') {
      // Runs cleanly along the bottom-left (+y) lane seam.
      ctx.strokeStyle = 'rgba(228, 198, 122, 0.68)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.72, h * 0.56);
      ctx.lineTo(w * 0.42, h * 0.86);
      ctx.stroke();
    } else if (tile.marking === 'crosswalkX') {
      // Crisp parallel zebra bars along the +x boulevard axis.
      ctx.strokeStyle = 'rgba(224, 216, 196, 0.54)';
      ctx.lineWidth = 4.6;
      for (const s of [-0.14, 0.06]) {
        ctx.beginPath();
        ctx.moveTo(w * (0.34 - s), h * (0.34 + s));
        ctx.lineTo(w * (0.64 - s), h * (0.64 + s));
        ctx.stroke();
      }
    } else if (tile.marking === 'crosswalkY') {
      // Crisp parallel zebra bars along the +y cross-street axis.
      ctx.strokeStyle = 'rgba(224, 216, 196, 0.54)';
      ctx.lineWidth = 4.6;
      for (const s of [-0.14, 0.06]) {
        ctx.beginPath();
        ctx.moveTo(w * (0.66 + s), h * (0.34 + s));
        ctx.lineTo(w * (0.36 + s), h * (0.64 + s));
        ctx.stroke();
      }
    } else if (tile.marking === 'hazard') {
      ctx.strokeStyle = 'rgba(232, 168, 62, 0.55)';
      ctx.lineWidth = 3.5;
      for (const s of [-18, -6, 6, 18]) {
        ctx.beginPath();
        ctx.moveTo(cx + s - 10, cy - 10);
        ctx.lineTo(cx + s + 10, cy + 10);
        ctx.stroke();
      }
    } else if (tile.marking === 'manhole') {
      ctx.fillStyle = '#2a2b2f';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 10, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6c6860';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // Raised 3D stone curbs & corner bevels wherever sidewalk meets asphalt.
  if (tile.material === MATERIALS.SIDEWALK && (tile.curbMask || tile.curbCorner)) {
    const drawCurbEdge = (p1, p2, raisedShadow) => {
      ctx.strokeStyle = raisedShadow ? '#9e927c' : '#b4a88f';
      ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke();
      ctx.strokeStyle = raisedShadow ? '#231f1a' : '#4a4339';
      ctx.lineWidth = raisedShadow ? 3.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1] + (raisedShadow ? 2 : 0));
      ctx.lineTo(p2[0], p2[1] + (raisedShadow ? 2 : 0));
      ctx.stroke();
    };
    if (tile.curbMask & 1) drawCurbEdge(top, right, false);
    if (tile.curbMask & 2) drawCurbEdge(right, bottom, true);
    if (tile.curbMask & 4) drawCurbEdge(bottom, left, true);
    if (tile.curbMask & 8) drawCurbEdge(left, top, false);

    const cornerStone = (pt) => {
      ctx.fillStyle = '#b9ad93';
      ctx.beginPath(); ctx.arc(pt[0], pt[1], 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#29241d'; ctx.lineWidth = 1.2; ctx.stroke();
    };
    if ((tile.curbMask & 3) === 3 || (tile.curbCorner & 1)) cornerStone(right);
    if ((tile.curbMask & 6) === 6 || (tile.curbCorner & 2)) cornerStone(bottom);
    if ((tile.curbMask & 12) === 12 || (tile.curbCorner & 4)) cornerStone(left);
    if ((tile.curbMask & 9) === 9 || (tile.curbCorner & 8)) cornerStone(top);
  }

  // Mossy grass & soil edge transitions.
  if (tile.grassMask) {
    const drawGrassVerge = (p1, p2) => {
      ctx.strokeStyle = 'rgba(64, 84, 40, 0.72)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...p1); ctx.lineTo(...p2); ctx.stroke();
      ctx.strokeStyle = 'rgba(104, 122, 62, 0.52)';
      ctx.lineWidth = 2.4;
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const bx = p1[0] + (p2[0] - p1[0]) * t;
        const by = p1[1] + (p2[1] - p1[1]) * t;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + (i % 2 ? 3 : -3), by - 3); ctx.stroke();
      }
    };
    if (tile.grassMask & 1) drawGrassVerge(top, right);
    if (tile.grassMask & 2) drawGrassVerge(right, bottom);
    if (tile.grassMask & 4) drawGrassVerge(bottom, left);
    if (tile.grassMask & 8) drawGrassVerge(left, top);
  }

  ctx.restore();
  return canvas;
}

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
    this.stageChoice = null; // null | 'engineers' | 'civilians' (v1.6 Stage 1 visual state)

    if (headless || typeof Image === 'undefined') {
      this.ready = Promise.resolve();
    } else {
      this.ready = Promise.all([
        load('mu-urban-ground.webp'),
        load('mu-urban-props.webp'),
        load('mu-urban-props-2.webp')
      ]).then(([groundImage, atlas1, atlas2]) => {
        this.groundImage = groundImage;
        this.atlases = {1: atlas1, 2: atlas2};
        this.buildTileCache();
      });
    }
    this.reset();
  }

  buildTileCache() {
    this.tileCache.clear();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const tile = this.ground[y][x];
        const key = `${tile.material}|${tile.variant}|${tile.curbMask}|${tile.curbCorner}|${tile.grassMask}|${tile.marking || ''}`;
        if (!this.tileCache.has(key)) {
          this.tileCache.set(key, renderGroundTile(this.groundImage, tile));
        }
        tile.cacheKey = key;
      }
    }
    this.fallbackGrass = Array.from({length: 6}, (_, variant) =>
      renderGroundTile(this.groundImage, {
        material: MATERIALS.GRASS, variant, curbMask: 0, curbCorner: 0, grassMask: 0, marking: null
      }));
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
  }

  setChoice(choice) {
    this.stageChoice = choice;
  }

  blocked(x, y) {
    if (x < 3 + WALK_RADIUS || y < 6 + WALK_RADIUS || x > 65.5 - WALK_RADIUS || y > 39.5 - WALK_RADIUS) {
      return true;
    }
    return this.props.some(prop =>
      prop.solid && Math.abs(x - prop.x) < prop.rx + WALK_RADIUS && Math.abs(y - prop.y) < prop.ry + WALK_RADIUS);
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

  // Layer 1 + Unified NW -> SE Shadow pass + Night blackout lamp/alarm light pools.
  paintGround(ctx, width, height, unit, time = 0) {
    ctx.fillStyle = '#222820';
    ctx.fillRect(0, 0, width, height);
    if (!this.tileCache.size) return;
    const scale = unit / REFERENCE_UNIT;
    const viewport = unproject(this.camera.x, this.camera.y);
    const span = Math.ceil(width / (TILE_WIDTH * scale) / 2 + height / (TILE_HEIGHT * scale) / 2) + 3;
    const minX = Math.floor(viewport.x - span), maxX = Math.ceil(viewport.x + span);
    const minY = Math.floor(viewport.y - span), maxY = Math.ceil(viewport.y + span);
    const w = TILE_WIDTH * scale, h = TILE_HEIGHT * scale;

    for (let y = minY; y < maxY; y++) {
      for (let x = minX; x < maxX; x++) {
        const at = this.screen({x: x + 0.5, y: y + 0.5}, width, height, unit);
        if (at.x + w / 2 < 0 || at.y + h / 2 < 0 || at.x - w / 2 > width || at.y - h / 2 > height) continue;
        const tile = this.ground[y]?.[x];
        const img = tile ? this.tileCache.get(tile.cacheKey) : this.fallbackGrass[hashTile(x, y)];
        if (img) ctx.drawImage(img, at.x - w / 2 - 1, at.y - h / 2 - 1, w + 2, h + 2);
      }
    }

    // Unified directional ground shadows (NW -> SE).
    ctx.save();
    for (const prop of this.props) {
      const pos = this.screen(prop, width, height, unit);
      if (pos.x + 340 * scale < 0 || pos.x - 340 * scale > width || pos.y + 160 * scale < 0 || pos.y - 340 * scale > height) continue;
      const sx = pos.x + prop.shadow.ox * scale;
      const sy = pos.y + prop.shadow.oy * scale;
      const rx = prop.shadow.rx * TILE_WIDTH * 0.44 * scale;
      const ry = prop.shadow.ry * TILE_HEIGHT * 0.44 * scale;
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, rx);
      grad.addColorStop(0, 'rgba(12, 10, 8, 0.52)');
      grad.addColorStop(0.65, 'rgba(12, 10, 8, 0.28)');
      grad.addColorStop(1, 'rgba(12, 10, 8, 0)');
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, ry / Math.max(1, rx));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Streetlamp & animated alarm ground light pools (no tile redraw).
    ctx.globalCompositeOperation = 'screen';
    for (const prop of this.props) {
      const pos = this.screen(prop, width, height, unit);
      if (pos.x + 260 * scale < 0 || pos.x - 260 * scale > width || pos.y + 200 * scale < 0 || pos.y - 260 * scale > height) continue;
      if (prop.type === 'lamp' && prop.lit) {
        const flick = prop.flicker ? (Math.sin(time * 19 + prop.x) > -0.78 ? 0.92 : 0.32) : 1;
        const r = 165 * scale;
        const glow = ctx.createRadialGradient(pos.x + 14 * scale, pos.y + 2 * scale, 0, pos.x + 14 * scale, pos.y + 2 * scale, r);
        glow.addColorStop(0, `rgba(255, 206, 122, ${(0.28 * flick).toFixed(3)})`);
        glow.addColorStop(0.55, `rgba(242, 174, 84, ${(0.10 * flick).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(242, 174, 84, 0)');
        ctx.save();
        ctx.translate(pos.x + 14 * scale, pos.y + 2 * scale);
        ctx.scale(1, 0.5);
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (prop.type === 'alarm') {
        const pulse = this.alarmPulse(prop, time);
        const r = (112 + pulse * 46) * scale;
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
        glow.addColorStop(0, `rgba(255, 72, 48, ${(0.14 + pulse * 0.36).toFixed(3)})`);
        glow.addColorStop(0.6, `rgba(220, 42, 32, ${(0.04 + pulse * 0.14).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(220, 42, 32, 0)');
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.scale(1, 0.5);
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (prop.type === 'cargoDock' && this.stageChoice === 'engineers') {
        const r = 190 * scale;
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
        glow.addColorStop(0, 'rgba(148, 255, 198, 0.38)');
        glow.addColorStop(1, 'rgba(148, 255, 198, 0)');
        ctx.save(); ctx.translate(pos.x, pos.y); ctx.scale(1, 0.5);
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      } else if (prop.type === 'tunnelHatch' && this.stageChoice === 'civilians') {
        const r = 180 * scale;
        const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r);
        glow.addColorStop(0, 'rgba(128, 255, 206, 0.42)');
        glow.addColorStop(1, 'rgba(128, 255, 206, 0)');
        ctx.save(); ctx.translate(pos.x, pos.y); ctx.scale(1, 0.5);
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();

    if (this.showLayers) {
      this.paintLayerInspector(ctx, width, height, unit, minX, maxX, minY, maxY);
    }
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

  // Layer 2: Exact bottom-vertex-locked sprites from both atlases + independent animated glows.
  drawables(ctx, width, height, unit, time = 0) {
    if (!this.atlases) return [];
    const scale = unit / REFERENCE_UNIT;
    return this.props.flatMap(prop => {
      const sheet = this.atlases[prop.atlas];
      if (!sheet) return [];

      // Exact screen width derived from world tile footprint (or fixedWidth for point objects like trees & lamps).
      const drawW = (prop.fixedWidth ?? ((prop.wTiles + prop.hTiles) * (TILE_WIDTH / 2) / prop.spanW)) * scale;
      const drawH = drawW;
      // Anchor the sprite's measured bottom-most ground pixel directly onto screen(maxX, maxY) (or center for trees/lamps).
      const anchorWorld = prop.fixedWidth ? {x: prop.x, y: prop.y} : {x: prop.maxX, y: prop.maxY};
      const anchorScreen = this.screen(anchorWorld, width, height, unit);
      const effBotX = prop.flip ? (1 - prop.botX) : prop.botX;
      const left = anchorScreen.x - drawW * effBotX;
      const top = anchorScreen.y - drawH * prop.botY;

      if (left + drawW < -40 || left > width + 40 || top + drawH < -40 || top > height + 40) return [];
      const centerScreen = this.screen(prop, width, height, unit);

      return [{
        id: prop.id,
        minX: prop.minX,
        maxX: prop.maxX,
        minY: prop.minY,
        maxY: prop.maxY,
        sortY: centerScreen.y,
        screenBox: {l: left, r: left + drawW, t: top, b: top + drawH},
        draw: () => {
          const sx = (prop.cell % 3) * PROP_CELL;
          const sy = Math.floor(prop.cell / 3) * PROP_CELL;
          ctx.save();
          if (prop.flip) {
            ctx.translate(left + drawW, top);
            ctx.scale(-1, 1);
            ctx.drawImage(sheet, sx, sy, PROP_CELL, PROP_CELL, 0, 0, drawW, drawH);
          } else {
            ctx.drawImage(sheet, sx, sy, PROP_CELL, PROP_CELL, left, top, drawW, drawH);
          }
          ctx.restore();

          // Independent animated emissive overlays (streetlamps, flashing siren beacons, activated v1.6 gate landmarks).
          if (prop.type === 'lamp' && prop.lit) {
            const flick = prop.flicker ? (Math.sin(time * 19 + prop.x) > -0.78 ? 1 : 0.34) : 1;
            const lx = left + drawW * 0.585;
            const ly = top + drawH * 0.36;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 38 * scale);
            g.addColorStop(0, `rgba(255, 234, 168, ${(0.95 * flick).toFixed(3)})`);
            g.addColorStop(0.35, `rgba(255, 190, 88, ${(0.45 * flick).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 190, 88, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(lx, ly, 38 * scale, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (prop.type === 'alarm') {
            const pulse = this.alarmPulse(prop, time);
            const ax = left + drawW * 0.50;
            const ay = top + drawH * 0.14;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, (24 + pulse * 34) * scale);
            g.addColorStop(0, `rgba(255, 196, 158, ${(0.55 + pulse * 0.45).toFixed(3)})`);
            g.addColorStop(0.32, `rgba(255, 56, 38, ${(0.34 + pulse * 0.64).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 36, 24, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(ax, ay, (24 + pulse * 34) * scale, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (prop.type === 'cargoDock') {
            const active = this.stageChoice === 'engineers';
            const blink = 0.5 + 0.5 * Math.sin(time * (active ? 6.5 : 2.8));
            const bx = left + drawW * 0.33, by = top + drawH * 0.34;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const g = ctx.createRadialGradient(bx, by, 0, bx, by, (active ? 44 : 22) * scale);
            g.addColorStop(0, active ? `rgba(136, 255, 198, ${(0.65 + blink * 0.35).toFixed(3)})` : `rgba(255, 206, 102, ${(0.45 + blink * 0.45).toFixed(3)})`);
            g.addColorStop(1, active ? 'rgba(136, 255, 198, 0)' : 'rgba(255, 206, 102, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(bx, by, (active ? 44 : 22) * scale, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (prop.type === 'tunnelHatch') {
            const active = this.stageChoice === 'civilians';
            const blink = 0.6 + 0.4 * Math.sin(time * (active ? 5.8 : 2.4));
            const gx = left + drawW * 0.62, gy = top + drawH * 0.34;
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, (active ? 46 : 24) * scale);
            g.addColorStop(0, `rgba(116, 255, 192, ${((active ? 0.85 : 0.48) * blink).toFixed(3)})`);
            g.addColorStop(1, 'rgba(116, 255, 192, 0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(gx, gy, (active ? 46 : 24) * scale, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }
      }];
    });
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
