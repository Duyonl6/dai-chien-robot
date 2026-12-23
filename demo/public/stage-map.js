// Bản đồ Màn 2 và Màn 3 dựng theo dữ liệu bố cục. city-map.js bị khoá và gắn với Màn 1, nên lớp này kế thừa CityMap,
// giữ nguyên phần chiếu, đi lại, tìm đường, vẽ nền và vẽ đồ vật; chỉ thay dữ liệu và các hàm đọc hằng số Màn 1.
import {CityMap, MATERIALS, project, stripBlocks} from './city-map.js';
import {WORLD_PX, buildGroundCanvas, planScatter} from './ground-painter.js';
import {STAGE_PROP_TYPES} from './stage-props.js';

const WALK_RADIUS = 0.28;
const {ASPHALT, SIDEWALK, DIRT, GRASS} = MATERIALS;
const hash = (x, y) => Math.abs((x * 37 + y * 53 + x * y * 13 + 7) % 6);

// layout: {id, width, height, bounds, start, material(x,y), marking(x,y,m), props[], zones{}, order[], markers, textures, filter, paint(ctx, px, imgs), images{}}
export function buildStageLayout(layout) {
  const {width: W, height: H} = layout;
  const materials = Array.from({length: H}, (_, y) => Array.from({length: W}, (_, x) => layout.material(x, y)));
  const matAt = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? GRASS : materials[y][x];
  const ground = materials.map((row, y) => row.map((material, x) => {
    let curbMask = 0, curbCorner = 0, grassMask = 0;
    if (material === SIDEWALK) {
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { if (matAt(x + dx, y + dy) === ASPHALT) curbMask |= 1 << i; });
      [[1, -1, 1, 2], [1, 1, 2, 4], [-1, 1, 4, 8], [-1, -1, 8, 1]].forEach(([dx, dy, a, b], i) => {
        if (!(curbMask & a) && !(curbMask & b) && matAt(x + dx, y + dy) === ASPHALT) curbCorner |= 1 << i;
      });
    }
    if (material === SIDEWALK || material === DIRT)
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], i) => { if (matAt(x + dx, y + dy) === GRASS) grassMask |= 1 << i; });
    return {x, y, material, variant: hash(x, y), curbMask, curbCorner, grassMask, marking: layout.marking?.(x, y, material) ?? null};
  }));
  const props = layout.props.map(item => {
    const def = STAGE_PROP_TYPES[item.type];
    if (!def) throw new Error('Đồ vật lạ trên bản đồ: ' + item.type);
    const rx = (item.wTiles ?? def.wTiles) / 2, ry = (item.hTiles ?? def.hTiles) / 2;
    return {...def, ...item, rx, ry, minX: item.x - rx, maxX: item.x + rx, minY: item.y - ry, maxY: item.y + ry};
  });
  return {ground, props};
}

const load = name => { const im = new Image(); im.src = new URL('./assets/' + name, import.meta.url).href; return im.decode().then(() => im); };
const json = name => fetch(new URL('./assets/' + name, import.meta.url).href).then(r => { if (!r.ok) throw new Error(name); return r.json(); });
const optional = p => p.catch(() => null);
const GROUND = {dirt: ['m1-dat.webp', 'm1-dat-2.webp'], cobble: ['m1-da-lat.webp'], asphalt: ['m1-nhua.webp'], grass: ['m1-co.webp'], pitch: ['m1-san-co.webp'], mud: ['m1-bun-trai.webp']};

