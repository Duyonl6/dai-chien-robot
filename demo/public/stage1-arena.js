import {squadOffset} from './squad-layout.js';
// Chiến đấu di chuyển tự do 2D trên bản đồ Màn 1 (không sửa game-core.js bị khoá).
// Ronaldo chạy tự do bằng WASD / ngón trỏ trái trong lúc đánh; từng địch có tọa độ thực (x, y)
// trên bản đồ, tự đuổi bám hoặc giữ tầm bắn, và đồng bộ hai chiều với e.distance của Combat.

const MELEE_WORLD = 2.2;    // đứng trong 2,2 ô trên bản đồ = trong tầm đấm nhạy (e.distance = 2.45)
const DIST_SLOPE = 1.1;

export function worldToCombatDist(realD) {
  if (realD <= MELEE_WORLD) return 2.45;
  return Math.min(9.5, 2.45 + (realD - MELEE_WORLD) * DIST_SLOPE);
}

export function combatToWorldDist(d) {
  if (d <= 2.45) return MELEE_WORLD;
  return MELEE_WORLD + (d - 2.45) / DIST_SLOPE;
}

const isoScreenX = (x, y) => x - y;

function chaseSpeedOf(e) {
  if (e.def.boss) return 3.25;
  if (e.type === 'nang') return 2.45;
  if (e.type === 'lien-hoan') return 3.45;
  if (e.type === 'khien') return 2.7;
  return 3.05;
}

function slideMove(pos, dx, dy, blocked) {
  const nx = pos.x + dx, ny = pos.y + dy;
  if (!blocked || !blocked(nx, pos.y)) pos.x = nx;
  if (!blocked || !blocked(pos.x, ny)) pos.y = ny;
}

// Lính súng ở các chế độ này đánh cận chiến theo luật Combat: arena phải cho nó đuổi bám như lính cận chiến
// (trước 17/12/2026 arena vẫn giữ nó ở tầm bắn → chạy tại chỗ mãi, trận không hết).
const closesIn = e => !e.ranged || e.mode === 'advance' || e.mode === 'close';
const STUCK_RELOCATE = 2.5;   // đuổi mà không lại gần được quá 2,5 giây thì đổi chỗ đứng
const RETREAT_WORLD = 7.4;    // chạy lùi tới đây (≈ e.distance 8) là đủ xa
const BLIND_RELOCATE = 4;     // lính súng bị che tầm nhìn quá 4 giây thì đổi sang chỗ thấy được Ronaldo
const GUNNER_STANDOFF = 8;    // = STANDOFF trong game-core.js (khoá): tầm bắn Combat đặt cho lính súng

// Một bước đuổi: thử hướng thẳng, bị chắn thì rẽ dần sang một phía (giữ phía đã chọn để khỏi lắc qua lại).
function chaseStep(pos, angle, step, blocked) {
  if (!blocked) { slideMove(pos, Math.cos(angle) * step, Math.sin(angle) * step, null); return; }
  const side = pos.detour || 1;
  const look = Math.max(step, 0.45);
  for (const off of [0, 0.7, -0.7, 1.4, -1.4, 2.0, -2.0]) {
    const a = angle + off * side;
    if (blocked(pos.x + Math.cos(a) * look, pos.y + Math.sin(a) * look)) continue;
    pos.detour = off ? Math.sign(off) * side : 0;   // đường thẳng thoáng thì thôi rẽ
    slideMove(pos, Math.cos(a) * step, Math.sin(a) * step, blocked);
    return;
  }
  slideMove(pos, Math.cos(angle) * step, Math.sin(angle) * step, blocked);
}

// Ô bị che: ngay phía trước (phía gần máy quay, +x/+y) có vật cản. Tường, cổng cao hơn ô va chạm nhiều nên
// lính đứng đó bị hình tường che kín, chỉ thò nòng súng (lỗi 17/12/2026 ở góc cổng thành và tường nam).
export function hiddenBehindWall(x, y, blocked) {
  return blocked(x + 1.2, y) || blocked(x, y + 1.2) || blocked(x + 0.9, y + 0.9);
}

