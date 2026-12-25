// Điều khiển một lần chơi Màn 2 → Màn 3 → cảnh kết trong game chính (kịch bản 5, 6). app.js giữ vòng lặp, phím, camera, trạm, kho đồ;
// lớp này quyết định đang ở đâu của màn, mở bảng nào, vào trận nào và lưu lúc nào. Mọi thứ của app.js đi qua `h` (host).
import {Combat} from './game-core.js';
import {SHOP} from './street.js';
import {StageMap} from './stage-map.js';
import {Yard} from './stage2-yard.js';
import {STAGE2_LAYOUT, STAGE2_YARD, PLINTH} from './stage2-layout.js';
import {STAGE3_LAYOUT, STAGE3_YARD, BOSS_START, RON_START, JAMMER} from './stage3-layout.js';
import {Stage2Battle} from './stage2-battle.js';
import {Stage2Field} from './stage2-run.js';
import {Stage2Campaign, ALARM_ID} from './stage2-campaign.js';
import {Stage3Battle, COMMANDER_INTRO} from './stage3-battle.js';
import {Stage3Run, endingOf, evacuated} from './stage3-run.js';
import {FUSE, FUSE_BUYBACK, cardInfo} from './stage2-perks.js';
import {toStage3, replayStage2, replayStage3, campaignFromOldSave, FEATS} from './campaign-carry.js';
import {CampaignPanel, starText} from './campaign-ui.js';
import {CampaignEnding} from './campaign-ending.js';
import {CommanderBar} from './commander-bar.js';
import {RetryHelp} from './stage1-tuning.js';
import {INTRO2, INTRO3, CONFESSION, CIRCUIT, SHIELD, CONFIRM2, CONFIRM3, BOSS_TALK, CIRCUIT_TEXT, GATE_TEXT} from './campaign-text.js';

// Màn 2–3 không có cụm địch rải ngẫu nhiên dọc đường như Màn 1.
export const NO_ROAD = Object.freeze({
  activeSquad: null, tick() {}, syncFight() {}, triggerAt: () => null, detectNearby: () => null, visibleSquads: () => [], stageKills: () => 0,
  coresNow: (run, game) => run.coresNow(game), totalKills: (run, game) => run.kills(game)
});
export const LABELS = Object.freeze({
  2: {quest: '· GIỮ MÁY PHÁT', map: 'MANCHESTER · TRẠM NĂNG LƯỢNG', title: 'GIỮ MÁY PHÁT', hint: 'Qua bãi biến áp tới sân máy phát, giữ máy phát qua bốn đợt. Trong phòng thủ: ← về máy phát, → ra bệ chắn.', aria: 'Nhiệm vụ màn 2'},
  3: {quest: '· QUẢNG TRƯỜNG', map: 'MANCHESTER · QUẢNG TRƯỜNG', title: 'HẠ KẺ PHÁ THÀNH', hint: 'Phá hàng rào rồi vào quảng trường. Chờ lõi mở, đánh liền tay hai cú khác tay để xuyên giáp.', aria: 'Nhiệm vụ màn 3'}
});
export const OUTRO_SECONDS = 5;
// Trận trùm không ra khỏi lòng quảng trường: lướt né nhiều lần cũng không trôi sang trạm hay ra đại lộ.
export const PLAZA = Object.freeze({x: 28, y: 14, r: 7});
const TRUCK_PAUSE = 1.1, WIN_PAUSE = 1.4, SHIELD_PAUSE = 0.7;
const CARD_DEAD_IN_3 = new Set(['tu-bu-may-phat', 'luoi-chan']);

// Chữ trạng thái địch ở góc phải (null: dùng chữ chung của app.js).
export function foeState(game) {
  const foe = game.focus;
  if (foe?.def?.core) return {recover: 'LÕI ĐÓNG', open: foe.hot ? 'LÕI QUÁ TẢI ×1,5' : 'LÕI MỞ — ĐẤM ĐI!', dead: 'ĐÃ BỊ HẠ'}[foe.state] ?? null;
  if (game.mines?.length) return `MÌN ${Math.max(0, game.mines[0].explodeAt - game.time).toFixed(1)} GIÂY`;
  if (foe?.def?.truck) {
    if (game.phase === 'intro') return 'XE PHÁO ĐANG VÀO';
    if (foe.state === 'charge') return 'XE PHÁO LAO VÀO';
    if (game.time < foe.radiatorUntil) return 'KÉT TẢN NHIỆT MỞ ×1,5';
    if (foe.state === 'windup' && foe.truckPhase === 1) return foe.seq?.[0] === 'bullet' ? 'XE PHÁO XẢ LOẠT NHỎ' : 'XE PHÁO NẠP ĐẠN LỚN';
  }
  if (foe?.def?.cannon && foe.state === 'windup') return 'PHÁO THỦ ĐANG NGẮM';
  if (foe?.def?.saboteur) return 'CHẠY TỚI MÁY PHÁT';
  return null;
}

