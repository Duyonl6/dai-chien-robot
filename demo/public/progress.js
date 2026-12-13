// Lưu tiến độ, cài đặt, sao từng chốt và thành tích vào localStorage của trình duyệt.
// Không phụ thuộc DOM để chạy được trong test (truyền storage giả).

import {CARD_BY_ID, countOf} from './perks.js';
import {sanitizeStreet, ITEMS} from './street.js';
import {GLOVES, GLOVE_BY_ID, DEFAULT_GLOVE} from './gloves.js';
export {GLOVES};

export const SAVE_KEY = 'dcr_save_v1';
export const SAVE_VERSION = 1;

export const DIFFICULTIES = Object.freeze({
  de:     {label: 'Dễ',      enemyHp: 30, hitDamage: 7,  blockDamage: 3, windup: 1.5},
  thuong: {label: 'Thường',  enemyHp: 40, hitDamage: 10, blockDamage: 5, windup: 1.2},
  kho:    {label: 'Khó',     enemyHp: 50, hitDamage: 14, blockDamage: 7, windup: 0.95}
});

export const DEFAULT_SETTINGS = Object.freeze({
  music: 0.5,          // tiếng mưa + nền ở màn hình chờ, 0…1
  sfx: 0.8,            // tiếng đấm, đỡ… 0…1
  punchSensitivity: 0.3, // độ nắm cần thêm để tính một cú (0,2 nhạy … 0,4 chắc tay)
  showCamera: true,    // hiện hình camera + xương bàn tay ở bảng bên phải
  difficulty: 'thuong',
  leftHanded: false    // đổi vai hai tay: tay phải đi/thủ, tay trái đánh
});

// Mỗi chốt: ★ phá được; ★★ mất không quá 20 máu; ★★★ thêm đỡ hoàn hảo ít nhất bằng số địch.
export const STAR_RULES = Object.freeze([
  'Phá được chốt',
  'Mất không quá 20 máu',
  'Mất ≤ 20 máu và đỡ hoàn hảo ≥ số địch'
]);

export function starsFor({hpLost, perfects, enemies}) {
  if (hpLost <= 20 && perfects >= enemies) return 3;
  if (hpLost <= 20) return 2;
  return 1;
}

export const ACHIEVEMENTS = Object.freeze([
  {id: 'chot-dau',        icon: '⚑', title: 'Chốt đầu tiên',      text: 'Phá chốt đầu tiên của MU2026.'},
  {id: 'khong-tray',      icon: '◆', title: 'Không trầy xước',    text: 'Phá một chốt mà không mất máu.'},
  {id: 'nap-luc',         icon: '✦', title: 'Cú đấm định mệnh',   text: 'Hạ một địch bằng đấm nạp lực.'},
  {id: 'do-10',           icon: '◇', title: 'Bức tường thép',     text: 'Đỡ hoàn hảo 10 lần (cộng dồn).'},
  {id: 'combo-20',        icon: '⇄', title: 'Đổi tay như gió',    text: 'Ra 20 combo đổi tay (cộng dồn).'},
  {id: 'ky-su',           icon: '⚙', title: 'Đón đội kỹ sư',      text: 'Hạ cầu hàng cho đội kỹ sư ở cổng thành.'},
  {id: 'so-tan',          icon: '☂', title: 'Đường hầm sơ tán',   text: 'Mở đường hầm đưa đoàn dân ra ngoài.'},
  {id: 'tuong-gac-cong',  icon: '♜', title: 'Hạ Tướng Gác Cổng',  text: 'Đánh bại TƯỚNG GÁC CỔNG ở cổng thành.'},
  {id: 'pha-vong-vay',    icon: '★', title: 'Phá vòng vây',       text: 'Hoàn thành Màn 1.'},
  {id: 'ba-sao',          icon: '✪', title: 'Hoàn hảo',           text: 'Đạt 3 sao ở cả 4 trận Màn 1.'},
  {id: 'khong-bo-ai',     icon: '♥', title: 'Không bỏ ai lại',    text: 'Cứu đủ 4 người bị kẹt trong một lần chơi Màn 1.'},
  {id: 'hoc-viec',        icon: '✋', title: 'Người vận hành mới', text: 'Hoàn thành bài luyện cử chỉ tay.'}
]);