// Chỗ trống gần (x, y) nhất, xét các vòng 0,4–3,6 ô; ưu tiên chỗ không quá sát Ronaldo (≥ 1,6 ô) và không bị
// tường che. Không có chỗ nào không bị che thì lấy chỗ trống gần nhất.
function nearestFree(x, y, blocked, player) {
  return nearestFreeWith(x, y, blocked, player, true) ?? nearestFreeWith(x, y, blocked, player, false);
}

function nearestFreeWith(x, y, blocked, player, visible) {
  for (let r = 0.4; r <= 3.6 + 1e-9; r += 0.4) {
    let best = null, bestD = Infinity;
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
      if (blocked(tx, ty)) continue;
      if (visible && hiddenBehindWall(tx, ty, blocked)) continue;
      if (player && Math.hypot(tx - player.x, ty - player.y) < 1.6) continue;
      const d = player ? Math.hypot(tx - player.x, ty - player.y) : 0;
      // cùng vòng thì chọn chỗ xa Ronaldo hơn một chút cho có nhịp nhìn đòn
      if (best === null || -d < bestD) { best = {x: tx, y: ty}; bestD = -d; }
    }
    if (best) return best;
  }
  return null;
}

// Chỗ trống gần Ronaldo (thấy được Ronaldo nếu có hàm tầm nhìn) để địch kẹt lâu đổi sang.
function freeSpotNear(player, from, blocked, los, radii = [1.9, 2.5, 3.1]) {
  const base = Math.atan2(from.y - player.y, from.x - player.x);
  for (const r of radii) {
    for (let k = 0; k < 16; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const x = player.x + Math.cos(a) * r, y = player.y + Math.sin(a) * r;
      if (blocked?.(x, y)) continue;
      if (los && los(x, y, player.x, player.y)) continue;
      return {x, y};
    }
  }
  return null;
}

export class Stage1Arena {
  constructor() {
    this.active = false;
    this.positions = new Map();      // uid -> {x, y, facingLeft, moving}
    this.lastSynced = new Map();     // uid -> e.distance sau lần đồng bộ gần nhất
    this.playerFacingLeft = false;
    this.playerMoving = false;
  }

  // blocked: hàm va chạm của bản đồ. Thiếu nó thì lính có thể bị đặt vào trong tường/cổng (lỗi 17/12/2026:
  // lính súng ở cổng thành đặt tại (104.2, 38), giữa khối cổng).
  begin(player, combat, origin = null, blocked = null) {
    this.active = true;
    this.positions.clear();
    this.lastSynced.clear();
    this.playerFacingLeft = false;
    this.playerMoving = false;
    // Ronaldo vào trận ngay trong vùng cấm (vd dải sát sau tường thành, wall-shadow.js) → ra chỗ trống gần nhất.
    if (player && blocked?.(player.x, player.y)) {
      const out = nearestFreeWith(player.x, player.y, blocked, null, false);
      if (out) { player.x = out.x; player.y = out.y; }
    }
    if (combat?.enemies?.length && player) {
      for (let i = 0; i < combat.enemies.length; i++) {
        this.placeEnemy(combat.enemies[i], player, blocked, origin, i);
      }
    }
  }

  end() {
    this.active = false;
    this.positions.clear();
    this.lastSynced.clear();
    this.playerMoving = false;
  }

