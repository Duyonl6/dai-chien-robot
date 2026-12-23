// Màn 2 · Trạm năng lượng: luật trận (kịch bản bản 2.1, mục 5.3–5.6). Đợt code 1.
// Lớp con của Combat (game-core.js bị khoá, chỉ kế thừa). Thêm vào mô hình một chiều của Màn 1:
//  - máy phát 100 độ bền sau lưng Ronaldo, cách bệ chắn 3 ô;
//  - Pháo thủ bắn đạn năng lượng vàng, đỡ hoàn hảo thì phản đạn;
//  - Kẻ phá hoại chạy làn bên tới máy phát đặt mìn; lướt về phía máy phát rồi đấm một cú để gỡ;
//  - lính súng lọt đạn khi lướt né thì đạn trúng máy phát;
//  - tối đa 3 địch: 1 cận chiến + 1 đứng xa + 1 kẻ phá hoại.
// Ý phản đạn lấy từ campaign-battle.js của bản R7 (nhánh anti), số liệu theo mục 5.

import {Combat, MELEE_DIST, ITEM_COOLDOWN, ITEM_USE} from './game-core.js';
import {DIFFICULTIES} from './progress.js';
import {campaignMods, FUSE, FUSE_REPAIR} from './stage2-perks.js';

// ---- Số liệu mục 5 (mức Thường) -----------------------------------------------------
export const GENERATOR_MAX = 100;
export const GENERATOR_BACK = 3;          // máy phát cách bệ chắn 3 ô về phía tây (5.3)
export const CANNON_DIST = 12;            // pháo thủ đứng trên ụ ở khoảng cách 12 (5.3)
export const CANNON_LEAD = 1.0;           // báo trước 1,0 giây (5.5)
export const CANNON_FLIGHT = 0.9;         // đạn bay 0,9 giây (5.5)
export const CANNON_PERIOD = 3;           // mỗi 3 giây một phát (5.6)
export const REFLECT_FLIGHT = 0.55;       // đạn phản bay ngược 0,55 giây (5.5)
export const REFLECT_DAMAGE = 30;         // phản đạn trúng người bắn 30 (5.5)
export const SHELL_BLOCK = 5;             // đỡ thường −5 máu
export const SHELL_HIT = 10;              // đứng chịu −10 máu
export const SHELL_GENERATOR = 20;        // cúi hoặc lướt: máy phát −20
export const LEAK_PER_BULLET = 4;         // lính súng lọt đạn khi lướt né: máy phát −4 mỗi viên (5.4, 5.16 điểm 7)
export const MINE_FUSE = 4;               // mìn nổ sau 4 giây (5.6)
export const MINE_DAMAGE = 25;            // mìn nổ: máy phát −25 (5.4)
export const SABOTEUR_SPEED = 3.2;        // 3,2 ô/giây (5.6)
export const SABOTEUR_FALL = 0.6;         // bị đấm thì ngã 0,6 giây (5.6)
export const FOLLOW_DELAY = 0.8;          // rời bệ chắn: địch cận chiến bám theo sau 0,8 giây (5.3)
export const EARLY_WARN = 0.4;            // mở hầm: báo sớm 0,4 giây phát đầu của mỗi pháo thủ (5.7)
// Sát thương lên máy phát theo độ khó (5.10): Dễ ×0,7, Khó ×1,3.
export const GENERATOR_MUL = Object.freeze({de: 0.7, thuong: 1, kho: 1.3});

// ---- Chỗ tự diễn giải (kịch bản không ghi số; chờ Duy duyệt) ---------------------------
// Làn bên dài 3,2 × 3 = 9,6 ô: "mất khoảng 3 giây từ mép sân tới máy phát".
export const SABOTEUR_LANE = SABOTEUR_SPEED * 3;
export const GUARD_BULLETS = Object.freeze({
  hint: 'ĐẠN — XÒE TAY ĐỠ, LƯỚT LÀ LỌT VÀO MÁY PHÁT',
  short: 'Lính súng đang ngắm — xòe tay đỡ, đừng lướt!'
});
// Làn bên cách trục bệ chắn–máy phát 2 ô. Kết quả: đứng ở bệ chắn chỉ đấm được kẻ phá hoại lúc nó chạy
// ngang qua (khoảng 1,1 giây), sóng xung kích với tới nó từ khi nó còn cách bệ ~4 ô; đứng sát máy phát thì đấm tới.
export const LANE_OFFSET = 2;

// ---- Trùm nhỏ XE PHÁO ĐIỆN TỪ (5.8, đợt code 2) --------------------------------------
export const TRUCK_HP = 150;
export const TRUCK_PHASE2_AT = 75;        // vạch 75: pháo quá nhiệt, xe lao vào húc ủi
export const TRUCK_DROPS = Object.freeze([110, 40]);   // thả 1 Kẻ phá hoại ở 110 máu (pha 1) và 40 máu (pha 2)
export const TRUCK_INTRO = 4;             // đoạn mở màn 4 giây, bỏ qua được
export const BIG_PERIOD = 3.5;            // cứ 3,5 giây một đạn lớn
export const BIG_LEAD = 1.2;              // báo trước 1,2 giây, vòng thu hẹp to
export const BIG_REFLECT = 35;            // đỡ hoàn hảo đạn lớn: phản 35
export const BIG_BLOCK = 8;               // đỡ thường đạn lớn: −8 máu
export const BIG_GENERATOR = 25;          // cúi hoặc lướt: máy phát −25
export const BURST_EVERY = 2;             // cứ sau 2 đạn lớn xen 1 loạt nhỏ 3 viên
export const BURST_BOUNCE = 10;           // viên đầu loạt nhỏ đỡ hoàn hảo bật ngược 10
export const RADIATOR_OPEN = 2.5;         // đòn đỏ mở két tản nhiệt 2,5 giây
export const RADIATOR_MUL = 1.5;          // mọi cú đấm vào két ×1,5
export const RAM_WINDUP = Object.freeze({yellow: [1.0, 1.4], red: [1.3, 1.7]});   // húc vàng / đập càng đỏ
// Số kịch bản 5.8 không ghi: Claude đề xuất, Duy duyệt 22/12 ("Đồng ý cả 6"). Đổi số ở đây.
export const BIG_HIT = 16;                // đứng chịu đạn lớn: gấp đôi đỡ thường, theo tỉ lệ 5/10 của pháo thủ
export const BIG_FLIGHT = CANNON_FLIGHT;  // đạn lớn bay 0,9 giây như đạn pháo thủ
export const BIG_REFLECT_FLIGHT = REFLECT_FLIGHT;   // đạn lớn phản bay ngược 0,55 giây
export const BURST_OFFSET = BIG_PERIOD / 2;          // loạt nhỏ bắn giữa hai đạn lớn; báo trước như lính súng
export const BURST_WINDUP = Object.freeze([0.8, 1.3]);
export const TRUCK_RECOVER = 1.8;         // pha 2: nghỉ giữa hai đòn như lính nặng (sau đòn đỏ: đứng yên 2,5 giây)
export const TRUCK_CHARGE = 1.5;          // chuyển pha: lao từ khoảng cách 12 vào 2,5 trong 1,5 giây, không đánh
// Duy duyệt thêm 22/12 ("Duyệt cả 4"):
export const TRUCK_EMP = 1.2;             // lựu đạn EMP chỉ làm xe khựng 1,2 giây như trùm Màn 1