export class CampaignPlay {
  constructor(host) {
    this.h = host;
    this.panel = new CampaignPanel(host.viewport);
    this.ending = new CampaignEnding(document.body);
    this.bar = new CommanderBar(host.viewport);
    this.help = new RetryHelp();
    this.maps = {};
    this.token = 0;
    this.active = false;
  }
  // ---- Vào / ra chiến dịch ----
  get store() { return this.h.store; }
  // Bản lưu dùng được: đang chơi dở, hoặc Màn 1 đã xong từ bản cũ.
  record() { return this.store.get() ?? campaignFromOldSave(this.h.progress.data.completed.stage1?.choice); }
  start({stage = null, replay = false} = {}) {
    let c = this.record();
    if (!c) return false;
    if (stage === 2 && (replay || c.stage !== 2)) c = replayStage2(c);
    else if (stage === 3 && (replay || c.done)) c = c.stage === 3 ? replayStage3(c) : null;
    else if (c.done) c = replayStage3(c);
    if (!c) return false;
    this.store.set(c);
    this.load(c);
    return true;
  }
  map(id) {
    if (!this.maps[id]) this.maps[id] = new StageMap(id === 2 ? STAGE2_LAYOUT : STAGE3_LAYOUT);
    return this.maps[id];
  }
  battle(b) { b.perfectWindow = this.h.mode === 'camera' ? 0.78 : 0.6; b.setGlove(this.h.progress.glove); b.setPerks(this.run.perks); b.hp = this.run.hp; return b; }
  load(c) {
    const h = this.h, token = ++this.token;
    this.c = c; this.stage = c.stage; this.active = true; this.ready = false;
    this.outro = null; this.timer = null; this.declined = false; this.beats = []; this.shieldAt = null; this.talkAt = -1; this.escHeld = false; this.leash = false;
    this.help.reset(); this.ending.close(); this.bar.hide();
    this.base = {...c.stats};
    const difficulty = h.progress.settings.difficulty, fresh = c.stage === 2 ? !c.s2 : !c.s3;
    const city = this.city = this.map(c.stage);
    if (c.stage === 2) this.run = new Stage2Campaign(c, {difficulty, truckBeaten: this.store.feats.includes('phao-doi')});
    else this.run = new Stage3Run(c, {difficulty});
    this.data = c.stage === 2 ? STAGE2_YARD : STAGE3_YARD;
    this.yard = new Yard(this.run.street, this.data, {los: (x0, y0, x1, y1) => city.sightBlocked(x0, y0, x1, y1)});
    this.field = c.stage === 2 ? new Stage2Field() : null;
    h.enter({run: this.run, street: this.yard, road: NO_ROAD, game: this.battle(c.stage === 2 ? new Combat(2) : new Stage3Battle({difficulty, circuit: c.circuit}))});
    this.labels(LABELS[c.stage]);
    const intro = c.stage === 2 ? INTRO2(c.gate) : INTRO3(c.circuit);
    if (fresh) this.ask({...intro, id: 'intro', actions: [{id: 'go', label: 'Bắt đầu', kbd: 'Enter'}]}, () => this.whenReady(() => this.roam()));
    else this.ask({eyebrow: intro.eyebrow, title: 'Chơi tiếp', art: intro.art, lines: [this.where()], actions: [{id: 'go', label: 'Đi tiếp', kbd: 'Enter'}]},
      () => this.whenReady(() => this.stage === 2 && this.run.phase === 'defense' ? this.defend() : this.roam()));
    city.ready.then(() => {
      if (token !== this.token) return;
      city.extraBlock = (x, y) => this.yard.blocks(x, y) || (this.leash && Math.hypot(x - PLAZA.x, y - PLAZA.y) > PLAZA.r);
      h.scene.setStage({id: 'stage' + c.stage, city, yard: this.data});
      city.reset();
      this.dress();
      this.ready = true;
      if (this.waiting) { const fn = this.waiting; this.waiting = null; this.panel.close(); h.screen = 'game'; fn(); }
    }).catch(error => { console.error(error); this.ask({eyebrow: intro.eyebrow, title: 'Chưa nạp được bản đồ', lines: ['Tải lại trang rồi chọn “Chơi tiếp”. Tiến độ đã lưu.'], radio: false, actions: []}, () => {}); });
  }
  whenReady(fn) {
    if (this.ready) { fn(); return; }
    this.waiting = fn;
    this.ask({eyebrow: LABELS[this.stage].map, title: 'Đang nạp bản đồ…', lines: [], radio: false, actions: []}, () => {});
  }
  stop() {
    if (!this.active) return;
    this.token++; this.active = false; this.waiting = null;
    this.panel.close(); this.ending.close(); this.bar.hide();
    if (this.field) this.field.end();
    this.h.hum(null);
    this.labels(null);
    this.h.leave();
  }
  labels(set) {
    const nodes = {quest: '.quest h3 span', map: '.minimap span', title: '#footerTitle', hint: '#footerHint'};
    this.home ??= Object.fromEntries(Object.entries(nodes).map(([k, s]) => [k, document.querySelector(s)?.textContent]));
    for (const [k, s] of Object.entries(nodes)) { const el = document.querySelector(s); if (el) el.textContent = (set ?? this.home)[k]; }
    document.querySelector('.quest')?.setAttribute('aria-label', set?.aria ?? 'Nhiệm vụ màn 1');
    const badge = this.h.$('choiceBadge');
    if (set) {
      const c = this.c, parts = [GATE_TEXT[c.gate].toUpperCase()];
      if (this.stage === 3) parts.push(CIRCUIT_TEXT[c.circuit].toUpperCase());
      badge.classList.remove('hidden'); badge.textContent = parts.join(' · ');
      this.h.$('genRow').classList.toggle('hidden', this.stage !== 2);
    }
  }
  // Trạng thái đồ vật theo hai quyết định trước.
  dress() {
    if (this.stage !== 3) return;
    this.city.setState('bang', this.c.circuit === 'panel' ? 'on' : 'off');
    this.city.setState('ham', this.c.circuit === 'evacuation' ? 'on' : 'off');
    this.city.setState('thi-chinh', 'on');
    this.city.setState('gay-nhieu', 'on');
  }
  where() {
    const r = this.run;
    if (this.stage === 2) return r.phase === 'defense' ? `Sân máy phát · ${r.current?.label ?? ''} · Ronaldo ${r.hp} máu · máy phát ${r.generator}/${r.generatorMax}.` : `Bãi biến áp · Ronaldo ${r.hp} máu · ${r.cores} lõi.`;
    return `${r.index ? 'Trước quảng trường' : 'Đại lộ'} · Ronaldo ${r.hp} máu · ${r.cores} lõi.`;
  }
  get title() { return `Màn ${this.stage} · ${this.stage === 2 ? this.run.phase === 'defense' ? this.run.current?.label.split(' · ')[0] ?? 'Trạm năng lượng' : 'Bãi biến áp' : this.run.current?.short ?? 'Quảng trường'}`; }

