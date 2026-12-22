// Rải dần các cụm địch Màn 1 dọc đường tới từng chốt + địch lang thang ngẫu nhiên khắp 4 khu
// (tự tuần tra và xuất hiện thêm theo thời gian), còn Tướng Gác Cổng đứng ở cuối cổng thành.
// Tách riêng khỏi các file luật khoá (stage1-run.js, city-map.js, game-core.js).
import {waveSize} from './game-core.js';
import {STAGE1_ENCOUNTERS, RETRY_MIN_HP} from './stage1-run.js';
import {mulberry32} from './perks.js';
import {STATIONS} from './street.js';

export const ROAD_TRIGGER_RANGE = 4.2;     // tới gần cụm địch dọc đường trong 4,2 ô thì vào đánh ngay
export const ROAMER_TRIGGER_RANGE = 4.5;   // địch lang thang thấy Ronaldo trong 4,5 ô là lao vào đánh
export const AGGRO_JOIN_RANGE = 7.2;       // trong lúc đang đánh, địch gần trong 7,2 ô thấy Ronaldo sẽ tự lao vào cùng đánh
export const MAX_ACTIVE_ENEMIES = 2;       // tối đa 2 địch cùng giao tranh đồng thời trên bản đồ
export const MAX_ROAMERS_PER_ZONE = 4;     // tối đa 4 cụm lang thang sống cùng lúc trong một khu
export const ROAMER_HEAL = 10;             // 25% cơ hội rơi bình hồi +10 máu khi hạ địch lang thang
export const ROAMER_HEAL_CHANCE = 0.25;
const MIN_SQUAD_GAP = 4.2;
const MIN_ROAMER_GAP = 5.5;
const MIN_STATION_GAP = 3.6;
const MIN_START_GAP = 5.5;
const START_POS = {x: 6.2, y: 37.0};

// Phiếu 08 · Không thua khi vắng mặt: vùng an toàn bán kính 8 ô quanh chỗ xuất phát và 3 trạm tiếp tế.
// Địch lang thang không sinh ra, không đi vào vùng này, và không kéo Ronaldo vào trận khi Ronaldo đứng trong vùng.
// Cụm địch chính dọc đường đứng yên nên không bị ảnh hưởng.
export const SAFE_ZONE_RADIUS = 8;
export const SAFE_ZONES = Object.freeze([
  Object.freeze({id: 'xuat-phat', x: START_POS.x, y: START_POS.y}),
  ...STATIONS.map(st => Object.freeze({id: st.id, x: st.x, y: st.y}))
]);
export function inSafeZone(p) {
  if (!p) return false;
  for (const z of SAFE_ZONES) if (Math.hypot(p.x - z.x, p.y - z.y) < SAFE_ZONE_RADIUS) return true;
  return false;
}

// Dải hành lang đại lộ cho các cụm địch chính thuộc 16 địch mục tiêu (cách barie chốt đủ xa để không chồng tầm 4,2 ô).
export const ROAD_BANDS = Object.freeze({
  'chot-1': Object.freeze({x0: 11.5, x1: 21.0, y0: 34.0, y1: 40.0}),
  'chot-2': Object.freeze({x0: 37.5, x1: 52.0, y0: 34.0, y1: 40.0}),
  'chot-3': Object.freeze({x0: 63.5, x1: 70.8, y0: 34.8, y1: 40.0}),
  'cong':   Object.freeze({x0: 85.8, x1: 94.0, y0: 34.0, y1: 40.0})
});

// Vùng rộng khắp 4 khu để rải địch lang thang & sinh tiếp viện ngẫu nhiên (tránh các dải barie x≈28..31, 59..62, 77..80).
export const ZONE_AREAS = Object.freeze({
  'chot-1': Object.freeze({x0: 6.5, x1: 24.5, y0: 9.0, y1: 61.0, count: 3, pool: [['xung-kich'], ['khien'], ['xung-kich', 'sung'], ['lien-hoan']]}),
  'chot-2': Object.freeze({x0: 33.5, x1: 54.5, y0: 9.0, y1: 61.0, count: 3, pool: [['sung'], ['xung-kich', 'sung'], ['khien'], ['lien-hoan']]}),
  'chot-3': Object.freeze({x0: 63.0, x1: 73.5, y0: 9.0, y1: 61.0, count: 3, pool: [['nang'], ['lien-hoan', 'sung'], ['khien'], ['xung-kich', 'sung']]}),
  'cong':   Object.freeze({x0: 84.5, x1: 96.0, y0: 13.0, y1: 57.0, count: 3, pool: [['nang'], ['nang', 'sung'], ['lien-hoan', 'sung'], ['khien']]})
});

