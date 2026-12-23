// Màn 3 · Quảng trường trung tâm: luật trận (kịch bản 6.3–6.10). Lớp con của Combat (game-core.js bị khoá).
// Trận hàng rào dùng địch Màn 1 nguyên luật. KẺ PHÁ THÀNH có luật riêng:
//  - lõi ngực chỉ mở 3 giây sau mỗi đòn; lõi đóng thì mọi cú đấm gây 0;
//  - giáp phản ứng: cú lẻ gây 0, cú thứ hai khác tay hoặc đấm nạp lực mới xuyên;
//  - pha 2 (160 máu): bảng chọn lá chắn, thêm đòn đỏ và thiết bị gây nhiễu bắn loạt 3 viên;
//  - pha 3 (64 máu): thiết bị tắt, xen đòn lẻ với chuỗi ba nhát, sau chuỗi cú xuyên giáp ×1,5.
import {Combat, MELEE_DIST} from './game-core.js';
import {DIFFICULTIES} from './progress.js';
import {campaignMods} from './stage2-perks.js';

export const COMMANDER = 'ke-pha-thanh';
export const COMMANDER_HP = 320;
export const PHASE2_RATIO = 0.5, PHASE3_RATIO = 0.2;      // 160 và 64 ở mức Thường
export const HIT = Object.freeze({yellow: 15, guard: 5, blue: 20, red: 22});
export const COMMANDER_STUN = 0.4;
export const CORE_OPEN = 3, CORE_PAUSE = 0.5;
export const PANEL_OPEN = 4;                              // bảng có điện: lần lõi mở đầu tiên của pha 2 dài 4 giây
export const EVAC_WARN = 0.3;                             // tuyến có điện: vạch lam hiện sớm 0,3 giây
export const HOT_MUL = 1.5;                               // cú xuyên giáp sau chuỗi pha 3
export const WINDUPS = Object.freeze({1: [1.3, 1.7], 2: [1.0, 1.4], 3: [0.9, 1.2]});
export const LAMPS = 3, OVERLOAD = 8, JAM_EMP = 5;
export const JAM_SHOTS = 3, JAM_GAP = 0.2, JAM_HIT = 4, JAM_BLOCK = 2, JAM_BACK = 0.55;
// Số kịch bản để trống, tự đặt: thiết bị nhắm từ 0,5 giây trước khi lõi đóng, viên đầu chạm 0,4 giây sau khi đóng,
// như vậy đạn không bao giờ tới lúc lõi mở và vẫn kịp trước đòn kế của boss. Mỗi loạt cách nhau 1–2 nhịp, trung bình ~7 giây.
export const JAM_AIM = 0.5, JAM_AFTER_CLOSE = 0.4;
export const JAM_WAIT = Object.freeze([3.5, 6]);
export const COMMANDER_INTRO = 8;
export const LINK_BLOCKS = 2;
export const FEINT_CHANCE = 0.22;                         // chỉ mức Khó (6.6)
const SLOW = 1.2;

export const STAGE3_TYPES = Object.freeze({
  [COMMANDER]: Object.freeze({name: 'KẺ PHÁ THÀNH', title: 'KẺ PHÁ THÀNH', sub: 'Thân chỉ huy MU2026', hp: COMMANDER_HP, cores: 0,
    boss: true, core: true, scale: 2.4, speed: 2.4, attacks: [['yellow']], windup: WINDUPS[1], recover: [CORE_PAUSE, CORE_PAUSE]})
});

const HINTS = Object.freeze({
  yellow: 'AN: Vàng là xòe tay đỡ, cúi không tránh được!',
  blue: 'AN: Tia lam quét ngang — giơ chữ V để cúi!',
  red: 'Đòn ĐỎ — CHỈ NGANG ĐỂ LƯỚT',
  jam: 'ĐẠN NHIỄU — ĐỠ ĐÚNG NHỊP VIÊN ĐẦU ĐỂ BẮN TRẢ THIẾT BỊ'
});
const SHORT = Object.freeze({yellow: 'Đỡ!', blue: 'Cúi né!', red: 'Lướt!'});