  // Bước lao nhẹ về phía địch gần nhất khi người chơi bấm đấm hơi non tầm (2.2..3.4 ô) để cú đấm dính tay hơn.
  lungeTowardFocus(player, combat, blocked = null) {
    if (!this.active || !player || !combat?.enemies?.length) return;
    let nearest = null, bestD = Infinity;
    for (const e of combat.enemies) {
      if (e.state === 'dead' || e.mode === 'bridge') continue;
      const p = this.positions.get(e.uid);
      if (!p) continue;
      const d = Math.hypot(p.x - player.x, p.y - player.y);
      if (d < bestD) { bestD = d; nearest = {e, p}; }
    }
    if (!nearest) return;
    this.playerFacingLeft = isoScreenX(nearest.p.x, nearest.p.y) < isoScreenX(player.x, player.y);
    if (bestD > MELEE_WORLD && bestD <= 3.5) {
      const step = Math.min(0.65, bestD - 1.55);
      const dx = (nearest.p.x - player.x) / bestD * step;
      const dy = (nearest.p.y - player.y) / bestD * step;
      if (!blocked || !blocked(player.x + dx, player.y)) player.x += dx;
      if (!blocked || !blocked(player.x, player.y + dy)) player.y += dy;
      const afterD = Math.hypot(nearest.p.x - player.x, nearest.p.y - player.y);
      nearest.e.distance = afterD <= MELEE_WORLD + 0.25 ? 2.45 : worldToCombatDist(afterD);
      this.lastSynced.set(nearest.e.uid, nearest.e.distance);
    }
  }

  posOf(e) {
    return this.positions.get(e.uid) ?? null;
  }

  // Đặt tọa độ thực trên bản đồ cho một địch mới xuất hiện (tránh tường/vật cản).
  placeEnemy(e, player, blocked = null, origin = null, index = 0) {
    const baseDist = e.def.boss ? 3.2 : e.ranged ? 4.8 : 2.9;
    // Cụm địch dọc đường (có group): đứng đúng chỗ đang vẽ trên phố (squad-layout.js), không giật khi vào trận.
    const off = origin?.group?.length ? squadOffset(index, origin.group.length) : {x: index === 0 ? 0 : 1.2, y: index === 0 ? 0 : -1.0};
    let cx = origin ? origin.x + off.x : player.x + baseDist;
    let cy = origin ? origin.y + off.y : player.y + (index === 0 ? -0.5 : 1.0);

    // Nếu điểm gốc quá sát Ronaldo (< 2 ô), đẩy nhẹ ra hướng đối diện để có nhịp nhìn đòn.
    const d0 = Math.hypot(cx - player.x, cy - player.y);
    if (d0 < 2.0) {
      const a = d0 > 1e-4 ? Math.atan2(cy - player.y, cx - player.x) : -0.35 + index * 0.7;
      cx = player.x + Math.cos(a) * Math.max(2.3, baseDist * 0.8);
      cy = player.y + Math.sin(a) * Math.max(2.3, baseDist * 0.8);
    }

    // Chỗ định đặt bị chắn: tìm chỗ trống gần nó nhất trước (giữ đúng phía, vd phía cổng),
    // không được thì mới tìm quanh Ronaldo như cũ.
    const near = blocked && (blocked(cx, cy) || hiddenBehindWall(cx, cy, blocked)) ? nearestFree(cx, cy, blocked, player) : null;
    if (near) { cx = near.x; cy = near.y; }
    if (blocked?.(cx, cy)) {
      const angles = [0, -0.45, 0.45, -1.0, 1.0, Math.PI, -1.6, 1.6, 2.3, -2.3];
      let found = null;
      for (const r of [baseDist, 3.0, 2.2, 4.2]) {
        for (const a of angles) {
          const tx = player.x + Math.cos(a) * r;
          const ty = player.y + Math.sin(a) * r;
          if (!blocked(tx, ty)) { found = {x: tx, y: ty}; break; }
        }
        if (found) break;
      }
      if (found) { cx = found.x; cy = found.y; }
    }

    const pos = {
      x: cx,
      y: cy,
      facingLeft: isoScreenX(player.x, player.y) <= isoScreenX(cx, cy),
      moving: false
    };
    this.positions.set(e.uid, pos);
    const d = e.mode === 'bridge' ? 9 : worldToCombatDist(Math.hypot(cx - player.x, cy - player.y));
    e.distance = d;
    this.lastSynced.set(e.uid, d);
    return pos;
  }