  // ---- Bảng ----
  get modal() { return this.active && (this.panel.open || this.ending.open); }
  get resting() { return this.active && this.stage === 2 && this.run.phase === 'defense' && ['rest', 'circuit'].includes(this.run.state); }
  get bossFight() { return this.active && this.stage === 3 && this.run.state === 'fighting' && !!this.run.current?.boss && !this.run.patrolFight; }
  get glovesLocked() { return this.active && this.stage === 2 && this.run.phase === 'defense'; }
  ask(spec, on) {
    const h = this.h;
    h.stopWalking(); h.clearAll();
    h.screen = 'cp';
    h.pauseButton(false);
    this.panel.show(spec, id => { this.panel.close(); h.screen = 'game'; h.clearAll(); on(id); });
  }
  key(key, repeat) {
    if (!this.active) return false;
    if (key === 'escape') this.escHeld = true;
    if (this.ending.open) return this.ending.key(key, repeat);
    if (this.panel.open) { if (!repeat) this.panel.key(key); return true; }
    if (this.outro) return true;
    return false;
  }
  keyUp(key) { if (key === 'escape') this.escHeld = false; }
  // Camera: ngón trỏ trái sang ngang đổi mục, nắm tay phải chọn. Trả true nếu vừa chọn (app.js bắt mở tay ra trước lần sau).
  hand({dash, punch}) {
    if (this.ending.mode === 'cinema') return punch ? this.ending.next() : false;
    const t = this.ending.open ? this.ending : this.panel;
    if (dash) t.move(dash === 'left' ? -1 : 1);
    if (!punch) return false;
    if (this.ending.open) this.ending.act(); else this.panel.confirm();
    return true;
  }

