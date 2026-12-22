// Màn 2 · Trạm năng lượng: điều phối bốn đợt phòng thủ (kịch bản bản 2.1, mục 5.7 và 5.10). Đợt code 1.
// Giữ máu và độ bền máy phát giữa các đợt, nghỉ giữa đợt (hồi 20 máu, máy phát không hồi),
// chọn mạch sau đợt 2, hai hỗ trợ từ lựa chọn Màn 1, thử lại đúng đợt vừa thua, sao mỗi đợt.
// Đợt code 2: đợt 4 chơi đủ — Binh xung kích + Pháo thủ rồi XE PHÁO ĐIỆN TỪ (5.8), thử lại ngay từ đoạn xe pháo.
// Chưa có: lõi/thẻ/vật phẩm mang sang và chọn thẻ (đợt code 3), cảnh truyện (đợt code 6).

import {waveSize} from './game-core.js';
import {perkMods} from './perks.js';
import {GENERATOR_MAX, GENERATOR_BACK, LANE_OFFSET, SABOTEUR_LANE} from './stage2-battle.js';

export const WAVE_HEAL = 20;              // nghỉ giữa đợt: hồi 20 máu (5.7)
export const RETRY_MIN_HP = 50;           // thử lại đợt: máu tối thiểu 50 (5.10)
export const RETRY_MIN_GENERATOR = 40;    // thử lại đợt: độ bền tối thiểu 40 (5.10)
export const ENGINEER_REPAIR = 20;        // đón kỹ sư: sửa máy phát +20 sau đợt 3 (5.7)
export const PROGRESS_STEP = 25;          // khởi động +25% mỗi đợt (5.7)
export const STAR_HP = 20;                // ★★: mất không quá 20 máu và máy phát mất không quá 20 (5.10)
export const STAR_GENERATOR = 20;
export const CIRCUITS = Object.freeze(['panel', 'evacuation']);   // chọn mạch sau đợt 2 (mục 2)
export const TRUCK_FIRST_CORES = 15;      // hạ xe pháo lần đầu: 15 lõi (5.8)

// Bốn đợt (5.7). Mảng con là nhóm đánh cùng lúc. Đợt 4 chia hai đoạn: "playable" là đoạn trước xe
// (Binh xung kích + Pháo thủ), xong thì sang đoạn xe pháo ("truck"), để "Thử lại" bắt đầu từ xe.
const WAVE_DEFS = [
  {n: 1, id: 'dot-1', label: 'Đợt 1 · Xung kích mở màn', wave: ['xung-kich', ['khien', 'pha-hoai'], 'lien-hoan'], beat: 'confession',
    start: 'AN: “Ronaldo, giữ an toàn cho máy phát! Đỡ đạn để bảo vệ trạm; đỡ đúng nhịp để bắn trả!”'},
  {n: 2, id: 'dot-2', label: 'Đợt 2 · Pháo thủ', wave: ['phao-thu', ['xung-kich', 'phao-thu']], beat: 'circuit',
    start: 'AN: Pháo thủ trên đường ray! Xòe tay đỡ đúng lúc đạn chạm để bắn trả — đừng né, máy phát ở sau lưng.'},
  {n: 3, id: 'dot-3', label: 'Đợt 3 · Xung kích nặng', wave: [['nang', 'pha-hoai'], ['lien-hoan', 'sung'], ['khien', 'pha-hoai']], beat: 'repair',
    start: 'AN: Ba hướng cùng lúc! Có mìn thì lướt về phía máy phát gỡ, rồi lướt ra bệ chắn.'},
  {n: 4, id: 'dot-4', label: 'Đợt 4 · Pháo đội', wave: [['xung-kich', 'phao-thu'], 'xe-phao'], playable: [['xung-kich', 'phao-thu']], truck: ['xe-phao'], beat: null,
    start: 'AN: Đợt cuối! Binh xung kích và pháo thủ mở đường cho thứ gì đó rất nặng…'}
];
export const STAGE2_WAVES = Object.freeze(WAVE_DEFS.map(w => Object.freeze({...w, enemies: waveSize(w.wave)})));
export const STAGE2_TOTAL = STAGE2_WAVES.reduce((n, w) => n + w.enemies, 0);   // 16

// Sao một đợt (5.10).
export function waveStars({hpLost, generatorLost, perfects, enemies}) {
  if (hpLost > STAR_HP || generatorLost > STAR_GENERATOR) return 1;
  return perfects >= enemies ? 3 : 2;
}

