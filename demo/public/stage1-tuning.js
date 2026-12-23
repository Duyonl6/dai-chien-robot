// Độ khó Màn 1 (Duy cho chỉnh 22/12/2026). Bảng cũ trong progress.js (bị khoá, Màn 2 còn dùng) quá dễ:
// mức Dễ không đỡ gì vẫn thắng, mức Thường người đỡ đúng 75% số đòn không bao giờ thua.
// Mô phỏng 120 lượt mỗi mức (chưa tính địch lang thang), số lần thua trung bình cả màn với bảng mới + tiếp sức:
//   Dễ:     không đỡ gì ~1 · đỡ đúng 45% ~0
//   Thường: đỡ đúng 45% ~3 · 75% ~0,2 · 95% ~0
//   Khó:    đỡ đúng 75% ~0,8 · 95% ~0
import {DIFFICULTIES} from './progress.js';

export const STAGE1_TUNING = Object.freeze({
  de:     Object.freeze({enemyHp: 34, hitDamage: 11, blockDamage: 5, windup: 1.35, pace: 'địch báo đòn chậm'}),
  thuong: Object.freeze({enemyHp: 46, hitDamage: 14, blockDamage: 6, windup: 1.1,  pace: 'địch báo đòn vừa'}),
  kho:    Object.freeze({enemyHp: 54, hitDamage: 18, blockDamage: 9, windup: 0.95, pace: 'địch báo đòn nhanh, thêm chuỗi ba đòn'})
});

export const stage1Tuning = key => STAGE1_TUNING[DIFFICULTIES[key] ? key : 'thuong'];

export function tuningNote(key) {
  const t = stage1Tuning(key);
  return `Màn 1: binh xung kích ${t.enemyHp} máu · trúng đòn −${t.hitDamage} · đỡ −${t.blockDamage} · ${t.pace}`;
}

// Tiếp sức: thua lần đầu ở một chỗ thì đánh lại như luật cũ (máu lúc vào trận, tối thiểu 50).
// Thua lặp lại đúng chỗ đó thì mỗi lần sau AN tiếp thêm 15 máu, không vượt máu tối đa. Sang chỗ khác thì tính lại từ đầu.
export const HELP_STEP = 15;
export class RetryHelp {
  constructor() { this.reset(); }
  reset() { this.place = null; this.losses = 0; }
  lost(place) {
    if (place !== this.place) { this.place = place; this.losses = 0; }
    this.losses++;
  }
  bonus(place) { return place === this.place ? HELP_STEP * Math.max(0, this.losses - 1) : 0; }
  hp(place, base, maxHp) { return Math.min(maxHp, base + this.bonus(place)); }
}