export class StageMap extends CityMap {
  constructor(layout, {headless = false} = {}) {
    super({headless: true});
    this.layout = layout;
    const built = buildStageLayout(layout);
    this.width = layout.width; this.height = layout.height;
    this.ground = built.ground; this.props = built.props;
    this.propGrid = this.buildGrid();
    this.markers = {enemySpawns: [], ...layout.markers, playerStart: layout.start};
    this.encounters = layout.zones;
    this.order = layout.order ?? Object.keys(layout.zones);
    this.walkable = this.ground.map((row, y) => row.map((_, x) => !this.outside(x + 0.5, y + 0.5) && !this.hitProp(x + 0.5, y + 0.5)));
    this.layers = {ground: this.ground, props: this.props, walkable: this.walkable, propGrid: this.propGrid, animated: this.props.filter(p => p.animated), markers: this.markers};
    this.tileCache = new Map();
    this.scatter = planScatter(this.ground, this.width, this.height, MATERIALS,
      this.props.filter(p => p.fire).map(p => ({x: p.x + 0.4, y: p.y + 0.5, size: p.kind === 'vehicle' ? 3.6 : 2.2})));
    this.reset();
    this.ready = headless || typeof Image === 'undefined' ? Promise.resolve() : this.loadArt();
  }
  buildGrid() {
    const grid = Array.from({length: this.width * this.height}, () => []);
    this.props.forEach((p, i) => {
      if (!p.solid) return;
      const x0 = Math.max(0, Math.floor(p.minX - WALK_RADIUS)), x1 = Math.min(this.width - 1, Math.floor(p.maxX + WALK_RADIUS));
      const y0 = Math.max(0, Math.floor(p.minY - WALK_RADIUS)), y1 = Math.min(this.height - 1, Math.floor(p.maxY + WALK_RADIUS));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y * this.width + x].push(i);
    });
    return grid;
  }
  async loadArt() {
    const {layout} = this, files = {...GROUND, ...layout.textures};
    const [grounds, extras, atlases, decalSets] = await Promise.all([
      Promise.all(Object.entries(files).map(async ([k, list]) => [k, (await Promise.all(list.map(f => optional(load(f))))).filter(Boolean)])),
      Promise.all(Object.entries(layout.images ?? {}).map(async ([k, f]) => [k, await optional(load(f))])),
      Promise.all(['m1-props', 'm1-props2', 'm1-pho', ...(layout.atlases ?? [])].map(async n => [await optional(load(n + '.webp')), await optional(json(n + '.json'))])),
      Promise.all(['m1-vet', 'm1-vet2'].map(async n => [await optional(load(n + '.webp')), await optional(json(n + '.json'))]))
    ]);
    const textures = Object.fromEntries(grounds);
    // Vân riêng của màn chưa có thì dùng vân Màn 1 cùng loại.
    for (const [k, list] of Object.entries(GROUND)) if (!textures[k]?.length) textures[k] = (await Promise.all(list.map(f => optional(load(f))))).filter(Boolean);
    const decals = decalSets.flatMap(([sheet, meta]) => !sheet || !meta ? [] : Object.entries(meta).map(([name, m]) => {
      const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
      c.getContext('2d').drawImage(sheet, m.x, m.y, m.w, m.h, 0, 0, m.w, m.h);
      const kind = name.split('-')[0];
      return {img: c, kind: kind === 'ash' ? 'scorch' : ['glass', 'paper', 'leaves'].includes(kind) ? 'debris' : kind};
    })).filter(d => d.kind !== 'oil');
    this.groundCanvas = buildGroundCanvas({ground: this.ground, width: this.width, height: this.height, materials: MATERIALS, textures, scatter: this.scatter, decals});
    const g = this.groundCanvas.getContext('2d');
    layout.paint?.(g, WORLD_PX, Object.fromEntries(extras));
    g.filter = layout.filter ?? 'contrast(1.25) saturate(0.78) hue-rotate(7deg) brightness(1.26)';
    g.drawImage(this.groundCanvas, 0, 0);
    g.filter = 'none';
    this.tileCache.set('ground', this.groundCanvas);
    this.outsideFill = true;
    this.propMeta = {};
    for (const [sheet, meta] of atlases) if (sheet && meta) { this.propSheet ??= sheet; for (const [n, m] of Object.entries(meta)) this.propMeta[n] = {...m, sheet}; }
  }

  reset() {
    super.reset();
    if (!this.layout) return;   // gọi từ hàm dựng của CityMap
    this.gateOpen = this.layout.gateOpen ?? false;
    for (const p of this.props) if (p.states) this.setState(p.id, p.state ?? Object.keys(p.states)[0]);
  }
  setState(id, state) {
    const p = this.props.find(q => q.id === id);
    if (!p?.states?.[state]) return false;
    p.current = state;
    p.sprite = p.states[state];
    p.light = p.stateLight?.[state] ?? undefined;
    return true;
  }
  propOpen(prop) { return prop.type === 'barieSE' ? this.cleared.has(prop.encounter) : super.propOpen(prop); }
  prop(id) { return this.props.find(q => q.id === id) ?? null; }

  activeEncounter() { return this.order?.find(id => !this.cleared.has(id)) ?? null; }
  clearEncounter(id) { this.cleared.add(id); }
  routeToObjective() {
    const id = this.activeEncounter();
    if (!id) return false;
    const z = this.encounters[id].zone;
    return this.routeTo(z.x, z.y);
  }
  outside(x, y, r = WALK_RADIUS) {
    const b = this.layout.bounds;
    return x < b.minX + r || y < b.minY + r || x > b.maxX - r || y > b.maxY - r;
  }
  hitProp(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= this.width || cy >= this.height) return false;
    for (const i of this.propGrid[cy * this.width + cx]) {
      const p = this.props[i];
      if (p.type === 'gate' && this.gateOpen) continue;
      if (Math.abs(x - p.x) < p.rx + WALK_RADIUS && Math.abs(y - p.y) < p.ry + WALK_RADIUS) return true;
    }
    return false;
  }
  // Dải chặn chạy theo trục x (Màn 2) hoặc trục y (Màn 3, strip.axis === 'y').
  stripHit(strip, cleared, x, y) {
    if (!strip) return false;
    if (strip.axis !== 'y') return stripBlocks(strip, cleared, x, y);
    return stripBlocks({x0: strip.y0, x1: strip.y1, y0: strip.x0, y1: strip.x1}, cleared, y, x);
  }
  blocked(x, y) {
    if (!this.layout || this.outside(x, y)) return true;
    for (const id of this.order) if (this.stripHit(this.encounters[id].strip, this.cleared.has(id), x, y)) return true;
    if (this.extraBlock?.(x, y)) return true;
    return this.hitProp(x, y);
  }
  sightBlocked(x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.5);
    for (let i = 1; i < n; i++) if (this.hitProp(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return true;
    return false;
  }
  paintMarker(ctx, width, height, unit, time) {
    const id = this.activeEncounter(), z = id && this.encounters[id];
    if (z?.label) {
      const {x, y} = this.screen(z.zone, width, height, unit), spread = 1 + 0.075 * Math.sin(time * 4);
      if (x >= 10 && x <= width - 10 && y >= 45 && y <= height - 60) {
        ctx.save();
        ctx.strokeStyle = '#ffdd8d'; ctx.fillStyle = '#fbe4a5'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(x, y, unit * 0.56 * spread, unit * 0.24 * spread, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.font = 'bold 14px Georgia,serif'; ctx.textAlign = 'center';
        ctx.strokeStyle = '#271c12'; ctx.lineWidth = 4;
        ctx.strokeText(z.label, x, y - 24); ctx.fillText(z.label, x, y - 24);
        ctx.restore();
      }
    }
    if (!this.path.length) return;
    // Đường đi khi nhấp chuột lên bản đồ, vẽ như Màn 1.
    ctx.save();
    ctx.strokeStyle = 'rgba(184, 240, 206, 0.48)'; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
    ctx.beginPath();
    const s = this.screen(this.player, width, height, unit);
    ctx.moveTo(s.x, s.y);
    let last = s;
    for (const wp of this.path) { last = this.screen(wp, width, height, unit); ctx.lineTo(last.x, last.y); }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#a7f0cb';
    ctx.beginPath(); ctx.ellipse(last.x, last.y, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
export {project};
