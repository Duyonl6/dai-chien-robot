// Túi đồ, ô nhanh, lõi và thẻ dùng chung cho Màn 2 và Màn 3. Cùng tên trường và hàm với Stage1Run
// (stage1-run.js bị khoá) để giao diện trạm tiếp tế, kho đồ, chọn thẻ dùng lại nguyên.
import {rerollCost, mulberry32, perkMods} from './perks.js';
import {addToBag, takeFromBag, bagCount} from './street.js';
import {itemInfo, cardInfo, drawCampaignHand, FUSE} from './stage2-perks.js';

export const withKit = Base => class extends Base {
  // kit: {perks, cores, bag, quick, cardSeed, draws, rerolls, pureNext}
  loadKit(kit = {}, stage = 2) {
    this.stageNo = stage;
    this.perks = [...(kit.perks ?? [])];
    this.cores = kit.cores ?? 0;
    this.quick = kit.quick ?? null;
    this.cardSeed = kit.cardSeed ?? Math.floor(Math.random() * 2 ** 32);
    this.draws = kit.draws ?? 0;
    this.rerolls = kit.rerolls ?? 0;
    this.pureNext = !!kit.pureNext;
    this.hand = null;
    this.patrolFight = null;
  }
  kit() {
    return {perks: [...this.perks], cores: this.cores, bag: this.street.bag.map(s => ({...s})), quick: this.quick,
      cardSeed: this.cardSeed, draws: this.draws, rerolls: this.rerolls, pureNext: this.pureNext};
  }
  // Ảnh chụp đồ lúc vào trận, để thử lại thì hoàn lại đồ đã dùng (5.10, 6.11).
  captureBag() { return {bag: this.street.bag.map(s => ({...s})), quick: this.quick}; }
  restoreBag(saved) {
    if (!saved) return;
    this.street.bag.splice(0, this.street.bag.length, ...saved.bag.map(s => ({...s})));
    this.quick = saved.quick;
  }

  quickCount() { return this.quick ? bagCount(this.street.bag, this.quick) : 0; }
  setQuick(id) {
    if (id !== null && (!itemInfo(id) || !bagCount(this.street.bag, id) || !this.itemUsable(id))) return false;
    this.quick = id;
    return true;
  }
  // Cầu chì chỉ có tác dụng ở Màn 2.
  itemUsable(id) { const it = itemInfo(id); return !!it && (!it.only || it.only === this.stageNo); }
  give(id) { return addToBag(this.street.bag, id); }
  useQuick(combat) {
    const id = this.quick;
    if (!id || !bagCount(this.street.bag, id)) { combat.message = 'Ô NHANH TRỐNG — CHỌN ĐỒ Ở KHO ĐỒ (I)'; return null; }
    if (!combat.useItem(id)) return null;
    takeFromBag(this.street.bag, id);
    return id;
  }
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

  get maxHp() { return perkMods(this.perks ?? []).maxHp; }
  coresNow(combat) { return this.cores + (this.fighting ? combat.coresGained : 0); }
  addCores(n) { this.cores += n; }

  dealHand(size = 3) {
    if (this.pureNext) { size = Math.max(size, 4); this.pureNext = false; }
    const rng = mulberry32((this.cardSeed + Math.imul(this.draws + 1, 0x9E3779B1)) >>> 0);
    this.draws++;
    this.hand = drawCampaignHand(rng, this.perks, size, this.stageNo);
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
    this.picked?.(id);
    return cardInfo(id);
  }

  // Trận nhỏ với lính tuần đã phát hiện Ronaldo (không tính vào bộ đếm địch của màn).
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
    this.patrolBag = this.captureBag();
    combat.start();
    combat.message = 'Lính tuần thổi còi! Hạ nó ngay tại chỗ — phía trước đã bị báo động.';
    return true;
  }
  clearPatrol(combat) {
    const id = this.patrolFight.id;
    this.patrolFight = null;
    this.cores += combat.coresGained;
    this.hp = combat.hp;
    this.street.patrols[id] = 'beaten';
    combat.message = `AN: Đã hạ lính tuần (+${combat.coresGained} lõi). Đi tiếp thôi.`;
    return {patrol: true, id};
  }
  retryPatrol(combat) {
    this.hp = Math.min(this.maxHp, Math.max(50, this.entryHp));
    this.restoreBag(this.patrolBag);
    return this.enterPatrol(combat, this.patrolFight);
  }
};
export {FUSE};