export class Stage3Battle extends Combat {
  // circuit: lựa chọn mạch ở Màn 2 ('panel' | 'evacuation').
  constructor(options = {}) {
    const difficulty = DIFFICULTIES[options.difficulty] ? options.difficulty : 'thuong';
    super(1, {...options, wave: options.wave ?? [COMMANDER], tuning: options.tuning ?? DIFFICULTIES[difficulty]});
    this.difficulty = difficulty;
    this.circuit = options.circuit ?? null;
    this.seenHints = new Set();
  }
  setDifficulty(key) { this.difficulty = DIFFICULTIES[key] ? key : 'thuong'; this.setTuning(DIFFICULTIES[this.difficulty]); }
  setPerks(perks = []) { super.setPerks(perks); this.extra = campaignMods(this.perks); }
  reset() {
    this.link = null;               // 'independent' | 'network' sau bảng chọn
    this.shield = 0;                // lượt chắn MU2026 còn lại
    this.lamps = LAMPS;
    this.jam = null;                // {state:'aim'|'fire', fireAt, shots, dodged, perfect, absorbed}
    this.jamAt = Infinity;          // từ lúc này thiết bị được bắn
    this.jamOffUntil = -1;          // EMP
    this.overloadUntil = -1;
    this.reflects = [];             // {firedAt, arriveAt}: đạn phản đang bay về thiết bị
    this.hpLost = 0;                // máu mất thật trong trận (tính sao), không trừ phần hồi
    this.phase2Entry = null;
    super.reset();
  }
  get commander() { return this.enemies.find(e => e.def.core) ?? null; }
  get coreOpen() { return this.commander?.state === 'open'; }
  get overloaded() { return this.time < this.overloadUntil; }
  get jammerState() {
    const b = this.commander;
    if (!b || b.state === 'dead' || b.bossPhase === 3) return this.overloaded ? 'overload' : 'off';
    if (this.overloaded) return 'overload';
    if (this.time < this.jamOffUntil) return 'off';
    return b.bossPhase === 2 ? 'armed' : 'idle';
  }

  makeEnemy(type) {
    const def = STAGE3_TYPES[type];
    if (!def) return super.makeEnemy(type);
    const hp = Math.round(def.hp * this.tuning.hpMul);
    return {
      uid: ++this.uid, type, def, name: def.name, hp, maxHp: hp, distance: MELEE_DIST, state: 'recover', clock: 0, staggerUntil: -1,
      seq: null, seqIndex: 0, windup: 0, lastWindup: null, recoverFor: 0.9, shield: false, ranged: false, heavy: false, mode: 'melee',
      bursts: 0, burst: null, closeSince: 0, lastColor: null, sameCount: 0, plates: 0, addQueue: [],
      bossPhase: 1, attacks: 0, p2At: Math.round(hp * PHASE2_RATIO), p3At: Math.round(hp * PHASE3_RATIO),
      openFor: 0, hot: false, opens2: 0, next: ['yellow'], early: 0, feint: null
    };
  }

  // ---- Đoạn mở màn ~8 giây, bỏ qua được. Đồng hồ đòn đứng yên. ----
  beginIntro() {
    if (!this.commander) return super.beginIntro();
    this.phase = 'intro'; this.introLeft = COMMANDER_INTRO; this.introQueued = false;
    this.clearInput();
    this.message = 'KẺ PHÁ THÀNH: “Người điều khiển ngươi đã mở cổng sau lệnh đóng.”';
    this.events.push({type: 'commanderIntro'});
  }
  skipIntro() {
    if (this.phase !== 'intro' || !this.commander) return super.skipIntro();
    this.phase = 'playing'; this.introLeft = 0; this.guardAt = -100;
    this.message = 'AN: Chờ lõi trên ngực nó mở, rồi đánh liền tay hai cú!';
    this.events.push({type: 'bossFight'});
    return true;
  }
  clearInput() {
    this.guard = false; this.crouch = false; this.guardAt = -100;
    this.comboHit = null; this.queuedPunch = null; this.dashUntil = -1; this.slowLeft = 0;
  }