export class Stage2Run {
  // gate: lựa chọn Màn 1 ('engineers' đón kỹ sư | 'civilians' mở hầm). difficulty: 'de' | 'thuong' | 'kho'.
  // truckBeaten: đã từng hạ xe pháo (lưu bền làm ở đợt code 6); chưa thì lần hạ này được 15 lõi.
  constructor({gate = null, difficulty = 'thuong', perks = [], hp = 100, cores = 0, truckBeaten = false} = {}) {
    this.gate = gate;
    this.truckBeaten = truckBeaten;
    this.difficulty = difficulty;
    this.startPerks = [...perks];
    this.startHp = hp;
    this.startCores = cores;
    this.reset();
  }
  reset() {
    this.index = 0;                // đợt đang tới / đang đánh (0..3)
    this.state = 'rest';           // rest | fighting | circuit | lost | boss-pending | won
    this.perks = [...this.startPerks];
    this.hp = Math.min(this.maxHp, this.startHp);
    this.generatorMax = GENERATOR_MAX;
    this.generator = GENERATOR_MAX;
    this.cores = this.startCores;
    this.killsBefore = 0;
    this.cleared = [];
    this.stars = {};
    this.beats = [];               // nhịp truyện đã tới, theo thứ tự
    this.circuit = null;           // 'panel' | 'evacuation'
    this.repaired = false;
    this.entry = null;             // ảnh chụp lúc vào đoạn đang đánh (đợt, hoặc đoạn xe pháo), để thử lại
    this.waveEntry = null;         // ảnh chụp lúc vào đợt, để tính sao
    this.segment = 'wave';         // 'wave' | 'truck': đang đánh đoạn nào của đợt
    this.wavePerfects = 0;         // đợt 4: số đỡ hoàn hảo ở đoạn trước xe
    this.firstTruck = false;       // vừa hạ xe pháo lần đầu ở lần chơi này
    this.last = null;              // kết quả đợt vừa xong
  }
  get maxHp() { return perkMods(this.perks).maxHp; }
  get current() { return STAGE2_WAVES[this.index] ?? null; }
  get progress() { return this.cleared.length * PROGRESS_STEP; }
  get total() { return STAGE2_TOTAL; }
  // Kẻ phá hoại do xe thả không tính vào bộ đếm 16.
  kills(battle) { return this.killsBefore + (this.state === 'fighting' ? battle.kills - (battle.minionKills ?? 0) : 0); }
  get atTruck() { return this.segment === 'truck' && this.current?.truck && ['fighting', 'lost', 'boss-pending'].includes(this.state); }

  // Sân thử: nhảy thẳng tới đợt n (1..4) như đã qua các đợt trước, mạch mặc định 'panel'.
  jumpTo(n, {circuit = null} = {}) {
    this.reset();
    const i = Math.max(1, Math.min(4, Math.round(n))) - 1;
    for (const w of STAGE2_WAVES.slice(0, i)) { this.cleared.push(w.id); this.killsBefore += w.enemies; if (w.beat) this.beats.push(w.beat); }
    this.index = i;
    if (i >= 2) this.circuit = CIRCUITS.includes(circuit) ? circuit : 'panel';
    if (i >= 3) this.repaired = this.gate === 'engineers';
    return this;
  }

  // Bắt đầu đợt hiện tại (người chơi bấm “Đợt tiếp theo”). Ở 'boss-pending' thì vào đoạn xe pháo
  // (sân thử gọi tự động sau 1,1 giây nghỉ như giữa hai địch). retry: đánh lại đúng đoạn đó.
  enter(battle) {
    const w = this.current;
    if (!w) return false;
    const truck = this.state === 'boss-pending' && !!w.truck;
    if (this.state !== 'rest' && !truck) return false;
    const wave = truck ? w.truck : w.playable ?? w.wave;
    battle.setDifficulty(this.difficulty);
    battle.earlyWarn = this.gate === 'civilians';
    battle.generatorMax = this.generatorMax;
    battle.setPerks(this.perks);
    battle.setWave(wave);
    battle.total = waveSize(wave);
    battle.choiceAfterKill = null;
    battle.introSlow = true;
    battle.bossIntro = false;
    battle.reset();
    battle.hp = Math.min(battle.maxHp, this.hp);
    battle.generator = this.generator;
    this.entry = {hp: this.hp, generator: this.generator, cores: this.cores, perks: [...this.perks]};
    if (!truck) { this.waveEntry = this.entry; this.wavePerfects = 0; }
    this.segment = truck ? 'truck' : 'wave';
    this.state = 'fighting';
    battle.start();
    // Đoạn xe pháo: battle.start() mở đoạn mở màn 4 giây (lời loa), không đè lời AN lên.
    if (!truck) battle.message = w.start;
    return true;
  }

