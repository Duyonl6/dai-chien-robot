// Màn 2 trong chiến dịch: bãi biến áp → bốn đợt → xe pháo, có lõi / thẻ / túi đồ mang từ Màn 1 (mục 5.9, 5.10).
// Stage2Run giữ nguyên luật bốn đợt; lớp này thêm sân ngoài, báo động, thẻ sau đợt 1 và 3, lưu và tiếp tục.
import {Stage2Run, STAGE2_WAVES, PROGRESS_STEP} from './stage2-run.js';
import {withKit} from './campaign-kit.js';
import {campaignMods} from './stage2-perks.js';
import {cleanYard} from './campaign-carry.js';
import {GENERATOR_MAX} from './stage2-battle.js';
import {waveSize} from './game-core.js';

export const CARD_AFTER_WAVES = Object.freeze([1, 3]);
export const STAR_CORES = 5;
export const ALARM_ID = 'dot-1';          // bị phát hiện ở bãi biến áp thì đợt 1 thêm một Kẻ phá hoại (tối đa một lần)
const ALARM_WAVE = Object.freeze(['xung-kich', ['khien', 'pha-hoai'], ['lien-hoan', 'pha-hoai']]);

export class Stage2Campaign extends withKit(Stage2Run) {
  constructor(campaign, {difficulty = 'thuong', truckBeaten = false} = {}) {
    super({gate: campaign.gate, difficulty, perks: campaign.kit.perks, cores: campaign.kit.cores, hp: 999, truckBeaten});
    const saved = campaign.s2;
    this.street = cleanYard(saved?.yard);
    this.street.bag = campaign.kit.bag.map(s => ({...s}));
    this.loadKit(campaign.kit, 2);
    this.phase = 'yard';                    // 'yard' đi bộ ở bãi biến áp | 'defense' giữ máy phát
    this.hp = this.maxHp;                   // máu đầu màn đầy (5.9)
    this.applyGeneratorCard(true);
    this.stats = {perfects: 0, time: 0, kills: 0};
    if (saved) this.restore(saved);
  }
  restore(s) {
    this.phase = s.phase;
    this.hp = Math.min(this.maxHp, s.hp);
    if (s.phase !== 'defense') return;
    this.index = s.index;
    this.generatorMax = GENERATOR_MAX + campaignMods(this.perks).generatorBonus;
    this.generator = Math.min(this.generatorMax, s.generator);
    this.repaired = s.repaired;
    this.stars = {...s.stars};
    for (const w of STAGE2_WAVES.slice(0, s.index)) {
      this.cleared.push(w.id);
      this.killsBefore += w.n === 1 && this.alarmed(ALARM_ID) ? w.enemies + 1 : w.enemies;
      if (w.beat) this.beats.push(w.beat);
    }
    this.circuit = s.index >= 2 ? s.circuit : null;
    this.state = s.index === 2 && !this.circuit ? 'circuit' : 'rest';
    this.hand = s.hand?.length ? [...s.hand] : null;
  }
  // Lưu lúc nghỉ (không lưu giữa trận): "Chơi tiếp" vào đúng đợt đang chờ.
  snapshot() {
    const {bag: _bag, ...yard} = this.street;
    return {phase: this.phase, index: Math.min(3, this.index), hp: this.hp, generator: this.generator, generatorMax: this.generatorMax,
      circuit: this.circuit, repaired: this.repaired, stars: {...this.stars}, hand: this.hand ? [...this.hand] : [], yard};
  }

  get fighting() { return this.state === 'fighting' || !!this.patrolFight; }
  alarmed(id) { return this.street?.alarms.includes(id) ?? false; }
  // Đợt 1 bị báo động: thêm một Kẻ phá hoại đi cùng Lính liên hoàn.
  get current() {
    const w = super.current;
    if (w?.n !== 1 || !this.alarmed(ALARM_ID)) return w;
    return {...w, wave: ALARM_WAVE, enemies: waveSize(ALARM_WAVE)};
  }
  get total() { return super.total + (this.alarmed(ALARM_ID) ? 1 : 0); }
  get progress() { return this.state === 'won' ? 100 : this.cleared.length * PROGRESS_STEP; }

  // Tụ bù máy phát: tối đa +20 và đầy lại ngay khi chọn.
  applyGeneratorCard(full) {
    const max = GENERATOR_MAX + campaignMods(this.perks).generatorBonus;
    if (max === this.generatorMax && !full) return;
    this.generatorMax = max;
    if (full) this.generator = max;
  }
  picked(id) { if (id === 'tu-bu-may-phat') this.applyGeneratorCard(true); }

  beginDefense() {
    if (this.phase === 'defense') return false;
    this.phase = 'defense';
    return true;
  }
  // Lính tuần ở bãi biến áp đứng xa máy phát: đạn không lọt vào máy phát, lướt không đổi chỗ đứng.
  enterPatrol(battle, patrol) { battle.away = true; this.patrolDown = false; return super.enterPatrol(battle, patrol); }
  enter(battle) {
    battle.away = false;
    this.fightBag = this.captureBag();
    return super.enter(battle);
  }
  retry(battle) {
    if (this.patrolFight) return this.retryPatrol(battle);
    this.restoreBag(this.fightBag);
    return super.retry(battle);
  }
  update(battle) {
    if (this.patrolFight) {
      if (battle.phase === 'won') return this.clearPatrol(battle);
      if (battle.phase !== 'lost' || this.patrolDown) return null;
      this.patrolDown = true;               // báo thua đúng một lần, để bảng Thử lại không bị mở lại mỗi khung hình
      return {lost: true, patrol: true};
    }
    return super.update(battle);
  }
  clear(battle) {
    const last = super.clear(battle);
    if (!last) return last;
    this.stats.perfects += battle.perfects; this.stats.time += battle.time; this.stats.kills += battle.kills - (battle.minionKills ?? 0);
    if (last.boss) return last;
    last.starCores = last.stars === 3 ? STAR_CORES : 0;
    this.cores += last.starCores;
    const heal = campaignMods(this.perks).generatorHeal;
    if (heal && this.state !== 'won') {
      const before = this.generator;
      this.generator = Math.min(this.generatorMax, this.generator + heal);
      last.cardRepair = this.generator - before;
    }
    if (CARD_AFTER_WAVES.includes(last.wave.n)) this.dealHand();
    return last;
  }
}