  // ---- Nhịp của boss ----
  pickCommander(b) {
    const n = b.attacks++;
    if (b.bossPhase === 1) return [n % 2 ? 'blue' : 'yellow'];
    const roll = () => {
      let pool = ['yellow', 'blue', 'red'];
      if (b.lastColor === 'red') pool = pool.filter(c => c !== 'red');
      if (b.sameCount >= 2) pool = pool.filter(c => c !== b.lastColor);
      return pool[Math.floor(this.rng() * pool.length)];
    };
    if (b.bossPhase === 3 && n % 2 === 1) return this.rng() < 0.5 ? ['yellow', 'blue', 'red'] : ['yellow', 'yellow', 'blue'];
    // Đòn đỏ đầu tiên của pha 2 luôn là đòn thứ hai để người chơi kịp gặp nó sớm, có làm chậm hướng dẫn.
    const c = b.bossPhase === 2 && n === 1 ? 'red' : roll();
    return [c];
  }
  note(b, seq) {
    const last = seq.at(-1);
    if (seq.length === 1 && last === b.lastColor) b.sameCount++; else { b.lastColor = last; b.sameCount = 1; }
  }
  rollCommander(b) {
    const [lo, hi] = WINDUPS[b.bossPhase];
    let w = lo + this.rng() * (hi - lo);
    if (b.lastWindup !== null && Math.abs(w - b.lastWindup) < 0.15) w = b.lastWindup + 0.15 <= hi ? b.lastWindup + 0.15 : Math.max(lo, b.lastWindup - 0.15);
    b.lastWindup = w;
    return Math.max(this.tuning.minWindup, w * this.tuning.windupMul);
  }
  // Chọn trước đòn kế để vạch lam của nhánh "cấp điện tuyến" hiện sớm mà lúc tia bắn không đổi.
  rest(b, seconds) {
    b.next = this.pickCommander(b);
    this.note(b, b.next);
    b.early = this.circuit === 'evacuation' && b.next[0] === 'blue' ? Math.min(EVAC_WARN, seconds) : 0;
    b.state = 'recover'; b.clock = 0; b.seq = null; b.recoverFor = seconds - b.early;
  }
  tickBoss(b, dt) {
    if (!b.def.core) return super.tickBoss(b, dt);
    if (b.state === 'recover') {
      if (b.clock < b.recoverFor) return;
      const w = this.rollCommander(b) + b.early;
      b.feint = null;
      this.beginSequence(b, b.next, w);
      if (this.tuning.hard && b.bossPhase > 1 && b.next.length === 1 && b.next[0] !== 'red' && this.rng() < FEINT_CHANCE)
        b.feint = {at: w * 0.5, to: b.next[0] === 'yellow' ? 'blue' : 'yellow'};
      return;
    }
    if (b.state === 'windup') {
      if (b.feint && b.clock >= b.feint.at) {
        // Đòn nhử (mức Khó): đổi màu giữa chừng, đòn thật vẫn báo trước đủ thời gian tối thiểu.
        const to = b.feint.to;
        b.feint = null; b.seq = [to];
        b.windup = b.clock + Math.max(this.tuning.minWindup, 0.8);
        this.events.push({type: 'feint', uid: b.uid, color: to});
        this.announce(b, to);
        return;
      }
      if (b.clock < b.windup) return;
      const color = b.seq[b.seqIndex];
      this.commanderImpact(b, color);
      if (this.phase !== 'playing' || b.state !== 'windup') return;
      if (b.seqIndex + 1 < b.seq.length) {
        b.seqIndex++; b.clock = 0;
        b.windup = this.chainGap(b.seq[b.seqIndex]);
        this.announce(b, b.seq[b.seqIndex]);
      } else this.openCore(b, b.seq.length > 1);
      return;
    }
    if (b.state === 'open' && b.clock >= b.openFor) this.closeCore(b);
  }
  openCore(b, hot) {
    let time = CORE_OPEN;
    if (b.bossPhase === 2 && b.opens2++ === 0 && this.circuit === 'panel') time = PANEL_OPEN;
    b.state = 'open'; b.clock = 0; b.seq = null; b.hot = hot;
    b.openFor = time + this.extra.coreOpenBonus;
    this.comboHit = null;
    if (this.phase === 'playing') this.message = hot ? 'LÕI QUÁ TẢI — CÚ XUYÊN GIÁP ×1,5!' : 'LÕI MỞ — ĐÁNH LIỀN TAY!';
    this.events.push({type: 'coreOpen', uid: b.uid, hot, seconds: b.openFor});
  }
  closeCore(b) {
    b.hot = false;
    this.comboHit = null;
    if (this.jam?.state === 'aim') this.jam.fireAt = this.time + JAM_AFTER_CLOSE;
    this.rest(b, CORE_PAUSE);
    this.message = 'Lõi đóng';
    this.events.push({type: 'coreClose', uid: b.uid});
  }
  // Vạch cảnh báo tia quét: {k: 0→1 tới lúc bắn} hoặc null. Trong chuỗi, nhánh tuyến hiện sớm 0,3 giây trước khi nhát trước chạm.
  sweepWarn() {
    const b = this.commander;
    if (!b || b.state !== 'windup' || !b.seq) return null;
    if (b.seq[b.seqIndex] === 'blue') return {k: Math.min(1, b.clock / b.windup), left: Math.max(0, b.windup - b.clock)};
    if (this.circuit === 'evacuation' && b.seq[b.seqIndex + 1] === 'blue' && b.windup - b.clock <= EVAC_WARN)
      return {k: 0, left: b.windup - b.clock + this.chainGap('blue')};
    return null;
  }
  announce(e, color) {
    if (!e.def.core) return super.announce(e, color);
    this.events.push({type: 'windup', uid: e.uid, color});
    this.message = SHORT[color];
    if (!e.seqIndex && !this.seenHints.has(color)) {
      this.seenHints.add(color);
      this.message = HINTS[color];
      if (color === 'red') { this.slowLeft = SLOW; this.events.push({type: 'bigHint', text: HINTS.red, color}); }
      else this.events.push({type: 'introColor', color});
    }
  }
  commanderImpact(b, color) {
    const m = this.tuning.dmgMul, dmg = v => Math.max(1, Math.round(v * m));
    const dashing = this.time < this.dashUntil, guard = this.guard && !this.stunned();
    this.lastMeleeImpactAt = this.time;
    if (color === 'yellow') {
      if (dashing) return this.dodged('LƯỚT NÉ THÀNH CÔNG');
      if (guard && this.time - this.guardAt <= this.perfectWindow + this.mods.perfectBonus) return this.perfectGuard(b);
      if (guard) return this.hurt(this.mods.guardYellow ?? dmg(HIT.guard), true);
      return this.hurt(dmg(HIT.yellow), false, this.crouch ? 'Vàng là xòe tay đỡ, cúi không tránh được!' : null);
    }
    if (color === 'blue') {
      if (this.crouch) return this.dodged('NÉ THÀNH CÔNG');
      return this.hurt(dmg(HIT.blue), false, guard ? 'Tia quét xuyên thế đỡ — giơ chữ V để cúi!' : dashing ? 'Tia quét rộng — lướt không thoát, phải cúi!' : null);
    }
    if (dashing) return this.dodged('LƯỚT NÉ THÀNH CÔNG', true);
    if (this.hurt(dmg(HIT.red), false, guard ? 'Đòn đỏ xuyên khiên — phải lướt!' : null) && this.phase === 'playing') {
      this.stunUntil = this.time + COMMANDER_STUN; this.guard = false;
    }
  }
  // Tấm chắn ion chặn trước; rồi tới lá chắn MU2026 (mỗi lượt chặn trọn một đòn lẽ ra mất máu).
  hurt(damage, blocked, note = null) {
    if (this.shield > 0 && !this.ionActive && damage > 0) {
      this.shield--;
      this.message = `LÁ CHẮN MU2026 CHẶN ĐÒN · CÒN ${this.shield}`;
      this.events.push({type: 'linkBlock', left: this.shield});
      return false;
    }
    const before = this.hp;
    const hit = super.hurt(damage, blocked, note);
    this.hpLost += Math.max(0, before - this.hp);
    if (this.phase === 'lost') this.reflects = [];
    return hit;
  }

