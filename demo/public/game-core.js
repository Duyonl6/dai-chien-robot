export const DASH_DURATION = 0.55;
const DASH_COOLDOWN = 1.8;
const PULSE_COOLDOWN = 5;
const COMBO_WINDOW = 1.6;
const COMBO_STAGGER = 0.45;
export const POWER_COOLDOWN = 4;
export const PUNCH_GAP = 0.3;
// A punch asked for too early (gap or dash) is kept this long and thrown as soon as it is allowed.
const PUNCH_BUFFER = 0.35;
const POWER_DAMAGE = 20;

// Simulation clock is independent from wall time: pause and story choices freeze every combat timer.
export class Combat {
  constructor(total = 4, options = {}) {
    this.total = total;
    this.choiceAfterKill = options.choiceAfterKill ?? null;
    this.perfectWindow = options.perfectWindow ?? 0.6;
    this.setTuning(options.tuning);
    this.reset();
  }
  // Độ khó: máu mỗi địch, sát thương khi trúng/đỡ và thời gian địch vung đòn. Mặc định là mức Thường.
  setTuning(t = {}) {
    this.tuning = {enemyHp: t.enemyHp ?? 40, hitDamage: t.hitDamage ?? 10, blockDamage: t.blockDamage ?? 5, windup: t.windup ?? 1.2};
  }
  reset() {
    this.phase = 'ready'; this.time = 0; this.hp = 100; this.kills = 0;
    this.enemyHp = this.tuning.enemyHp; this.enemyState = 'approach'; this.enemyClock = 0;
    this.distance = 7; this.guard = false; this.crouch = false;
    this.guardAt = -100; this.bonusUntil = -1; this.lastPunch = -1;
    this.lastHand = 'left'; this.message = 'Phòng tuyến đang chờ bạn'; this.events = [];
    this.perfects = 0;
    this.choice = null;
    this.comboHit = null;
    this.staggerUntil = -1;
    this.dashDirection = null;
    this.dashUntil = -1;
    this.dashReadyAt = 0;
    this.pulseReadyAt = 0;
    this.powerReadyAt = 0;
    this.queuedPunch = null;
  }
  // Camera play punches with one hand, so the robot alternates its fists automatically.
  nextHand() { return this.lastHand === 'left' ? 'right' : 'left'; }
  start() { if (this.phase === 'ready') this.phase = 'playing'; }
  choose(option) {
    if (this.phase !== 'choice' || !['engineers', 'civilians'].includes(option)) return false;
    this.choice = option;
    this.guard = false; this.crouch = false; this.guardAt = -100;
    this.enemyHp = this.tuning.enemyHp; this.distance = 7; this.enemyState = 'approach'; this.enemyClock = 0;
    this.phase = 'playing';
    this.message = option === 'engineers'
      ? 'AN: Đã hạ cầu hàng đón đội kỹ sư! Binh xung kích thứ ba đang tới!'
      : 'AN: Đã mở đường hầm đưa đoàn dân ra ngoài! Binh xung kích thứ ba đang tới!';
    this.events.push({type: 'chosen', choice: option});
    return true;
  }
  pause(reason = 'Đã tạm dừng') {
    if (this.phase === 'playing') {
      this.phase = 'paused'; this.message = reason; this.guard = false; this.crouch = false;
      this.guardAt = -100;
      this.comboHit = null;
      this.dashUntil = -1;
      this.queuedPunch = null;
    }
  }
  resume() { if (this.phase === 'paused') { this.guardAt = -100; this.phase = 'playing'; } }
  input(guard, crouch) {
    if (this.phase !== 'playing') return;
    if (guard && !this.guard && !crouch) this.guardAt = this.time;
    this.guard = guard && !crouch; this.crouch = crouch;
  }
  // Guarding with the other hand does not block a punch, but the punch spends the guard's
  // perfect-timing window so punching cannot be used to keep a perfect guard primed.
  punch(hand, {power = false} = {}) {
    if (this.phase !== 'playing') return false;
    if (this.time < this.dashUntil || this.time - this.lastPunch < PUNCH_GAP) {
      this.queuedPunch = {hand, power, until: this.time + PUNCH_BUFFER};
      return false;
    }
    this.queuedPunch = null;
    if (this.crouch) { this.message = 'ĐANG CÚI NÉ — BỎ CHỮ V ĐỂ ĐẤM'; return false; }
    if (power) {
      // A power punch that cannot land keeps its charge, like an out-of-range pulse.
      if (this.time < this.powerReadyAt) { this.message = 'ĐẤM NẠP LỰC ĐANG HỒI'; return false; }
      if (this.distance > 2.7 || this.enemyState === 'dead' || this.enemyHp <= 0) {
        this.message = 'ĐỊCH NGOÀI TẦM ĐẤM NẠP LỰC'; return false;
      }
    }
    this.lastPunch = this.time; this.lastHand = hand;
    if (this.guard) this.guardAt = -100;
    this.events.push({type: 'swing', hand});
    if (this.distance > 2.7 || this.enemyState === 'dead' || this.enemyHp <= 0) {
      this.comboHit = null;
      if (this.enemyState === 'approach') this.message = 'ĐẤM HỤT — ĐỊCH CHƯA VÀO TẦM';
      return false;
    }
    const counter = this.time < this.bonusUntil;
    const charged = power || counter;
    const damage = power ? POWER_DAMAGE : counter ? 20 : 10;
    if (power) this.powerReadyAt = this.time + POWER_COOLDOWN;
    else this.bonusUntil = -1;
    this.enemyHp = Math.max(0, this.enemyHp - damage);
    this.message = power ? 'ĐẤM NẠP LỰC' : counter ? 'PHẢN KÍCH ×2' : 'Trúng đích';
    this.events.push({type: 'hit', damage, charged, power});
    const previous = this.comboHit;
    if (this.enemyHp && previous && previous.hand !== hand && this.time - previous.time <= COMBO_WINDOW) {
      this.comboHit = null;
      this.staggerUntil = this.time + COMBO_STAGGER;
      this.message = power ? 'ĐẤM NẠP LỰC · COMBO ĐỔI TAY'
        : counter ? 'PHẢN KÍCH ×2 · COMBO ĐỔI TAY' : 'COMBO ĐỔI TAY · ĐỊCH KHỰNG LẠI';
      this.events.push({type: 'combo'});
    } else {
      this.comboHit = {hand, time: this.time};
    }
    if (!this.enemyHp) {
      this.comboHit = null;
      this.staggerUntil = -1;
      this.kills++; this.enemyState = 'dead'; this.enemyClock = 0;
      this.events.push({type: 'kill'});
      if (this.kills >= this.total && this.hp > 0) { this.phase = 'won'; this.message = 'Bạn đã giữ được phòng tuyến.'; }
    }
    return true;
  }
  dash(direction) {
    if (this.phase !== 'playing' || this.time < this.dashReadyAt || !['left', 'right'].includes(direction)) return false;
    this.dashDirection = direction;
    this.dashUntil = this.time + DASH_DURATION;
    this.dashReadyAt = this.time + DASH_COOLDOWN;
    this.message = direction === 'left' ? 'LƯỚT TRÁI' : 'LƯỚT PHẢI';
    this.events.push({type: 'dash'});
    return true;
  }
  pulse() {
    if (this.phase !== 'playing' || this.crouch || this.time < this.dashUntil ||
        this.time < this.pulseReadyAt || this.enemyState === 'dead') return false;
    if (this.distance > 4.5) {
      this.message = 'ĐỊCH NGOÀI TẦM SÓNG XUNG KÍCH';
      return false;
    }
    this.pulseReadyAt = this.time + PULSE_COOLDOWN;
    this.comboHit = null;
    this.staggerUntil = -1;
    this.distance += 2;
    this.enemyState = 'approach';
    this.enemyClock = 0;
    this.message = 'SÓNG XUNG KÍCH · ĐẨY LÙI ĐỊCH';
    this.events.push({type: 'pulse'});
    return true;
  }
  tick(dt) {
    if (this.phase !== 'playing') return;
    dt = Math.min(Math.max(dt, 0), 0.1);
    const previousTime = this.time;
    this.time += dt;
    this.enemyClock += Math.max(0, this.time - Math.max(previousTime, this.staggerUntil));
    const queued = this.queuedPunch;
    if (queued) {
      if (this.time > queued.until) this.queuedPunch = null;
      else if (this.time >= this.dashUntil && this.time - this.lastPunch >= PUNCH_GAP) {
        this.queuedPunch = null;
        this.punch(queued.hand, {power: queued.power});
      }
    }
    if (this.time < this.staggerUntil) return;
    if (this.enemyState === 'approach') {
      this.distance = Math.max(2.5, this.distance - dt * 2.1);
      if (this.distance <= 2.5) { this.enemyState = 'windup'; this.enemyClock = 0; this.message = 'Địch chuẩn bị đánh — đỡ hoặc cúi né!'; }
    } else if (this.enemyState === 'windup' && this.enemyClock >= this.tuning.windup) {
      this.enemyState = 'recover'; this.enemyClock = 0;
      if (this.time < this.dashUntil || this.crouch) {
        const dashed = this.time < this.dashUntil;
        this.message = dashed ? 'LƯỚT NÉ THÀNH CÔNG' : 'NÉ THÀNH CÔNG';
        this.events.push({type: 'dodge'});
      } else if (this.guard && this.time - this.guardAt <= this.perfectWindow) {
        this.perfects++; this.bonusUntil = this.time + 3;
        this.message = this.perfects === 1
          ? 'Đúng nhịp! Đấm để phản kích.'
          : 'ĐỠ HOÀN HẢO — đấm để phản kích ×2';
        this.events.push({type: 'perfect'});
      } else {
        const damage = this.guard ? this.tuning.blockDamage : this.tuning.hitDamage;
        this.hp = Math.max(0, this.hp - damage);
        this.message = this.guard ? `Đã đỡ đòn · −${damage} máu` : `Trúng đòn · −${damage} máu`;
        this.events.push({type: this.guard ? 'block' : 'hurt', damage});
        if (this.hp === 0) { this.phase = 'lost'; this.message = 'Robot đã bị hạ. Hãy thử lại.'; }
      }
    } else if (this.enemyState === 'recover' && this.enemyClock >= 2) {
      this.enemyState = 'windup'; this.enemyClock = 0;
      this.message = 'Địch chuẩn bị đánh — đỡ hoặc cúi né!';
    } else if (this.enemyState === 'dead' && this.enemyClock >= 1.1) {
      if (this.choiceAfterKill && this.kills === this.choiceAfterKill && !this.choice) {
        this.phase = 'choice';
        this.guard = false; this.crouch = false; this.guardAt = -100;
        this.comboHit = null; this.dashUntil = -1;
        this.message = 'AN: Pin dự phòng của cổng chỉ đủ cho một thao tác. Hãy chọn giữ cho ai trước!';
        this.events.push({type: 'choice', stage: 1});
        return;
      }
      this.enemyHp = this.tuning.enemyHp; this.distance = 7; this.enemyState = 'approach'; this.enemyClock = 0;
      this.message = 'Robot tiếp theo đang tiến tới';
    }
  }
  drainEvents() { return this.events.splice(0); }
}
