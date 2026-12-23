// Màn 3 · Quảng trường trung tâm: điều phối (kịch bản mục 6.2, 6.3, 6.10–6.12).
// Đại lộ (đi bộ) → trận hàng rào → quảng trường (đi bộ, trạm 2) → KẺ PHÁ THÀNH ba pha → kết cục.
import {waveSize} from './game-core.js';
import {withKit} from './campaign-kit.js';
import {cleanYard} from './campaign-carry.js';
import {alarmWave} from './street.js';
import {starsFor} from './progress.js';
import {COMMANDER} from './stage3-battle.js';

export const FENCE_HEAL = 20;
export const RETRY_HP = 50;
export const STAR_CORES3 = 5;
export const BOSS_STAR_HP = 40, BOSS_STAR_PERFECTS = 8;

const DEFS = [
  {id: 'hang-rao', wave: [['khien', 'sung'], ['nang', 'sung'], 'lien-hoan'], label: 'Hàng rào quảng trường', short: 'Hàng rào quảng trường',
    start: 'AN: “Hàng rào cuối trước quảng trường. Qua được đây là tới nó.”',
    clear: 'AN: Hàng rào đã mở! Thiết bị gây nhiễu ở ngay giữa quảng trường.'},
  {id: 'quang-truong', wave: [COMMANDER], boss: true, label: 'KẺ PHÁ THÀNH', short: 'Quảng trường trung tâm', start: '', clear: ''}
];
export const STAGE3_ENCOUNTERS = Object.freeze(DEFS.map(e => Object.freeze({...e, enemies: waveSize(e.wave)})));

export function bossStars({hpLost, perfects}) {
  if (hpLost > BOSS_STAR_HP) return 1;
  return perfects >= BOSS_STAR_PERFECTS ? 3 : 2;
}

class Base3 {}
export class Stage3Run extends withKit(Base3) {
  constructor(campaign, {difficulty = 'thuong'} = {}) {
    super();
    this.gate = campaign.gate;
    this.circuit = campaign.circuit;
    this.difficulty = difficulty;
    this.encounters = STAGE3_ENCOUNTERS;
    this.street = cleanYard(campaign.s3?.yard);
    this.street.bag = campaign.kit.bag.map(s => ({...s}));
    this.loadKit(campaign.kit, 3);
    if (this.quick && !this.itemUsable(this.quick)) this.quick = null;   // Cầu chì không dùng được ở quảng trường
    this.index = 0;
    this.cleared = [];
    this.killsBefore = 0;
    this.stars = {};
    this.state = 'roam';                    // roam | fighting | lost | won
    this.hp = this.maxHp;                   // đầu màn đầy máu
    this.entryHp = this.hp;
    this.link = null;
    this.phase2 = null;                     // ảnh chụp lúc boss còn 160 máu, để thử lại từ đó
    this.last = null;
    this.stats = {perfects: 0, time: 0, kills: 0};
    if (campaign.s3) this.restore(campaign.s3);
  }
  restore(s) {
    this.hp = Math.min(this.maxHp, s.hp);
    this.stars = {...s.stars};
    if (s.phase === 'plaza' || s.phase === 'boss') {
      this.index = 1;
      this.cleared.push('hang-rao');
      this.killsBefore = this.enemiesOf(this.encounters[0]);
    }
    this.hand = s.hand?.length ? [...s.hand] : null;
  }
  // Lưu lúc đang đi (không lưu giữa trận): "Chơi tiếp" đứng ở đại lộ hoặc ngay sau hàng rào.
  snapshot() {
    const {bag: _bag, ...yard} = this.street;
    return {phase: this.index ? 'plaza' : 'street', hp: this.hp, stars: {...this.stars}, hand: this.hand ? [...this.hand] : [], yard};
  }

  get fighting() { return this.state === 'fighting' || !!this.patrolFight; }
  get current() { return this.encounters[this.index] ?? null; }
  get finished() { return this.index >= this.encounters.length; }
  get isFinal() { return this.index === this.encounters.length - 1; }
  isCleared(id) { return this.cleared.includes(id); }
  alarmed(id) { return id === 'hang-rao' && this.street.alarms.includes(id); }
  waveFor(enc) { return this.alarmed(enc.id) ? alarmWave(enc.wave) : enc.wave; }
  enemiesOf(enc) { return waveSize(this.waveFor(enc)); }
  get total() { return this.encounters.reduce((n, e) => n + this.enemiesOf(e), 0); }
  kills(battle) { return this.killsBefore + (this.state === 'fighting' && !this.patrolFight ? battle.kills : 0); }