  // ---- Đấm vào boss ----
  punchBoss(b, hand, power) {
    if (!b.def.core) return super.punchBoss(b, hand, power);
    if (b.state !== 'open') {
      this.comboHit = null;
      this.message = 'LÕI ĐÓNG — CHỜ LÕI MỞ';
      this.events.push({type: 'coreBlock', uid: b.uid});
      return true;
    }
    const prev = this.comboHit;
    const second = !!prev && prev.uid === b.uid && prev.hand !== hand && this.time - prev.time <= this.comboWindow;
    if (!power && !second && !this.overloaded) {
      this.comboHit = {hand, time: this.time, uid: b.uid};
      this.message = 'ĐÁNH LIỀN TAY!';
      this.events.push({type: 'armorBlock', uid: b.uid});
      if (this.extra.openerDamage) this.damageEnemy(b, this.extra.openerDamage);
      return true;
    }
    const counter = this.time < this.bonusUntil;
    let damage = this.punchDamage(b, power, counter);
    if (power) this.powerReadyAt = this.time + this.cooldown(this.mods.powerCooldown); else this.bonusUntil = -1;
    if (b.hot) damage = Math.round(damage * HOT_MUL);
    this.comboHit = null;
    this.message = (power ? 'ĐẤM NẠP LỰC XUYÊN GIÁP' : counter ? 'PHẢN KÍCH XUYÊN GIÁP' : 'XUYÊN GIÁP') + (b.hot ? ' ×1,5' : '');
    if (second) { this.events.push({type: 'combo', uid: b.uid}); this.comboDash(); }
    this.events.push({type: 'pierce', uid: b.uid});
    const spark = this.teslaSpark();
    this.damageEnemy(b, damage, {charged: true, power});
    if (spark && b.state !== 'dead') this.teslaDischarge(b);
    if (b.state === 'dead' && power) this.events.push({type: 'finisher', uid: b.uid});
    return true;
  }
  damageEnemy(e, damage, opts = {}) {
    if (!e.def.core) return super.damageEnemy(e, damage, opts);
    if (e.state !== 'open') return;                          // Khiên gai cũng không qua được lõi đóng
    const floor = e.bossPhase === 1 ? e.p2At : e.bossPhase === 2 ? e.p3At : 0;
    super.damageEnemy(e, Math.max(0, Math.min(damage, e.hp - floor)), opts);
    if (e.state === 'dead') { this.jam = null; this.message = 'KẺ PHÁ THÀNH ĐÃ GỤC!'; return; }
    if (e.bossPhase === 1 && e.hp <= e.p2At) this.enterPhase2(e);
    else if (e.bossPhase === 2 && e.hp <= e.p3At) this.enterPhase3(e);
  }
  enrage(b) { if (!b.def.core) super.enrage(b); }