// Găng (mục 4.7, gloves.js): mở khóa giữ vĩnh viễn, đeo một đôi, đổi ở kho đồ hoặc trạm tiếp tế.
export const TAKEDOWNS_FOR_JET = 5;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function emptySave() {
  return {
    version: SAVE_VERSION,
    settings: {...DEFAULT_SETTINGS},
    stage1: null,        // tiến độ giữa chừng: {index, cleared, hp, killsBefore, cores, perks, cardSeed, draws, rerolls, hand}
    completed: {},       // {stage1: {choice, at}}
    stars: {},           // {'chot-1': 3, …} điểm cao nhất
    achievements: {},    // {id: thời điểm mở}
    totals: {perfects: 0, combos: 0, kills: 0, plays: 0, takedowns: 0, rescues: 0},
    gloves: {},          // {id: thời điểm mở}; Găng Tiêu Chuẩn luôn có
    glove: DEFAULT_GLOVE // găng đang đeo
  };
}

// Đọc dữ liệu cũ một cách an toàn: thiếu hay hỏng trường nào thì dùng mặc định trường đó.
export function normalize(raw) {
  const save = emptySave();
  if (!raw || typeof raw !== 'object') return save;
  const s = raw.settings || {};
  save.settings = {
    music: clamp(Number(s.music ?? DEFAULT_SETTINGS.music) || 0, 0, 1),
    sfx: clamp(Number(s.sfx ?? DEFAULT_SETTINGS.sfx) || 0, 0, 1),
    punchSensitivity: clamp(Number(s.punchSensitivity) || DEFAULT_SETTINGS.punchSensitivity, 0.15, 0.45),
    showCamera: s.showCamera !== false,
    difficulty: DIFFICULTIES[s.difficulty] ? s.difficulty : DEFAULT_SETTINGS.difficulty,
    leftHanded: s.leftHanded === true
  };
  const st = raw.stage1;
  if (st && Number.isInteger(st.index) && Array.isArray(st.cleared) && st.index >= 0) {
    save.stage1 = {
      index: st.index,
      cleared: st.cleared.filter(id => typeof id === 'string'),
      hp: clamp(Math.round(Number(st.hp) || 100), 1, 120),
      killsBefore: Math.max(0, Math.round(Number(st.killsBefore) || 0)),
      cores: Math.max(0, Math.round(Number(st.cores) || 0)),
      perks: [],
      cardSeed: Number.isInteger(st.cardSeed) ? st.cardSeed >>> 0 : Math.floor(Math.random() * 2 ** 32),
      draws: Math.max(0, Math.round(Number(st.draws) || 0)),
      rerolls: Math.max(0, Math.round(Number(st.rerolls) || 0)),
      hand: null,
      street: sanitizeStreet(st.street),
      quick: ITEMS[st.quick] ? st.quick : null,
      pureNext: st.pureNext === true
    };
    // Chỉ giữ thẻ có thật và không vượt số lần chồng.
    for (const id of Array.isArray(st.perks) ? st.perks : []) {
      if (CARD_BY_ID[id] && countOf(save.stage1.perks, id) < CARD_BY_ID[id].stack) save.stage1.perks.push(id);
    }
    if (Array.isArray(st.hand)) {
      const hand = [...new Set(st.hand.filter(id => CARD_BY_ID[id]))].slice(0, 4);
      if (hand.length) save.stage1.hand = hand;
    }
  }
  if (raw.completed && typeof raw.completed === 'object') save.completed = {...raw.completed};
  for (const [id, n] of Object.entries(raw.stars || {})) {
    if (Number.isInteger(n) && n >= 1 && n <= 3) save.stars[id] = n;
  }
  for (const a of ACHIEVEMENTS) if (raw.achievements?.[a.id]) save.achievements[a.id] = raw.achievements[a.id];
  for (const k of Object.keys(save.totals)) save.totals[k] = Math.max(0, Math.round(Number(raw.totals?.[k]) || 0));
  for (const g of GLOVES) if (raw.gloves?.[g.id]) save.gloves[g.id] = raw.gloves[g.id];
  if (GLOVE_BY_ID[raw.glove] && (raw.glove === DEFAULT_GLOVE || save.gloves[raw.glove])) save.glove = raw.glove;
  return save;
}

export class Progress {
  constructor(storage = globalThis.localStorage, now = () => Date.now()) {
    this.storage = storage;
    this.now = now;
    this.data = this.load();
    this.onUnlock = null;
  }

  load() {
    try { return normalize(JSON.parse(this.storage?.getItem(SAVE_KEY) ?? 'null')); }
    catch { return emptySave(); }
  }

  save() {
    try { this.storage?.setItem(SAVE_KEY, JSON.stringify(this.data)); return true; }
    catch { return false; }
  }

  get settings() { return this.data.settings; }
  setSetting(key, value) {
    this.data = normalize({...this.data, settings: {...this.data.settings, [key]: value}});
    this.save();
    return this.data.settings[key];
  }

  // ---- Tiến độ màn 1 ----
  get hasContinue() { return !!this.data.stage1; }