const ROAD_INTRO = Object.freeze({
  'xung-kich': 'AN: Binh xung kích chặn đường! Di chuyển WASD giữ nhịp và đấm J/K.',
  'khien': 'AN: Binh khiên án ngữ phía trước! Giữ đấm nạp lực (L) hoặc dùng sóng điện phá khiên.',
  'sung': 'AN: Lính súng phục kích! Chạy áp sát, lướt (←/→) né laser hoặc kéo bằng sóng (F).',
  'nang': 'AN: Lính nặng chắn lối! Vệt lam cúi (C/↓), nháy đỏ lướt (←/→) — đừng đỡ.',
  'lien-hoan': 'AN: Binh liên hoàn áp sát! Giữ khoảng cách hoặc canh đỡ hoàn hảo khóa nhịp.'
});

const asGroup = item => Array.isArray(item) ? [...item] : [item];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function isSpotFree(x, y, placed, blocked, streetBlocks, minGap = MIN_SQUAD_GAP) {
  if (blocked?.(x, y) || streetBlocks?.(x, y)) return false;
  if (dist({x, y}, START_POS) < MIN_START_GAP) return false;
  for (const st of STATIONS) if (dist({x, y}, st) < MIN_STATION_GAP) return false;
  for (const p of placed) if (dist({x, y}, p) < minGap) return false;
  return true;
}

// Sinh 7 cụm địch chính dọc đại lộ (thuộc 16 địch mục tiêu) theo hạt giống seed.
export function generateRoadSquads(seed = 1, {encounters = STAGE1_ENCOUNTERS, blocked = null, streetBlocks = null} = {}) {
  const rng = mulberry32((seed ^ 0x51a9e1) >>> 0);
  const squads = [];

  for (const enc of encounters) {
    const band = ROAD_BANDS[enc.id];
    if (!band) continue;
    const roadCount = Math.max(0, enc.wave.length - 1);
    if (!roadCount) continue;

    const span = (band.x1 - band.x0) / roadCount;
    for (let i = 0; i < roadCount; i++) {
      const group = asGroup(enc.wave[i]);
      const segX0 = band.x0 + span * i + (i > 0 ? 0.6 : 0);
      const segX1 = band.x0 + span * (i + 1) - (i < roadCount - 1 ? 0.6 : 0);
      let chosen = null;

      for (let attempt = 0; attempt < 48; attempt++) {
        const x = +(segX0 + rng() * Math.max(0.4, segX1 - segX0)).toFixed(2);
        const y = +(band.y0 + rng() * (band.y1 - band.y0)).toFixed(2);
        if (isSpotFree(x, y, squads, blocked, streetBlocks, MIN_SQUAD_GAP)) {
          chosen = {x, y};
          break;
        }
      }
      if (!chosen) {
        const cx = +((segX0 + segX1) / 2).toFixed(2);
        for (const dy of [0, -1, 1, -2, 2, -3, 3]) {
          if (!blocked?.(cx, 37 + dy) && !streetBlocks?.(cx, 37 + dy)) {
            chosen = {x: cx, y: +(37 + dy).toFixed(2)};
            break;
          }
        }
        chosen ??= {x: cx, y: 37};
      }

      squads.push({
        id: `${enc.id}-duong-${i + 1}`,
        kind: 'road',
        encounter: enc.id,
        waveIndex: i,
        group,
        enemies: group.length,
        x: chosen.x,
        y: chosen.y,
        homeX: chosen.x,
        homeY: chosen.y,
        vx: 0,
        vy: 0,
        pause: 0,
        cleared: false
      });
    }
  }
  return squads;
}