  // ---- Lưu ----
  save() {
    if (!this.active || this.outro) return;
    const c = this.c, r = this.run, s = r.stats, saved = this.stage === 2 ? 'rescued2' : 'rescued3';
    c.kit = r.kit();
    c[this.stage === 2 ? 's2' : 's3'] = r.snapshot();
    if (this.stage === 2) c.circuit = r.circuit;
    c.stats = {...this.base, perfects: this.base.perfects + s.perfects, time: Math.round(this.base.time + s.time), kills: this.base.kills + s.kills, [saved]: r.street.rescued.length};
    this.store.set(c);
    this.store.addStars(this.stage, r.stars);
  }
  feat(id) {
    if (!this.store.unlock(id)) return;
    const f = FEATS.find(x => x.id === id);
    if (f) this.h.toast({icon: '★', title: f.name, text: f.text});
  }

  // ---- Đi bộ ----
  roam() {
    const h = this.h, city = this.city, r = this.run;
    if (this.stage === 3 && r.index === 1) { city.clearEncounter('hang-rao'); this.put({x: 28, y: 18.8}); }
    else this.put(city.layout.start);
    h.game.reset(); h.game.setPerks(r.perks); h.game.hp = r.hp;
    if (this.stage === 2) { this.field.begin(PLINTH); this.field.active = false; h.scene.stage2Field = this.field; }
    city.freeRoam = true;
    h.setExploring(true); h.pauseButton(false);
    h.game.message = this.stage === 2 ? 'AN: “Sân máy phát ở cuối đường. Cẩn thận lính tuần quanh bãi biến áp.”' : r.index ? 'AN: “Nó ở ngay phía trước. Ghé trạm lần cuối nếu cần.”' : 'AN: “Đi dọc đại lộ. Hàng rào chắn trước quảng trường.”';
    this.save();
    if (r.hand) h.openCards();
  }
  put(p) {
    const city = this.city;
    city.player = {x: p.x, y: p.y}; city.path.length = 0;
    city.camera = {x: (p.x - p.y) * 48, y: (p.x + p.y) * 24};
  }
  // Mỗi khung khi đang đi: bước vào vùng vào trận thì hỏi hoặc đánh ngay.
  explore() {
    const id = this.city.atEncounter();
    if (!id) { this.declined = false; return; }
    if (this.declined || !this.h.canFight()) return;
    if (id === 'hang-rao') { this.fight(); return; }
    this.ask(id === 'san-may-phat' ? CONFIRM2 : CONFIRM3, ok => {
      if (ok !== 'yes') { this.stepBack(id); return; }
      if (id === 'san-may-phat') { this.run.beginDefense(); this.save(); this.defend(); } else this.fight();
    });
  }
  stepBack(id) {
    this.declined = true;
    const p = this.city.player, t = this.city.encounters[id].trigger;
    const spots = this.stage === 2 ? [0.5, 1, 1.6].map(d => ({x: t.x0 - d, y: p.y})) : [0.5, 1, 1.6].map(d => ({x: p.x, y: t.y1 + d}));
    const to = spots.find(q => !this.city.blocked(q.x, q.y));
    if (to) Object.assign(p, to);
  }
  get alarmId() { return this.stage === 2 ? ALARM_ID : 'hang-rao'; }

