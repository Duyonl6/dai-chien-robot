// Phần vẽ riêng của Màn 2 và Màn 3 (kịch bản 5.11, 6.2, 6.13). SpriteScene gọi các hàm ở đây khi scene.setStage() đang có màn;
// ở Màn 1 scene.view là null nên không đụng tới đường vẽ cũ.
import {characters} from './characters.js';
import {STAGE2_WAVES} from './stage2-run.js';
import {PLINTH} from './stage2-layout.js';
import {JAMMER, BOSS_START, PANEL_AT, HATCH_AT, WAITERS} from './stage3-layout.js';
import {COMMANDER, COMMANDER_INTRO, LAMPS, JAM_GAP, JAM_SHOTS} from './stage3-battle.js';

const ACTOR = 1.24;                       // cùng cỡ nhân vật với sprite-scene.js
const JAM_TOP = 1.75;                     // độ cao đầu phát của thiết bị gây nhiễu, tính theo unit
const VIOLET = '#b48cff', VIOLET_RGB = [170, 130, 255];
const BOSS_IDLE_SCALE = 2.4;
export const NOISE_FROM = 17;             // bản đồ nhỏ bắt đầu nhiễu khi còn cách thiết bị từng này ô

// Bốn đèn sân trạm sáng dần theo tiến độ khởi động: 0% tắt hết, 50% đèn xưởng, 100% cả sân (5.2).
export const lampsLit = progress => progress >= 100 ? 4 : progress >= 75 ? 3 : progress >= 50 ? 2 : 0;

// Chọn khung hình của KẺ PHÁ THÀNH theo trạng thái trận: [bảng, tư thế].
export function commanderPose(e, {phase, introLeft = 0, time = 0, lastColor = null, hit = false} = {}) {
  const t = e.clock, late = e.bossPhase >= 2;
  if (e.state === 'dead') return t < 0.3 ? ['kact', 'stagger'] : t < 0.62 ? ['kact', 'kneel'] : ['kact', 'fall'];
  if (phase === 'intro') {
    const at = COMMANDER_INTRO - introLeft;
    return at < 5.2 ? ['base', 'idle'] : at < 6.4 ? ['kact', 'charging'] : ['kact', 'open'];
  }
  if (phase === 'shield') return ['kphase', 'glow'];
  if (time < e.staggerUntil) return ['kact', 'stagger'];
  const strike = color => color === 'blue' ? ['kphase', 'sweep'] : color === 'red' ? ['kact', t < 0.2 ? 'slam' : 'recoil'] : late ? ['kphase', 'strike'] : ['kact', 'swing'];
  if (e.state === 'windup') {
    const color = e.seq?.[e.seqIndex];
    if (e.seqIndex > 0 && t < 0.16) return strike(e.seq[e.seqIndex - 1]);
    if (color === 'blue') return late ? ['kphase', 'glow'] : ['kact', 'charging'];
    return late || color === 'red' ? ['kphase', 'ready'] : ['kact', 'pull'];
  }
  if (e.state === 'open') {
    if (t < (lastColor === 'red' ? 0.42 : 0.3) && lastColor) return strike(lastColor);
    if (hit) return ['kact', 'flinch'];
    if (e.openFor - t < 0.35) return ['kact', 'recovery'];
    return e.hot ? ['kphase', 'hot'] : late ? ['kphase', 'open'] : ['kact', 'open'];
  }
  if (t < 0.25) return ['kact', 'closed'];
  return e.bossPhase === 3 ? ['kphase', 'damaged'] : late ? ['kphase', 'phase2'] : ['base', 'idle'];
}

export class CampaignView {
  constructor(scene, stage) {
    this.scene = scene;
    this.id = stage.id;
    this.city = stage.city;
    this.outro = null;                     // {at, kind}: đoạn chuyển sang cảnh kết ở quảng trường
    this.lamps = -1;
    this.roadLine = stage.id === 'stage2' ? [[4, 25], [44, 25]] : [[28, 38], [28, 22]];
    this.reset();
    if (stage.id === 'stage3' && typeof fetch !== 'undefined')
      characters().then(all => {
        const a = all[COMMANDER];
        return a && Promise.all(['base', 'kact', 'kphase'].map(k => a.load(k))).then(() => { this.bossActor = a; });
      }).catch(() => console.warn('Không tải được hình KẺ PHÁ THÀNH, dùng hình trùm Màn 1'));
  }
  reset() {
    this.bossAt = null; this.lampFx = []; this.sparkAt = -9; this.outro = null; this.bossGone = false;
  }
  get run() { return this.scene.run; }
  at(p) { const s = this.scene; return this.city.screen(p, s.width, s.height, s.unit); }