  // Gọi mỗi khung hình: trận thắng thì chốt đợt, trận thua thì chờ thử lại. Trả kết quả khi vừa đổi.
  update(battle) {
    if (this.state !== 'fighting') return null;
    if (battle.phase === 'lost') { this.state = 'lost'; return {lost: true, cause: battle.lossCause}; }
    if (battle.phase === 'won') return this.clear(battle);
    return null;
  }

  clear(battle) {
    const w = this.current;
    if (!w || this.state !== 'fighting' || battle.phase !== 'won') return null;
    const atTruck = this.segment === 'truck';
    const enemies = w.truck ? w.enemies : waveSize(w.playable ?? w.wave);
    const from = this.waveEntry ?? this.entry;
    const hpLost = Math.max(0, from.hp - battle.hp);
    const generatorLost = Math.max(0, from.generator - battle.generator);
    this.cores += battle.coresGained;
    this.killsBefore += battle.kills - (battle.minionKills ?? 0);
    this.hp = battle.hp;
    this.generator = battle.generator;
    if (w.truck && !atTruck) {
      // Hết đoạn trước xe: XE PHÁO ĐIỆN TỪ vào. Không tính tiến độ, không hồi máu.
      this.state = 'boss-pending';
      this.wavePerfects = battle.perfects;
      this.last = {wave: w, hpLost, generatorLost, boss: true};
      return this.last;
    }
    // Hạ xe lần đầu: 15 lõi; thành tích "Pháo đội im tiếng" hiện ở menu làm ở đợt code 6.
    let bonus = 0;
    if (atTruck) {
      this.firstTruck = !this.truckBeaten;
      if (this.firstTruck) { bonus = TRUCK_FIRST_CORES; this.cores += bonus; this.truckBeaten = true; }
    }
    const perfects = battle.perfects + (atTruck ? this.wavePerfects : 0);
    const stars = waveStars({hpLost, generatorLost, perfects, enemies});
    this.stars[w.id] = Math.max(this.stars[w.id] ?? 0, stars);
    this.cleared.push(w.id);
    if (w.beat) this.beats.push(w.beat);
    // Nghỉ giữa đợt: hồi 20 máu, máy phát không hồi.
    const heal = Math.min(this.maxHp, this.hp + WAVE_HEAL) - this.hp;
    this.hp += heal;
    // Đón kỹ sư: sửa máy phát một lần sau đợt 3, tối đa theo độ bền tối đa.
    let repair = 0;
    if (w.n === 3 && this.gate === 'engineers' && !this.repaired) {
      repair = Math.min(this.generatorMax, this.generator + ENGINEER_REPAIR) - this.generator;
      this.generator += repair;
      this.repaired = true;
    }
    this.index++;
    if (atTruck) {
      // Xe nổ: trạm khởi động 100%, qua màn (5.7). Không còn nghỉ giữa đợt.
      this.hp -= heal;
      this.state = 'won';
      this.segment = 'wave';
      this.last = {wave: w, stars, heal: 0, repair: 0, beat: null, hpLost, generatorLost, truck: true, firstTruck: this.firstTruck, bonusCores: bonus};
      return this.last;
    }
    this.state = w.n === 2 ? 'circuit' : 'rest';
    this.last = {wave: w, stars, heal, repair, beat: w.beat, hpLost, generatorLost};
    return this.last;
  }

  // Sau đợt 2: nguồn dự phòng chỉ đủ một mạch (mục 2). Giao diện tạm: phím 1 / 2.
  chooseCircuit(choice) {
    if (this.state !== 'circuit' || !CIRCUITS.includes(choice)) return false;
    this.circuit = choice;
    this.state = 'rest';
    return true;
  }

  // Thua thì đánh lại đúng đợt đó: máu lúc vào đợt (≥ 50), máy phát lúc vào đợt (≥ 40).
  // Đợt đã qua và mạch đã chọn giữ nguyên; lõi và thẻ trở về như lúc vào đợt.
  // Thua ở xe pháo thì thử lại ngay từ đoạn xe pháo, máu và độ bền lấy theo lúc xe vào (5.8, 5.10).
  retry(battle) {
    if (this.state !== 'lost' || !this.entry) return false;
    const truck = this.segment === 'truck';
    this.hp = Math.min(this.maxHp, Math.max(RETRY_MIN_HP, this.entry.hp));
    this.generator = Math.max(RETRY_MIN_GENERATOR, this.entry.generator);
    this.cores = this.entry.cores;
    this.perks = [...this.entry.perks];
    this.state = truck ? 'boss-pending' : 'rest';
    return this.enter(battle);
  }
}