  // ---- Trận trên phố, hàng rào, trùm (Stage1Arena) ----
  fight({retry = false} = {}) {
    const h = this.h, r = this.run, city = this.city, boss = this.stage === 3 && r.current?.boss && !r.patrolFight;
    h.setExploring(false); h.closeStation();
    city.freeRoam = false; city.path.length = 0; city.walking = false;
    if (!retry) r.enter(h.game);
    this.leash = !!boss;
    if (boss) { this.put(RON_START); this.city.setState('gay-nhieu', 'on'); this.talkAt = -1; }
    const patrol = r.patrolFight && this.yard.patrols.find(p => p.id === r.patrolFight.id);
    h.scene.arena = h.arena;
    h.arena.begin(city.player, h.game, boss ? BOSS_START : patrol ?? null, h.cityBlocked);
    h.scene.reset(); h.clearCombat(); h.pauseButton(h.game.phase === 'playing');
  }
  // ---- Màn 2: phòng thủ ----
  defend() {
    const h = this.h, city = this.city;
    h.setExploring(false); h.closeStation();
    h.arena.end();
    city.freeRoam = false; city.path.length = 0; city.walking = false;
    h.game = this.battle(new Stage2Battle({difficulty: this.run.difficulty}));
    h.game.generator = this.run.generator; h.game.generatorMax = this.run.generatorMax;
    this.field.begin(PLINTH);
    h.scene.arena = this.field; h.scene.stage2Field = this.field;
    this.put(PLINTH);
    h.scene.reset(); h.clearAll();
    this.next();
  }
  // Việc kế tiếp lúc nghỉ: nhịp truyện → chọn mạch → chọn thẻ → bảng nghỉ.
  next() {
    const h = this.h, r = this.run;
    h.pauseButton(false);
    h.game.setPerks(r.perks); h.game.hp = r.hp; h.game.generator = r.generator; h.game.generatorMax = r.generatorMax;
    if (this.beats.length) { const spec = this.beats.shift(); this.ask({...spec, actions: [{id: 'go', label: 'Tiếp', kbd: 'Enter'}]}, () => this.next()); return; }
    if (r.state === 'circuit') {
      this.ask(CIRCUIT(this.c.gate), id => {
        r.chooseCircuit(id); this.save();
        h.game.message = `AN: Đã cấp điện cho ${CIRCUIT_TEXT[id].toLowerCase()}.`;
        this.next();
      });
      return;
    }
    if (r.hand) { h.openCards(); return; }
    if (r.state === 'rest') this.rest();
  }
  rest() {
    const r = this.run, w = r.current, last = r.last && !r.last.lost ? r.last : null, lines = [], list = [];
    if (last) {
      lines.push(`Hồi +${last.heal} máu. Máy phát không tự hồi.${last.cardRepair ? ` Tụ bù: máy phát +${last.cardRepair}.` : ''}${last.starCores ? ` Đủ ba sao: +${last.starCores} lõi.` : ''}`);
      if (last.repair) lines.push(`Đội kỹ sư sửa máy phát: +${last.repair}.`);
      else if (last.wave.n === 3 && this.c.gate === 'civilians') lines.push('Người dẫn đường qua bộ đàm: “Pháo thủ đang lên đường ray, tôi sẽ báo sớm.”');
    }
    list.push(['Khởi động', `${r.progress}%`], ['Máy phát', `${r.generator}/${r.generatorMax}`], ['Ronaldo', `${r.hp}/${r.maxHp} máu`], ['Đã hạ', `${r.kills(this.h.game)}/${r.total}`]);
    if (r.circuit) list.push(['Mạch', CIRCUIT_TEXT[r.circuit]]);
    if (w.n === 1 && r.alarmed(ALARM_ID)) lines.push('Lính tuần đã báo động: đợt này thêm một kẻ phá hoại.');
    this.ask({eyebrow: 'MÀN 2 · TRẠM NĂNG LƯỢNG', title: last ? `${last.wave.label} xong ${starText(last.stars)}` : w.label, lines, list,
      actions: [{id: 'go', label: last ? 'Đợt tiếp theo' : 'Bắt đầu đợt 1', kbd: 'Enter'}, {id: 'inv', label: 'Kho đồ', kbd: 'I', key: 'i'}],
      foot: last ? `Tiếp theo: ${w.label}.` : 'Đỡ đạn bay tới máy phát sau lưng. ← lướt về máy phát, → lướt ra bệ chắn.'}, id => {
      if (id === 'inv') { this.h.openInventory(); return; }
      this.wave();
    });
  }
  wave() {
    const h = this.h;
    this.run.enter(h.game);
    h.scene.reset(); h.clearAll(); h.pauseButton(true);
  }
  // app.js báo: vừa chọn xong thẻ, vừa đóng kho đồ, vừa bỏ tạm dừng.
  resumed() { if (this.resting) this.next(); }

