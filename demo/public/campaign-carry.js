// Phần mang sang giữa ba màn (kịch bản mục 5.9, 6.10): lõi, thẻ, túi đồ, ô nhanh, ba quyết định, sao, số liệu.
// Lưu trong progress.data.completed.campaign: normalize của progress.js (khoá) chép nguyên khối completed,
// nên không cần thêm khoá lưu mới. Đọc từ bản lưu thì sửa/bỏ mọi giá trị lạ ở đây.
import {cardInfo, itemInfo} from './stage2-perks.js';
import {BAG_SLOTS, STACK} from './street.js';
import {countOf} from './perks.js';

export const CAMPAIGN_VERSION = 1;
export const GATES = Object.freeze(['engineers', 'civilians']);
export const CIRCUIT_IDS = Object.freeze(['panel', 'evacuation']);
export const LINKS = Object.freeze(['independent', 'network']);

const int = (v, lo, hi, d) => Number.isFinite(Number(v)) && v !== null ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : d;
const oneOf = (v, list) => list.includes(v) ? v : null;
const ids = v => [...new Set((Array.isArray(v) ? v : []).filter(x => typeof x === 'string' && x.length < 40))];

export function cleanPerks(list) {
  const out = [];
  for (const id of Array.isArray(list) ? list : []) {
    const c = cardInfo(id);
    if (c && countOf(out, id) < c.stack) out.push(id);
  }
  return out;
}
export function cleanBag(list) {
  const out = [];
  for (const s of Array.isArray(list) ? list : []) {
    if (out.length >= BAG_SLOTS || !itemInfo(s?.id)) continue;
    const n = int(s.n, 0, STACK, 0);
    if (n) out.push({id: s.id, n});
  }
  return out;
}
export function cleanKit(raw = {}) {
  const bag = cleanBag(raw?.bag);
  return {
    perks: cleanPerks(raw?.perks), cores: int(raw?.cores, 0, 9999, 0), bag,
    quick: bag.some(s => s.id === raw?.quick) ? raw.quick : null,
    cardSeed: int(raw?.cardSeed, 0, 2 ** 32 - 1, 1), draws: int(raw?.draws, 0, 999, 0),
    rerolls: int(raw?.rerolls, 0, 999, 0), pureNext: !!raw?.pureNext
  };
}
// Trạng thái sân đi bộ: danh sách mã; lớp Yard bỏ mã không có trong bản đồ của nó.
export function cleanYard(raw) {
  const s = {broken: ids(raw?.broken), cars: {}, rescued: ids(raw?.rescued), rescue: {}, opened: ids(raw?.opened),
    revealed: ids(raw?.revealed), patrols: {}, alarms: ids(raw?.alarms), bag: []};
  for (const [k, v] of Object.entries(raw?.cars ?? {})) { const n = int(v, 0, 3, 0); if (n) s.cars[k] = n; }
  for (const [k, v] of Object.entries(raw?.patrols ?? {})) if (['down', 'beaten'].includes(v)) s.patrols[k] = v;
  return s;
}
const cleanStats = raw => ({
  perfects: int(raw?.perfects, 0, 99999, 0), time: int(raw?.time, 0, 999999, 0), kills: int(raw?.kills, 0, 9999, 0),
  rescued1: int(raw?.rescued1, 0, 4, 0), rescued2: int(raw?.rescued2, 0, 2, 0), rescued3: int(raw?.rescued3, 0, 2, 0)
});

