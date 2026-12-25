// Lõi chiến đấu (kịch bản v2.0, mục 4.1–4.3).
// Mô hình 1 chiều: Ronaldo đứng yên, mỗi địch có "khoảng cách" tới Ronaldo. Tối đa hai địch cùng lúc:
// một địch cận chiến trước mặt và một lính súng đứng xa. Đấm luôn trúng địch gần nhất trong tầm.
// Bốn màu đòn: vàng (đỡ), lam (cúi), đỏ (lướt), đạn (lướt / đỡ giảm). Báo trước ngẫu nhiên có vòng thu hẹp.

import {perkMods} from './perks.js';
import {gloveMods, DEFAULT_GLOVE, TESLA_CHARGES, TESLA_STAGGER, TESLA_ARC} from './gloves.js';

export const DASH_DURATION = 0.55;
export const POWER_COOLDOWN = 4;
export const PUNCH_GAP = 0.3;
// A punch asked for too early (gap or dash) is kept this long and thrown as soon as it is allowed.
const PUNCH_BUFFER = 0.35;
export const PUNCH_RANGE = 2.7;
export const MELEE_DIST = 2.5;
export const PULSE_RANGE = 4.5;
export const PULL_RANGE = 10;
const SPAWN_MELEE = 7;
const SPAWN_RANGED = 10;
const STANDOFF = 8;
const WAIT_DIST = 4;            // địch cận chiến đứng chờ ở đây khi lính súng bị kéo lại gần
const DEATH_PAUSE = 1.1;
const RED_STUN = 0.4;
const BURST_SHOTS = 3;
const BURST_GAP = 0.2;          // 3 viên trong 0,4 giây
const PULL_STAGGER = 1.2;
const CLOSE_TIME = 4;           // lính súng bị kéo về sống quá 4 giây thì chạy lùi
const RETREAT_SPEED = 5.5 / 1.2;
const INTRO_SLOW = 1.2;         // lần đầu gặp mỗi màu: chậm còn 30% trong 1,2 giây (giờ thật)
const LOCK_REEL = 1;            // khóa nhịp: binh liên hoàn lảo đảo 1 giây
// Vật phẩm dùng trong trận (mục 4.7): 0,4 giây hoạt ảnh không đấm được, hồi 2 giây giữa hai lần dùng.
export const ITEM_USE = 0.4;
export const ITEM_COOLDOWN = 2;
const ITEM_HEAL = 30;
const EMP_STAGGER = 2.5;
const EMP_BOSS = 1.2;
const OVERCHARGE = 6;
const ION_TIME = 8;
// Trùm cổng thành (kịch bản v2.0 mục 4.4)
export const BOSS_INTRO = 6;
const BOSS_PLATES = 4;
const BOSS_KNEEL = 2.5;
const BOSS_OVERHEAT = 2.5;
const BOSS_BRIDGE = 9;
const BOSS_LAND = 4.5;

export const ATTACK_COLORS = Object.freeze({
  yellow: {label: 'VÀNG', css: '#ffc94a', hint: 'Đòn VÀNG — XÒE TAY ĐỠ', short: 'Đòn vàng — xòe tay đỡ!'},
  blue:   {label: 'LAM',  css: '#4fb6ff', hint: 'Đòn LAM — GIƠ CHỮ V', short: 'Đòn lam — giơ chữ V để cúi!'},
  red:    {label: 'ĐỎ',   css: '#ff4a3a', hint: 'Đòn ĐỎ — CHỈ NGANG ĐỂ LƯỚT', short: 'Đòn đỏ — chỉ ngang để lướt!'},
  bullet: {label: 'ĐẠN',  css: '#ff3355', hint: 'ĐẠN — LƯỚT HOẶC KÉO NÓ LẠI', short: 'Lính súng đang ngắm — lướt né!'}
});

// Năm loại địch thường (mục 4.2) + "chuan": binh cổ điển nhịp cố định, giữ cho bãi tập và test cũ.
export const ENEMY_TYPES = Object.freeze({
  chuan:       {name: 'Binh xung kích', hp: 40, cores: 3, fixed: true, attacks: [['yellow']], recover: [2, 2]},
  'xung-kich': {name: 'Binh xung kích', hp: 40, cores: 3, windup: [0.9, 1.5], attacks: [['yellow']], recover: [1.6, 2.4]},
  khien:       {name: 'Binh khiên', hp: 50, cores: 4, shield: true, windup: [1.0, 1.4], attacks: [['yellow']], recover: [2, 2]},
  sung:        {name: 'Lính súng', hp: 30, cores: 3, ranged: true, windup: [0.8, 1.3], recover: [2.2, 2.2]},
  nang:        {name: 'Lính nặng', hp: 90, cores: 6, heavy: true, speed: 1.4, scale: 1.4,
                attacks: [['blue'], ['red']], windupBy: {blue: [1.1, 1.6], red: [1.3, 1.8]}, recover: [1.8, 1.8], recoverAfterRed: 2.4},
  'lien-hoan': {name: 'Binh liên hoàn', hp: 45, cores: 4, chain: true, windup: [0.9, 1.3],
                attacks: [['yellow', 'yellow'], ['yellow', 'blue'], ['yellow', 'yellow', 'blue']],
                hardAttacks: [['yellow', 'blue', 'red']], recover: [1.6, 2.2]},
  boss:        {name: 'Tướng gác cổng', title: 'TƯỚNG GÁC CỔNG', hp: 200, cores: 0, boss: true, scale: 2, speed: 1.6,
                adds: ['khien', 'xung-kich'],
                windupBy: {yellow: [1.1, 1.6], blue: [1.1, 1.5], red: [1.4, 1.8]},
                enraged: {yellow: [0.8, 1.1], blue: [0.8, 1.1], red: [1.0, 1.3]},
                rocket: [5, 7], recover: [1.8, 1.8]}
});