  label(text, color, target = 'enemy', strength = 1.1, extra = {}) {
    const s = this.scene;
    s.effects.push({style: {color, strength, label: text, target, ...extra}, key: 'campaign', type: 'campaign', label: text, damage: false, uid: s.bossUid, age: 0, duration: 0.8, seed: Math.random() * 6.28});
  }
  event(e) {
    const s = this.scene;
    if (e.type === 'commanderIntro') { this.bossGone = false; s.shakeLeft = 0.3; }
    else if (e.type === 'coreBlock') {
      // Đấm dồn vào lõi đóng: chỉ một chữ, đặt ngang thân trùm để không đè lên hàng đèn "THIẾT BỊ GÂY NHIỄU".
      s.effects = s.effects.filter(f => f.label !== 'Lõi đóng');
      this.label('Lõi đóng', '#9aa7b4', 'enemy', 0.6, {lift: 0.85, rise: 0.3});
    }
    else if (e.type === 'pierce') this.label('', '#ffb545', 'enemy', 1.5, {fire: true, bolt: true});
    else if (e.type === 'linkBlock') this.label('Lá chắn MU2026', '#ff5a4a', 'player', 1.6, {bolt: true});
    else if (e.type === 'jamDeflect') this.label('Phản đạn', VIOLET, 'player', 1.4);
    else if (e.type === 'lampOff') { this.lampFx.push(s.age); s.shakeLeft = 0.15; }
    else if (e.type === 'overload') { this.sparkAt = s.age; s.shakeLeft = 0.4; }
    else if (e.type === 'jamEmp') this.sparkAt = s.age;
    else if (e.type === 'linked' && e.link === 'network') s.shakeLeft = 0.25;
  }

  // ---- Người và vật đứng trên bản đồ ----
  standing(id, p, r, draw, extra = {}) {
    const s = this.scene, at = this.at(p);
    if (at.x < -260 || at.x > s.width + 260 || at.y < -120 || at.y > s.height + 360) return null;
    return {id, minX: p.x - r, maxX: p.x + r, minY: p.y - r, maxY: p.y + r, sortY: at.y, at, draw: () => draw(at), ...extra};
  }
  guards(game) {
    const out = [], s = this.scene, run = this.run;
    for (const id of this.city.order) {
      const enc = this.city.encounters[id];
      if (this.city.isCleared(id) || !enc.guards?.length) continue;
      if (id === this.city.activeEncounter() && run?.fighting && !run.patrolFight) continue;
      const def = run?.encounters?.find(e => e.id === id), first = def?.wave?.[0];
      const types = Array.isArray(first) ? first : [first ?? 'chuan'];
      types.forEach((type, i) => {
        const [x, y] = enc.guards[i] ?? enc.guards[0], sheet = s.enemySheets?.[type] ?? s.enemySprites;
        const o = this.standing(`__guard-${id}-${i}`, {x, y}, 0.22, at => s.paintActor(at, i % 2 && !s.reduced && Math.sin(s.age * 1.3 + i) > 0.6 ? 'guard' : 'idle', true,
          {sheet, id: `__guard-${id}-${i}`, motion: {t: s.age, phase: i * 1.7}}), {guard: true});
        if (o) out.push(o);
      });
    }
    return out;
  }
  // Màn 2 và 3 dùng lại hình đống đổ nát và dân của Màn 1 (atlas m1-pho).
  drawRescued() { return false; }
  drawTrapped() { return false; }