  // ---- Mỗi khung hình sau game.tick ----
  frame(dt) {
    const h = this.h, g = h.game, r = this.run;
    this.noise();
    if (this.ending.open) { this.ending.tick(dt, this.escHeld); return; }
    if (this.outro) { this.tickOutro(dt); return; }
    if (this.timer) { this.timer.left -= dt; if (this.timer.left <= 0) { const run = this.timer.run; this.timer = null; run(); } return; }
    if (this.field?.active) { this.field.step(this.city.player, g); this.field.progress = r.progress; }
    if (this.stage === 3) this.watchBoss(g);
    if (h.finishing()) return;
    if (!r.fighting && r.state !== 'boss-pending') return;
    const res = r.update(g);
    if (!res) return;
    if (res.lost) this.lost(res);
    else if (res.patrol) this.wonPatrol(res);
    else if (this.stage === 2) this.wonWave(res);
    else if (res.boss) this.wonBoss();
    else this.wonFence(res);
  }
  // Máy phát chỉ kêu khi đã khởi động; thiết bị gây nhiễu to dần khi lại gần và im khi đã gục.
  noise() {
    if (this.ending.open || !this.ready) { this.h.hum(null); return; }
    if (this.stage === 2) { this.h.hum(this.run.progress ? 'generator' : null, 0.25 + 0.75 * this.run.progress / 100); return; }
    const p = this.city.player, near = Math.max(0, 1 - Math.hypot(p.x - JAMMER.x, p.y - JAMMER.y) / 24);
    this.h.hum(this.outro || this.h.game.commander?.bossPhase === 3 || near < 0.05 ? null : 'jammer', near);
  }
  after(seconds, run) { this.timer = {left: seconds, run}; }
  watchBoss(g) {
    if (!g.commander) return;
    if (g.phase === 'intro') {
      const t = COMMANDER_INTRO - g.introLeft, i = BOSS_TALK.findLastIndex(x => x.at <= t);
      if (i !== this.talkAt && i >= 0) { this.talkAt = i; const say = BOSS_TALK[i]; this.h.bossCard('KẺ PHÁ THÀNH', 'THÂN CHỈ HUY MU2026', say.text, say.who); }
      return;
    }
    const s = g.jammerState;
    this.city.setState('gay-nhieu', g.commander.bossPhase === 3 || g.commander.state === 'dead' ? 'down' : s === 'overload' ? 'overload' : 'on');
    if (g.phase === 'shield' && !this.panel.open && !this.h.titleVisible) {
      this.shieldAt ??= performance.now();
      if (performance.now() - this.shieldAt >= SHIELD_PAUSE * 1000) this.askShield();
    } else if (g.phase !== 'shield') this.shieldAt = null;
  }
  askShield() {
    this.shieldAt = null;
    this.ask(SHIELD, id => {
      this.h.game.chooseLink(id);
      this.h.pauseButton(true);
    });
  }
  settle() {                                   // xong một trận trên phố: đi tiếp
    const h = this.h;
    h.arena.end(); h.game.hp = this.run.hp;
    this.city.freeRoam = true;
    h.setExploring(true); h.clearCombat(); h.pauseButton(false);
    this.save();
  }
  wonPatrol(res) { this.yard.setPatrol(res.id, 'beaten'); this.settle(); }
  wonFence(res) {
    this.city.clearEncounter(res.enc.id);
    this.settle();
    this.h.game.message = `${res.enc.clear} · ${starText(res.stars)} · hồi +${res.heal} máu${res.starCores ? ` · +${res.starCores} lõi` : ''}`;
    if (this.run.hand) this.h.openCards();
  }
  wonWave(res) {
    const h = this.h, r = this.run;
    h.pauseButton(false);
    if (res.boss) {
      h.game.message = 'AN: Mặt đất rung lên… có thứ gì rất nặng đang tới trên đường ray phía bắc!';
      this.after(TRUCK_PAUSE, () => { r.enter(h.game); h.pauseButton(false); });
      return;
    }
    if (res.beat === 'confession') this.beats.push(CONFESSION);
    if (r.state !== 'won') { this.save(); this.after(0.9, () => this.next()); return; }
    // Xe pháo nổ: ghi ngay sang Màn 3 để thoát giữa chừng không mất, rồi mới hiện bảng tổng kết.
    this.save();
    const c3 = this.c3 = toStage3(this.c, {kit: r.kit(), circuit: r.circuit, stats: this.c.stats});
    this.store.set(c3);
    this.feat('phao-doi');
    this.after(WIN_PAUSE + 0.8, () => this.done2(res));
  }
  done2(res) {
    const r = this.run, s = r.stars;
    this.ask({eyebrow: 'MÀN 2 · HOÀN THÀNH', title: 'Trạm năng lượng đã khởi động!', art: './assets/manchester-power-station.webp',
      lines: [{who: 'AN', text: '“Trạm năng lượng đã khởi động! Quảng trường đang chờ.”'}],
      list: [['Sao bốn đợt', [1, 2, 3, 4].map(n => starText(s['dot-' + n] ?? 0)).join('\u2003'), true], ['Máy phát còn', `${r.generator}/${r.generatorMax}`],
        ['Lõi', `${r.cores}${res.bonusCores ? ` (+${res.bonusCores} hạ xe pháo lần đầu)` : ''}`], ['Kỹ thuật viên đã cứu', `${r.street.rescued.length}/2`],
        ['Mạch đã chọn', CIRCUIT_TEXT[r.circuit]], ['Thẻ', r.perks.length ? r.perks.map(id => cardInfo(id)?.name).join(', ') : 'chưa có', true]],
      actions: [{id: 'go', label: 'Màn tiếp theo', kbd: 'Enter'}, {id: 'title', label: 'Về màn hình chờ', kbd: 'Esc', key: 'escape'}]}, id => {
      if (id === 'title') { this.stop(); this.h.backToTitle(); } else this.load(this.c3);
    });
  }
  lost(res) {
    const r = this.run, h = this.h, g = h.game;
    h.pauseButton(false);
    const place = r.patrolFight ? 'tuan:' + r.patrolFight.id : this.stage === 2 ? `dot:${r.index}:${r.atTruck}` : `m3:${r.index}:${!!res.phase2}`;
    this.help.lost(place);
    const base = this.stage === 3 ? r.retryHp : r.patrolFight ? Math.min(r.maxHp, Math.max(50, r.entryHp)) : Math.min(r.maxHp, Math.max(50, r.entry.hp));
    const hp = this.help.hp(place, base, r.maxHp), extra = hp > base ? ` AN tiếp sức +${hp - base} máu.` : '';
    let title = 'Ronaldo đã bị hạ', text, label = 'Thử lại';
    if (r.patrolFight) text = `Đánh lại lính tuần ngay tại chỗ với ${hp} máu. Đồ đã phá và người đã cứu vẫn giữ.`;
    else if (this.stage === 2) {
      const gen = Math.max(40, r.entry.generator);
      if (res.cause === 'generator') title = 'Máy phát đã tắt';
      label = r.atTruck ? 'Thử lại từ xe pháo' : 'Thử lại đợt';
      text = r.atTruck ? `Đánh lại từ XE PHÁO ĐIỆN TỪ với ${hp} máu, máy phát ${gen}. Địch đã hạ vẫn giữ.` : `Đánh lại ${r.current.label} với ${hp} máu, máy phát ${gen}. Các đợt đã qua và mạch đã chọn vẫn giữ.`;
    } else if (!res.boss) { label = 'Thử lại trận'; text = `Đánh lại hàng rào với ${hp} máu. Lõi, thẻ và vật phẩm về như lúc vào trận.`; }
    else if (res.phase2) { label = 'Thử lại từ pha 2'; text = `KẺ PHÁ THÀNH còn một nửa máu, Ronaldo ${hp} máu. Bảng chọn lá chắn hiện lại, chọn lại được.`; }
    else { label = 'Thử lại từ KẺ PHÁ THÀNH'; text = `Đánh lại từ đầu trùm với ${hp} máu.`; }
    this.ask({eyebrow: 'PHÒNG TUYẾN BỊ PHÁ VỠ', title, lines: [text + extra + ' Vật phẩm đã dùng được hoàn lại.'], radio: false, holdFor: 0.6,
      actions: [{id: 'go', label, kbd: 'R', key: 'r'}]}, () => {
      r.retry(g);
      g.hp = this.help.hp(place, g.hp, g.maxHp);
      if (this.stage === 3 || r.patrolFight) this.fight({retry: true});
      else { h.scene.reset(); h.clearAll(); h.pauseButton(g.phase === 'playing'); }
    });
  }