export const STAGE2_TYPES = Object.freeze({
  // Pháo thủ: hình tạm dùng sprite lính súng.
  'phao-thu': Object.freeze({name: 'Pháo thủ', hp: 60, cores: 4, ranged: true, cannon: true, sprite: 'sung', recover: [2, 2]}),
  // Kẻ phá hoại: hình tạm dùng sprite binh xung kích thu nhỏ 0,8.
  'pha-hoai': Object.freeze({name: 'Kẻ phá hoại', hp: 20, cores: 2, saboteur: true, sprite: 'xung-kich', scale: 0.8, recover: [0.6, 0.6]}),
  // Xe pháo điện từ: pha 1 đứng xa bắn (ranged), pha 2 cận chiến không khựng vì combo như lính nặng (heavy).
  // Không có lõi rơi như Tướng Gác Cổng; hạ lần đầu được 15 lõi (stage2-run.js). Hình tạm vẽ bằng code.
  'xe-phao': Object.freeze({name: 'Xe pháo điện từ', title: 'XE PHÁO ĐIỆN TỪ', hp: TRUCK_HP, cores: 0, truck: true,
    ranged: true, heavy: true, scale: 2, speed: 2.1, attacks: [['yellow'], ['red']],
    windupBy: Object.freeze({...RAM_WINDUP, bullet: BURST_WINDUP}),
    recover: [TRUCK_RECOVER, TRUCK_RECOVER], recoverAfterRed: RADIATOR_OPEN})
});

// Phân loại địch theo luật "tối đa ba địch" (5.6).
export function roleOf(type) {
  const s2 = STAGE2_TYPES[type];
  if (s2?.saboteur) return 'saboteur';
  if (s2?.ranged || type === 'sung') return 'ranged';
  return 'melee';
}
// Một nhóm đánh cùng lúc hợp lệ khi có tối đa 1 cận chiến, 1 đứng xa, 1 kẻ phá hoại (tổng ≤ 3).
export function checkGroup(group) {
  const list = Array.isArray(group) ? group : [group];
  const n = {melee: 0, ranged: 0, saboteur: 0};
  for (const t of list) n[roleOf(t)]++;
  return list.length <= 3 && n.melee <= 1 && n.ranged <= 1 && n.saboteur <= 1;
}
const isMelee = e => !e.ranged && !e.def.saboteur;
const BURST_SHOTS = 3, BURST_GAP = 0.2;   // loạt nhỏ giống lính súng: 3 viên trong 0,4 giây (game-core.js)

export class Stage2Battle extends Combat {
  constructor(options = {}) {
    const difficulty = DIFFICULTIES[options.difficulty] ? options.difficulty : 'thuong';
    super(1, {...options, wave: options.wave ?? ['xung-kich'], tuning: options.tuning ?? DIFFICULTIES[difficulty]});
    this.difficulty = difficulty;
    this.earlyWarn = !!options.earlyWarn;               // đã mở hầm ở Màn 1
    this.generatorSide = options.generatorSide ?? 'left'; // lướt về phía này là lướt về máy phát
    this.generatorMax = options.generatorMax ?? GENERATOR_MAX;
    this.seenGeneratorHint = false;
    this.seenLeakHint = false;
    this.reset();
  }
  setDifficulty(key) {
    this.difficulty = DIFFICULTIES[key] ? key : 'thuong';
    this.setTuning(DIFFICULTIES[this.difficulty]);
  }
  // Thẻ thêm từ Màn 2 (mục 5.9): perkMods của Màn 1 bỏ qua mã lạ nên đọc riêng vào `extra`.
  setPerks(perks = []) {
    super.setPerks(perks);
    this.extra = campaignMods(this.perks);
  }
  // Cửa sổ đỡ hoàn hảo với đạn pháo, có thẻ Cảm biến đạn thì rộng thêm 0,15 giây.
  get shellWindow() { return this.perfectWindow + this.mods.perfectBonus + this.extra.shellPerfect; }
  get generatorMul() { return GENERATOR_MUL[this.difficulty] ?? 1; }
  setWave(wave) {
    super.setWave(wave);
    for (const g of this.wave) if (!checkGroup(g)) throw new Error(`Nhóm địch sai luật Màn 2: ${g.join(' + ')}`);
  }
  reset() {
    // Gọi cả từ hàm dựng của Combat (lúc đó cấu hình Màn 2 chưa đặt) nên dùng giá trị mặc định.
    this.generator = this.generatorMax ?? GENERATOR_MAX;
    this.generatorLost = 0;
    this.projectiles = [];      // {uid người bắn, firedAt, arriveAt, back}
    this.mines = [];            // {uid kẻ đặt, plantedAt, explodeAt}
    this.post = 'plinth';       // 'plinth' bệ chắn | 'generator' sát máy phát
    this.move = null;           // {from, at, until}: đang lướt giữa bệ chắn và máy phát
    this.pendingWin = false;    // đã hạ hết địch nhưng còn mìn trên máy phát
    this.lastShellImpactAt = -100;
    this.lossCause = null;
    this.minionKills = 0;       // kẻ phá hoại do xe thả: không tính vào bộ đếm 16
    this.truckDown = false;
    this.smokeUntil = -1;       // xe nổ: khói che nửa sân (chỉ để vẽ)
    super.reset();
  }
  get truck() { return this.enemies.find(e => e.def.truck && e.state !== 'dead') ?? null; }
  // Hết địch sống sau khi xe nổ: thẻ địch vẫn chỉ vào xác xe, không chỉ vào kẻ phá hoại bị khói cuốn đi.
  get focus() {
    if (!this.alive().length) { const t = this.enemies.find(e => e.def.truck); if (t) return t; }
    return super.focus;
  }