  // ---- Pha 2: bảng chọn lá chắn ----
  enterPhase2(b) {
    b.bossPhase = 2; b.attacks = 0; b.opens2 = 0; b.hot = false; b.lastColor = null; b.sameCount = 0; b.feint = null;
    b.state = 'recover'; b.clock = 0; b.seq = null; b.next = null;
    this.jam = null; this.lamps = LAMPS;
    this.phase2Entry = {hp: this.hp, cores: this.coresGained, hpLost: this.hpLost, perfects: this.perfects};
    this.phase = 'shield';
    this.clearInput();
    this.message = 'MU2026 gửi tín hiệu vào kênh điều khiển của Ronaldo…';
    this.events.push({type: 'bossPhase', uid: b.uid, phase: 2}, {type: 'shieldChoice'});
  }
  chooseLink(link) {
    if (this.phase !== 'shield' || !['independent', 'network'].includes(link)) return false;
    const b = this.commander;
    this.link = link;
    this.shield = link === 'network' ? LINK_BLOCKS : 0;
    this.phase = 'playing';
    this.rest(b, 1.2);
    this.jamAt = this.time + JAM_WAIT[0];
    this.message = link === 'network' ? 'LÁ CHẮN MU2026 · CHẶN 2 ĐÒN KẾ TIẾP' : 'AN: Cảm ơn. Ta tự làm nốt phần này.';
    this.events.push({type: 'linked', link});
    return true;
  }
  // "Thử lại" sau khi đã qua pha 1: boss 160 máu, bảng chọn hiện lại.
  startPhase2() {
    const b = this.commander;
    if (!b) return false;
    b.hp = b.p2At;
    this.introQueued = false; this.introLeft = 0;
    this.enterPhase2(b);
    return true;
  }
  enterPhase3(b) {
    b.bossPhase = 3; b.attacks = 0; b.hot = false; b.lastWindup = null; b.lastColor = null; b.sameCount = 0;
    this.jam = null; this.jamAt = Infinity; this.reflects = [];
    this.comboHit = null;
    this.rest(b, 1.1);
    this.message = 'KẺ PHÁ THÀNH: “Lệnh phong tỏa không có thời hạn.”';
    this.events.push({type: 'bossPhase', uid: b.uid, phase: 3});
  }