  // ---- Kết Màn 3 ----
  wonBoss() {
    const r = this.run, h = this.h, c = this.c;
    h.pauseButton(false);
    c.link = r.link ?? 'independent';
    this.kind = endingOf(c);
    this.count = evacuated(c);
    c.done = true;
    this.save();
    this.store.addEnding(this.kind);
    this.feat('ha-ke-pha-thanh'); this.feat('ket-' + this.kind);
    if (this.store.endings.length === 3) this.feat('du-ba-ket');
    this.ending.preload(this.kind, c, this.count);
    this.outro = {left: OUTRO_SECONDS + WIN_PAUSE, started: false};
  }
  tickOutro(dt) {
    const o = this.outro, h = this.h, scene = h.scene, city = this.city;
    o.left -= dt;
    if (!o.started && o.left <= OUTRO_SECONDS) {
      o.started = true;
      h.arena.playerMoving = false;
      scene.view.outro = {at: scene.age, kind: this.kind};
      city.setState('gay-nhieu', 'down');
      if (this.kind !== 'C') city.setState('thi-chinh', 'off');
      if (this.kind === 'A') city.setState('bang', 'on');
      h.game.message = this.kind === 'A' ? 'AN: “Đội kỹ sư, tới bảng điều khiển!”' : this.kind === 'B' ? 'AN: “Cửa hầm còn mở. Đưa đoàn cuối ra.”' : 'AN: “Ronaldo? … Ronaldo, trả lời đi.”';
      o.from = {...city.player};
    }
    if (o.started) {
      const t = OUTRO_SECONDS - o.left;
      if (this.kind === 'C') {
        if (t < 0.9) city.player.y = o.from.y - 0.5 * t / 0.9;
        if (t > 1.1 && !o.red) { o.red = true; h.bigText('LỆNH ĐIỀU KHIỂN BỊ TỪ CHỐI', '#ff4a3d'); h.beep('armorBroken'); }
        if (t > 3 && !o.taken) { o.taken = true; h.bigText('Trạm chỉ huy dự phòng đã tiếp quản', '#ff7a5a'); }
      }
      if (o.left <= 0) {
        this.outro = null;
        h.screen = 'cp'; h.clearAll();
        this.ending.play(this.kind, this.c, this.count, () => this.result());
      }
    }
  }
  result() {
    const c = this.c, r = this.run, p = this.h.progress, s2 = this.store.stars(2);
    this.h.screen = 'cp'; this.h.clearAll();
    this.ending.result({kind: this.kind, gate: c.gate, circuit: c.circuit, link: c.link, perfects: c.stats.perfects, time: c.stats.time,
      stars: {s1: this.h.stage1Ids.map(id => p.starsOf(id)), s2: [1, 2, 3, 4].map(n => s2['dot-' + n] ?? 0), s3: ['hang-rao', 'ke-pha-thanh'].map(k => r.stars[k] ?? 0)},
      rescued: [c.stats.rescued1, c.stats.rescued2, c.stats.rescued3], cores: r.cores, endings: this.store.endings}, id => {
      this.h.screen = 'game';
      if (id === 'replay3') { this.start({stage: 3, replay: true}); return; }
      this.stop();
      if (id === 'new') this.h.newCampaign(); else this.h.backToTitle();
    });
  }