// Số địch của một đợt: trùm tính cả lính phụ nó gọi ra.
export function waveSize(wave) {
  return wave.flat().reduce((n, t) => n + 1 + (ENEMY_TYPES[t]?.adds?.length ?? 0), 0);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Simulation clock is independent from wall time: pause and story choices freeze every combat timer.
export class Combat {
  constructor(total = 4, options = {}) {
    this.choiceAfterKill = options.choiceAfterKill ?? null;
    this.perfectWindow = options.perfectWindow ?? 0.6;
    this.introSlow = options.introSlow ?? false;
    this.bossIntro = options.bossIntro ?? false;
    this.seenColors = new Set();
    this.gloveId = options.glove ?? DEFAULT_GLOVE;
    this.setPerks(options.perks ?? []);
    this.seed = options.seed ?? Math.floor(Math.random() * 2 ** 32);
    this.setWave(options.wave ?? Array.from({length: total}, () => 'chuan'));
    this.setTuning(options.tuning);
    this.reset();
  }
  // Độ khó: máu mỗi địch, sát thương khi trúng/đỡ và thời gian địch vung đòn. Mặc định là mức Thường.
  // Các loại địch mới nhân theo tỉ lệ so với mức Thường (40 máu, 10 sát thương, 1,2 giây).
  setTuning(t = {}) {
    const tuning = {enemyHp: t.enemyHp ?? 40, hitDamage: t.hitDamage ?? 10, blockDamage: t.blockDamage ?? 5, windup: t.windup ?? 1.2};
    tuning.hard = t.hard ?? tuning.windup < 1;
    tuning.hpMul = tuning.enemyHp / 40;
    tuning.dmgMul = tuning.hitDamage / 10;
    tuning.windupMul = tuning.windup / 1.2;
    tuning.minWindup = Math.max(0.65, 0.8 * tuning.windupMul);
    tuning.yieldGap = tuning.hard ? 0.3 : 0.6;
    this.tuning = tuning;
  }
  // Thẻ nâng cấp đang có (mục 4.5). Giữ qua reset(); lớp điều phối màn đặt lại trước mỗi trận.
  setPerks(perks = []) {
    this.perks = [...perks];
    this.mods = gloveMods(perkMods(this.perks), this.gloveId);
    this.maxHp = this.mods.maxHp;
    if (this.hp > this.maxHp) this.hp = this.maxHp;
  }
  // Găng đang đeo (mục 4.7). Giữ qua reset() như thẻ; chỉ đổi ngoài trận.
  setGlove(id = DEFAULT_GLOVE) {
    this.gloveId = id;
    this.setPerks(this.perks);
  }
  get comboWindow() { return this.mods.comboWindow; }
  // Pin quá tải: mọi kỹ năng hồi nhanh gấp đôi trong 6 giây.
  cooldown(base) { return this.time < this.overchargeUntil ? base / 2 : base; }
  // Sát thương một cú đấm sau thẻ: +3 mỗi Nắm đấm thép, phản kích 20/30, Búa phá khiên, Cuồng nộ.
  punchDamage(target, power, counter) {
    const m = this.mods;
    let d = power ? m.powerDamage : counter ? m.counterDamage : m.punch;
    if (!power) d += m.punchBonus;
    if (power && (target.heavy || target.def.boss)) d += m.powerHeavyBonus;
    if (m.rage && this.hp < 30) d = Math.round(d * 1.5);
    return d;
  }
  setWave(wave) {
    this.wave = wave.map(g => Array.isArray(g) ? [...g] : [g]);
    this.total = waveSize(this.wave);
  }
  reset() {
    this.phase = 'ready'; this.time = 0; this.hp = this.maxHp; this.kills = 0;
    this.coresGained = 0;
    this.guard = false; this.crouch = false;
    this.guardAt = -100; this.bonusUntil = -1; this.lastPunch = -1;
    this.lastHand = 'left'; this.message = 'Phòng tuyến đang chờ bạn'; this.events = [];
    this.perfects = 0;
    this.choice = null;
    this.comboHit = null;
    this.dashDirection = null;
    this.dashUntil = -1;
    this.dashReadyAt = 0;
    this.pulseReadyAt = 0;
    this.powerReadyAt = 0;
    this.stunUntil = -1;
    this.queuedPunch = null;
    this.slowLeft = 0;
    this.lastMeleeImpactAt = -100;
    this.itemReadyAt = 0; this.itemUntil = -1; this.itemsUsed = 0;
    this.overchargeUntil = -1; this.ionUntil = -1; this.ionBlockAt = -1;
    this.teslaCharge = 0;
    this.guardWavePending = false;
    this.rng = mulberry32(this.seed);
    this.uid = 0;
    this.queue = this.wave.map(g => [...g]);
    this.enemies = [];
    this.lastDeathAt = -100;
    this.introLeft = 0;
    this.introQueued = false;
    this.bossEntry = null;
    this.spawnNext();
  }

  // ---- Danh sách địch -------------------------------------------------------------
  alive() { return this.enemies.filter(e => e.state !== 'dead'); }
  // Địch "chính" để hiện máu / tư thế: địch gần nhất còn sống, không có thì địch vừa chết.
  get focus() {
    const alive = this.alive();
    if (alive.length) return alive.reduce((a, b) => (b.distance < a.distance ? b : a));
    return this.enemies.at(-1) ?? null;
  }
  target() {
    let best = null;
    for (const e of this.alive()) if (e.distance <= PUNCH_RANGE && (!best || e.distance < best.distance)) best = e;
    return best;
  }
  // Tương thích với giao diện và test cũ (một địch): đọc/ghi qua địch chính.
  get enemyHp() { return this.focus?.hp ?? 0; }
  set enemyHp(v) { if (this.focus) this.focus.hp = v; }
  get enemyMaxHp() { return this.focus?.maxHp ?? this.tuning.enemyHp; }
  get enemyState() { return this.focus?.state ?? 'dead'; }
  set enemyState(v) { if (this.focus) this.focus.state = v; }
  get distance() { return this.focus?.distance ?? SPAWN_MELEE; }
  set distance(v) { if (this.focus) this.focus.distance = v; }
  get enemyClock() { return this.focus?.clock ?? 0; }
  set enemyClock(v) { if (this.focus) this.focus.clock = v; }
  get staggerUntil() { return this.focus?.staggerUntil ?? -1; }
  set staggerUntil(v) { if (this.focus) this.focus.staggerUntil = v; }

  makeEnemy(type) {
    const def = ENEMY_TYPES[type];
    if (!def) throw new Error(`Không có loại địch "${type}"`);
    const hp = def.fixed ? this.tuning.enemyHp : Math.round(def.hp * this.tuning.hpMul);
    return {
      uid: ++this.uid, type, def, name: def.name, hp, maxHp: hp,
      distance: def.ranged ? SPAWN_RANGED : SPAWN_MELEE,
      state: 'approach', clock: 0, staggerUntil: -1,
      seq: null, seqIndex: 0, windup: 0, lastWindup: null, recoverFor: 2,
      shield: !!def.shield, ranged: !!def.ranged, heavy: !!def.heavy,
      mode: def.ranged ? 'far' : 'melee', bursts: 0, burst: null, closeSince: 0,
      lastColor: null, sameCount: 0,
      ...(def.boss ? {
        bossPhase: 1, plates: BOSS_PLATES, attacks: 0, addQueue: [...def.adds], addDiedAt: -100,
        p2At: Math.round(hp * 0.7), p3At: Math.round(hp * 0.35), overheatUntil: -1, mode: 'melee',
        distance: BOSS_LAND
      } : {})
    };
  }
  spawnNext() {
    const group = this.queue.shift();
    if (!group) return false;
    this.enemies = group.map(t => this.makeEnemy(t));
    for (const e of this.enemies) this.events.push({type: 'spawn', uid: e.uid, enemy: e.type});
    const boss = this.enemies.find(e => e.def.boss);
    if (boss) {
      // Điểm lưu để "Thử lại chốt" đánh lại ngay từ đoạn boss.
      this.bossEntry = {hp: this.hp, kills: this.kills, choice: this.choice, cores: this.coresGained};
      if (this.bossIntro) {
        if (this.phase === 'playing') this.beginIntro(); else this.introQueued = true;
      }
    }
    return true;
  }
  get boss() { return this.enemies.find(e => e.def.boss) ?? null; }
  beginIntro() {
    this.phase = 'intro'; this.introLeft = BOSS_INTRO; this.introQueued = false;
    this.guard = false; this.crouch = false; this.comboHit = null; this.queuedPunch = null;
    this.message = 'AN: Chỉ huy giữ cổng đã xuất hiện!';
    this.events.push({type: 'bossIntro'});
  }
  // Nắm tay phải hoặc phím bất kỳ để bỏ qua đoạn mở màn.
  skipIntro() {
    if (this.phase !== 'intro') return false;
    this.phase = 'playing'; this.introLeft = 0; this.guardAt = -100;
    this.message = 'AN: Giáp nó dày lắm — đánh liền tay hai cú mới thủng!';
    this.events.push({type: 'bossFight'});
    return true;
  }

  // ---- Lựa chọn, tạm dừng, đầu vào -------------------------------------------------
  // Camera play punches with one hand, so the robot alternates its fists automatically.
  nextHand() { return this.lastHand === 'left' ? 'right' : 'left'; }
  start() {
    if (this.phase !== 'ready') return;
    this.phase = 'playing';
    if (this.introQueued) this.beginIntro();
  }
  choose(option) {
    if (this.phase !== 'choice' || !['engineers', 'civilians'].includes(option)) return false;
    this.choice = option;
    this.guard = false; this.crouch = false; this.guardAt = -100;
    this.phase = 'playing';
    const message = option === 'engineers'
      ? 'AN: Đã hạ cầu hàng đón đội kỹ sư! Địch tiếp theo đang tới!'
      : 'AN: Đã mở đường hầm đưa đoàn dân ra ngoài! Địch tiếp theo đang tới!';
    this.message = message;
    this.events.push({type: 'chosen', choice: option});
    this.spawnNext();
    return true;
  }
  pause(reason = 'Đã tạm dừng') {
    if (this.phase === 'playing') {
      this.phase = 'paused'; this.message = reason; this.guard = false; this.crouch = false;
      this.guardAt = -100;
      this.comboHit = null;
      this.dashUntil = -1;
      this.queuedPunch = null;
      this.slowLeft = 0;
    }
  }
  resume() { if (this.phase === 'paused') { this.guardAt = -100; this.phase = 'playing'; } }
  input(guard, crouch) {
    if (this.phase !== 'playing') return;
    if (guard && !this.guard && !crouch) {
      this.guardAt = this.time;
      // Giơ đỡ là ý định mới nhất: bỏ cú đấm còn xếp hàng, nếu không nó tung ra sau và xoá mốc đỡ hoàn hảo.
      this.queuedPunch = null;
    }
    this.guard = guard && !crouch; this.crouch = crouch;
  }
  stunned() { return this.time < this.stunUntil; }

  // ---- Đấm --------------------------------------------------------------------------
  // Guarding with the other hand does not block a punch, but the punch spends the guard's
  // perfect-timing window so punching cannot be used to keep a perfect guard primed.
  punch(hand, {power = false} = {}) {
    if (this.phase !== 'playing') return false;
    if (this.time < this.dashUntil || this.time < this.itemUntil || this.time - this.lastPunch < this.mods.punchGap || this.stunned()) {
      this.queuedPunch = {hand, power, until: Math.max(this.time + PUNCH_BUFFER, this.itemUntil + 0.05)};
      return false;
    }
    this.queuedPunch = null;
    if (this.crouch) { this.message = 'ĐANG CÚI NÉ — BỎ CHỮ V ĐỂ ĐẤM'; return false; }
    let target = this.target();
    if (power) {
      // A power punch that cannot land keeps its charge, like an out-of-range pulse.
      if (this.time < this.powerReadyAt) { this.message = 'ĐẤM NẠP LỰC ĐANG HỒI'; return false; }
      if (!target) { this.message = 'ĐỊCH NGOÀI TẦM ĐẤM NẠP LỰC'; return false; }
    }
    this.lastPunch = this.time; this.lastHand = hand;
    if (this.guard) this.guardAt = -100;
    this.events.push({type: 'swing', hand});
    if (!target) {
      this.comboHit = null;
      const near = this.focus;
      if (near && near.state !== 'dead') this.message = near.ranged && near.distance > PULSE_RANGE
        ? 'ĐẤM HỤT — LÍNH SÚNG Ở XA, GIƠ BA NGÓN ĐỂ KÉO NÓ LẠI' : 'ĐẤM HỤT — ĐỊCH CHƯA VÀO TẦM';
      return false;
    }
    if (target.def.boss) return this.punchBoss(target, hand, power);
    if (target.shield) {
      if (!power) {
        this.comboHit = null;
        this.message = 'KHIÊN CHẶN — ĐẤM NẠP LỰC!';
        this.events.push({type: 'shieldBlock', uid: target.uid});
        return true;
      }
      target.shield = false;
      this.powerReadyAt = this.time + this.cooldown(this.mods.powerCooldown);
      this.comboHit = null;
      this.damageEnemy(target, 10, {charged: true, power: true});
      this.events.push({type: 'shieldBreak', uid: target.uid});
      if (target.hp) this.message = 'VỠ KHIÊN!';
      return true;
    }
    const counter = this.time < this.bonusUntil;
    const charged = power || counter;
    const damage = this.punchDamage(target, power, counter);
    if (power) this.powerReadyAt = this.time + this.cooldown(this.mods.powerCooldown);
    else this.bonusUntil = -1;
    this.message = power ? 'ĐẤM NẠP LỰC' : counter ? 'PHẢN KÍCH ×2' : 'Trúng đích';
    if (power && target.heavy && target.hp > damage) {
      target.staggerUntil = Math.max(target.staggerUntil, this.time + this.mods.heavyStagger);
      this.message = 'ĐẤM NẠP LỰC · LÍNH NẶNG KHỰNG LẠI';
    }
    const previous = this.comboHit;
    const spark = this.teslaSpark();
    this.damageEnemy(target, damage, {charged, power});
    if (spark) this.teslaDischarge(target);
    if (target.hp && previous && previous.uid === target.uid && previous.hand !== hand && this.time - previous.time <= this.comboWindow) {
      this.comboHit = null;
      this.comboDash();
      if (target.heavy) {
        this.message = 'COMBO ĐỔI TAY · LÍNH NẶNG KHÔNG KHỰNG';
      } else {
        target.staggerUntil = this.time + this.mods.comboStagger;
        this.message = power ? 'ĐẤM NẠP LỰC · COMBO ĐỔI TAY'
          : counter ? 'PHẢN KÍCH ×2 · COMBO ĐỔI TAY' : 'COMBO ĐỔI TAY · ĐỊCH KHỰNG LẠI';
      }
      this.events.push({type: 'combo', uid: target.uid});
    } else if (target.hp) {
      this.comboHit = {hand, time: this.time, uid: target.uid};
    }
    return true;
  }
  // Đấm vào trùm: giai đoạn 1 có giáp (chỉ cú thứ hai của combo đổi tay hoặc đấm nạp lực mới vỡ một mảnh),
  // sau đó đánh thường; lúc quá nhiệt nhận ×1,5. Trùm không bao giờ khựng.
  punchBoss(b, hand, power) {
    const counter = this.time < this.bonusUntil;
    const previous = this.comboHit;
    const second = previous && previous.uid === b.uid && previous.hand !== hand && this.time - previous.time <= this.comboWindow;
    if (power) this.powerReadyAt = this.time + this.cooldown(this.mods.powerCooldown);
    if (b.plates > 0) {
      if (!power && !second) {
        this.comboHit = {hand, time: this.time, uid: b.uid};
        this.message = 'KENG — ĐÁNH LIỀN TAY!';
        this.events.push({type: 'armorBlock', uid: b.uid});
        return true;
      }
      if (!power && counter) this.bonusUntil = -1;
      this.comboHit = null;
      b.plates--;
      const target = Math.round(b.maxHp - (BOSS_PLATES - b.plates) * (b.maxHp - b.p2At) / BOSS_PLATES);
      const damage = b.hp - target;
      this.events.push({type: 'plateBreak', uid: b.uid, plates: b.plates});
      if (second) { this.events.push({type: 'combo', uid: b.uid}); this.comboDash(); }
      this.damageEnemy(b, damage, {charged: true, power});
      if (b.plates === 0) {
        b.state = 'kneel'; b.clock = 0; b.seq = null;
        this.message = 'GIÁP VỠ! ĐẤM ĐI!';
        this.events.push({type: 'armorBroken', uid: b.uid});
      } else this.message = `VỠ MỘT MẢNH GIÁP · CÒN ${b.plates}`;
      return true;
    }
    const overheat = this.time < b.overheatUntil;
    let damage = this.punchDamage(b, power, counter);
    if (!power) this.bonusUntil = -1;
    if (overheat) damage = Math.round(damage * 1.5);
    // Lúc quỵ gối vẫn đấm được, nhưng không đẩy thẳng qua giai đoạn 2 xuống giai đoạn 3.
    if (b.state === 'kneel') damage = Math.max(0, Math.min(damage, b.hp - (b.p3At + 10)));
    this.comboHit = second ? null : {hand, time: this.time, uid: b.uid};
    if (second) this.comboDash();
    this.message = (power ? 'ĐẤM NẠP LỰC' : counter ? 'PHẢN KÍCH ×2' : 'Trúng đích') + (overheat ? ' · QUÁ NHIỆT ×1,5' : '');
    const spark = this.teslaSpark();
    this.damageEnemy(b, damage, {charged: power || counter, power});
    if (spark) this.teslaDischarge(b);
    if (!b.hp && power) this.events.push({type: 'finisher', uid: b.uid});
    else if (b.hp && b.bossPhase === 2 && b.hp <= b.p3At) this.enrage(b);
    return true;
  }
  // Găng Tesla: mỗi cú trúng tích 1 điện; đủ 5 thì cú kế phóng điện. Trả true nếu cú này phóng.
  teslaSpark() {
    if (!this.mods.tesla) return false;
    if (this.teslaCharge >= TESLA_CHARGES) { this.teslaCharge = 0; return true; }
    this.teslaCharge++;
    return false;
  }
  teslaDischarge(target) {
    if (target.hp && !target.def.boss) target.staggerUntil = Math.max(target.staggerUntil, this.time + TESLA_STAGGER);
    const other = this.alive().filter(e => e !== target).sort((a, b) => b.distance - a.distance)[0];
    if (other) this.damageEnemy(other, TESLA_ARC, {charged: true});
    this.message = other ? 'PHÓNG ĐIỆN · TIA ĐIỆN NHẢY SANG TÊN CÒN LẠI' : 'PHÓNG ĐIỆN · ĐỊCH KHỰNG LẠI';
    this.events.push({type: 'tesla', uid: target.uid, arc: other?.uid ?? null});
  }
  // Găng Phản Lực: mỗi combo đổi tay rút 0,5 giây hồi lướt.
  comboDash() {
    if (this.mods.comboDash) this.dashReadyAt = Math.max(this.time, this.dashReadyAt - this.mods.comboDash);
  }

  // ---- Vật phẩm ---------------------------------------------------------------------
  // Dùng đồ ở ô nhanh. Trả true nếu đồ đã được dùng (lớp ngoài trừ đồ khỏi túi).
  useItem(id) {
    if (this.phase !== 'playing') return false;
    if (this.time < this.itemReadyAt) { this.message = 'Ô NHANH ĐANG HỒI'; return false; }
    const alive = this.alive();
    switch (id) {
      case 'sua-chua':
        if (this.hp >= this.maxHp) { this.message = 'MÁU ĐANG ĐẦY'; return false; }
        this.hp = Math.min(this.maxHp, this.hp + ITEM_HEAL);
        this.message = `BÌNH SỬA CHỮA · ${this.hp}/${this.maxHp} MÁU`;
        break;
      case 'emp':
        if (!alive.length) { this.message = 'KHÔNG CÓ ĐỊCH ĐỂ DÙNG EMP'; return false; }
        for (const e of alive) {
          if (e.def.boss) { e.staggerUntil = Math.max(e.staggerUntil, this.time + EMP_BOSS); continue; }
          e.staggerUntil = Math.max(e.staggerUntil, this.time + EMP_STAGGER);
          if (e.shield) { e.shield = false; this.events.push({type: 'shieldBreak', uid: e.uid}); }
          if (e.ranged && (e.state === 'windup' || e.state === 'firing')) {
            e.burst = null; e.seq = null; e.state = 'recover'; e.clock = 0; e.recoverFor = e.def.recover[0];
          }
        }
        this.comboHit = null;
        this.message = 'LỰU ĐẠN EMP · MỌI ĐỊCH KHỰNG LẠI';
        break;
      case 'pin-qua-tai':
        this.dashReadyAt = this.pulseReadyAt = this.powerReadyAt = this.time;
        this.overchargeUntil = this.time + OVERCHARGE;
        this.message = 'PIN QUÁ TẢI · KỸ NĂNG SẴN SÀNG, HỒI NHANH ×2';
        break;
      case 'chan-ion':
        this.ionUntil = this.time + ION_TIME;
        this.message = 'TẤM CHẮN ION · CHẶN TRỌN ĐÒN KẾ TIẾP';
        break;
      default:
        this.message = 'ĐỒ NÀY CHỈ DÙNG NGOÀI TRẬN';
        return false;
    }
    this.itemReadyAt = this.time + ITEM_COOLDOWN;
    this.itemUntil = this.time + ITEM_USE;
    this.itemsUsed++;
    this.events.push({type: 'item', id});
    return true;
  }
  get ionActive() { return this.time < this.ionUntil; }
  get overcharged() { return this.time < this.overchargeUntil; }

  enrage(b) {
    b.bossPhase = 3;
    this.message = 'TƯỚNG GÁC CỔNG NỔI GIẬN: “KHÔNG AI ĐƯỢC RA NGOÀI!”';
    this.events.push({type: 'bossPhase', uid: b.uid, phase: 3});
  }
  damageEnemy(e, damage, {charged = false, power = false} = {}) {
    e.hp = Math.max(0, e.hp - damage);
    this.events.push({type: 'hit', damage, charged, power, uid: e.uid});
    if (!e.hp) this.killEnemy(e);
  }
  killEnemy(e) {
    if (this.comboHit?.uid === e.uid) this.comboHit = null;
    e.staggerUntil = -1;
    e.state = 'dead'; e.clock = 0; e.burst = null; e.seq = null;
    this.kills++;
    this.lastDeathAt = this.time;
    if (e.minion) { const b = this.boss; if (b) b.addDiedAt = this.time; }
    const cores = Math.round(e.def.cores * this.mods.coreMul);
    this.coresGained += cores;
    if (this.mods.healOnKill && this.hp > 0) this.hp = Math.min(this.maxHp, this.hp + this.mods.healOnKill);
    this.events.push({type: 'kill', uid: e.uid, enemy: e.type, cores});
    if (this.kills >= this.total && this.hp > 0) { this.phase = 'won'; this.message = 'Bạn đã giữ được phòng tuyến.'; }
  }

  // ---- Kỹ năng ----------------------------------------------------------------------
  dash(direction) {
    if (this.phase !== 'playing' || this.time < this.dashReadyAt || !['left', 'right'].includes(direction)) return false;
    this.dashDirection = direction;
    this.dashUntil = this.time + DASH_DURATION;
    this.dashReadyAt = this.time + this.cooldown(this.mods.dashCooldown);
    this.message = direction === 'left' ? 'LƯỚT TRÁI' : 'LƯỚT PHẢI';
    this.events.push({type: 'dash'});
    return true;
  }
  // Sóng hai tác dụng: đẩy địch trong tầm 4,5, hút lính súng ở xa (4,5–10) về sát và làm nó khựng.
  pulse() {
    if (this.phase !== 'playing' || this.crouch || this.time < this.dashUntil ||
        this.time < this.pulseReadyAt || this.stunned()) return false;
    const alive = this.alive();
    if (!alive.length) return false;
    const range = this.mods.pulseRange;
    const near = alive.filter(e => !e.def.boss && e.distance <= range);
    const far = alive.filter(e => e.ranged && e.distance > range && e.distance <= PULL_RANGE);
    if (!near.length && !far.length) {
      if (alive.some(e => e.def.boss)) { this.message = 'GIÁP CHẶN SÓNG XUNG KÍCH'; return false; }
      this.message = alive.some(e => e.ranged) ? 'KHÔNG CÓ MỤC TIÊU CHO SÓNG' : 'ĐỊCH NGOÀI TẦM SÓNG XUNG KÍCH';
      return false;
    }
    this.pulseReadyAt = this.time + this.cooldown(this.mods.pulseCooldown);
    this.comboHit = null;
    for (const e of near) {
      e.staggerUntil = -1;
      e.distance += e.heavy ? 1 : 2;
      e.seq = null; e.clock = 0; e.burst = null;
      if (e.ranged) { e.mode = 'retreat'; e.state = 'retreat'; }
      else e.state = 'approach';
    }
    for (const e of far) {
      e.distance = MELEE_DIST;
      e.mode = 'close'; e.closeSince = this.time;
      e.burst = null;
      e.staggerUntil = this.time + PULL_STAGGER;
      this.beginSequence(e, ['yellow'], 1.0);
    }
    this.message = near.length && far.length ? 'SÓNG XUNG KÍCH · ĐẨY VÀ KÉO'
      : far.length ? 'SÓNG HÚT · KÉO LÍNH SÚNG LẠI' : 'SÓNG XUNG KÍCH · ĐẨY LÙI ĐỊCH';
    this.events.push({type: 'pulse', pushed: near.length, pulled: far.length});
    // Sóng điện: mỗi địch trúng sóng mất 8 máu và vỡ khiên.
    if (this.mods.pulseShock) {
      for (const e of [...near, ...far]) {
        if (e.shield) { e.shield = false; this.events.push({type: 'shieldBreak', uid: e.uid}); }
        this.damageEnemy(e, this.mods.pulseShock, {charged: true});
      }
      if (this.phase === 'playing') this.message += ' · SÓNG ĐIỆN';
    }
    return true;
  }

  // Găng Gác Cổng: đỡ hoàn hảo bắn sóng nhỏ đẩy địch cận chiến lùi 1 ô (không tốn hồi sóng xung kích).
  guardWave() {
    this.guardWavePending = false;
    if (this.phase !== 'playing') return;
    const near = this.alive().filter(e => !e.def.boss && e.distance <= MELEE_DIST + 0.5);
    for (const e of near) {
      e.distance += 1;
      if (e.ranged) continue;
      e.seq = null; e.clock = 0; e.state = 'approach';
    }
    if (near.length) {
      this.comboHit = null;
      this.events.push({type: 'guardWave', pushed: near.length});
    }
  }

  // ---- Đòn của địch -----------------------------------------------------------------
  rollWindup(e, color) {
    const def = e.def;
    if (def.fixed) return this.tuning.windup;
    const ranges = def.boss && e.bossPhase === 3 ? def.enraged : def.windupBy;
    const [lo, hi] = ranges?.[color] ?? def.windup;
    let w = lo + this.rng() * (hi - lo);
    // Hai đòn liền nhau lệch nhau ít nhất 0,15 giây để không ra một nhịp đều.
    for (let i = 0; i < 6 && e.lastWindup !== null && Math.abs(w - e.lastWindup) < 0.15; i++) w = lo + this.rng() * (hi - lo);
    if (e.lastWindup !== null && Math.abs(w - e.lastWindup) < 0.15) {
      w = e.lastWindup + 0.15 <= hi ? e.lastWindup + 0.15 : Math.max(lo, e.lastWindup - 0.15);
    }
    e.lastWindup = w;
    return Math.max(this.tuning.minWindup, w * this.tuning.windupMul);
  }
  pickSequence(e) {
    const def = e.def;
    const options = [...def.attacks, ...(this.tuning.hard && def.hardAttacks ? def.hardAttacks : [])];
    let seq = options[Math.floor(this.rng() * options.length)];
    // Lính nặng: không ra quá 2 đòn cùng màu liền nhau.
    if (def.heavy && e.sameCount >= 2 && seq[0] === e.lastColor) seq = options.find(s => s[0] !== e.lastColor) ?? seq;
    if (seq[0] === e.lastColor) e.sameCount++; else { e.lastColor = seq[0]; e.sameCount = 1; }
    return seq;
  }
  beginSequence(e, seq, fixedWindup = null) {
    e.seq = seq; e.seqIndex = 0;
    e.windup = fixedWindup ?? this.rollWindup(e, seq[0]);
    e.state = 'windup'; e.clock = 0;
    this.announce(e, seq[0]);
  }
  announce(e, color) {
    this.events.push({type: 'windup', uid: e.uid, color});
    const info = ATTACK_COLORS[color];
    if (this.introSlow && !this.seenColors.has(color)) {
      this.seenColors.add(color);
      this.slowLeft = INTRO_SLOW;
      this.message = info.hint;
      this.events.push({type: 'introColor', color});
    } else if (!e.seqIndex) {
      this.message = e.def.fixed ? 'Địch chuẩn bị đánh — đỡ hoặc lướt!' : info.short;
    }
  }
  chainGap(color) { return Math.max(0.45, (color === 'yellow' ? 0.5 : 0.7) * this.tuning.windupMul); }
  // Đòn cận chiến chạm Ronaldo.
  meleeImpact(e, color) {
    const dashing = this.time < this.dashUntil;
    const stunned = this.stunned();
    const guard = this.guard && !stunned;
    const perfect = guard && this.time - this.guardAt <= this.perfectWindow + this.mods.perfectBonus;
    const chain = e.seq && e.seq.length > 1;
    this.lastMeleeImpactAt = this.time;
    const t = this.tuning;
    if (color === 'yellow') {
      if (dashing) return this.dodged('LƯỚT NÉ THÀNH CÔNG');
      if (perfect) {
        this.perfectGuard(e);
        if (chain && e.seqIndex === 0 && e.state !== 'dead') {
          // Khóa nhịp: đỡ hoàn hảo nhát đầu hủy cả chuỗi liên hoàn.
          e.seq = e.seq.slice(0, 1);
          if (!e.def.boss) e.staggerUntil = this.time + LOCK_REEL;
          this.message = 'KHÓA NHỊP — CẢ CHUỖI BỊ CHẶN! ĐẤM PHẢN KÍCH';
          this.events.push({type: 'lock', uid: e.uid});
        }
        return;
      }
      if (guard) return this.hurt(this.mods.guardYellow ?? (chain ? Math.max(1, Math.round(t.blockDamage * 0.8)) : t.blockDamage), true);
      return this.hurt(t.hitDamage, false, this.crouch ? 'Đòn vàng chém xuống — cúi không né được, xòe tay đỡ!' : null);
    }
    if (color === 'blue') {
      if (this.crouch) return this.dodged('NÉ THÀNH CÔNG');
      return this.hurt(Math.round(14 * t.dmgMul), false,
        guard ? 'Đòn lam phá thế đỡ — giơ chữ V để cúi!' : dashing ? 'Đòn lam quét rộng — lướt không thoát, phải cúi!' : null);
    }
    if (color === 'red') {
      if (dashing) return this.dodged('LƯỚT NÉ THÀNH CÔNG', true);
      const hit = this.hurt(Math.round(18 * t.dmgMul), false,
        guard ? 'Đòn đỏ xuyên khiên — phải lướt!' : this.crouch ? 'Đòn đỏ đập từ trên xuống — phải lướt!' : null);
      if (hit && this.phase === 'playing') { this.stunUntil = this.time + RED_STUN; this.guard = false; }
    }
  }
  // counterable: lướt né đòn đỏ / loạt đạn / tên lửa — thẻ Lướt phản đòn cho thưởng phản kích như đỡ hoàn hảo.
  dodged(message, counterable = false) {
    this.message = message; this.events.push({type: 'dodge'});
    if (counterable && this.mods.dashCounter) {
      this.bonusUntil = this.time + 3;
      this.message = `${message} · ĐẤM PHẢN KÍCH ×2`;
      this.events.push({type: 'dashCounter'});
    }
  }
  perfectGuard(e = null) {
    this.perfects++; this.bonusUntil = this.time + 3;
    this.message = this.perfects === 1 ? 'Đúng nhịp! Đấm để phản kích.' : 'ĐỠ HOÀN HẢO — đấm để phản kích ×2';
    this.events.push({type: 'perfect'});
    if (this.mods.guardWave) this.guardWavePending = true;
    // Khiên gai: trả ngược sát thương (giáp trùm chặn được).
    if (this.mods.thorns && e && e.state !== 'dead' && !(e.def.boss && e.plates > 0)) {
      if (e.def.boss && e.state === 'kneel') return;
      this.damageEnemy(e, this.mods.thorns);
      if (e.def.boss && e.hp && e.bossPhase === 2 && e.hp <= e.p3At) this.enrage(e);
    }
  }
  // Trả false nếu tấm chắn ion chặn trọn đòn.
  hurt(damage, blocked, note = null) {
    if (this.ionActive) {
      this.ionUntil = -1; this.ionBlockAt = this.time;
      this.message = 'TẤM CHẮN ION CHẶN TRỌN ĐÒN';
      this.events.push({type: 'ion'});
      return false;
    }
    this.hp = Math.max(0, this.hp - damage);
    this.message = note ? `${note} · −${damage} máu` : blocked ? `Đã đỡ đòn · −${damage} máu` : `Trúng đòn · −${damage} máu`;
    this.events.push({type: blocked ? 'block' : 'hurt', damage});
    if (this.hp === 0) { this.phase = 'lost'; this.message = 'Robot đã bị hạ. Hãy thử lại.'; }
    return true;
  }
  // Một viên trong loạt đạn.
  shot(e) {
    const b = e.burst, t = this.tuning;
    const first = b.shots === 0;
    b.shots++;
    if (b.dodged) { if (first) this.dodged('LƯỚT NÉ LOẠT ĐẠN', true); return; }
    if (b.ion) return;
    const guard = this.guard && !this.stunned();
    if (guard && first && b.perfect) {
      this.perfectGuard(e);
      this.message = 'ĐỠ HOÀN HẢO — VIÊN ĐẦU BẬT NGƯỢC';
      this.events.push({type: 'deflect', uid: e.uid});
      return;
    }
    if (guard && this.mods.guardBullet === 0) { this.message = 'ĐỠ THÉP — ĐẠN DỘI RA'; this.events.push({type: 'block', damage: 0}); return; }
    const hit = guard ? this.hurt(Math.max(1, Math.round(2 * t.dmgMul)), true)
      : this.hurt(Math.max(1, Math.round(4 * t.dmgMul)), false, this.crouch ? 'Súng ngắm theo — cúi không né được đạn' : 'Trúng đạn');
    if (!hit) b.ion = true;
  }
  // Mốc chạm sắp tới của địch cận chiến (để lính súng nhường nhịp).
  meleeImpactTimes(m) {
    if (m.state !== 'windup' || !m.seq) return [];
    const start = Math.max(this.time, m.staggerUntil);
    let at = start + Math.max(0, m.windup - m.clock);
    const times = [at];
    for (let i = m.seqIndex + 1; i < m.seq.length; i++) { at += this.chainGap(m.seq[i]); times.push(at); }
    return times;
  }
  // Trả số giây lính súng cần hoãn để loạt đạn không chạm cùng lúc với đòn cận chiến.
  yieldDelay(e) {
    const gap = this.tuning.yieldGap, span = BURST_GAP * (BURST_SHOTS - 1);
    let fire = this.time;
    if (fire - this.lastMeleeImpactAt < gap) fire = this.lastMeleeImpactAt + gap;
    for (const m of this.alive()) {
      if (m === e || m.ranged || m.mode === 'bridge') continue;
      for (const at of this.meleeImpactTimes(m)) {
        if (at > fire - gap && at < fire + span + gap) fire = at + gap;
      }
    }
    return fire - this.time;
  }

  // ---- Đồng hồ ----------------------------------------------------------------------
  tick(dt) {
    if (this.phase === 'intro') {
      this.introLeft -= Math.min(Math.max(dt, 0), 0.1);
      if (this.introLeft <= 0) this.skipIntro();
      return;
    }
    if (this.phase !== 'playing') return;
    dt = Math.min(Math.max(dt, 0), 0.1);
    if (this.slowLeft > 0) { this.slowLeft -= dt; dt *= 0.3; }
    const previousTime = this.time;
    this.time += dt;
    const queued = this.queuedPunch;
    if (queued) {
      if (this.time > queued.until) this.queuedPunch = null;
      else if (this.time >= this.dashUntil && this.time >= this.itemUntil && this.time - this.lastPunch >= this.mods.punchGap && !this.stunned()) {
        this.queuedPunch = null;
        this.punch(queued.hand, {power: queued.power});
      }
    }
    for (const e of this.enemies) {
      if (this.phase !== 'playing') return;
      const active = Math.max(0, this.time - Math.max(previousTime, e.staggerUntil));
      e.clock += e.state === 'dead' ? dt : active;
      if (e.state === 'dead' || active <= 0) continue;
      if (e.def.boss) this.tickBoss(e, active);
      else if (e.ranged) this.tickGunner(e, active); else this.tickMelee(e, active);
    }
    if (this.guardWavePending) this.guardWave();
    if (this.phase !== 'playing') return;
    const alive = this.alive();
    if (alive.length) {
      // Xác địch đã nằm đủ lâu thì dọn đi (địch còn lại trong cặp vẫn đánh tiếp).
      if (alive.length < this.enemies.length) this.enemies = this.enemies.filter(e => e.state !== 'dead' || e.clock < DEATH_PAUSE);
      return;
    }
    if (this.time - this.lastDeathAt < DEATH_PAUSE || !this.queue.length) return;
    if (this.choiceAfterKill && this.kills === this.choiceAfterKill && !this.choice) {
      this.phase = 'choice';
      this.guard = false; this.crouch = false; this.guardAt = -100;
      this.comboHit = null; this.dashUntil = -1; this.slowLeft = 0;
      this.message = 'AN: Pin dự phòng của cổng chỉ đủ cho một thao tác. Hãy chọn giữ cho ai trước!';
      this.events.push({type: 'choice', stage: 1});
      return;
    }
    this.spawnNext();
    this.message = 'Robot tiếp theo đang tiến tới';
  }
  // Trùm: giai đoạn 1 cận chiến có giáp → quỵ → giai đoạn 2 đứng trên cầu hàng bắn tên lửa, gọi 2 lính phụ,
  // rồi nhảy xuống đánh cận chiến → giai đoạn 3 nổi giận (báo trước ngắn, chuỗi vàng-lam-đỏ, quá nhiệt).
  tickBoss(b, dt) {
    const def = b.def;
    if (b.state === 'kneel') {
      if (b.clock < BOSS_KNEEL) return;
      b.bossPhase = 2; b.mode = 'bridge'; b.distance = BOSS_BRIDGE; b.state = 'recover'; b.clock = 0; b.recoverFor = 1.5;
      this.comboHit = null;
      this.message = 'TƯỚNG GÁC CỔNG NHẢY LÊN CẦU HÀNG — GỌI VIỆN BINH!';
      this.events.push({type: 'bossPhase', uid: b.uid, phase: 2});
      return;
    }
    if (b.mode === 'bridge') {
      const minions = this.alive().filter(e => e !== b);
      if (!minions.length && this.time - b.addDiedAt >= DEATH_PAUSE) {
        if (b.addQueue.length) {
          const add = this.makeEnemy(b.addQueue.shift());
          add.minion = true;
          this.enemies = this.enemies.filter(e => e.state !== 'dead' || e === b);
          this.enemies.push(add);
          this.events.push({type: 'spawn', uid: add.uid, enemy: add.type, minion: true});
          this.message = `Viện binh: ${add.name}!`;
        } else {
          // Hết lính phụ: nhảy xuống, mất giáp, đánh cận chiến.
          b.mode = 'melee'; b.distance = BOSS_LAND; b.state = 'approach'; b.clock = 0; b.seq = null; b.burst = null;
          this.message = 'TƯỚNG GÁC CỔNG NHẢY XUỐNG — GIÁP ĐÃ VỠ, ĐÁNH THẲNG!';
          this.events.push({type: 'bossLand', uid: b.uid});
          return;
        }
      }
      // Tên lửa vai: báo trước 1,2 giây (vòng đỏ dưới chân), chỉ lướt né được.
      if (b.state === 'recover' && b.clock >= b.recoverFor) this.beginSequence(b, ['red'], Math.max(this.tuning.minWindup, 1.2 * this.tuning.windupMul));
      else if (b.state === 'windup' && b.clock >= b.windup) {
        const wait = this.yieldDelay(b);
        if (wait > 1e-6) { b.windup += wait; return; }
        this.lastMeleeImpactAt = this.time;
        if (this.time < this.dashUntil) this.dodged('LƯỚT NÉ TÊN LỬA', true);
        else this.hurt(Math.round(12 * this.tuning.dmgMul), false, 'Trúng tên lửa');
        const [lo, hi] = def.rocket;
        b.state = 'recover'; b.clock = 0; b.seq = null; b.recoverFor = lo + this.rng() * (hi - lo) - 1.2;
      }
      return;
    }
    if (b.state === 'approach') {
      b.distance = Math.max(MELEE_DIST, b.distance - dt * def.speed);
      if (b.distance <= MELEE_DIST) this.beginSequence(b, this.bossSequence(b));
    } else if (b.state === 'windup' && b.clock >= b.windup) {
      const color = b.seq[b.seqIndex];
      this.meleeImpact(b, color);
      if (this.phase !== 'playing') return;
      if (b.seqIndex + 1 < b.seq.length) {
        b.seqIndex++;
        b.windup = this.chainGap(b.seq[b.seqIndex]); b.clock = 0;
        this.announce(b, b.seq[b.seqIndex]);
      } else {
        const chained = b.seq.length > 1;
        b.state = 'recover'; b.clock = 0; b.seq = null;
        if (chained) {
          b.recoverFor = BOSS_OVERHEAT; b.overheatUntil = this.time + BOSS_OVERHEAT;
          this.message = 'QUÁ NHIỆT — LƯNG HỞ, ĐẤM ×1,5!';
          this.events.push({type: 'overheat', uid: b.uid});
        } else b.recoverFor = b.bossPhase === 3 ? 1.2 : def.recover[0];
      }
    } else if (b.state === 'recover' && b.clock >= b.recoverFor) {
      this.beginSequence(b, this.bossSequence(b));
    }
  }
  bossSequence(b) {
    const n = b.attacks++;
    if (b.bossPhase === 1) return [n % 3 === 2 ? 'red' : 'yellow'];
    if (b.bossPhase === 3 && n % 2 === 1) return ['yellow', 'blue', 'red'];
    if (n % 3 === 2) return ['red'];
    return [n % 2 ? 'blue' : 'yellow'];
  }
  closeRangedNear() { return this.alive().some(e => e.ranged && e.distance <= 3); }
  tickMelee(e, dt) {
    const def = e.def;
    if (e.state === 'approach') {
      const stop = this.closeRangedNear() ? WAIT_DIST : MELEE_DIST;
      e.distance = Math.max(Math.min(e.distance, stop), e.distance - dt * (def.speed ?? 2.1));
      if (e.distance <= MELEE_DIST) this.beginSequence(e, this.pickSequence(e));
    } else if (e.state === 'windup' && e.clock >= e.windup) {
      const color = e.seq[e.seqIndex];
      this.meleeImpact(e, color);
      if (e.state === 'dead') return;
      if (e.seqIndex + 1 < e.seq.length) {
        e.seqIndex++;
        e.windup = this.chainGap(e.seq[e.seqIndex]); e.clock = 0;
        this.announce(e, e.seq[e.seqIndex]);
      } else {
        const [lo, hi] = def.recover;
        e.recoverFor = color === 'red' && def.recoverAfterRed ? def.recoverAfterRed : lo + this.rng() * (hi - lo);
        e.state = 'recover'; e.clock = 0; e.seq = null;
      }
    } else if (e.state === 'recover' && e.clock >= e.recoverFor) {
      this.beginSequence(e, this.pickSequence(e));
    }
  }
  tickGunner(e, dt) {
    if (e.mode === 'far') {
      if (e.state === 'approach') {
        e.distance = Math.max(STANDOFF, e.distance - dt * 2.1);
        if (e.distance <= STANDOFF) this.beginSequence(e, ['bullet']);
      } else if (e.state === 'windup' && e.clock >= e.windup) {
        const wait = this.yieldDelay(e);
        if (wait > 1e-6) { e.windup += wait; return; }
        const perfect = this.guard && !this.stunned() && this.time - this.guardAt <= this.perfectWindow + this.mods.perfectBonus;
        e.burst = {start: this.time, shots: 0, dodged: this.time < this.dashUntil, perfect};
        e.state = 'firing'; e.clock = 0;
        this.shot(e);
      } else if (e.state === 'firing') {
        while (e.burst && e.burst.shots < BURST_SHOTS && this.time >= e.burst.start + e.burst.shots * BURST_GAP - 1e-9) {
          this.shot(e);
          if (this.phase !== 'playing') return;
        }
        if (e.burst && e.burst.shots >= BURST_SHOTS) {
          e.burst = null; e.bursts++;
          // Bắn 3 loạt chưa bị kéo lại thì tự tiến lên đập báng súng (nếu không có địch cận chiến).
          if (e.bursts >= 3 && !this.alive().some(m => m !== e && !m.ranged)) { e.mode = 'advance'; e.state = 'approach'; }
          else { e.state = 'recover'; e.recoverFor = e.def.recover[0]; }
          e.clock = 0;
        }
      } else if (e.state === 'recover' && e.clock >= e.recoverFor) {
        this.beginSequence(e, ['bullet']);
      }
      return;
    }
    if (e.mode === 'advance') {
      if (e.state === 'approach') {
        e.distance = Math.max(MELEE_DIST, e.distance - dt * 2.1);
        if (e.distance <= MELEE_DIST) this.beginSequence(e, ['yellow'], 1.0);
      } else if (e.state === 'windup' && e.clock >= e.windup) {
        this.meleeImpact(e, 'yellow');
        if (e.state === 'dead') return;   // Khiên gai có thể hạ nó ngay lúc đỡ
        e.mode = 'retreat'; e.state = 'retreat'; e.clock = 0; e.seq = null;
      }
      return;
    }
    if (e.mode === 'close') {
      if (this.time - e.closeSince >= CLOSE_TIME && e.state !== 'windup') { e.mode = 'retreat'; e.state = 'retreat'; e.clock = 0; return; }
      if (e.state === 'windup' && e.clock >= e.windup) {
        this.meleeImpact(e, 'yellow');
        if (e.state === 'dead') return;
        e.state = 'recover'; e.clock = 0; e.recoverFor = 1.6; e.seq = null;
      } else if (e.state === 'recover' && e.clock >= e.recoverFor) {
        if (this.time - e.closeSince >= CLOSE_TIME) { e.mode = 'retreat'; e.state = 'retreat'; e.clock = 0; }
        else this.beginSequence(e, ['yellow'], 1.0);
      }
      return;
    }
    if (e.mode === 'retreat') {
      e.distance = Math.min(STANDOFF, e.distance + dt * RETREAT_SPEED);
      if (e.distance >= STANDOFF) { e.mode = 'far'; e.bursts = 0; e.state = 'recover'; e.clock = 0; e.recoverFor = 0.6; }
    }
  }
  drainEvents() { return this.events.splice(0); }
}