// ---- Sân thử (hình tạm) -------------------------------------------------------------
// Đặt sân máy phát lên một khoảng trống của bản đồ Màn 1 và đổi mô hình một chiều của Stage2Battle
// ra tọa độ thật để sprite-scene vẽ. Cùng giao diện với Stage1Arena (active, positions, posOf…).
// Trục: máy phát ở phía tây, bệ chắn cách 3 ô về phía đông, địch cận chiến vào từ đại lộ phía đông,
// pháo thủ / lính súng đứng trên ụ đường ray phía bắc, kẻ phá hoại chạy làn đường ray (bắc) hoặc rãnh (nam).
export class Stage2Field {
  constructor() {
    this.active = false;
    this.positions = new Map();
    this.playerMoving = false;
    this.playerFacingLeft = false;
    this.generatorPos = null;
    this.plinth = null;
  }
  // plinth: tọa độ bệ chắn trên bản đồ. Máy phát ở plinth.x − 3.
  begin(plinth) {
    this.active = true;
    this.plinth = {...plinth};
    this.generatorPos = {x: plinth.x - GENERATOR_BACK, y: plinth.y};
    this.positions.clear();
  }
  end() { this.active = false; this.positions.clear(); this.playerMoving = false; }
  posOf(e) { return this.positions.get(e.uid) ?? null; }
  playerAt(battle) { return {x: this.generatorPos.x + battle.ronX, y: this.plinth.y}; }
  laneY(e) { return this.plinth.y + (e.lane === 'rail' ? -LANE_OFFSET : LANE_OFFSET); }
  // Một khung hình: đặt Ronaldo theo vị trí lướt, rồi đặt từng địch theo khoảng cách trong trận.
  step(player, battle) {
    if (!this.active) return;
    const p = this.playerAt(battle);
    const moved = Math.abs(p.x - player.x) > 1e-3;
    player.x = p.x; player.y = p.y;
    this.playerMoving = moved;
    this.playerFacingLeft = moved && battle.post === 'generator';
    const seen = new Set();
    for (const e of battle.enemies) {
      seen.add(e.uid);
      const old = this.positions.get(e.uid);
      let x, y;
      if (e.def.saboteur) { x = this.generatorPos.x + e.laneX; y = this.laneY(e); }
      else if (e.def.truck) ({x, y} = this.truckAt(e, p));
      else if (e.ranged) {
        // Đứng xa: trên ụ đường ray (khoảng cách 12 với pháo thủ, 8 với lính súng); bị sóng hút thì xuống sát.
        const w = 1.6 + Math.max(0, e.distance - 2.5) * 0.62;
        x = p.x + w * 0.62; y = p.y - w * 0.78;
      } else {
        const w = 1.6 + Math.max(0, e.distance - 2.5) * 0.8;
        x = p.x + w; y = p.y - 0.25;
      }
      const movingNow = !!old && Math.hypot(old.x - x, old.y - y) > 1e-3;
      const facingLeft = e.def.saboteur ? e.state === 'run' : true;
      this.positions.set(e.uid, {x, y, facingLeft, moving: movingNow});
    }
    for (const uid of this.positions.keys()) if (!seen.has(uid)) this.positions.delete(uid);
  }
  // Xe pháo: pha 1 đứng trên đường ray phía bắc (khoảng cách 12); lúc lao vào thì chạy chéo từ ray xuống
  // trước mặt Ronaldo; pha 2 đứng như địch cận chiến.
  truckAt(e, p) {
    const far = d => { const w = 1.6 + Math.max(0, d - 2.5) * 0.62; return {x: p.x + w * 0.62, y: p.y - w * 0.78}; };
    // Xe to gấp đôi lính: đứng lùi hơn lính cận chiến một chút để không che Ronaldo (khoảng cách trong trận vẫn 2,5; Duy duyệt 22/12).
    const near = d => ({x: p.x + 3 + Math.max(0, d - 2.5) * 0.8, y: p.y - 0.3});
    if (e.truckPhase === 1) return far(e.distance);
    if (e.state === 'charge') {
      const span = Math.max(1e-6, e.chargeFrom - 2.5), k = Math.min(1, Math.max(0, (e.chargeFrom - e.distance) / span));
      const a = far(e.chargeFrom), b = near(2.5);
      return {x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k};
    }
    return near(e.distance);
  }
  // Mép sân nơi kẻ phá hoại vào: đầu làn phía đông.
  laneStart(e) { return {x: this.generatorPos.x + SABOTEUR_LANE, y: this.laneY(e)}; }
}