  // Ghi sau mỗi chốt phá xong (chưa xong cả màn).
  saveStage1(run) {
    if (run.finished) { this.data.stage1 = null; }
    else {
      this.data.stage1 = {index: run.index, cleared: [...run.cleared], hp: run.hp, killsBefore: run.killsBefore,
        cores: run.cores, perks: [...run.perks], cardSeed: run.cardSeed, draws: run.draws, rerolls: run.rerolls,
        hand: run.hand ? [...run.hand] : null, street: JSON.parse(JSON.stringify(run.street)),
        quick: run.quick, pureNext: run.pureNext};
    }
    this.save();
  }

  clearStage1() { this.data.stage1 = null; this.save(); }

  // Đưa tiến độ đã lưu vào Stage1Run. Trả danh sách chốt đã phá để bản đồ mở barie.
  restoreStage1(run) {
    const st = this.data.stage1;
    if (!st) return [];
    const known = run.encounters.map(e => e.id);
    const cleared = known.slice(0, Math.min(st.index, known.length - 1));
    run.reset();
    run.index = cleared.length;
    run.cleared = [...cleared];
    run.hp = st.hp;
    run.entryHp = st.hp;
    run.street = sanitizeStreet(st.street);
    run.killsBefore = run.encounters.slice(0, cleared.length).reduce((n, e) => n + run.enemiesOf(e), 0);
    run.cores = st.cores ?? 0;
    run.perks = [...(st.perks ?? [])];
    if (st.cardSeed !== undefined) run.cardSeed = st.cardSeed;
    run.draws = st.draws ?? 0;
    run.rerolls = st.rerolls ?? 0;
    run.hand = st.hand ? [...st.hand] : null;
    run.quick = st.quick ?? null;
    run.pureNext = !!st.pureNext;
    run.hp = Math.min(run.hp, run.maxHp);
    run.entryHp = run.hp;
    return cleared;
  }

  // ---- Sao và thành tích ----
  recordStars(id, stars) {
    const best = Math.max(this.data.stars[id] || 0, stars);
    const improved = best > (this.data.stars[id] || 0);
    this.data.stars[id] = best;
    this.save();
    return {best, improved};
  }

  starsOf(id) { return this.data.stars[id] || 0; }

  unlock(id) {
    if (this.data.achievements[id] || !ACHIEVEMENTS.some(a => a.id === id)) return false;
    this.data.achievements[id] = this.now();
    this.save();
    this.onUnlock?.(ACHIEVEMENTS.find(a => a.id === id));
    return true;
  }

  has(id) { return !!this.data.achievements[id]; }

  hasGlove(id) { return id === DEFAULT_GLOVE || !!this.data.gloves[id]; }
  get glove() { return this.data.glove ?? DEFAULT_GLOVE; }
  equipGlove(id) {
    if (!GLOVE_BY_ID[id] || !this.hasGlove(id)) return false;
    this.data.glove = id;
    this.save();
    return true;
  }
  // Mở khóa găng; trả găng nếu vừa mở lần đầu.
  unlockGlove(id) {
    const g = GLOVES.find(x => x.id === id);
    if (!g || this.hasGlove(id)) return null;
    this.data.gloves[id] = this.now();
    this.save();
    this.onGlove?.(g);
    return g;
  }

  // Cộng dồn số liệu từ sự kiện trận đấu và mở thành tích tương ứng.
  count(key, n = 1) {
    this.data.totals[key] = (this.data.totals[key] || 0) + n;
    if (key === 'perfects' && this.data.totals.perfects >= 10) this.unlock('do-10');
    if (key === 'combos' && this.data.totals.combos >= 20) this.unlock('combo-20');
    if (key === 'takedowns' && this.data.totals.takedowns >= TAKEDOWNS_FOR_JET) this.unlockGlove('phan-luc');
    this.save();
  }

  // Một chốt vừa phá: chấm sao, mở thành tích. Trả số sao lần này.
  encounterCleared({id, hpLost, perfects, enemies}, allIds) {
    const stars = starsFor({hpLost, perfects, enemies});
    this.recordStars(id, stars);
    this.unlock('chot-dau');
    if (hpLost <= 0) this.unlock('khong-tray');
    if (allIds && allIds.every(e => this.starsOf(e) === 3)) this.unlock('ba-sao');
    return stars;
  }

  stageCompleted(choice) {
    this.data.completed.stage1 = {choice: choice || null, at: this.now()};
    this.data.stage1 = null;
    this.save();
    this.unlock('pha-vong-vay');
  }

  reset() { const settings = this.data.settings; this.data = emptySave(); this.data.settings = settings; this.save(); }
}
