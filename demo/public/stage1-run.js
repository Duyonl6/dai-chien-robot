import {waveSize} from './game-core.js';
import {CARD_BY_ID, drawHand, mulberry32, rerollCost, perkMods} from './perks.js';
import {emptyStreetState, alarmWave, addToBag, takeFromBag, bagCount, ITEMS} from './street.js';

// Điều phối màn 1 (kịch bản v2.0): bốn trận nối nhau trên đường tới cổng thành.
// Mỗi trận dùng lại Combat (đánh từng tên một); lớp này giữ máu giữa các trận,
// hồi máu khi phá chốt, đếm tổng số địch và cho thử lại đúng trận vừa thua.

export const CHECKPOINT_HEAL = 20;
export const RETRY_MIN_HP = 50;
export const THREE_STAR_CORES = 5;
// Sau ba chốt này thì chọn thẻ (trận cổng là trận cuối nên không chọn).
export const CARD_AFTER = Object.freeze(['chot-1', 'chot-2', 'chot-3']);

// Thành phần từng trận (kịch bản v2.0, mục 4.3). Mảng con là một cặp đánh cùng lúc.
// Trận cổng: cặp lính nặng + lính súng → lựa chọn → TƯỚNG GÁC CỔNG (gọi thêm 2 lính phụ).
const ENCOUNTER_DEFS = [
  {id: 'chot-1', wave: ['xung-kich', 'khien', 'lien-hoan'], label: 'Chốt 1 · Trạm kiểm soát Chester Road', short: 'Trạm kiểm soát Chester Road',
    start: 'AN: Trạm kiểm soát chặn đại lộ! Nhìn vòng sáng quanh vũ khí — nó khép lại là đòn tới.',
    clear: 'AN: Barie đã mở! Đi tiếp qua sân vận động — tuỳ bạn đi đại lộ hay băng qua sân cỏ.'},
  {id: 'chot-2', wave: ['sung', ['xung-kich', 'sung'], 'khien'], label: 'Chốt 2 · Cổng tây trại quân', short: 'Cổng tây trại quân',
    start: 'AN: Có súng trên ụ! Lướt khi thấy laser, giơ ba ngón để kéo nó xuống.',
    clear: 'AN: Đã vào trại quân. Đi qua khu lều hoặc bãi xe tăng, phòng tuyến trong trại ở phía trước.'},
  {id: 'chot-3', wave: ['nang', ['lien-hoan', 'sung'], 'khien'], label: 'Chốt 3 · Phòng tuyến trong trại', short: 'Phòng tuyến trong trại',
    start: 'AN: Lính nặng! Vệt lam thì cúi, nháy đỏ thì lướt — đừng đỡ.',
    clear: 'AN: Trại quân đã vỡ! Cổng thành ngay phía trước.'},
  {id: 'cong', wave: [['nang', 'sung'], 'boss'], choiceAfterKill: 2, label: 'Cổng thành MU', short: 'Cổng thành MU',
    start: 'AN: Hai tên cuối giữ cổng. Sau chúng là chỉ huy.',
    clear: 'AN: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!”'}
];

export const STAGE1_ENCOUNTERS = Object.freeze(ENCOUNTER_DEFS.map(e => Object.freeze({...e, enemies: waveSize(e.wave)})));

export class Stage1Run {
  constructor(encounters = STAGE1_ENCOUNTERS) {
    this.encounters = encounters;
    this.reset();
  }

  reset() {
    this.index = 0;          // trận đang tới / đang đánh
    this.hp = 100;           // máu mang sang trận sau
    this.entryHp = 100;      // máu lúc vào trận hiện tại (để thử lại)
    this.killsBefore = 0;    // số địch đã hạ ở các trận đã qua
    this.cleared = [];
    this.fighting = false;
    // Lõi và thẻ (mục 4.5): chỉ trong một lần chơi. Mỗi lần chơi một hạt giống rút thẻ riêng.
    this.cores = 0;
    this.perks = [];
    this.cardSeed = Math.floor(Math.random() * 2 ** 32);
    this.draws = 0;          // số bộ thẻ đã rút (kể cả đổi bộ) → bộ sau rút từ hạt giống khác
    this.rerolls = 0;        // số lần đổi bộ trong lần chơi
    this.hand = null;        // bộ thẻ đang chờ chọn
    // Đi phố (mục 4.6): đồ đã phá, dân đã cứu, rương, lính tuần, báo động, túi đồ. Lưu cùng tiến độ.
    this.street = emptyStreetState();
    this.patrolFight = null; // {id, type} khi đang đánh trận nhỏ với lính tuần bị lộ
    // Kho đồ (mục 4.7): đầu mỗi lần chơi có sẵn 1 Bình sửa chữa trong ô nhanh để học cách dùng ở chốt 1.
    addToBag(this.street.bag, 'sua-chua');
    this.quick = 'sua-chua';
    this.pureNext = false;   // Lõi tinh khiết: lần chọn thẻ kế tiếp xem 4 thẻ
  }

