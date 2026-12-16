// Màn 2 · Trạm năng lượng: luật trận (kịch bản bản 2.1, mục 5.3–5.6). Đợt code 1.
// Lớp con của Combat (game-core.js bị khoá, chỉ kế thừa). Thêm vào mô hình một chiều của Màn 1:
//  - máy phát 100 độ bền sau lưng Ronaldo, cách bệ chắn 3 ô;
//  - Pháo thủ bắn đạn năng lượng vàng, đỡ hoàn hảo thì phản đạn;
//  - Kẻ phá hoại chạy làn bên tới máy phát đặt mìn; lướt về phía máy phát rồi đấm một cú để gỡ;
//  - lính súng lọt đạn khi lướt né thì đạn trúng máy phát;
//  - tối đa 3 địch: 1 cận chiến + 1 đứng xa + 1 kẻ phá hoại.
// Ý phản đạn lấy từ campaign-battle.js của bản R7 (nhánh anti), số liệu theo mục 5.

import {Combat, MELEE_DIST} from './game-core.js';
import {DIFFICULTIES} from './progress.js';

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
// Làn bên cách trục bệ chắn–máy phát 2 ô. Kết quả: đứng ở bệ chắn chỉ đấm được kẻ phá hoại lúc nó chạy
// ngang qua (khoảng 1,1 giây), sóng xung kích với tới nó từ khi nó còn cách bệ ~4 ô; đứng sát máy phát thì đấm tới.
export const LANE_OFFSET = 2;

export const STAGE2_TYPES = Object.freeze({
  // Pháo thủ: hình tạm dùng sprite lính súng.
  'phao-thu': Object.freeze({name: 'Pháo thủ', hp: 60, cores: 4, ranged: true, cannon: true, sprite: 'sung', recover: [2, 2]}),
  // Kẻ phá hoại: hình tạm dùng sprite binh xung kích thu nhỏ 0,8.
  'pha-hoai': Object.freeze({name: 'Kẻ phá hoại', hp: 20, cores: 2, saboteur: true, sprite: 'xung-kich', scale: 0.8, recover: [0.6, 0.6]})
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
    super.reset();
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
    return e;
  }
  spawnNext() {
    const ok = super.spawnNext();
    if (ok) for (const e of this.enemies) if (e.def.saboteur) {
      this.events.push({type: 'saboteurIn', uid: e.uid, lane: e.lane});
      this.message = 'KẺ PHÁ HOẠI vào sân! Giơ ba ngón đẩy nó về trước khi nó tới máy phát.';
    }
    return ok;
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
    super.killEnemy(e);
    // Người bắn chết thì viên đang bay bị hủy (5.5).
    this.projectiles = this.projectiles.filter(p => p.uid !== e.uid);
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
  cannonYield() {
    const gap = this.tuning.yieldGap;
    const planned = this.time + CANNON_FLIGHT;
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
      this.projectiles.splice(this.projectiles.indexOf(p), 1);
      const shooter = this.enemies.find(e => e.uid === p.uid && e.state !== 'dead');
      if (p.back) {
        // Phản đạn tự tìm đúng người bắn, trúng 30 sát thương.
        if (shooter) {
          this.events.push({type: 'reflectHit', uid: shooter.uid});
          this.damageEnemy(shooter, REFLECT_DAMAGE, {reflect: true, charged: true});
          if (shooter.state === 'dead') this.message = 'PHẢN ĐẠN HẠ PHÁO THỦ!';
        }
        continue;
      }
      this.shellImpact(p, shooter);
    }
  }
  // Bảng bốn cách xử lý đạn (5.5).
  shellImpact(p, shooter) {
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
    const perfect = guard && this.time - this.guardAt <= this.perfectWindow + this.mods.perfectBonus + 1e-9;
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
    const leak = !!e.burst?.dodged;
    super.shot(e);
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
    super.damageEnemy(e, damage, opts);
    if (e.def.saboteur && e.hp > 0) {
      e.staggerUntil = Math.max(e.staggerUntil, this.time + SABOTEUR_FALL);
      this.events.push({type: 'saboteurDown', uid: e.uid});
    }
  }

  // ---- Kẻ phá hoại và mìn -------------------------------------------------------------
  tickMelee(e, dt) {
    if (e.def.saboteur) return this.tickSaboteur(e, dt);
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
    const result = super.punch(hand, options);
    if (!result && this.phase === 'playing' && !this.queuedPunch && !this.target()) {
      const alive = this.alive();
      if (alive.length && alive.every(e => e.def.cannon)) this.message = 'PHÁO THỦ Ở XA — ĐỠ HOÀN HẢO ĐỂ PHẢN ĐẠN';
    }
    return result;
  }
  pulse() {
    const range = this.mods.pulseRange;
    const pushed = this.alive().filter(e => e.def.saboteur && e.distance <= range);
    const ok = super.pulse();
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
      e.laneX = SABOTEUR_LANE; e.state = 'run'; e.staggerUntil = -1; e.seq = null; e.clock = 0;
      e.distance = this.saboteurDistance(e.laneX);
      this.events.push({type: 'saboteurPushed', uid: e.uid});
      n++;
    }
    if (n && this.phase === 'playing') this.message += ' · KẺ PHÁ HOẠI BỊ ĐẨY VỀ MÉP SÂN';
    return true;
  }
  // Găng Gác Cổng chỉ đẩy địch cận chiến; kẻ phá hoại giữ nguyên chỗ trên làn.
  guardWave() {
    const keep = this.alive().filter(e => e.def.saboteur).map(e => [e, e.state, e.distance, e.laneX]);
    super.guardWave();
    for (const [e, state, distance, laneX] of keep) Object.assign(e, {state, distance, laneX});
  }

  // ---- Lướt đổi nghĩa ở Màn 2 (5.3) ----------------------------------------------------
  // Chỉ ngang về phía máy phát: lùi sát máy phát trong 0,55 giây. Về phía đại lộ: trở lại bệ chắn.
  // Lướt vẫn né đòn như mục 3. Rời chỗ thì đòn cận chiến đang vung bị hủy, địch bám theo sau 0,8 giây.
  dash(direction) {
    if (!super.dash(direction)) return false;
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
        m.followFrom = m.distance + GENERATOR_BACK; m.followAt = this.time; m.followUntil = this.time + FOLLOW_DELAY;
        m.distance = m.followFrom; m.seq = null; m.state = 'approach'; m.clock = 0;
      }
    }
    return true;
  }
}