  // ---- Trạm, kho đồ ----
  shop() {
    if (this.stage === 2) return [...SHOP, FUSE].map(id => ({kind: 'buy', id}));
    return [...SHOP.map(id => ({kind: 'buy', id})), ...(this.run.street.bag.some(s => s.id === FUSE) ? [{kind: 'sell', id: FUSE, price: FUSE_BUYBACK}] : [])];
  }
  dimCard(id) { return this.active && this.stage === 3 && CARD_DEAD_IN_3.has(id); }
  dimItem(id) { return this.active && !this.run.itemUsable(id); }
  rescuedAll() { this.feat(this.stage === 2 ? 'khong-bo-ai-2' : 'khong-bo-ai-3'); return this.stage === 2 ? 'AN: “Cả hai người đều an toàn.” Họ để lại một cầu chì dự phòng.' : 'AN: “Không bỏ ai lại.”'; }

  // ---- Sự kiện trận ----
  event(e) {
    const h = this.h;
    switch (e.type) {
      case 'bigHint': h.bigText(e.text, e.color === 'red' ? '#ff5a3a' : '#c9a6ff'); break;
      case 'overload': h.bigText('THIẾT BỊ QUÁ TẢI — CÚ NÀO CŨNG XUYÊN GIÁP', '#d9c2ff'); break;
      case 'coreOpen': if (e.hot) h.bigText('LÕI QUÁ TẢI ×1,5', '#ffd98a'); break;
      case 'bossPhase': if (e.phase === 3) h.bigText('LÕI NỨT — COI CHỪNG CHUỖI BA NHÁT', '#ff6a3a'); break;
      case 'commanderIntro': this.talkAt = -1; break;
      default: if (this.stage === 2) h.stage2Event(e);
    }
  }
}
