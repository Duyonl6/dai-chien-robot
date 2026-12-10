// Điều phối màn 1 (kịch bản v1.9): bốn trận nối nhau trên đường tới cổng thành.
// Mỗi trận dùng lại Combat (đánh từng tên một); lớp này giữ máu giữa các trận,
// hồi máu khi phá chốt, đếm tổng số địch và cho thử lại đúng trận vừa thua.

export const CHECKPOINT_HEAL = 20;
export const RETRY_MIN_HP = 50;

export const STAGE1_ENCOUNTERS = Object.freeze([
  {id: 'chot-1', enemies: 2, label: 'Chốt 1 · Trạm kiểm soát Chester Road', short: 'Trạm kiểm soát Chester Road',
    start: 'AN: Trạm kiểm soát chặn đại lộ! Hạ 2 binh gác để mở barie.',
    clear: 'AN: Barie đã mở! Đi tiếp qua sân vận động — tuỳ bạn đi đại lộ hay băng qua sân cỏ.'},
  {id: 'chot-2', enemies: 2, label: 'Chốt 2 · Cổng tây trại quân', short: 'Cổng tây trại quân',
    start: 'AN: Cổng trại MU2026! Đèn pha đã thấy bạn — hạ 2 binh gác cổng.',
    clear: 'AN: Đã vào trại quân. Đi qua khu lều hoặc bãi xe tăng, phòng tuyến trong trại ở phía trước.'},
  {id: 'chot-3', enemies: 3, label: 'Chốt 3 · Phòng tuyến trong trại', short: 'Phòng tuyến trong trại',
    start: 'AN: Phòng tuyến chính của trại! 3 binh xung kích — giữ nhịp đỡ để phản kích.',
    clear: 'AN: Trại quân đã vỡ! Cổng thành ngay phía trước.'},
  {id: 'cong', enemies: 4, choiceAfterKill: 2, label: 'Cổng thành MU', short: 'Cổng thành MU',
    start: 'AN: Ronaldo, phá vòng vây MU2026 ở cổng thành! Hạ 4 binh xung kích để mở đường tới trạm năng lượng.',
    clear: 'AN: “Đã phá vòng vây! Trạm năng lượng đang bị tấn công. Ronaldo, tiến vào thành phố!”'}
]);

export class Stage1Run {
  constructor(encounters = STAGE1_ENCOUNTERS) {
    this.encounters = encounters;
    this.total = encounters.reduce((sum, e) => sum + e.enemies, 0);
    this.reset();
  }

  reset() {
    this.index = 0;          // trận đang tới / đang đánh
    this.hp = 100;           // máu mang sang trận sau
    this.entryHp = 100;      // máu lúc vào trận hiện tại (để thử lại)
    this.killsBefore = 0;    // số địch đã hạ ở các trận đã qua
    this.cleared = [];
    this.fighting = false;
  }

  get current() { return this.encounters[this.index] ?? null; }
  get finished() { return this.index >= this.encounters.length; }
  get isFinal() { return this.index === this.encounters.length - 1; }
  isCleared(id) { return this.cleared.includes(id); }
  kills(combat) { return this.killsBefore + (this.fighting ? combat.kills : 0); }

  // Đặt Combat cho trận hiện tại: số địch, điểm chọn, máu mang sang. Kỹ năng và combo đặt lại.
  enter(combat) {
    const enc = this.current;
    if (!enc) return false;
    combat.total = enc.enemies;
    combat.choiceAfterKill = enc.choiceAfterKill ?? null;
    combat.reset();
    combat.hp = this.hp;
    this.entryHp = this.hp;
    this.fighting = true;
    combat.start();
    combat.message = enc.start;
    return true;
  }

  // Gọi khi Combat báo thắng trận hiện tại. Trả trận vừa phá.
  clear(combat) {
    const enc = this.current;
    if (!enc || combat.phase !== 'won') return null;
    this.killsBefore += enc.enemies;
    this.cleared.push(enc.id);
    this.fighting = false;
    this.index++;
    this.hp = this.finished ? combat.hp : Math.min(100, combat.hp + CHECKPOINT_HEAL);
    if (!this.finished) combat.message = enc.clear + ` (+${CHECKPOINT_HEAL} máu)`;
    return enc;
  }

  // Thua thì đánh lại đúng trận đó, máu bằng lúc vào trận, tối thiểu RETRY_MIN_HP.
  retry(combat) {
    this.hp = Math.max(RETRY_MIN_HP, this.entryHp);
    return this.enter(combat);
  }
}