// Sinh thêm 12 cụm địch lang thang ngẫu nhiên khắp 4 khu (3 cụm/khu) để bản đồ đông và sống động hơn.
export function generateRoamerSquads(seed = 1, existing = [], {blocked = null, streetBlocks = null} = {}) {
  const rng = mulberry32((seed ^ 0x93f2b7) >>> 0);
  const out = [];
  const all = [...existing];

  for (const [encounterId, area] of Object.entries(ZONE_AREAS)) {
    for (let i = 0; i < area.count; i++) {
      let chosen = null;
      for (let attempt = 0; attempt < 70; attempt++) {
        const x = +(area.x0 + rng() * (area.x1 - area.x0)).toFixed(2);
        const y = +(area.y0 + rng() * (area.y1 - area.y0)).toFixed(2);
        if (!inSafeZone({x, y}) && isSpotFree(x, y, all, blocked, streetBlocks, MIN_ROAMER_GAP)) {
          chosen = {x, y};
          break;
        }
      }
      if (!chosen) continue;
      const group = [...area.pool[Math.floor(rng() * area.pool.length)]];
      const angle = rng() * Math.PI * 2;
      const sq = {
        id: `${encounterId}-roam-${i + 1}`,
        kind: 'roamer',
        encounter: encounterId,
        waveIndex: null,
        group,
        enemies: group.length,
        x: chosen.x,
        y: chosen.y,
        homeX: chosen.x,
        homeY: chosen.y,
        vx: Math.cos(angle),
        vy: Math.sin(angle),
        speed: 1.15 + rng() * 0.45,
        pause: rng() * 1.4,
        cleared: false
      };
      out.push(sq);
      all.push(sq);
    }
  }
  return out;
}

export class Stage1Road {
  constructor(options = {}) {
    this.options = options;
    this.squads = [];      // 7 cụm chính thuộc 16 địch mục tiêu
    this.roamers = [];     // cụm địch lang thang & tiếp viện ngẫu nhiên khắp 4 khu
    this.activeSquad = null;
    this.engagedSquads = [];       // tất cả cụm (chính + lang thang) đang tham chiến trong trận hiện tại
    this.engagedUids = new Map();  // squadId -> Set<enemy.uid>
    this.countedDeadUids = new Set();
    this.roamerKillsInFight = 0;   // số địch lang thang đã hạ trong trận hiện tại (không cộng vào 16 mục tiêu)
    this.entryHp = 100;
    this.stageStats = {};
    this.seed = 0;
    this.rng = mulberry32(1);
    this.spawnTimer = 20;
    this.nextRoamId = 100;
    this.bonusKills = 0;   // số địch lang thang phụ đã hạ (để tham khảo)
  }

  checkpoint(encounter) {
    const stats=this.stageStats[encounter];
    return {
      encounter, seed:this.seed,
      cleared:this.allSquads().filter(s=>s.cleared && s.encounter===encounter).map(s=>s.id),
      hpLost:stats?.hpLost ?? 0, perfects:stats?.perfects ?? 0,
      nextRoamId:this.nextRoamId
    };
  }

  reset(seed, clearedEncounters = [], saved = null) {
    this.seed = seed >>> 0;
    this.rng = mulberry32((this.seed ^ 0x2c4a1d) >>> 0);
    this.squads = generateRoadSquads(this.seed, this.options);
    this.roamers = generateRoamerSquads(this.seed, this.squads, this.options);
    this.activeSquad = null;
    this.engagedSquads = [];
    this.engagedUids.clear();
    this.countedDeadUids.clear();
    this.roamerKillsInFight = 0;
    this.entryHp = 100;
    this.stageStats = {};
    this.spawnTimer = 18 + this.rng() * 7;
    this.nextRoamId = 100;
    this.bonusKills = 0;
    const clearedSet = new Set(clearedEncounters);
    for (const sq of this.squads) if (clearedSet.has(sq.encounter)) sq.cleared = true;
    for (const sq of this.roamers) if (clearedSet.has(sq.encounter)) sq.cleared = true;
    const current=STAGE1_ENCOUNTERS[clearedEncounters.length]?.id;
    if(current && saved?.encounter===current && saved.seed===this.seed && Array.isArray(saved.cleared)){
      const ids=new Set(saved.cleared);
      for(const sq of this.allSquads()){
        if(sq.encounter===current && ids.has(sq.id))sq.cleared=true;
      }
      const count=n=>Number.isSafeInteger(n) && n>=0 && n<1e7 ? n : 0;
      this.stageStats[current]={hpLost:count(saved.hpLost),perfects:count(saved.perfects)};
      this.nextRoamId=Math.max(this.nextRoamId,count(saved.nextRoamId));
    }
    return this.squads;
  }

  allSquads() { return [...this.squads, ...this.roamers]; }