// Bản lưu Màn 2: đang ở sân ngoài (phase 'yard') hay đang phòng thủ, và đợt nào.
function cleanS2(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const index = int(raw.index, 0, 3, 0);
  return {
    phase: raw.phase === 'defense' ? 'defense' : 'yard', index, hp: int(raw.hp, 1, 120, 100),
    generator: int(raw.generator, 1, 120, 100), generatorMax: int(raw.generatorMax, 100, 120, 100),
    circuit: oneOf(raw.circuit, CIRCUIT_IDS), repaired: !!raw.repaired, hand: ids(raw.hand).filter(id => cardInfo(id)),
    stars: Object.fromEntries([1, 2, 3, 4].map(n => ['dot-' + n, int(raw.stars?.['dot-' + n], 0, 3, 0)]).filter(e => e[1])),
    yard: cleanYard(raw.yard)
  };
}
function cleanS3(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return {
    phase: ['street', 'fence', 'plaza', 'boss'].includes(raw.phase) ? raw.phase : 'street', hp: int(raw.hp, 1, 120, 100),
    stars: Object.fromEntries(['hang-rao', 'ke-pha-thanh'].map(k => [k, int(raw.stars?.[k], 0, 3, 0)]).filter(e => e[1])),
    hand: ids(raw.hand).filter(id => cardInfo(id)), yard: cleanYard(raw.yard)
  };
}

export function sanitizeCampaign(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== CAMPAIGN_VERSION) return null;
  const gate = oneOf(raw.gate, GATES);
  if (!gate) return null;
  const stage = raw.stage === 3 ? 3 : 2;
  const circuit = oneOf(raw.circuit, CIRCUIT_IDS);
  if (stage === 3 && !circuit) return null;   // không thể tới Màn 3 mà chưa chọn mạch
  return {
    v: CAMPAIGN_VERSION, stage, gate, circuit, link: oneOf(raw.link, LINKS), done: raw.done === true && stage === 3,
    kit: cleanKit(raw.kit), kit2: cleanKit(raw.kit2 ?? raw.kit), kit3: raw.kit3 ? cleanKit(raw.kit3) : null,
    s2: cleanS2(raw.s2), s3: cleanS3(raw.s3), stats: cleanStats(raw.stats), stats2: cleanStats(raw.stats2 ?? raw.stats),
    stats3: raw.stats3 ? cleanStats(raw.stats3) : null
  };
}

// Vừa thắng Màn 1: mang lõi, thẻ, đồ sang. kit2 / kit3 là trạng thái đầu Màn 2 / Màn 3 để chơi lại màn đó.
export function campaignFromStage1(run, choice, stats = {}) {
  const kit = cleanKit({perks: run.perks, cores: run.cores, bag: run.street.bag, quick: run.quick, cardSeed: run.cardSeed,
    draws: run.draws, rerolls: run.rerolls, pureNext: run.pureNext});
  const s = cleanStats({...stats, rescued1: run.street.rescued.length});
  return {v: CAMPAIGN_VERSION, stage: 2, gate: oneOf(choice, GATES) ?? 'engineers', circuit: null, link: null, done: false,
    kit, kit2: structuredClone(kit), kit3: null, s2: null, s3: null, stats: s, stats2: {...s}, stats3: null};
}
// Thắng Màn 2: chuyển sang Màn 3.
export function toStage3(c, {kit, circuit, stats}) {
  const k = cleanKit(kit), s = cleanStats({...c.stats, ...stats});
  return {...c, stage: 3, circuit, link: null, done: false, kit: k, kit3: structuredClone(k), s2: null, s3: null, stats: s, stats3: {...s}};
}
// Chơi lại Màn 2: về lúc vừa xong Màn 1, bỏ lựa chọn mạch và lá chắn.
export function replayStage2(c) {
  return {...c, stage: 2, circuit: null, link: null, done: false, kit: structuredClone(c.kit2), kit3: null, s2: null, s3: null, stats: {...c.stats2}, stats3: null};
}
// Chơi lại Màn 3: giữ hai quyết định trước, xoá lựa chọn lá chắn (6.12).
export function replayStage3(c) {
  if (!c.kit3) return null;
  return {...c, stage: 3, link: null, done: false, kit: structuredClone(c.kit3), s3: null, stats: {...c.stats3}};
}