  // ---- Vị trí Ronaldo trên trục máy phát → bệ chắn (0 = sát máy phát, 3 = bệ chắn) ----------
  get ronX() {
    const to = this.post === 'generator' ? 0 : GENERATOR_BACK;
    const m = this.move;
    if (!m || this.time >= m.until) return to;
    return m.from + (to - m.from) * Math.max(0, (this.time - m.at) / (m.until - m.at));
  }
  get atGenerator() { return this.post === 'generator' && (!this.move || this.time >= this.move.until); }
  saboteurDistance(laneX) { return Math.hypot(laneX - this.ronX, LANE_OFFSET); }

  makeEnemy(type) {
    const def = STAGE2_TYPES[type];
    if (!def) return super.makeEnemy(type);
    const hp = Math.round(def.hp * this.tuning.hpMul);
    const e = {
      uid: ++this.uid, type, def, name: def.name, hp, maxHp: hp,
      distance: CANNON_DIST, state: 'recover', clock: 0, staggerUntil: -1,
      seq: null, seqIndex: 0, windup: 0, lastWindup: null, recoverFor: def.recover[0],
      shield: false, ranged: !!def.ranged, heavy: false,
      mode: def.ranged ? 'far' : 'lane', bursts: 0, burst: null, closeSince: 0, lastColor: null, sameCount: 0
    };
    // Pháo thủ: phát đầu sau 3 giây (như R7), rồi mỗi 3 giây một phát. life = đồng hồ riêng, đứng yên khi bị khựng.
    if (def.cannon) Object.assign(e, {life: 0, fireAt: CANNON_PERIOD, shots: 0});
    if (def.saboteur) Object.assign(e, {state: 'run', lane: e.uid % 2 ? 'rail' : 'ditch', laneX: SABOTEUR_LANE,
      distance: this.saboteurDistance(SABOTEUR_LANE)});
    if (def.truck) {
      // Mốc máu theo tỉ lệ khi độ khó đổi máu địch (Thường: đúng 75 / 110 / 40), như mốc giai đoạn của trùm Màn 1.
      const at = v => Math.round(hp * v / TRUCK_HP);
      Object.assign(e, {truckPhase: 1, life: 0, phaseShots: 0, nextKind: 'big', nextAt: BIG_PERIOD, bigAt: BIG_PERIOD, burstLead: 0,
        p2At: at(TRUCK_PHASE2_AT), drops: TRUCK_DROPS.map(at), dropsDone: 0, pendingDrops: 0,
        radiatorUntil: -1, chargeFrom: CANNON_DIST, chargeAt: 0, planted: false});
    }
    return e;
  }
  spawnNext() {
    const ok = super.spawnNext();
    if (ok) for (const e of this.enemies) if (e.def.saboteur) {
      this.events.push({type: 'saboteurIn', uid: e.uid, lane: e.lane});
      this.message = 'KẺ PHÁ HOẠI vào sân! Giơ ba ngón đẩy nó về trước khi nó tới máy phát.';
    }
    if (ok && this.truck) {
      // Điểm lưu để "Thử lại" từ đoạn xe pháo nằm ở Stage2Run (máu và độ bền lúc xe vào).
      if (this.phase === 'playing') this.beginIntro(); else this.introQueued = true;
    }
    return ok;
  }

  // ---- Đoạn mở màn của xe pháo: 4 giây, bỏ qua được; đồng hồ đòn đứng yên (phase 'intro') ----
  beginIntro() {
    if (!this.truck) return super.beginIntro();
    this.phase = 'intro'; this.introLeft = TRUCK_INTRO; this.introQueued = false;
    this.guard = false; this.crouch = false; this.comboHit = null; this.queuedPunch = null;
    this.message = 'Loa xe pháo: “Yêu cầu bị từ chối. Ở yên tại nơi trú ẩn.”';
    this.events.push({type: 'truckIntro'});
  }
  skipIntro() {
    if (this.phase !== 'intro' || !this.truck) return super.skipIntro();
    this.phase = 'playing'; this.introLeft = 0; this.guardAt = -100;
    this.message = 'XE PHÁO ĐIỆN TỪ! Đỡ hoàn hảo đạn lớn để phản 35 — đừng né, máy phát ở sau lưng.';
    this.events.push({type: 'truckFight'});
    return true;
  }

  // ---- Máy phát ----------------------------------------------------------------------
  damageGenerator(base, cause) {
    const damage = Math.max(1, Math.round(base * this.generatorMul));
    this.generator = Math.max(0, this.generator - damage);
    this.generatorLost += damage;
    this.events.push({type: 'generator', damage, cause});
    if (this.generator <= 0) this.lose('generator');
    return damage;
  }
  repairGenerator(amount) {
    const before = this.generator;
    this.generator = Math.min(this.generatorMax, this.generator + amount);
    return this.generator - before;
  }
  lose(cause) {
    this.phase = 'lost'; this.lossCause = cause;
    this.guard = false; this.crouch = false; this.guardAt = -100;
    this.comboHit = null; this.queuedPunch = null; this.dashUntil = -1;
    this.projectiles = [];
    this.message = cause === 'generator' ? 'Máy phát đã ngừng hoạt động. Hãy thử lại đợt.' : 'Robot đã bị hạ. Hãy thử lại đợt.';
  }

  // ---- Đồng hồ ----------------------------------------------------------------------
  tick(dt) {
    if (this.phase !== 'playing') return super.tick(dt);
    const before = this.time;
    super.tick(dt);
    if (this.time <= before) return;
    // Phần riêng Màn 2 chạy cả khi bước này vừa hạ địch cuối, để xét "cùng một bước".
    this.tickProjectiles();
    this.tickMines();
    this.tickTruckDrops();
    for (const e of this.alive()) if (e.def.saboteur) e.distance = this.saboteurDistance(e.laneX);
    this.settle();
  }
  // Thua xét trước thắng: máy phát hoặc Ronaldo về 0 trong cùng bước với điều kiện thắng là thua (5.4).
  settle() {
    if (this.phase === 'won' || this.phase === 'playing') {
      if (this.hp <= 0) this.lose('hp');
      else if (this.generator <= 0) this.lose('generator');
    }
    if (this.phase === 'playing' && this.pendingWin && !this.mines.length) {
      this.pendingWin = false;
      this.phase = 'won'; this.message = 'Đợt tấn công đã bị đẩy lùi. Máy phát an toàn.';
    }
  }
  killEnemy(e) {
    // Kẻ phá hoại do xe thả thêm: không tính vào bộ đếm 16 và không làm đợt xong sớm.
    if (e.minion) { this.total++; this.minionKills++; }
    super.killEnemy(e);
    // Người bắn chết thì viên đang bay bị hủy (5.5).
    this.projectiles = this.projectiles.filter(p => p.uid !== e.uid);
    if (e.def.truck) this.truckExplodes(e);
    if (this.phase !== 'won') return;
    if (this.generator <= 0) { this.lose('generator'); return; }
    // Còn mìn đang đếm: đợt chưa xong tới khi mìn được gỡ hoặc nổ (chỗ tự diễn giải).
    if (this.mines.length) {
      this.phase = 'playing'; this.pendingWin = true;
      this.message = 'Hết địch — nhưng còn MÌN trên máy phát! Lướt về gỡ ngay.';
    }
  }