  // ---- Thiết bị gây nhiễu (pha 2) ----
  tick(dt) {
    const before = this.time;
    super.tick(dt);
    if (this.phase !== 'playing' || this.time <= before || !this.commander) return;
    this.tickReflects();
    this.tickJammer();
  }
  rollJam() { this.jamAt = this.time + JAM_WAIT[0] + this.rng() * (JAM_WAIT[1] - JAM_WAIT[0]); }
  tickReflects() {
    for (const p of [...this.reflects]) {
      if (this.time < p.arriveAt) continue;
      this.reflects.splice(this.reflects.indexOf(p), 1);
      if (this.overloaded || this.commander?.bossPhase !== 2) continue;
      this.lamps = Math.max(0, this.lamps - this.extra.reflectLamps);
      this.events.push({type: 'lampOff', left: this.lamps});
      if (this.lamps) this.message = `TẮT MỘT ĐÈN TỤ · CÒN ${this.lamps}`;
      else {
        this.overloadUntil = this.time + OVERLOAD;
        this.jam = null;
        this.message = 'THIẾT BỊ QUÁ TẢI — 8 GIÂY MỌI CÚ ĐỀU XUYÊN GIÁP!';
        this.events.push({type: 'overload'});
      }
    }
  }
  tickJammer() {
    const b = this.commander;
    if (b.state === 'dead' || b.bossPhase !== 2) { this.jam = null; return; }
    if (this.overloaded) return;
    if (this.lamps <= 0) { this.lamps = LAMPS; this.rollJam(); this.events.push({type: 'lampsOn'}); }
    if (this.time < this.jamOffUntil) { this.jam = null; return; }
    const j = this.jam;
    if (!j) {
      if (this.time < this.jamAt || b.state !== 'open' || b.openFor - b.clock > JAM_AIM) return;
      this.jam = {state: 'aim', from: this.time, fireAt: this.time + (b.openFor - b.clock) + JAM_AFTER_CLOSE, shots: 0, dodged: false, perfect: false, absorbed: false};
      this.events.push({type: 'jamAim'});
      this.message = 'Thiết bị gây nhiễu nhắm bắn — đỡ đúng nhịp viên đầu!';
      if (!this.seenHints.has('jam')) {
        this.seenHints.add('jam');
        this.slowLeft = SLOW;
        this.events.push({type: 'bigHint', text: HINTS.jam, color: 'violet'});
      }
      return;
    }
    if (b.state === 'open') return;                           // không bao giờ bắn lúc lõi đang mở
    if (j.state === 'aim') {
      if (this.time < j.fireAt) return;
      j.state = 'fire';
      // Luật nhường nhịp: đòn kế của boss chờ tới khi loạt đạn qua 0,6 giây (0,3 ở mức Khó).
      const clear = this.time + JAM_GAP * (JAM_SHOTS - 1) + this.tuning.yieldGap;
      const hit = this.meleeImpactTimes(b)[0];
      if (hit !== undefined && hit < clear) b.windup += clear - hit;
      j.dodged = this.time < this.dashUntil;
      j.perfect = this.guard && !this.stunned() && this.time - this.guardAt <= this.perfectWindow + this.mods.perfectBonus + this.extra.shellPerfect;
      this.events.push({type: 'jamFire'});
    }
    while (this.jam === j && j.shots < JAM_SHOTS && this.time >= j.fireAt + j.shots * JAM_GAP - 1e-9) {
      this.jamShot(j);
      if (this.phase !== 'playing') return;
    }
    if (this.jam === j && j.shots >= JAM_SHOTS) { this.jam = null; this.rollJam(); }
  }
  jamShot(j) {
    const first = j.shots === 0;
    j.shots++;
    if (j.dodged) { if (first) this.dodged('LƯỚT NÉ LOẠT ĐẠN NHIỄU', true); return; }
    if (j.absorbed) return;
    const guard = this.guard && !this.stunned(), m = this.tuning.dmgMul;
    if (guard && first && j.perfect) {
      this.perfects++;
      this.reflects.push({firedAt: this.time, arriveAt: this.time + JAM_BACK});
      this.message = 'PHẢN ĐẠN! Đạn bay ngược về thiết bị';
      this.events.push({type: 'perfect', shell: true}, {type: 'jamDeflect'});
      return;
    }
    if (guard && this.mods.guardBullet === 0) { this.message = 'ĐỠ THÉP — ĐẠN DỘI RA'; this.events.push({type: 'block', damage: 0}); return; }
    const hit = guard ? this.hurt(Math.max(1, Math.round(JAM_BLOCK * m)), true, 'Đỡ đạn nhiễu')
      : this.hurt(Math.max(1, Math.round(JAM_HIT * m)), false, 'Trúng đạn nhiễu');
    if (!hit) j.absorbed = true;                              // một loạt đạn tính là một đòn cho cả hai loại chắn
  }
  useItem(id) {
    const ok = super.useItem(id);
    if (ok && id === 'emp' && this.commander) {
      this.jam = null;
      this.jamOffUntil = this.time + JAM_EMP;
      this.message = 'LỰU ĐẠN EMP · BOSS CHAO ĐẢO, THIẾT BỊ TẮT 5 GIÂY';
      this.events.push({type: 'jamEmp'});
    }
    return ok;
  }
}