  // ---- Ô nhanh và vật phẩm ----
  quickCount() { return this.quick ? bagCount(this.street.bag, this.quick) : 0; }
  setQuick(id) {
    if (id !== null && (!ITEMS[id] || !bagCount(this.street.bag, id))) return false;
    this.quick = id;
    return true;
  }
  // Dùng đồ ở ô nhanh trong trận: Combat quyết định có dùng được không, dùng rồi thì trừ khỏi túi.
  useQuick(combat) {
    const id = this.quick;
    if (!id || !bagCount(this.street.bag, id)) { combat.message = 'Ô NHANH TRỐNG — CHỌN ĐỒ Ở KHO ĐỒ (I)'; return null; }
    if (!combat.useItem(id)) return null;
    takeFromBag(this.street.bag, id);
    return id;
  }
  // Dùng đồ ngoài trận (kho đồ, trạm, hoặc cử chỉ khi đi phố). Trả lời nhắn, hoặc null nếu không dùng được.
  useOutside(id) {
    if (!bagCount(this.street.bag, id)) return null;
    if (id === 'sua-chua') {
      if (this.hp >= this.maxHp) return null;
      this.hp = Math.min(this.maxHp, this.hp + 30);
      takeFromBag(this.street.bag, id);
      return `Đã dùng Bình sửa chữa: ${this.hp}/${this.maxHp} máu.`;
    }
    if (id === 'loi-tinh-khiet') {
      if (this.pureNext) return null;
      this.pureNext = true;
      takeFromBag(this.street.bag, id);
      return 'Lõi tinh khiết: lần chọn thẻ kế tiếp được xem 4 thẻ.';
    }
    return null;
  }

  // ---- Báo động: chốt bị lính tuần báo có thêm một Lính súng ----
  alarmed(id) { return this.street.alarms.includes(id); }
  waveFor(enc) { return this.alarmed(enc.id) ? alarmWave(enc.wave) : enc.wave; }
  enemiesOf(enc) { return waveSize(this.waveFor(enc)); }
  // Tổng địch của màn (16), cộng thêm mỗi chốt bị báo động một tên.
  get total() { return this.encounters.reduce((sum, e) => sum + this.enemiesOf(e), 0); }

  get maxHp() { return perkMods(this.perks).maxHp; }
  // Lõi đang có, tính cả lõi nhặt trong trận đang đánh.
  coresNow(combat) { return this.cores + (this.fighting ? combat.coresGained : 0); }

  // ---- Thẻ nâng cấp ----
  dealHand(size = 3) {
    if (this.pureNext) { size = Math.max(size, 4); this.pureNext = false; }
    const rng = mulberry32((this.cardSeed + Math.imul(this.draws + 1, 0x9E3779B1)) >>> 0);
    this.draws++;
    this.hand = drawHand(rng, this.perks, size);
    return this.hand;
  }
  get rerollCost() { return rerollCost(this.rerolls); }
  reroll() {
    if (!this.hand || this.cores < this.rerollCost) return false;
    this.cores -= this.rerollCost;
    this.rerolls++;
    this.dealHand(this.hand.length);
    return true;
  }
  pick(id) {
    if (!this.hand?.includes(id)) return false;
    this.perks.push(id);
    this.hand = null;
    if (id === 'khung-gia-co') this.hp = Math.min(this.maxHp, this.hp + 20);
    return CARD_BY_ID[id];
  }
  // Phá chốt 3 sao: thêm 5 lõi.
  addCores(n) { this.cores += n; }