  // ---- Pháo thủ và đạn ----------------------------------------------------------------
  cannonLead(e) {
    const lead = Math.max(this.tuning.minWindup, CANNON_LEAD * this.tuning.windupMul);
    return lead + (this.earlyWarn && e.shots === 0 ? EARLY_WARN : 0);
  }
  tickGunner(e, dt) {
    if (e.def.truck) return this.tickBarrage(e, dt);
    if (e.def.cannon) return this.tickCannon(e, dt);
    return super.tickGunner(e, dt);
  }
  tickCannon(e, dt) {
    e.life += dt;
    if (e.state !== 'windup') {
      // Bị EMP ngắt giữa lúc ngắm: báo trước lại từ đầu.
      if (e.life > e.fireAt) e.fireAt = e.life + this.cannonLead(e);
      const lead = this.cannonLead(e);
      if (e.life + 1e-9 >= e.fireAt - lead) {
        e.state = 'windup'; e.seq = ['yellow']; e.seqIndex = 0;
        e.windup = lead; e.clock = Math.max(0, e.life - (e.fireAt - lead));
        this.events.push({type: 'windup', uid: e.uid, color: 'yellow', shell: true});
        this.message = e.shots === 0 && this.earlyWarn
          ? 'ĐOÀN DẪN ĐƯỜNG: “Pháo thủ đang ngắm!” — xòe tay đỡ đúng nhịp để phản đạn'
          : 'Pháo thủ ngắm — xòe tay đỡ đúng lúc đạn chạm để phản đạn!';
      }
      return;
    }
    if (e.life + 1e-9 < e.fireAt) return;
    // Mỗi người bắn tối đa một viên đang bay (5.5): còn viên cũ thì giữ nòng.
    let wait = this.projectiles.some(p => p.uid === e.uid) ? dt : this.cannonYield();
    if (wait > 1e-6) { e.fireAt += wait; e.windup += wait; return; }
    this.projectiles.push({uid: e.uid, firedAt: this.time, arriveAt: this.time + CANNON_FLIGHT, back: false});
    this.events.push({type: 'shell', uid: e.uid});
    e.shots++;
    e.state = 'recover'; e.seq = null; e.clock = 0;
    e.fireAt = e.life + CANNON_PERIOD;
  }
  // Luật nhường nhịp (4.2, 5.5): viên đạn không chạm trong 0,6 giây quanh lúc đòn cận chiến chạm.
  cannonYield(flight = CANNON_FLIGHT) {
    const gap = this.tuning.yieldGap;
    const planned = this.time + flight;
    let hit = planned;
    if (hit - this.lastMeleeImpactAt < gap) hit = this.lastMeleeImpactAt + gap;
    for (const m of this.alive()) {
      if (!isMelee(m)) continue;
      for (const at of this.meleeImpactTimes(m)) if (at > hit - gap && at < hit + gap) hit = at + gap;
    }
    return hit - planned;
  }
  // Chiều ngược lại: đòn cận chiến sắp chạm mà có viên đạn đang bay tới gần đó thì đòn chờ.
  shellYield() {
    const gap = this.tuning.yieldGap;
    let at = this.time;
    if (at - this.lastShellImpactAt < gap) at = this.lastShellImpactAt + gap;
    // Mỗi người bắn chỉ một viên, nên chỉ cần xét theo thứ tự lúc chạm (không lặp lại, tránh sai số số thực).
    const arrivals = this.projectiles.filter(p => !p.back).map(p => p.arriveAt).sort((a, b) => a - b);
    for (const a of arrivals) if (Math.abs(a - at) < gap - 1e-9) at = a + gap;
    return at - this.time;
  }
  tickProjectiles() {
    for (const p of [...this.projectiles]) {
      if (this.phase === 'lost') return;
      if (this.time + 1e-9 < p.arriveAt) continue;
      const i = this.projectiles.indexOf(p);
      if (i < 0) continue;   // đã bị hủy trong bước này (người bắn chết, xe chuyển pha)
      this.projectiles.splice(i, 1);
      const shooter = this.enemies.find(e => e.uid === p.uid && e.state !== 'dead');
      if (p.back) {
        // Phản đạn tự tìm đúng người bắn: 30 (pháo thủ), 35 (đạn lớn của xe), 10 (viên đầu loạt nhỏ bật ngược).
        if (shooter) {
          this.events.push({type: 'reflectHit', uid: shooter.uid, big: !!p.big});
          const power = p.bounce ? BURST_BOUNCE : (p.big ? BIG_REFLECT : REFLECT_DAMAGE) + this.extra.reflectBonus;
          this.damageEnemy(shooter, power, {reflect: true, charged: true});
          if (shooter.state === 'dead') this.message = shooter.def.truck ? 'PHẢN ĐẠN HẠ XE PHÁO!' : 'PHẢN ĐẠN HẠ PHÁO THỦ!';
          else if (shooter.def.truck && this.phase === 'playing' && shooter.truckPhase === 1)
            this.message = p.big ? `PHẢN ĐẠN LỚN TRÚNG XE · −${power}` : `ĐẠN BẬT NGƯỢC TRÚNG XE · −${BURST_BOUNCE}`;
        }
        continue;
      }
      this.shellImpact(p, shooter);
    }
  }
  // Bảng bốn cách xử lý đạn (5.5).
  shellImpact(p, shooter) {
    if (p.big) return this.bigImpact(p, shooter);
    this.lastShellImpactAt = this.time;
    if (this.time < this.dashUntil || this.crouch) {
      this.damageGenerator(SHELL_GENERATOR, 'shell');
      this.events.push({type: 'shellPass', uid: p.uid});
      if (this.phase !== 'playing' && this.phase !== 'won') return;
      if (!this.seenGeneratorHint) {
        this.seenGeneratorHint = true;
        this.message = 'Phía sau bạn là máy phát — hãy đỡ đạn!';
        this.events.push({type: 'generatorHint'});
      } else this.message = `Đạn bay qua — máy phát −${Math.max(1, Math.round(SHELL_GENERATOR * this.generatorMul))}`;
      return;
    }
    const guard = this.guard && !this.stunned();
    const perfect = guard && this.time - this.guardAt <= this.shellWindow + 1e-9;
    if (perfect && shooter) {
      // Đổi màu lam, bay ngược 0,55 giây. Không nạp phản kích ×2, không bật sóng Găng Gác Cổng.
      this.perfects++;
      this.projectiles.push({uid: p.uid, firedAt: this.time, arriveAt: this.time + REFLECT_FLIGHT, back: true});
      this.message = 'PHẢN ĐẠN! Đạn bay ngược về pháo thủ';
      this.events.push({type: 'perfect', shell: true}, {type: 'deflect', uid: p.uid});
      return;
    }
    const dmg = this.tuning.dmgMul;
    if (guard) this.hurt(Math.max(1, Math.round(SHELL_BLOCK * dmg)), true, 'Đỡ đạn pháo');
    else this.hurt(Math.max(1, Math.round(SHELL_HIT * dmg)), false, 'Trúng đạn pháo');
    this.events.push({type: 'shellBreak', uid: p.uid});
  }
  // Lính súng (5.6): lướt né loạt đạn thì cả loạt lọt vào máy phát, −4 mỗi viên.
  shot(e) {
    const leak = !!e.burst?.dodged && !this.away;
    // Xe pháo: viên đầu loạt nhỏ đỡ hoàn hảo thì bật ngược 10 sát thương (5.8).
    const bounce = e.def.truck && e.burst && e.burst.shots === 0 && e.burst.perfect && !leak && this.guard && !this.stunned();
    super.shot(e);
    if (bounce && e.state !== 'dead' && this.phase === 'playing') {
      this.projectiles.push({uid: e.uid, firedAt: this.time, arriveAt: this.time + BIG_REFLECT_FLIGHT, back: true, bounce: true});
      this.message = 'ĐỠ HOÀN HẢO — VIÊN ĐẦU BẬT NGƯỢC VỀ XE PHÁO';
    }
    if (!leak || this.phase !== 'playing') return;
    const d = this.damageGenerator(LEAK_PER_BULLET, 'leak');
    if (this.phase !== 'playing') return;
    if (!this.seenLeakHint) {
      this.seenLeakHint = true;
      this.message = 'Đạn lọt vào máy phát! Giơ ba ngón kéo lính súng xuống rồi đấm.';
    } else this.message = `Lướt né loạt đạn — đạn lọt vào máy phát −${d}`;
  }
  // Pháo thủ chỉ nhận sát thương từ phản đạn (5.6). Kẻ phá hoại bị đấm thì ngã 0,6 giây.
  damageEnemy(e, damage, opts = {}) {
    if (e.def.cannon && !opts.reflect) {
      this.events.push({type: 'cannonImmune', uid: e.uid});
      return;
    }
    if (e.def.truck) return this.damageTruck(e, damage, opts);
    super.damageEnemy(e, damage, opts);
    if (e.def.saboteur && e.hp > 0) {
      e.staggerUntil = Math.max(e.staggerUntil, this.time + SABOTEUR_FALL);
      this.events.push({type: 'saboteurDown', uid: e.uid});
    }
  }