  drawables(game, time) {
    const s = this.scene, out = [];
    if (this.id === 'stage2') {
      const lit = lampsLit(this.run?.progress ?? 0);
      if (lit !== this.lamps) { this.lamps = lit; for (let i = 0; i < 4; i++) this.city.setState(`yardLamp-${i}`, i < lit ? 'on' : 'off'); }
      // Trước khi vào phòng thủ: máy phát và bệ chắn đã đứng sẵn ở sân.
      const field = s.stage2Field;
      if (field?.generatorPos && (s.city.freeRoam || !field.active))
        out.push(...s.stage2Drawables({generator: this.run?.generator ?? 100, generatorMax: this.run?.generatorMax ?? 100}));
      return out;
    }
    const boss = this.commander(game);
    if (this.bossGone || (boss?.state === 'dead' && boss.clock >= 0.9)) {
      this.bossGone = true;
      out.push(this.body(this.bossAt ?? {...BOSS_START, flip: true}));
    } else if (!boss && !this.city.isCleared('quang-truong')) {
      out.push(this.standing('__commander', BOSS_START, 0.5, at => {
        if (this.bossActor) s.paintActor(at, 'idle', true, {actor: this.bossActor, frame: this.bossActor.info('base', 'idle'), scale: BOSS_IDLE_SCALE, tile: 448, id: '__commander', motion: {t: s.age, heavy: true}});
        else s.paintActor(at, 'idle', true, {sheet: s.bossSheet || s.enemySheets?.nang, scale: BOSS_IDLE_SCALE * (s.bossSheet ? 0.7 : 0.6), tile: s.bossSheet ? 448 : 224});
      }, {guard: true, boss: true, screenBox: this.bossBox(BOSS_START)}));
    }
    out.push(...this.waiters(time));
    return out.filter(Boolean);
  }
  bossBox(p) {
    const at = this.at(p), z = this.scene.unit * ACTOR * BOSS_IDLE_SCALE;
    return {l: at.x - z * 0.6, r: at.x + z * 0.6, t: at.y - z * 0.95, b: at.y + z * 0.1};
  }
  body(p) {
    const s = this.scene;
    return this.standing('__commander-body', p, 0.6, at => {
      if (this.bossActor) s.paintActor(at, 'down', p.flip ?? true, {actor: this.bossActor, frame: this.bossActor.info('kphase', 'offline'), scale: BOSS_IDLE_SCALE, tile: 448});
      if (s.reduced) return;
      const steam = s.fxArt?.steam;
      if (steam) for (let i = 0; i < 3; i++) {
        const k = (s.age * 0.35 + i / 3) % 1, w = s.unit * 0.5 * (1 + k);
        s.ctx.save(); s.ctx.globalAlpha = (1 - k) * 0.4;
        s.ctx.drawImage(steam, at.x - w / 2 + Math.sin(i * 2.2) * s.unit * 0.3, at.y - s.unit * (1 + k * 0.9), w, w * steam.height / steam.width);
        s.ctx.restore();
      }
    }, {boss: true, screenBox: this.bossBox(p)});
  }
  // Đội kỹ sư (đón ở cổng) hoặc hai người dẫn đường (đã mở hầm) chờ bên quảng trường; thắng thì chạy về bảng hoặc cửa hầm.
  waiters() {
    const s = this.scene, run = this.run;
    if (!run?.gate || !this.city.isCleared('hang-rao')) return [];
    const engineers = run.gate === 'engineers', goal = engineers ? PANEL_AT : HATCH_AT;
    const t = this.outro ? Math.max(0, s.age - this.outro.at) : 0, k = this.outro && this.outro.kind !== 'C' ? Math.min(1, t / 3.2) : 0;
    return WAITERS.map((w, i) => {
      const to = {x: goal.x + (i ? 1.3 : 0.4), y: goal.y + (i ? 1.1 : 1.5)};
      const e = k * k * (3 - 2 * k), p = {x: w.x + (to.x - w.x) * e, y: w.y + (to.y - w.y) * e}, moving = k > 0 && k < 1;
      const name = engineers ? (i ? 'c4' : 'c5') : (i ? 'c3' : 'c1');
      return this.standing(`__waiter-${i}`, p, 0.22, at => s.npcFrame(name, at, s.unit * ACTOR * 0.62, {
        flip: engineers ? k > 0 : k === 0, dy: moving && !s.reduced ? -Math.abs(Math.sin(s.age * 9 + i)) * s.unit * 0.05 : 0}));
    });
  }