// Cổng lưu: gắn vào Progress. completed là khối mà normalize chép nguyên.
export class CampaignStore {
  constructor(progress) { this.progress = progress; }
  get completed() { return this.progress.data.completed; }
  get() { return sanitizeCampaign(this.completed.campaign); }
  set(c) { if (c) this.completed.campaign = c; else delete this.completed.campaign; this.progress.save(); return c; }
  clear() { this.set(null); }
  // Thành tích và kết cục của Màn 2–3 (progress.js chỉ nhận thành tích Màn 1).
  get feats() { const f = this.completed.feats; return Array.isArray(f) ? f.filter(x => typeof x === 'string') : []; }
  unlock(id) {
    if (this.feats.includes(id)) return false;
    this.completed.feats = [...this.feats, id];
    this.progress.save();
    return true;
  }
  // Sao cao nhất từng trận của Màn 2 và Màn 3, giữ qua các lần chơi lại (sao Màn 1 ở progress.js).
  stars(stage) { const o = this.completed.campaignStars?.['s' + stage]; return o && typeof o === 'object' ? o : {}; }
  addStars(stage, map) {
    const best = {...this.stars(stage)};
    for (const [k, n] of Object.entries(map)) best[k] = Math.max(int(best[k], 0, 3, 0), int(n, 0, 3, 0));
    this.completed.campaignStars = {...this.completed.campaignStars, ['s' + stage]: best};
    this.progress.save();
  }
  // Số liệu của lần chơi Màn 1 đang dở, để cộng vào màn kết quả.
  get stage1Stats() { return cleanStats(this.completed.stage1Run); }
  addStage1Stats(battle) {
    const s = this.stage1Stats;
    this.completed.stage1Run = {...s, perfects: s.perfects + battle.perfects, time: Math.round(s.time + battle.time), kills: s.kills + battle.kills};
  }
  resetStage1Stats() { this.completed.stage1Run = cleanStats({}); }
  get endings() { const e = this.completed.endings; return ['A', 'B', 'C'].filter(k => Array.isArray(e) && e.includes(k)); }
  addEnding(id) {
    if (!['A', 'B', 'C'].includes(id) || this.endings.includes(id)) return false;
    this.completed.endings = ['A', 'B', 'C'].filter(k => k === id || this.endings.includes(k));
    this.progress.save();
    return true;
  }
}

export const FEATS = Object.freeze([
  {id: 'phao-doi', name: 'Pháo đội im tiếng', text: 'Hạ XE PHÁO ĐIỆN TỪ', stage: 2},
  {id: 'khong-bo-ai-2', name: 'Không bỏ ai lại · Màn 2', text: 'Cứu cả 2 kỹ thuật viên ở bãi biến áp', stage: 2},
  {id: 'ha-ke-pha-thanh', name: 'Hạ KẺ PHÁ THÀNH', text: 'Hạ thân chỉ huy MU2026 ở quảng trường', stage: 3},
  {id: 'khong-bo-ai-3', name: 'Không bỏ ai lại · Màn 3', text: 'Cứu cả 2 người dân trên đại lộ', stage: 3},
  {id: 'ket-A', name: 'Thành phố trở về', text: 'Mở kết cục A', stage: 3},
  {id: 'ket-B', name: 'Thành phố bỏ lại', text: 'Mở kết cục B', stage: 3},
  {id: 'ket-C', name: 'Lệnh chuyển giao', text: 'Mở kết cục C', stage: 3},
  {id: 'du-ba-ket', name: 'Đủ ba kết cục', text: 'Mở cả ba kết cục A, B và C', stage: 3}
]);

// Màn 1 đã xong từ bản cũ (chưa lưu phần mang sang): vẫn vào được Màn 2, tay trắng nhưng giữ lựa chọn cổng thành.
export function campaignFromOldSave(choice) {
  if (!GATES.includes(choice)) return null;
  const kit = cleanKit({cardSeed: Math.floor(Math.random() * 2 ** 32)}), stats = cleanStats({});
  return {v: CAMPAIGN_VERSION, stage: 2, gate: choice, circuit: null, link: null, done: false, kit, kit2: structuredClone(kit), kit3: null,
    s2: null, s3: null, stats, stats2: {...stats}, stats3: null};
}