  // ---- XE PHÁO ĐIỆN TỪ (5.8) ------------------------------------------------------------
  // Đồng hồ riêng `life` chỉ chạy khi xe không khựng. Pha 1 đứng ở khoảng cách 12 bắn; pha 2 lao vào húc ủi.
  truckLead(e) {
    if (e.nextKind !== 'big') return e.burstLead;
    const lead = Math.max(this.tuning.minWindup, BIG_LEAD * this.tuning.windupMul);
    // Mở hầm: báo sớm 0,4 giây phát đạn lớn đầu tiên của mỗi pha. Duy chọn A (22/12): pha 2 không bắn đạn lớn nên không có.
    return lead + (this.earlyWarn && e.truckPhase === 1 && e.phaseShots === 0 ? EARLY_WARN : 0);
  }
  // Pha 1 · Pháo kích: đạn lớn đều 3,5 giây; sau mỗi 2 đạn lớn xen 1 loạt nhỏ 3 viên ở giữa hai đạn lớn.
  tickBarrage(e, dt) {
    e.life += dt;
    if (e.state === 'firing') {
      while (e.burst && e.burst.shots < BURST_SHOTS && this.time >= e.burst.start + e.burst.shots * BURST_GAP - 1e-9) {
        this.shot(e);
        if (this.phase !== 'playing' || e.truckPhase !== 1) return;
      }
      if (e.burst && e.burst.shots >= BURST_SHOTS) { e.burst = null; e.state = 'recover'; e.seq = null; e.clock = 0; }
      return;
    }
    if (e.state !== 'windup') {
      const lead = this.truckLead(e);
      if (e.life + 1e-9 >= e.nextAt - lead) {
        const big = e.nextKind === 'big';
        e.state = 'windup'; e.seq = [big ? 'yellow' : 'bullet']; e.seqIndex = 0;
        e.windup = lead; e.clock = Math.max(0, e.life - (e.nextAt - lead));
        this.events.push({type: 'windup', uid: e.uid, color: big ? 'yellow' : 'bullet', shell: big, big});
        if (big) this.message = this.earlyWarn && e.phaseShots === 0
          ? 'ĐOÀN DẪN ĐƯỜNG: “Xe pháo nạp đạn lớn!” — xòe tay đỡ đúng lúc đạn chạm để phản 35'
          : 'XE PHÁO NẠP ĐẠN LỚN — xòe tay đỡ đúng lúc đạn chạm để phản 35!';
        else this.message = 'Xe pháo xả loạt nhỏ — xòe tay đỡ, viên đầu đỡ hoàn hảo sẽ bật ngược!';
      }
      return;
    }
    if (e.life + 1e-9 < e.nextAt) return;
    const fireLife = e.nextAt;
    if (e.nextKind === 'big') {
      // Mỗi người bắn tối đa một viên đang bay; luật nhường nhịp với đòn cận chiến.
      const wait = this.projectiles.some(p => p.uid === e.uid && !p.back) ? dt : this.cannonYield(BIG_FLIGHT);
      if (wait > 1e-6) { e.nextAt += wait; e.windup += wait; return; }
      this.projectiles.push({uid: e.uid, firedAt: this.time, arriveAt: this.time + BIG_FLIGHT, back: false, big: true});
      this.events.push({type: 'shell', uid: e.uid, big: true});
      e.phaseShots++;
      e.state = 'recover'; e.seq = null; e.clock = 0;
      e.bigAt = fireLife + BIG_PERIOD;
      if (e.phaseShots % BURST_EVERY === 0) {
        e.nextKind = 'burst'; e.nextAt = fireLife + BURST_OFFSET;
        e.burstLead = Math.min(BURST_OFFSET - 0.2, this.rollWindup(e, 'bullet'));
      } else { e.nextKind = 'big'; e.nextAt = e.bigAt; }
      return;
    }
    const wait = this.yieldDelay(e);
    if (wait > 1e-6) { e.nextAt += wait; e.windup += wait; return; }
    const perfect = this.guard && !this.stunned() && this.time - this.guardAt <= this.shellWindow + 1e-9;
    e.burst = {start: this.time, shots: 0, dodged: this.time < this.dashUntil, perfect};
    e.state = 'firing'; e.clock = 0;
    e.nextKind = 'big'; e.nextAt = Math.max(e.bigAt, fireLife + 0.6);
    this.shot(e);
  }
  // Đạn lớn chạm (5.8): đỡ hoàn hảo phản 35, đỡ thường −8, đứng chịu −16 (Duy duyệt 22/12), cúi/lướt máy phát −25.
  bigImpact(p, shooter) {
    this.lastShellImpactAt = this.time;
    if (this.time < this.dashUntil || this.crouch) {
      const d = this.damageGenerator(BIG_GENERATOR, 'bigShell');
      this.events.push({type: 'shellPass', uid: p.uid, big: true});
      if (this.phase !== 'playing' && this.phase !== 'won') return;
      if (!this.seenGeneratorHint) {
        this.seenGeneratorHint = true;
        this.message = 'Phía sau bạn là máy phát — hãy đỡ đạn!';
        this.events.push({type: 'generatorHint'});
      } else this.message = `Đạn lớn bay qua — máy phát −${d}`;
      return;
    }
    const guard = this.guard && !this.stunned();
    const perfect = guard && this.time - this.guardAt <= this.shellWindow + 1e-9;
    if (perfect && shooter) {
      this.perfects++;
      this.projectiles.push({uid: p.uid, firedAt: this.time, arriveAt: this.time + BIG_REFLECT_FLIGHT, back: true, big: true});
      this.message = 'PHẢN ĐẠN LỚN! Đạn bay ngược về xe pháo';
      this.events.push({type: 'perfect', shell: true, big: true}, {type: 'deflect', uid: p.uid, big: true});
      return;
    }
    const dmg = this.tuning.dmgMul;
    if (guard) this.hurt(Math.max(1, Math.round(BIG_BLOCK * dmg)), true, 'Đỡ đạn lớn');
    else this.hurt(Math.max(1, Math.round(BIG_HIT * dmg)), false, 'Trúng đạn lớn');
    this.events.push({type: 'shellBreak', uid: p.uid, big: true});
  }
  // Máu xe: pha 1 dừng đúng ở vạch 75 rồi sang pha 2 (Duy duyệt 22/12); cú đấm vào két đang mở ×1,5; qua mốc 110 / 40 thì thả kẻ phá hoại.
  damageTruck(e, damage, opts = {}) {
    if (e.state === 'dead') return;
    if (e === this.radiatorTarget && !opts.reflect) {
      damage = Math.round(damage * RADIATOR_MUL);
      this.radiatorHit = damage;
      this.events.push({type: 'radiatorHit', uid: e.uid, damage});
    }
    if (e.truckPhase === 1) damage = Math.max(0, Math.min(damage, e.hp - e.p2At));
    super.damageEnemy(e, damage, opts);
    if (e.state === 'dead') return;
    while (e.dropsDone < e.drops.length && e.hp <= e.drops[e.dropsDone]) { e.dropsDone++; e.pendingDrops++; }
    if (e.truckPhase === 1 && e.hp <= e.p2At) this.startCharge(e);
  }
  startCharge(e) {
    e.truckPhase = 2; e.ranged = false; e.heavy = true; e.mode = 'melee';
    e.burst = null; e.seq = null; e.state = 'charge'; e.clock = 0;
    e.chargeFrom = e.distance; e.chargeAt = e.life;
    e.phaseShots = 0; e.lastColor = null; e.sameCount = 0;
    if (this.comboHit?.uid === e.uid) this.comboHit = null;
    // Pháo quá nhiệt: viên đang bay của xe bị hủy (Duy duyệt 22/12); đạn phản đang bay về xe vẫn trúng.
    this.projectiles = this.projectiles.filter(p => p.uid !== e.uid || p.back);
    this.message = 'PHÁO QUÁ NHIỆT — XE PHÁO LAO VÀO HÚC ỦI! Đỡ đòn vàng, lướt né đòn đỏ, đấm vào két tản nhiệt.';
    this.events.push({type: 'truckPhase', uid: e.uid, phase: 2});
  }
  // Pha 2 · Húc ủi. Trả true nếu đã xử lý xong bước này; false thì để luật cận chiến chung (Màn 1 + bám theo) lo.
  tickRam(e, dt) {
    e.life += dt;
    if (e.state === 'charge') {
      const k = Math.min(1, (e.life - e.chargeAt) / TRUCK_CHARGE);
      e.distance = e.chargeFrom + (MELEE_DIST - e.chargeFrom) * k;
      if (k >= 1) { e.distance = MELEE_DIST; this.beginSequence(e, this.pickSequence(e)); }
      return true;
    }
    // Xong lúc cắm càng mà Ronaldo đã lùi về máy phát: xe chạy tới rồi mới đánh.
    if (e.state === 'recover' && e.clock >= e.recoverFor && e.distance > MELEE_DIST + 1e-6 && e.followUntil == null) {
      e.state = 'approach'; e.clock = 0;
    }
    return false;
  }
  // Đòn đỏ cắm càng xuống đất: xe đứng yên và mở két tản nhiệt 2,5 giây (lướt né hay trúng đều mở).
  meleeImpact(e, color) {
    super.meleeImpact(e, color);
    if (!e.def.truck || color !== 'red' || e.state === 'dead') return;
    e.radiatorUntil = this.time + RADIATOR_OPEN;
    this.events.push({type: 'radiator', uid: e.uid});
    if (this.phase === 'playing') this.message += ' · KÉT TẢN NHIỆT MỞ — ĐẤM DỒN ×1,5!';
  }
  // Thả kẻ phá hoại ở mốc 110 và 40; luật tối đa một kẻ phá hoại: lần sau chờ tên trước chết (Duy duyệt 22/12).
  tickTruckDrops() {
    const t = this.truck;
    if (!t || !t.pendingDrops || this.phase !== 'playing') return;
    if (this.alive().some(e => e.def.saboteur)) return;
    t.pendingDrops--;
    const s = this.makeEnemy('pha-hoai');
    s.minion = true;
    this.enemies.push(s);
    this.events.push({type: 'spawn', uid: s.uid, enemy: s.type, minion: true}, {type: 'saboteurIn', uid: s.uid, lane: s.lane});
    this.message = 'XE PHÁO THẢ KẺ PHÁ HOẠI! Giơ ba ngón đẩy nó về trước khi nó tới máy phát.';
  }
  // Hết máu: xe nổ, khói che nửa sân, kẻ phá hoại do xe thả bị khói nổ cuốn đi (không tính vào 16; Duy duyệt 22/12).
  truckExplodes(e) {
    this.truckDown = true;
    this.smokeUntil = this.time + 6;
    for (const s of this.alive()) if (s.minion) {
      s.state = 'dead'; s.hp = 0; s.clock = 0; s.staggerUntil = -1; s.seq = null;
      this.events.push({type: 'swept', uid: s.uid});
    }
    this.events.push({type: 'truckDown', uid: e.uid});
    if (this.phase === 'won') this.message = 'XE PHÁO NỔ TUNG! Trạm năng lượng khởi động 100%.';
  }
  // Lựu đạn EMP: xe chỉ khựng 1,2 giây như trùm Màn 1, không mất lượt bắn đang ngắm.
  useItem(id) {
    if (id === FUSE) return this.useFuse();
    const t = id === 'emp' ? this.truck : null;
    const keep = t ? {...t} : null;
    const ok = super.useItem(id);
    if (ok && t) { Object.assign(t, keep); t.staggerUntil = Math.max(keep.staggerUntil, this.time + TRUCK_EMP); }
    return ok;
  }