  // Các cụm địch chưa hạ đang hiện trên bản đồ (cả địch chính dọc đường lẫn địch lang thang).
  visibleSquads(clearedEncounters = []) {
    const done = new Set(clearedEncounters);
    const engaged = new Set(this.engagedSquads);
    if (this.activeSquad) engaged.add(this.activeSquad);
    return this.allSquads().filter(sq => !sq.cleared && !done.has(sq.encounter) && !engaged.has(sq));
  }

  // Số địch chính đã hạ dọc đường trong chặng encounterId (không tính địch lang thang phụ).
  stageKills(encounterId) {
    let n = 0;
    for (const sq of this.squads) if (sq.encounter === encounterId && sq.cleared) n += sq.enemies;
    return n;
  }

  // Tổng số địch mục tiêu đã hạ toàn màn 1 (trên 16, loại trừ địch lang thang phụ).
  totalKills(run, combat) {
    if (this.activeSquad) {
      const fightMainKills = Math.max(0, combat.kills - this.roamerKillsInFight);
      const alreadyCountedMain = this.engagedSquads
        .filter(sq => sq.kind === 'road' && sq.cleared)
        .reduce((s, sq) => s + sq.enemies, 0);
      const curStage = run.current ? this.stageKills(run.current.id) : 0;
      return run.killsBefore + curStage + Math.max(0, fightMainKills - alreadyCountedMain);
    }
    if (run.fighting && !run.patrolFight) {
      const fightMainKills = Math.max(0, combat.kills - this.roamerKillsInFight);
      return Math.min(run.total, run.killsBefore + fightMainKills);
    }
    const cur = run.current ? this.stageKills(run.current.id) : 0;
    return run.killsBefore + cur;
  }

  coresNow(run, combat) {
    if (this.activeSquad) return run.cores + combat.coresGained;
    return run.coresNow(combat);
  }

  // Cập nhật di chuyển tuần tra cho địch lang thang và sinh thêm địch ngẫu nhiên ở khu hiện tại.
  tick(dt, player, activeEncounterId, {frozen = false} = {}) {
    if (frozen || dt <= 0) return null;
    const {blocked, streetBlocks} = this.options;
    const hit = (x, y) => !!(blocked?.(x, y) || streetBlocks?.(x, y));

    for (const sq of this.roamers) {
      if (sq.cleared || sq === this.activeSquad || this.engagedSquads.includes(sq)) continue;
      if (sq.pause > 0) { sq.pause -= dt; continue; }
      const nx = sq.x + sq.vx * sq.speed * dt;
      const ny = sq.y + sq.vy * sq.speed * dt;
      const area = ZONE_AREAS[sq.encounter];
      const outZone = area && (nx < area.x0 || nx > area.x1 || ny < area.y0 || ny > area.y1);
      const tooFar = Math.hypot(nx - sq.homeX, ny - sq.homeY) > 6.5;
      // Không bước từ ngoài vào vùng an toàn (cụm lỡ đứng sẵn bên trong thì vẫn được đi ra).
      const intoSafe = inSafeZone({x: nx, y: ny}) && !inSafeZone(sq);
      if (outZone || tooFar || intoSafe || hit(nx, ny)) {
        // Quay hướng ngẫu nhiên nhẹ về gần điểm gốc và dừng 0,6–1,4s.
        const toHome = Math.atan2(sq.homeY - sq.y, sq.homeX - sq.x) + (this.rng() - 0.5) * 1.6;
        sq.vx = Math.cos(toHome);
        sq.vy = Math.sin(toHome);
        sq.pause = 0.6 + this.rng() * 0.8;
      } else {
        sq.x = nx;
        sq.y = ny;
      }
    }

    // Sinh thêm địch lang thang ngẫu nhiên ở rìa tầm nhìn trong khu chưa phá chốt (tối đa MAX_ROAMERS_PER_ZONE).
    if (!activeEncounterId || !player) return null;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;
    this.spawnTimer = 18 + this.rng() * 7;
    return this.trySpawnRoamer(activeEncounterId, player);
  }