  prepare(battle, enc) {
    const wave = this.waveFor(enc);
    battle.setDifficulty(this.difficulty);
    battle.circuit = this.circuit;
    battle.setPerks(this.perks);
    battle.setWave(wave);
    battle.total = waveSize(wave);
    battle.choiceAfterKill = null;
    battle.introSlow = true;
    battle.reset();
  }
  // fromPhase2: thử lại boss từ đầu pha 2 (160 máu, bảng chọn hiện lại).
  enter(battle, {fromPhase2 = false, retry = false} = {}) {
    const enc = this.current;
    if (!enc) return false;
    battle.bossIntro = !!enc.boss && !fromPhase2 && !retry;
    this.prepare(battle, enc);
    battle.hp = Math.min(battle.maxHp, this.hp);
    this.fightBag ??= this.captureBag();
    if (!retry) { this.fightBag = this.captureBag(); this.entryHp = this.hp; this.entryCores = this.cores; if (enc.boss) this.phase2 = null; }
    if (enc.boss) this.link = null;
    this.state = 'fighting';
    battle.start();
    if (fromPhase2) {
      battle.hpLost = this.phase2.hpLost; battle.perfects = this.phase2.perfects;
      battle.startPhase2();
      battle.phase2Entry.hp = this.phase2.hp;      // thua lần nữa vẫn tính máu lúc chạm mốc 160 đầu tiên
    } else if (!enc.boss) battle.message = enc.start + (this.alarmed(enc.id) ? ' · BÁO ĐỘNG: thêm một lính súng!' : '');
    return true;
  }
  // Gọi mỗi khung hình trong trận.
  update(battle) {
    if (this.patrolFight) return battle.phase === 'won' ? this.clearPatrol(battle) : battle.phase === 'lost' ? this.lose() : null;
    if (this.state !== 'fighting') return null;
    if (battle.phase2Entry && !this.phase2) this.phase2 = {...battle.phase2Entry};
    if (battle.link) this.link = battle.link;
    if (battle.phase === 'lost') return this.lose();
    if (battle.phase === 'won') return this.clear(battle);
    return null;
  }
  lose() {
    if (this.state === 'lost') return null;
    this.state = 'lost';
    return {lost: true, patrol: !!this.patrolFight, boss: !this.patrolFight && !!this.current?.boss, phase2: !this.patrolFight && !!this.phase2};
  }
  clearPatrol(battle) { this.state = 'roam'; return super.clearPatrol(battle); }
  enterPatrol(battle, patrol) {
    battle.setDifficulty(this.difficulty);
    battle.bossIntro = false;
    this.state = 'fighting';
    return super.enterPatrol(battle, patrol);
  }
  clear(battle) {
    const enc = this.current;
    if (!enc || battle.phase !== 'won') return null;
    const enemies = this.enemiesOf(enc);
    this.killsBefore += enemies;
    this.cores += battle.coresGained;
    this.stats.perfects += battle.perfects; this.stats.time += battle.time; this.stats.kills += enemies;
    const stars = enc.boss ? bossStars(battle) : starsFor({hpLost: Math.max(0, this.entryHp - battle.hp), perfects: battle.perfects, enemies});
    const key = enc.boss ? 'ke-pha-thanh' : enc.id;
    this.stars[key] = Math.max(this.stars[key] ?? 0, stars);
    this.cleared.push(enc.id);
    this.index++;
    this.last = {enc, stars, heal: 0, starCores: 0, boss: !!enc.boss};
    if (enc.boss) { this.hp = battle.hp; this.state = 'won'; return this.last; }
    this.last.heal = Math.min(this.maxHp, battle.hp + FENCE_HEAL) - battle.hp;
    this.hp = battle.hp + this.last.heal;
    if (stars === 3) { this.last.starCores = STAR_CORES3; this.cores += STAR_CORES3; }
    this.state = 'roam';
    this.dealHand();
    return this.last;
  }
  // Máu khi thử lại: lúc vào trận, hoặc lúc boss chạm 160 (đều tối thiểu 50).
  get retryHp() {
    const from = !this.patrolFight && this.phase2 ? this.phase2.hp : this.entryHp;
    return Math.min(this.maxHp, Math.max(RETRY_HP, from));
  }
  retry(battle) {
    if (this.state !== 'lost') return false;
    if (this.patrolFight) return this.retryPatrol(battle);
    this.hp = this.retryHp;
    this.cores = this.entryCores;
    this.restoreBag(this.fightBag);
    return this.enter(battle, {retry: true, fromPhase2: !!this.phase2});
  }
}

// Kết cục (mục 2, 6.8): nối mạng → C; độc lập + kỹ sư + bảng có điện → A; còn lại → B.
export function endingOf({gate, circuit, link}) {
  if (link === 'network') return 'C';
  return gate === 'engineers' && circuit === 'panel' ? 'A' : 'B';
}
// Kết cục C: số người ra kịp theo hai lựa chọn trước (6.8).
export function evacuated({gate, circuit}) {
  const tunnel = gate === 'civilians', line = circuit === 'evacuation';
  return tunnel && line ? 4300 : line ? 1900 : tunnel ? 640 : 0;
}