  // Cầu chì dự phòng (5.9): máy phát hồi 25, cùng luật hồi ô nhanh với các đồ khác.
  useFuse() {
    if (this.phase !== 'playing') return false;
    if (this.time < this.itemReadyAt) { this.message = 'Ô NHANH ĐANG HỒI'; return false; }
    if (this.generator >= this.generatorMax) { this.message = 'MÁY PHÁT ĐANG ĐẦY'; return false; }
    const n = this.repairGenerator(FUSE_REPAIR);
    this.message = `CẦU CHÌ DỰ PHÒNG · MÁY PHÁT +${n}`;
    this.itemReadyAt = this.time + ITEM_COOLDOWN;
    this.itemUntil = this.time + ITEM_USE;
    this.itemsUsed++;
    this.events.push({type: 'item', id: FUSE});
    return true;
  }

  // ---- Kẻ phá hoại và mìn -------------------------------------------------------------
  tickMelee(e, dt) {
    if (e.def.saboteur) return this.tickSaboteur(e, dt);
    if (e.def.truck && this.tickRam(e, dt)) return;
    // Ronaldo vừa rời chỗ: địch cận chiến bám theo, tới sát sau 0,8 giây.
    if (e.followUntil != null) {
      if (this.time < e.followUntil) {
        const k = (this.time - e.followAt) / FOLLOW_DELAY;
        e.distance = e.followFrom + (MELEE_DIST - e.followFrom) * k;
        return;
      }
      e.followUntil = null; e.distance = MELEE_DIST; e.state = 'approach'; e.clock = 0;
    }
    if (e.state === 'windup' && e.clock >= e.windup) {
      const wait = this.shellYield();
      if (wait > 1e-6) { e.windup += wait; return; }
    }
    return super.tickMelee(e, dt);
  }
  // Chạy dọc làn bên tới máy phát, đặt mìn rồi chạy về mép sân và vào lại (chỗ tự diễn giải).
  // Không bao giờ đánh Ronaldo.
  tickSaboteur(e, dt) {
    if (e.state === 'run') {
      e.laneX = Math.max(0, e.laneX - SABOTEUR_SPEED * dt);
      if (e.laneX <= 0) {
        if (!this.mines.some(m => m.uid === e.uid)) this.plantMine(e);
        e.state = 'flee';
      }
    } else if (e.state === 'flee') {
      e.laneX = Math.min(SABOTEUR_LANE, e.laneX + SABOTEUR_SPEED * dt);
      if (e.laneX >= SABOTEUR_LANE) e.state = 'run';
    }
    e.distance = this.saboteurDistance(e.laneX);
  }
  plantMine(e) {
    this.mines.push({uid: e.uid, plantedAt: this.time, explodeAt: this.time + MINE_FUSE});
    this.events.push({type: 'mine', uid: e.uid});
    this.message = 'MÌN trên máy phát — 4 giây! Lướt về phía máy phát, đấm một cú để gỡ.';
  }
  tickMines() {
    for (const m of [...this.mines]) {
      if (this.phase === 'lost') return;
      if (this.time + 1e-9 < m.explodeAt) continue;
      this.mines.splice(this.mines.indexOf(m), 1);
      const d = this.damageGenerator(MINE_DAMAGE, 'mine');
      this.events.push({type: 'mineBoom'});
      if (this.phase === 'playing') this.message = `MÌN NỔ — máy phát −${d}`;
    }
  }
  // Giữ máy phát thì đạn lính súng phải ĐỠ: lời nhắc chung của lõi trận ("lướt né") chỉ đúng khi đứng xa máy phát.
  announce(e, color) {
    super.announce(e, color);
    if (color !== 'bullet' || this.away || e.def.truck) return;
    const big = this.events.at(-1);
    if (big?.type === 'introColor') { big.text = GUARD_BULLETS.hint; this.message = GUARD_BULLETS.hint; }
    else if (!e.seqIndex) this.message = GUARD_BULLETS.short;
  }
  canPunchNow() {
    return !(this.time < this.dashUntil || this.time < this.itemUntil ||
      this.time - this.lastPunch < this.mods.punchGap || this.stunned());
  }
  // Đứng sát máy phát mà có mìn: cú đấm gỡ mìn (kể cả đấm nạp lực, không tốn lượt hồi).
  punch(hand, options = {}) {
    if (this.phase === 'playing' && this.mines.length && this.atGenerator && this.canPunchNow() && !this.crouch) {
      const mine = this.mines.shift();
      this.queuedPunch = null;
      this.lastPunch = this.time; this.lastHand = hand;
      if (this.guard) this.guardAt = -100;
      this.events.push({type: 'swing', hand}, {type: 'defuse', uid: mine.uid});
      this.message = this.mines.length ? 'ĐÃ GỠ MỘT MÌN — còn mìn nữa!' : 'ĐÃ GỠ MÌN! Lướt về phía đại lộ để trở lại bệ chắn.';
      if (this.pendingWin && !this.mines.length) this.settle();
      return true;
    }
    const truck = this.truck;
    this.radiatorHit = null;
    this.radiatorTarget = truck && this.time < truck.radiatorUntil && this.target() === truck ? truck : null;
    const result = super.punch(hand, options);
    this.radiatorTarget = null;
    if (result && this.radiatorHit && this.phase !== 'lost') this.message += ` · KÉT TẢN NHIỆT ×1,5 (−${this.radiatorHit})`;
    this.radiatorHit = null;
    if (!result && this.phase === 'playing' && !this.queuedPunch && !this.target()) {
      const alive = this.alive();
      if (alive.length && alive.every(e => e.def.cannon)) this.message = 'PHÁO THỦ Ở XA — ĐỠ HOÀN HẢO ĐỂ PHẢN ĐẠN';
      else if (truck && truck.truckPhase === 1 && alive.every(e => e.def.truck || e.def.saboteur))
        this.message = 'XE PHÁO Ở XA — ĐỠ HOÀN HẢO ĐẠN LỚN ĐỂ PHẢN ĐẠN';
    }
    return result;
  }
  // Sóng xung kích không tác dụng lên xe pháo: "Giáp chặn sóng xung kích", không tốn lượt hồi (5.8).
  // Còn địch khác trong tầm (kẻ phá hoại) thì sóng vẫn đánh địch đó, xe đứng nguyên.
  pulse() {
    const truck = this.truck;
    if (!truck || this.phase !== 'playing') return this.pulseField();
    const could = !this.crouch && this.time >= this.dashUntil && this.time >= this.pulseReadyAt && !this.stunned();
    const i = this.enemies.indexOf(truck);
    this.enemies.splice(i, 1);
    let ok;
    try { ok = this.pulseField(); } finally { if (!this.enemies.includes(truck)) this.enemies.splice(Math.min(i, this.enemies.length), 0, truck); }
    if (this.phase !== 'playing') return ok;
    if (!ok && could) {
      this.message = 'Giáp chặn sóng xung kích';
      this.events.push({type: 'pulseBlocked', uid: truck.uid});
    } else if (ok) this.message += ' · GIÁP XE CHẶN SÓNG';
    return ok;
  }
  pulseField() {
    const range = this.mods.pulseRange;
    const pushed = this.alive().filter(e => e.def.saboteur && e.distance <= range);
    const net = this.extra.pulseNet;
    let ok = super.pulse();
    // Lưới chặn: có mìn đang đếm thì sóng luôn phát được, kể cả khi không địch nào trong tầm.
    if (!ok && net && this.mines.length && this.phase === 'playing' && !this.crouch &&
        this.time >= this.dashUntil && this.time >= this.pulseReadyAt && !this.stunned()) {
      this.pulseReadyAt = this.time + this.cooldown(this.mods.pulseCooldown);
      this.comboHit = null;
      this.message = 'SÓNG XUNG KÍCH';
      this.events.push({type: 'pulse', pushed: 0, pulled: 0});
      ok = true;
    }
    if (!ok) {
      const alive = this.alive();
      if (this.phase === 'playing' && alive.length && alive.every(e => e.def.cannon || e.def.saboteur) && alive.some(e => e.def.cannon)
        && this.time >= this.pulseReadyAt) this.message = 'Pháo thủ ngoài tầm sóng — đỡ đúng nhịp để phản đạn!';
      return false;
    }
    // Sóng đẩy kẻ phá hoại về mép sân và bắt chạy lại (5.6). Mìn đã đặt vẫn đếm.
    let n = 0;
    for (const e of pushed) {
      if (e.state === 'dead') continue;
      e.laneX = SABOTEUR_LANE; e.state = 'run'; e.staggerUntil = net ? this.time + net : -1; e.seq = null; e.clock = 0;
      e.distance = this.saboteurDistance(e.laneX);
      this.events.push({type: 'saboteurPushed', uid: e.uid});
      n++;
    }
    if (n && this.phase === 'playing') this.message += ' · KẺ PHÁ HOẠI BỊ ĐẨY VỀ MÉP SÂN';
    if (net && this.mines.length && this.phase === 'playing') {
      for (const m of this.mines.splice(0)) this.events.push({type: 'defuse', uid: m.uid});
      this.message += ' · LƯỚI CHẶN GỠ MÌN';
      this.settle();
    }
    return true;
  }
  // Găng Gác Cổng chỉ đẩy địch cận chiến; kẻ phá hoại giữ nguyên chỗ trên làn.
  guardWave() {
    // Xe pháo cũng không bị đẩy (giống trùm Màn 1) và giữ nguyên đòn đang vung.
    const keep = this.alive().filter(e => e.def.saboteur || e.def.truck)
      .map(e => [e, {state: e.state, distance: e.distance, laneX: e.laneX, seq: e.seq, seqIndex: e.seqIndex, clock: e.clock, windup: e.windup}]);
    super.guardWave();
    for (const [e, saved] of keep) Object.assign(e, saved);
  }