  // ---- KẺ PHÁ THÀNH ----
  commander(game) { return game?.enemies?.find(e => e.def.core) ?? null; }
  bossFrame(f, game, hit) {
    this.bossAt = {...f.world, flip: f.flip};
    this.scene.bossUid = f.e.uid;
    if (!this.bossActor) return null;
    const [sheet, pose] = commanderPose(f.e, {phase: game.phase, introLeft: game.introLeft, time: game.time, lastColor: this.scene.windColors.get(f.e.uid), hit});
    return this.bossActor.info(sheet, pose);
  }
  // Lõi ngực: đóng thì le lói đỏ, mở thì cháy cam kèm vòng đếm thời gian, quá tải (sau chuỗi) thì trắng nóng.
  bossExtras(f, game) {
    if (f.dead) return;
    const s = this.scene, {ctx, unit} = s, e = f.e, z = f.size, dir = f.flip ? -1 : 1;
    const x = f.at.x + dir * z * 0.02, y = f.at.y + f.bob - z * 0.5, open = e.state === 'open';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.5 + 0.5 * Math.sin(s.age * (open ? 9 : 2.4));
    const r = z * (open ? 0.2 + 0.03 * pulse : 0.09);
    ctx.globalAlpha = open ? 0.75 + 0.25 * pulse : 0.3 + 0.15 * pulse;
    ctx.drawImage(s.glowSprite(e.hot ? [255, 236, 190] : open ? [255, 150, 50] : [255, 60, 30]), x - r, y - r, r * 2, r * 2);
    ctx.restore();
    if (!open || game.phase !== 'playing') return;
    const left = Math.max(0, 1 - e.clock / e.openFor), R = unit * 0.34;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,10,6,.65)'; ctx.lineWidth = unit * 0.07;
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = e.hot ? '#fff3c4' : left < 0.3 ? '#ff6a3a' : '#ffb545'; ctx.lineWidth = unit * 0.045;
    ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke();
    ctx.restore();
  }

  // ---- Đèn, mặt đất, lớp trên cùng ----
  lights(game, time) {
    const s = this.scene, {unit} = s, out = [];
    const add = (p, up, r, power, color, extra) => { const a = this.at(p); out.push({x: a.x, y: a.y, sx: a.x, sy: a.y - unit * up, r: unit * r, power, color, ...extra}); };
    if (this.id === 'stage2') {
      const field = s.stage2Field, progress = this.run?.progress ?? 0;
      if (field?.generatorPos && !field.active) add(field.generatorPos, 0.9, progress >= 50 ? 3.4 : 1.8, progress >= 50 ? 0.9 : 0.4, progress >= 50 ? [255, 210, 110] : [255, 90, 70]);
      if (progress >= 100) add(PLINTH, 0.4, 9, 0.9, [255, 214, 120]);
      return out;
    }
    const b = this.commander(game);
    if (b?.state === 'open' && this.bossAt) add(this.bossAt, 1.4, 3.6, 0.9, b.hot ? [255, 236, 190] : [255, 150, 60], {fire: true});
    else if (!b && !this.bossGone && !this.city.isCleared('quang-truong')) add(BOSS_START, 1.4, 2.6, 0.55, [255, 90, 50]);
    if (game.overloaded) add(JAMMER, 1.2, 5, 0.6 + 0.4 * Math.abs(Math.sin(time * 21)), [255, 190, 110]);
    return out;
  }
  ground(game, foes, player, time) {
    const s = this.scene;
    if (this.id !== 'stage3') return;
    if (game.link === 'network' && game.phase !== 'won') s.groundMark(player.x, player.y, s.unit * (0.34 + 0.02 * Math.sin(time * 5)), '#ff4a3d', 0.55, 2);
  }
  // Đầu phát của thiết bị gây nhiễu trên màn hình.
  jamHead() { const a = this.at(JAMMER); return {x: a.x, y: a.y - this.scene.unit * JAM_TOP}; }
  overlay(game, foes, player) {
    if (this.id !== 'stage3') return;
    const s = this.scene, {ctx, unit} = s, roam = this.city.freeRoam;
    if (this.outro?.kind === 'C') this.freeze(player);
    const boss = this.commander(game);
    if (roam || !boss) return;
    const head = this.jamHead(), chest = {x: player.x, y: player.y - unit * ACTOR * 0.5};
    ctx.save();
    // Ba đèn tụ trên đầu thiết bị.
    if (boss.bossPhase === 2 && boss.state !== 'dead') for (let i = 0; i < LAMPS; i++) {
      const x = head.x + (i - 1) * unit * 0.24, y = head.y - unit * 0.42, on = i < game.lamps;
      if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9; ctx.drawImage(s.glowSprite(VIOLET_RGB), x - unit * 0.2, y - unit * 0.2, unit * 0.4, unit * 0.4); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = on ? '#efe4ff' : '#2a2433'; ctx.strokeStyle = '#120d18'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, unit * 0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    if (game.phase === 'playing') { this.jamShots(game, head, chest); this.sweepHint(game, boss, player); }
    // Quá tải: tia điện tóe quanh thiết bị.
    const spark = s.age - this.sparkAt, bolt = s.fxArt?.tesla;
    if ((game.overloaded || spark < 0.7) && bolt && !s.reduced) for (let i = 0; i < 3; i++) {
      if (Math.sin(s.age * (19 + i * 4) + i) < 0.1) continue;
      const w = unit * (0.5 + 0.2 * i), h = w * bolt.height / bolt.width;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85;
      ctx.translate(head.x + Math.sin(i * 2.1 + s.age) * unit * 0.35, head.y + unit * (0.2 + i * 0.35)); ctx.rotate(Math.sin(s.age * 3 + i) * 0.8);
      ctx.drawImage(bolt, -w / 2, -h / 2, w, h); ctx.restore();
    }
    // Lá chắn MU2026 còn lượt: viền lục giác đỏ mờ quanh Ronaldo.
    if (game.shield > 0) for (let n = 0; n < game.shield; n++) this.hex(player.x, player.y - unit * ACTOR * 0.45, unit * (0.62 + n * 0.09), 0.5 - n * 0.14);
    ctx.restore();
  }
  hex(x, y, r, alpha) {
    const {ctx, age} = this.scene;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha + 0.1 * Math.sin(age * 5);
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r); }
    ctx.stroke(); ctx.restore();
  }
  bullet(x, y, angle, color, core) {
    const {ctx, unit} = this.scene, s = this.scene;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(s.glowSprite(color), x - unit * 0.24, y - unit * 0.24, unit * 0.48, unit * 0.48);
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = core; ctx.beginPath(); ctx.ellipse(0, 0, unit * 0.16, unit * 0.045, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  jamShots(game, head, chest) {
    const s = this.scene, {ctx, unit} = s, j = game.jam, angle = Math.atan2(chest.y - head.y, chest.x - head.x);
    if (j?.state === 'aim') {
      const span = Math.max(0.01, j.fireAt - j.from), k = Math.max(0, Math.min(1, (game.time - j.from) / span));
      s.handBeam(head, chest, unit * (0.05 + 0.07 * k), VIOLET, 0.35 + 0.45 * k) || (() => {
        ctx.save(); ctx.strokeStyle = VIOLET; ctx.globalAlpha = 0.4 + 0.5 * k; ctx.lineWidth = 1 + 2 * k;
        ctx.beginPath(); ctx.moveTo(head.x, head.y); ctx.lineTo(chest.x, chest.y); ctx.stroke(); ctx.restore();
      })();
      // Vòng thu nhỏ khép lại đúng lúc viên đầu chạm.
      ctx.save(); ctx.strokeStyle = VIOLET; ctx.lineWidth = Math.max(2, unit * 0.03);
      ctx.beginPath(); ctx.arc(chest.x, chest.y, unit * (0.2 + 0.7 * (1 - k)), 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.strokeStyle = '#fffaeb'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(chest.x, chest.y, unit * 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (j) for (let i = j.shots; i < JAM_SHOTS; i++) {
      const left = j.fireAt + i * JAM_GAP - game.time, k = 1 - left / 0.3;
      if (k > 0 && k < 1) this.bullet(head.x + (chest.x - head.x) * k, head.y + (chest.y - head.y) * k, angle, VIOLET_RGB, '#f3e9ff');
    }
    for (const p of game.reflects) {
      const k = (game.time - p.firedAt) / (p.arriveAt - p.firedAt);
      if (k >= 0 && k <= 1) this.bullet(chest.x + (head.x - chest.x) * k, chest.y + (head.y - chest.y) * k, angle, [110, 230, 255], '#eaffff');
    }
  }
  // Tuyến sơ tán có điện: vạch lam của nhát kế trong chuỗi hiện sớm hơn 0,3 giây.
  sweepHint(game, boss, player) {
    const w = game.sweepWarn();
    if (!w || boss.seq?.[boss.seqIndex] === 'blue') return;
    const s = this.scene, {unit} = s, y = player.y - unit * ACTOR * 0.86;
    s.handBeam({x: player.x - unit * 0.6, y}, {x: player.x + unit * 0.6, y}, unit * 0.1, '#6cc6ff', 0.5);
  }
  // Kết C: Ronaldo bước một bước rồi khựng lại, vầng đỏ siết quanh thân.
  freeze(player) {
    const s = this.scene, {ctx, unit} = s, t = s.age - this.outro.at;
    if (t < 1) return;
    const k = Math.min(1, (t - 1) / 1.2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * k + 0.1 * Math.sin(s.age * 8);
    ctx.drawImage(s.glowSprite([255, 50, 40]), player.x - unit * 0.9, player.y - unit * 1.5, unit * 1.8, unit * 1.8);
    ctx.restore();
    this.hex(player.x, player.y - unit * ACTOR * 0.45, unit * (1.1 - 0.45 * k), 0.7 * k);
  }

  // ---- Bản đồ nhỏ ----
  minimap(g, dot, {R, cx, cy, dpr}) {
    const s = this.scene;
    if (this.id === 'stage2') {
      const p = s.stage2Field?.generatorPos;
      if (p) { dot(p.x, p.y, 4.6, 'rgba(20,14,4,.9)'); dot(p.x, p.y, 3.2, '#ffd95a'); }
      return;
    }
    const cleared = this.city.isCleared('quang-truong');
    dot(JAMMER.x, JAMMER.y, 4.2, 'rgba(18,8,30,.92)'); dot(JAMMER.x, JAMMER.y, 2.8, cleared ? '#6d6480' : VIOLET);
    if (!cleared && !s.arena?.active) { dot(BOSS_START.x, BOSS_START.y, 4.4, 'rgba(36,6,4,.95)'); dot(BOSS_START.x, BOSS_START.y, 3.1, '#ff2e20'); }
    if (this.run?.circuit === 'panel') dot(PANEL_AT.x, PANEL_AT.y, 2.4, '#78ffaa');
    else if (this.run?.circuit) dot(HATCH_AT.x, HATCH_AT.y, 2.4, '#ffd678');
    // Sóng nhiễu: càng gần thiết bị càng nhiều hạt.
    const pl = this.city.player, near = Math.max(0, 1 - Math.hypot(pl.x - JAMMER.x, pl.y - JAMMER.y) / NOISE_FROM);
    if (cleared || !near || this.overloadedNow) return;
    const n = Math.round(150 * near), px = 1.6 * dpr;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R;
      g.fillStyle = Math.random() < 0.5 ? 'rgba(215,205,240,.5)' : 'rgba(20,14,28,.6)';
      g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, px * (1 + Math.random() * 2), px);
    }
  }

  // ---- Bảng nhiệm vụ (5.11, 6.13) ----
  quest(game) {
    const run = this.run;
    if (!run) return [];
    return this.id === 'stage2' ? quest2(run, game, this.city) : quest3(run, game, this.city, this.outro);
  }
}

const away = (city, z) => Math.round(Math.hypot(z.x - city.player.x, z.y - city.player.y));
const rescued = run => run.street.rescued.length;

export function quest2(run, game, city) {
  const yard = run.phase === 'yard', out = [], won = run.state === 'won';
  out.push([yard ? 'active' : 'done', yard ? `Sân ngoài · tới sân máy phát, còn ${away(city, city.encounters['san-may-phat'].zone)} ô` : 'Sân ngoài']);
  const before = STAGE2_WAVES.reduce((n, w) => n + (run.cleared.includes(w.id) ? w.enemies + (w.n === 1 && run.alarmed?.('dot-1') ? 1 : 0) : 0), 0);
  for (const w of STAGE2_WAVES) {
    const done = run.cleared.includes(w.id), now = !yard && !won && run.current?.id === w.id && run.state !== 'circuit';
    const n = now ? run.current.enemies : w.enemies, label = w.n === 4 ? 'Đợt 4 · Pháo đội' : w.label;
    const k = done ? n : now && ['fighting', 'lost', 'boss-pending'].includes(run.state) && !run.patrolFight ? Math.max(0, Math.min(n, run.kills(game) - before)) : 0;
    const main = w.n === 4 ? n - 1 : n, pre = w.n === 4 && run.atTruck;
    out.push([done || pre ? 'done' : now ? 'active' : 'todo', `${label} (${Math.min(main, pre ? main : k)}/${main})${now && w.n === 1 && run.alarmed?.('dot-1') ? ' · BÁO ĐỘNG' : ''}`]);
    if (w.n === 2) out.push([run.circuit ? 'done' : run.state === 'circuit' ? 'active' : 'todo',
      run.circuit === 'panel' ? 'Đã cấp điện cho bảng điều khiển' : run.circuit === 'evacuation' ? 'Đã cấp điện cho tuyến sơ tán' : 'Chọn mạch cấp điện']);
    if (w.n === 4) out.push([won ? 'done' : pre ? 'active' : 'todo', 'XE PHÁO ĐIỆN TỪ']);
  }
  const r = rescued(run);
  out.push([r >= 2 ? 'done side' : 'side', `Phụ · Cứu kỹ thuật viên ${r}/2`]);
  return out;
}

export function quest3(run, game, city, outro = null) {
  const out = [], fence = run.isCleared('hang-rao'), won = run.state === 'won', enc = run.encounters[0];
  const fighting = run.fighting && !run.patrolFight, boss = fighting && run.current?.boss;
  const near = !fence && (fighting || away(city, city.encounters['hang-rao'].zone) < 5);
  out.push([fence || near ? 'done' : 'active', fence || near ? 'Đại lộ' : `Đại lộ · tới hàng rào, còn ${away(city, city.encounters['hang-rao'].zone)} ô`]);
  const n = run.enemiesOf(enc), k = fence ? n : fighting ? Math.min(n, game.kills) : 0;
  out.push([fence ? 'done' : near ? 'active' : 'todo', `Phá hàng rào (${k}/${n})${!fence && run.alarmed('hang-rao') ? ' · BÁO ĐỘNG' : ''}`]);
  const at = fence && !boss && !won ? ` · còn ${away(city, city.encounters['quang-truong'].zone)} ô` : '';
  out.push([won ? 'done' : fence && game.phase !== 'shield' ? 'active' : 'todo', `Hạ KẺ PHÁ THÀNH${at}`]);
  out.push([run.link ? 'done' : game.phase === 'shield' ? 'active' : 'todo',
    run.link === 'network' ? 'Đã nối mạng MU2026' : run.link === 'independent' ? 'Giữ điều khiển độc lập' : 'Quyết định ở pha hai']);
  out.push([outro ? 'active' : 'todo', 'Kết cục']);
  const r = rescued(run);
  out.push([r >= 2 ? 'done side' : 'side', `Phụ · Không bỏ ai lại: cứu dân ${r}/2`]);
  out.push(...situation(run).map(t => ['side', t]));
  return out;
}
// Khung "Hiện trạng" (6.2): hai quyết định trước đang đổi gì ở quảng trường.
export function situation({gate, circuit}) {
  return [
    gate === 'engineers' ? 'Hiện trạng · Đội kỹ sư có chìa khóa, chờ bên quảng trường' : 'Hiện trạng · Đường hầm mở bằng tay, có người dẫn đường',
    circuit === 'panel' ? 'Hiện trạng · Bảng điều khiển có điện' : 'Hiện trạng · Đèn tuyến sơ tán đang sáng, bảng điều khiển mất điện'
  ];
}