  trySpawnRoamer(encounterId, player) {
    const area = ZONE_AREAS[encounterId];
    if (!area) return null;
    const aliveInZone = this.roamers.filter(sq => !sq.cleared && sq.encounter === encounterId);
    if (aliveInZone.length >= MAX_ROAMERS_PER_ZONE) return null;

    const {blocked, streetBlocks} = this.options;
    const occupied = this.allSquads().filter(sq => !sq.cleared);
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = +(area.x0 + this.rng() * (area.x1 - area.x0)).toFixed(2);
      const y = +(area.y0 + this.rng() * (area.y1 - area.y0)).toFixed(2);
      const dp = player ? Math.hypot(x - player.x, y - player.y) : 12;
      if (dp < 9.5 || dp > 22) continue;
      if (inSafeZone({x, y})) continue;
      if (!isSpotFree(x, y, occupied, blocked, streetBlocks, MIN_ROAMER_GAP)) continue;
      const group = [...area.pool[Math.floor(this.rng() * area.pool.length)]];
      const angle = this.rng() * Math.PI * 2;
      const sq = {
        id: `${encounterId}-roam-${this.nextRoamId++}`,
        kind: 'roamer',
        encounter: encounterId,
        waveIndex: null,
        group,
        enemies: group.length,
        x, y, homeX: x, homeY: y,
        vx: Math.cos(angle), vy: Math.sin(angle),
        speed: 1.2 + this.rng() * 0.45,
        pause: 0.4,
        cleared: false
      };
      this.roamers.push(sq);
      return sq;
    }
    return null;
  }

  // Kiểm tra Ronaldo có tới gần cụm địch nào (cả cụm dọc đường lẫn địch lang thang) thuộc khu chưa khoá không.
  triggerAt(player, encounterId, range = ROAD_TRIGGER_RANGE) {
    if (!player || !encounterId || this.activeSquad) return null;
    let best = null, bestD = Infinity;
    for (const sq of this.squads) {
      if (sq.cleared || sq.encounter !== encounterId) continue;
      const d = dist(player, sq);
      if (d <= range && d < bestD) { best = sq; bestD = d; }
    }
    // Ronaldo đứng trong vùng an toàn thì địch lang thang không kéo vào trận.
    const safe = inSafeZone(player);
    for (const sq of this.roamers) {
      if (safe || sq.cleared || sq.encounter !== encounterId) continue;
      const d = dist(player, sq);
      if (d <= Math.max(range, ROAMER_TRIGGER_RANGE) && d < bestD) { best = sq; bestD = d; }
    }
    return best;
  }

  // Tìm cụm địch gần Ronaldo (có đường nhìn không xuyên tường) để tự động nhập cuộc khi đang đánh.
  detectNearby(player, encounterId, {los = null, range = AGGRO_JOIN_RANGE, combat = null} = {}) {
    if (!player || !encounterId) return null;
    const engaged = new Set(this.engagedSquads);
    if (this.activeSquad) engaged.add(this.activeSquad);
    let best = null, bestD = Infinity;
    for (const sq of this.allSquads()) {
      if (sq.cleared || engaged.has(sq)) continue;
      if (sq.encounter !== encounterId || (combat && !this.canJoin(combat,sq))) continue;
      const d = dist(player, sq);
      if (d > range || d >= bestD) continue;
      if (d > 4.5 && los && los(sq.x, sq.y, player.x, player.y)) continue;
      best = sq; bestD = d;
    }
    return best;
  }

  // Ở chốt, các nhóm chưa dọn đã có trong đợt của chốt. Không sinh lần hai.
  canJoin(combat,squad) {
    if(!this.activeSquad || !squad || squad.cleared || squad.encounter!==this.activeSquad.encounter ||
       this.engagedSquads.includes(squad) || combat?.phase!=='playing' || combat.boss)return false;
    const live=combat.alive();
    if(!live.length || live.length+squad.group.length>MAX_ACTIVE_ENEMIES)return false;
    const ranged=live.filter(e=>e.ranged).length+squad.group.filter(t=>t==='sung').length;
    return !this.options.mixedPairsOnly || ranged===1;
  }

  joinSquad(combat, squad) {
    if(!this.canJoin(combat,squad))return [];
    if (!this.engagedSquads.includes(squad)) this.engagedSquads.push(squad);
    const uids = new Set();
    const added = [];
    for (const type of squad.group) {
      const e = combat.makeEnemy(type);
      e._squadId = squad.id;
      e._roamer = squad.kind === 'roamer';
      combat.enemies.push(e);
      combat.total += 1;
      if (combat.choiceAfterKill && !e.def.boss) combat.choiceAfterKill += 1;
      uids.add(e.uid);
      added.push(e);
    }
    this.engagedUids.set(squad.id, uids);
    combat.message = 'AN: Địch gần đó phát hiện Ronaldo — chúng đang ập tới cùng lúc!';
    return added;
  }

  // Đồng bộ các địch đã chết trong trận hỗn chiến (cập nhật cụm đã dọn sạch và hồi máu 25% ngay nếu hạ cụm lang thang).
  syncFight(run, combat) {
    if (!combat) return [];
    for (const e of combat.enemies) {
      if (e.state === 'dead' && !this.countedDeadUids.has(e.uid)) {
        this.countedDeadUids.add(e.uid);
        if (e._roamer) this.roamerKillsInFight++;
      }
    }
    const justCleared = [];
    for (const sq of this.engagedSquads) {
      if (sq.cleared || sq === this.activeSquad) continue;
      const uids = this.engagedUids.get(sq.id);
      if (!uids?.size) continue;
      const anyAlive = combat.enemies.some(e => uids.has(e.uid) && e.state !== 'dead');
      if (!anyAlive) {
        sq.cleared = true;
        let healed = 0;
        if (sq.kind === 'roamer') {
          this.bonusKills += sq.enemies;
          if (this.rng() < ROAMER_HEAL_CHANCE && combat.hp < run.maxHp) {
            healed = Math.min(ROAMER_HEAL, run.maxHp - combat.hp);
            combat.hp = Math.min(run.maxHp, combat.hp + healed);
            run.hp = combat.hp;
          }
        }
        justCleared.push({...sq, healed});
      }
    }
    return justCleared;
  }

  enterSquad(run, combat, squad) {
    this.activeSquad = squad;
    this.engagedSquads = [squad];
    this.engagedUids.clear();
    this.countedDeadUids.clear();
    this.roamerKillsInFight = 0;
    this.entryHp = run.hp;
    this.entryBonusKills = this.bonusKills;
    const waveItem = squad.group.length === 1 ? squad.group[0] : [...squad.group];
    combat.setWave([waveItem]);
    combat.total = squad.enemies;
    combat.choiceAfterKill = null;
    combat.introSlow = true;
    combat.bossIntro = false;
    combat.setPerks(run.perks);
    combat.reset();
    const uids = new Set();
    for (const e of combat.enemies) {
      e._squadId = squad.id;
      e._roamer = squad.kind === 'roamer';
      uids.add(e.uid);
    }
    this.engagedUids.set(squad.id, uids);
    combat.hp = Math.min(combat.maxHp, run.hp);
    combat.start();
    const lead = squad.group[0];
    combat.message = squad.kind === 'roamer'
      ? (squad.group.length > 1
        ? 'AN: Quân tuần tra MU2026 lao tới! Tự do di chuyển (WASD) để tách địch và phản đòn.'
        : 'AN: Địch MU2026 phục kích trên phố! Di chuyển tự do (WASD) và hạ nó ngay.')
      : (squad.group.length > 1
        ? 'AN: Hai địch phục kích dọc đường! Di chuyển WASD né đạn và áp sát.'
        : (ROAD_INTRO[lead] ?? 'AN: Địch chặn đường phía trước! Hạ nó để tiến tiếp.'));
    return true;
  }

  retrySquad(run, combat) {
    if (!this.activeSquad) return false;
    // Những cụm nhập trận chưa được trả thưởng nếu người chơi thua.
    for(const sq of this.engagedSquads)sq.cleared=false;
    this.bonusKills=this.entryBonusKills;
    run.hp = Math.max(RETRY_MIN_HP, this.entryHp);
    return this.enterSquad(run, combat, this.activeSquad);
  }

  clearSquad(run, combat) {
    const sq = this.activeSquad;
    if (!sq || combat.phase !== 'won') return null;
    this.syncFight(run, combat);
    for (const s of this.engagedSquads) s.cleared = true;
    this.activeSquad = null;
    this.engagedSquads = [];
    this.engagedUids.clear();
    this.countedDeadUids.clear();
    this.roamerKillsInFight = 0;
    run.cores += combat.coresGained;
    let healed = 0;

    if (sq.kind === 'roamer') {
      this.bonusKills += sq.enemies;
      if (this.rng() < ROAMER_HEAL_CHANCE && combat.hp < run.maxHp) {
        healed = Math.min(ROAMER_HEAL, run.maxHp - combat.hp);
      }
      run.hp = Math.min(run.maxHp, combat.hp + healed);
      combat.hp = run.hp;
      combat.message = `AN: Đã dọn quân tuần tra (+${combat.coresGained} lõi${healed ? `, +${healed} máu` : ''})!`;
      return {...sq, healed};
    }

    const st = this.stageStats[sq.encounter] ?? (this.stageStats[sq.encounter] = {hpLost: 0, perfects: 0});
    st.hpLost += Math.max(0, this.entryHp - combat.hp);
    st.perfects += combat.perfects;
    run.hp = combat.hp;
    combat.message = sq.encounter === 'cong'
      ? `AN: Đã dọn đường vào quảng trường (+${combat.coresGained} lõi)! Tướng Gác Cổng đang chờ ở cổng thành.`
      : `AN: Đã hạ địch dọc đường (+${combat.coresGained} lõi)! Tiếp tục tiến tới chốt.`;
    return {...sq, healed: 0};
  }

  remainingWave(run, enc) {
    const clearedIdx = new Set(
      this.squads.filter(sq => sq.encounter === enc.id && sq.cleared).map(sq => sq.waveIndex)
    );
    const base = enc.wave.filter((_, i) => !clearedIdx.has(i));
    if (!run.alarmed(enc.id)) return base;
    const out = base.map(g => Array.isArray(g) ? [...g] : g);
    const i = out.findIndex(g => typeof g === 'string' && g !== 'sung' && g !== 'boss');
    if (i >= 0) out[i] = [out[i], 'sung'];
    else if (out.length && out[0] === 'boss') out.unshift('sung');
    else out.push('sung');
    return out;
  }

  enterCheckpoint(run, combat, {retry = false} = {}) {
    const enc = run.current;
    if (!enc) return false;
    this.engagedSquads = [];
    this.engagedUids.clear();
    this.countedDeadUids.clear();
    this.roamerKillsInFight = 0;
    const prevCleared = this.stageKills(enc.id);
    if (retry) {
      run.retry(combat);
      if (enc.wave.includes('boss') && combat.bossEntry) return true;
    } else {
      run.enter(combat);
    }

    if (prevCleared <= 0) return true;

    const fullWave = run.waveFor(enc);
    const remWave = this.remainingWave(run, enc);
    const fullTotal = waveSize(fullWave);
    const hpBefore = combat.hp;

    if (enc.choiceAfterKill && remWave.length === 1 && remWave[0] === 'boss') {
      combat.setWave(['boss']);
      combat.total = fullTotal;
      combat.choiceAfterKill = enc.choiceAfterKill;
      combat.introSlow = true;
      combat.bossIntro = true;
      combat.setPerks(run.perks);
      combat.reset();
      combat.hp = Math.min(combat.maxHp, hpBefore);
      combat.kills = prevCleared;
      combat.queue = [['boss']];
      combat.enemies = [];
      combat.introQueued = false;
      combat.phase = 'choice';
      combat.message = 'AN: Pin dự phòng của cổng chỉ đủ cho một thao tác. Hãy chọn giữ cho ai trước!';
      return true;
    }

    combat.setWave(remWave);
    combat.total = fullTotal;
    combat.choiceAfterKill = enc.choiceAfterKill ? waveSize(fullWave.filter(g => g !== 'boss')) : null;
    combat.introSlow = true;
    combat.bossIntro = true;
    combat.setPerks(run.perks);
    combat.reset();
    combat.hp = Math.min(combat.maxHp, hpBefore);
    combat.kills = prevCleared;
    combat.start();
    combat.message = enc.start + (run.alarmed(enc.id) ? ' · BÁO ĐỘNG: thêm một lính súng!' : '');
    return true;
  }

  completeCheckpoint(encounterId, checkpointHpLost, checkpointPerfects) {
    for (const sq of this.allSquads()) if (sq.encounter === encounterId) sq.cleared = true;
    for (const sq of this.engagedSquads) sq.cleared = true;
    this.engagedSquads = [];
    this.engagedUids.clear();
    this.countedDeadUids.clear();
    this.roamerKillsInFight = 0;
    const st = this.stageStats[encounterId] ?? {hpLost: 0, perfects: 0};
    delete this.stageStats[encounterId];
    return {
      hpLost: st.hpLost + checkpointHpLost,
      perfects: st.perfects + checkpointPerfects
    };
  }
}