  // ---- Lướt đổi nghĩa ở Màn 2 (5.3) ----------------------------------------------------
  // Chỉ ngang về phía máy phát: lùi sát máy phát trong 0,55 giây. Về phía đại lộ: trở lại bệ chắn.
  // Lướt vẫn né đòn như mục 3. Rời chỗ thì đòn cận chiến đang vung bị hủy, địch bám theo sau 0,8 giây.
  dash(direction) {
    if (!super.dash(direction)) return false;
    if (this.away) return true;                 // đánh lính tuần ngoài bãi: lướt chỉ để né
    const target = direction === this.generatorSide ? 'generator' : 'plinth';
    if (target !== this.post) {
      const from = this.ronX;
      this.post = target;
      this.move = {from, at: this.time, until: this.dashUntil};
      this.message = target === 'generator' ? 'LƯỚT VỀ MÁY PHÁT' : 'LƯỚT VỀ BỆ CHẮN';
      this.events.push({type: 'retreat', post: target});
      this.comboHit = null;
      for (const m of this.alive()) {
        if (!isMelee(m)) continue;
        if (m.def.truck && m.state === 'charge') continue;   // đang lao vào: vẫn lao tới chỗ Ronaldo đứng
        if (m.def.truck && this.time < m.radiatorUntil) {
          // Xe đang cắm càng xuống đất: đứng yên, chỉ đổi khoảng cách theo chỗ Ronaldo đứng (Duy duyệt 22/12).
          m.distance = Math.max(MELEE_DIST, m.distance + (target === 'generator' ? GENERATOR_BACK : -GENERATOR_BACK));
          continue;
        }
        m.followFrom = m.distance + GENERATOR_BACK; m.followAt = this.time; m.followUntil = this.time + FOLLOW_DELAY;
        m.distance = m.followFrom; m.seq = null; m.state = 'approach'; m.clock = 0;
      }
    }
    return true;
  }
}