  // Một bước khung hình trong trận: di chuyển Ronaldo tự do, AI 2D thông minh cho từng địch (bao vây, tầm nhìn, tự đánh độc lập).
  step(dt, {player, combat, mx = 0, my = 0, movePlayer = null, blocked = null, los = null} = {}) {
    if (!this.active || !player || !combat) return;

    const playing = combat.phase === 'playing';
    const stunned = combat.stunned?.() ?? false;
    this.playerMoving = false;

    // 1. Ronaldo di chuyển tự do trên map (kể cả lướt ngang bằng ←/→).
    if (playing && !stunned && movePlayer) {
      if (combat.time < combat.dashUntil) {
        const dir = combat.dashDirection === 'left' ? -1 : 1;
        movePlayer(dt, dir, 0, 2.35);
        this.playerMoving = true;
      } else if (mx || my) {
        const speed = (combat.guard || combat.crouch) ? 0.55 : 1.0;
        movePlayer(dt, mx, my, speed);
        this.playerMoving = true;
      } else {
        movePlayer(0, 0, 0, 0);
      }
    }

    // Dọn tọa độ của địch đã biến mất khỏi mảng combat.enemies.
    const aliveIds = new Set(combat.enemies.map(e => e.uid));
    for (const uid of this.positions.keys()) {
      if (!aliveIds.has(uid)) { this.positions.delete(uid); this.lastSynced.delete(uid); }
    }

    // 2. Đảm bảo mọi địch đang có đều có tọa độ thực 2D.
    for (let i = 0; i < combat.enemies.length; i++) {
      const e = combat.enemies[i];
      if (!this.positions.has(e.uid)) this.placeEnemy(e, player, blocked, null, i);
    }

    // Giữ nguyên nhịp nhường đòn của Combat theo kịch bản v2.0.
    const living = combat.enemies.filter(e => e.state !== 'dead');
    const meleeList = living.filter(e => !e.ranged && e.mode !== 'bridge');

    // 3. Cập nhật vị trí từng địch và đồng bộ hai chiều với Combat.
    for (const e of combat.enemies) {
      const pos = this.positions.get(e.uid);
      if (!pos) continue;
      pos.moving = false;

      // Boss giai đoạn 2 nhảy lên cầu hàng: đứng phía cầu hàng bắn tên lửa, giữ e.distance = 9.
      if (e.mode === 'bridge') {
        const tx = Math.max(player.x + 2.6, 100.4), ty = Math.min(player.y - 3.6, 31.2);
        pos.x += (tx - pos.x) * Math.min(1, dt * 6);
        pos.y += (ty - pos.y) * Math.min(1, dt * 6);
        pos.facingLeft = isoScreenX(player.x, player.y) <= isoScreenX(pos.x, pos.y);
        e.distance = 9;
        this.lastSynced.set(e.uid, 9);
        continue;
      }

      // Lỡ nằm trong tường/vật cản (đặt từ chỗ khác không kiểm va chạm) → đưa ra chỗ trống gần nhất.
      if (blocked?.(pos.x, pos.y)) {
        // lưới an toàn: ra chỗ trống gần nhất, không nhảy xa (vị trí đặt ban đầu đã tránh chỗ bị tường che)
        const out = nearestFreeWith(pos.x, pos.y, blocked, player, false) ?? nearestFreeWith(pos.x, pos.y, blocked, null, false);
        if (out) { pos.x = out.x; pos.y = out.y; }
      }

      // Phát hiện lực đẩy/hút đột ngột từ Combat (Sóng xung kích, Găng Gác Cổng).
      const prev = this.lastSynced.get(e.uid);
      // Lính súng mới vào trận đứng gần hơn tầm bắn: Combat đặt thẳng e.distance = STANDOFF (8) ở bước tiến tới
      // tầm bắn. Đó không phải lực đẩy, nên không dời lính ~3 ô trong một khung (lỗi giật khi vào trận, 24/12/2026).
      // Sóng xung kích đổi lính súng sang chế độ 'retreat', Găng Gác Cổng sang 'close', nên vẫn được dời như cũ.
      const approachClamp = e.ranged && e.mode === 'far' && prev !== undefined && e.distance > prev && Math.abs(e.distance - GUNNER_STANDOFF) < 1e-6;
      if (prev !== undefined && !approachClamp && Math.abs(e.distance - prev) > 0.75) {
        const curD = Math.hypot(pos.x - player.x, pos.y - player.y);
        const wantD = combatToWorldDist(e.distance);
        const angle = curD > 1e-4 ? Math.atan2(pos.y - player.y, pos.x - player.x) : -0.3;
        const delta = wantD - curD;
        const steps = 4;
        for (let k = 0; k < steps; k++) {
          slideMove(pos, Math.cos(angle) * delta / steps, Math.sin(angle) * delta / steps, blocked);
        }
      }

      const dead = e.state === 'dead';
      const staggered = combat.time < e.staggerUntil;
      const locked = dead || staggered || e.state === 'kneel' || !playing;

      const dx = player.x - pos.x, dy = player.y - pos.y;
      const realD = Math.hypot(dx, dy) || 0.001;

      if (!locked) {
        if (closesIn(e)) {
          // Cận chiến thông minh: khi có nhiều tên thì tạt cánh bao vây từ các hướng khác nhau thay vì đứng xếp hàng.
          const ideal = e.def.boss ? 1.9 : 1.5;
          const mIdx = meleeList.indexOf(e);
          const flank = mIdx >= 0 && meleeList.length > 1 && realD > ideal + 0.5
            ? ((mIdx % 2 === 0 ? 1 : -1) * (0.42 + Math.floor(mIdx / 2) * 0.25))
            : 0;
          // Nếu Ronaldo đã chạy thoát xa khỏi tầm cận chiến khi địch đang vung đòn -> hủy vung để địch đuổi theo thật!
          if (!e.def.boss && !e.ranged && e.state === 'windup' && realD > 3.2) {
            e.state = 'approach'; e.seq = null; e.clock = 0;
          }
          const chaseAng = Math.atan2(dy, dx) + flank;
          const speed = chaseSpeedOf(e) * (e.state === 'windup' ? 0.42 : 1);
          if (realD > ideal + 0.08) {
            const step = Math.min(realD - ideal, speed * dt);
            chaseStep(pos, chaseAng, step, blocked);
            pos.moving = step > 1e-4;
            // Kẹt: đuổi mà gần như không lại gần (tường, góc nhà) → sau 2,5 giây đổi sang chỗ trống cạnh Ronaldo.
            const afterD = Math.hypot(player.x - pos.x, player.y - pos.y);
            if (realD > MELEE_WORLD && realD - afterD < step * 0.25) pos.stuck = (pos.stuck ?? 0) + dt;
            else pos.stuck = Math.max(0, (pos.stuck ?? 0) - dt * 2);
            if (pos.stuck > STUCK_RELOCATE) {
              const spot = freeSpotNear(player, pos, blocked, los);
              if (spot) { pos.x = spot.x; pos.y = spot.y; }
              pos.stuck = 0; pos.detour = 0;
            }
          } else pos.stuck = 0;
        } else if (e.mode === 'retreat') {
          // Lính súng chạy lùi về tầm bắn (đường nhìn không quan trọng lúc này).
          if (realD < RETREAT_WORLD) {
            const step = 2.45 * dt;
            slideMove(pos, -dx / realD * step, -dy / realD * step, blocked);
            pos.moving = true;
          }
        } else {
          // Lính súng thông minh: kiểm tra đường nhìn; bị tường che thì tự chạy ngang tìm góc bắn thoáng.
          const sightBlocked = !!(los && los(pos.x, pos.y, player.x, player.y));
          if (!sightBlocked) pos.blind = 0;
          if (sightBlocked) {
            // Chạy chéo ngang; đâm vào tường thì đổi phía. Bị che quá lâu (trước 17/12 chạy vào tường mãi,
            // không bao giờ bắn) thì đổi sang chỗ trống thấy được Ronaldo.
            const side = pos.strafe || ((e.uid % 2 === 0) ? 1 : -1);
            const perp = Math.atan2(dy, dx) + side * Math.PI / 2.4;
            const bx = pos.x, by = pos.y;
            slideMove(pos, Math.cos(perp) * 2.5 * dt, Math.sin(perp) * 2.5 * dt, blocked);
            pos.strafe = Math.hypot(pos.x - bx, pos.y - by) < 2.5 * dt * 0.25 ? -side : side;
            pos.moving = true;
            pos.blind = (pos.blind ?? 0) + dt;
            if (pos.blind > BLIND_RELOCATE) {
              const spot = freeSpotNear(player, pos, blocked, los, [4.6, 5.4, 3.8]);
              if (spot) { pos.x = spot.x; pos.y = spot.y; }
              pos.blind = 0;
            }
          } else if (e.state !== 'windup' && e.state !== 'firing') {
            if (realD < 3.4) {
              const step = 2.45 * dt;
              slideMove(pos, -dx / realD * step, -dy / realD * step, blocked);
              pos.moving = true;
            } else if (realD > 6.4) {
              const step = 2.4 * dt;
              slideMove(pos, dx / realD * step, dy / realD * step, blocked);
              pos.moving = true;
            }
          }
        }
      }

      // Tách nhẹ nếu 2 địch đứng chồng quá sát nhau.
      if (!dead && playing) {
        for (const other of combat.enemies) {
          if (other === e || other.state === 'dead' || other.mode === 'bridge') continue;
          const op = this.positions.get(other.uid);
          if (!op) continue;
          const sx = pos.x - op.x, sy = pos.y - op.y, sd = Math.hypot(sx, sy);
          if (sd > 1e-4 && sd < 1.25) {
            const push = (1.25 - sd) * 2.8 * dt;
            slideMove(pos, sx / sd * push, sy / sd * push, blocked);
          }
        }
      }

      pos.facingLeft = isoScreenX(player.x, player.y) <= isoScreenX(pos.x, pos.y);
      const newD = Math.hypot(pos.x - player.x, pos.y - player.y);
      // Cận chiến đã vào sát tầm (<= 1.95 ô): mở khóa tấn công ngay không chờ lính súng hay đồng đội nhường nhịp.
      let synced = (closesIn(e) && newD <= 1.95) ? 2.42 : worldToCombatDist(newD);
      // Chạy lùi: Combat tự tăng khoảng cách theo thời gian; không kéo ngược lại kể cả khi lưng chạm tường,
      // để lính súng chắc chắn về lại chế độ bắn.
      if (e.mode === 'retreat') synced = Math.max(e.distance, synced);
      e.distance = synced;
      this.lastSynced.set(e.uid, e.distance);
    }

    // 4. Hướng quay mặt của Ronaldo: hướng theo địch mục tiêu gần nhất, hoặc theo hướng đang chạy nếu đang chạy ngang.
    const focus = combat.focus;
    const fp = focus ? this.positions.get(focus.uid) : null;
    if (fp && (!this.playerMoving || Math.abs(mx) < 0.2)) {
      this.playerFacingLeft = isoScreenX(fp.x, fp.y) < isoScreenX(player.x, player.y);
    } else if (mx) {
      this.playerFacingLeft = mx < 0;
    }
  }
}