  get current() { return this.encounters[this.index] ?? null; }
  get finished() { return this.index >= this.encounters.length; }
  get isFinal() { return this.index === this.encounters.length - 1; }
  isCleared(id) { return this.cleared.includes(id); }
  kills(combat) { return this.killsBefore + (this.fighting && !this.patrolFight ? combat.kills : 0); }

  // Đặt Combat cho trận hiện tại: số địch, điểm chọn, máu mang sang. Kỹ năng và combo đặt lại.
  // fromBoss: đánh lại ngay từ đoạn trùm (giữ số địch đã hạ và lựa chọn trước đó).
  enter(combat, {fromBoss = null} = {}) {
    const enc = this.current;
    if (!enc) return false;
    this.patrolFight = null;
    const wave = this.waveFor(enc);
    combat.setWave(fromBoss ? wave.filter(g => g === 'boss') : wave);
    combat.total = waveSize(wave);
    // Lựa chọn ở cổng diễn ra khi hạ hết các tên trước trùm (thêm lính súng báo động thì muộn một tên).
    combat.choiceAfterKill = enc.choiceAfterKill ? waveSize(wave.filter(g => g !== 'boss')) : null;
    combat.introSlow = true;
    combat.bossIntro = true;
    combat.setPerks(this.perks);
    combat.reset();
    if (fromBoss) {
      combat.kills = fromBoss.kills;
      combat.choice = fromBoss.choice;
      combat.coresGained = fromBoss.cores ?? 0;
      combat.bossEntry = {...fromBoss};
    }
    combat.hp = Math.min(combat.maxHp, this.hp);
    this.entryHp = this.hp;
    this.fighting = true;
    combat.start();
    if (!fromBoss) combat.message = enc.start + (this.alarmed(enc.id) ? ' · BÁO ĐỘNG: thêm một lính súng!' : '');
    return true;
  }

  // Trận nhỏ ngay giữa phố với lính tuần đã phát hiện Ronaldo (không tính vào bộ đếm 16 địch).
  enterPatrol(combat, patrol) {
    this.patrolFight = {id: patrol.id, type: patrol.type};
    combat.setWave([patrol.type]);
    combat.total = 1;
    combat.choiceAfterKill = null;
    combat.introSlow = false;
    combat.setPerks(this.perks);
    combat.reset();
    combat.hp = Math.min(combat.maxHp, this.hp);
    this.entryHp = this.hp;
    this.fighting = true;
    combat.start();
    combat.message = 'Lính tuần thổi còi! Hạ nó ngay tại chỗ — chốt kế tiếp đã bị báo động.';
    return true;
  }

  // Gọi khi Combat báo thắng trận hiện tại. Trả trận vừa phá.
  clear(combat) {
    if (this.patrolFight && combat.phase === 'won') {
      const id = this.patrolFight.id;
      this.patrolFight = null;
      this.fighting = false;
      this.cores += combat.coresGained;
      this.hp = combat.hp;
      this.street.patrols[id] = 'beaten';
      combat.message = `AN: Đã hạ lính tuần (+${combat.coresGained} lõi). Đi tiếp thôi.`;
      return {patrol: true, id};
    }
    const enc = this.current;
    if (!enc || combat.phase !== 'won') return null;
    this.killsBefore += this.enemiesOf(enc);
    this.cleared.push(enc.id);
    this.fighting = false;
    this.index++;
    this.cores += combat.coresGained;
    this.hp = this.finished ? combat.hp : Math.min(this.maxHp, combat.hp + CHECKPOINT_HEAL);
    if (!this.finished) combat.message = enc.clear + ` (+${CHECKPOINT_HEAL} máu)`;
    if (CARD_AFTER.includes(enc.id)) this.dealHand();
    return enc;
  }

  // Thua thì đánh lại đúng trận đó, máu bằng lúc vào trận, tối thiểu RETRY_MIN_HP.
  // Thua ở trận trùm thì đánh lại từ đoạn trùm, máu bằng lúc trùm xuất hiện (tối thiểu 50).
  retry(combat) {
    if (this.patrolFight) {
      this.hp = Math.max(RETRY_MIN_HP, this.entryHp);
      return this.enterPatrol(combat, this.patrolFight);
    }
    const boss = this.current?.wave.includes('boss') ? combat.bossEntry : null;
    this.hp = Math.max(RETRY_MIN_HP, boss ? boss.hp : this.entryHp);
    return this.enter(combat, {fromBoss: boss});
  }
}
