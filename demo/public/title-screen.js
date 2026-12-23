// Màn hình chờ kiểu áp phích phim: tranh Ronaldo trước cổng thành, mưa + tàn lửa chuyển động,
// menu dọc bên trái và các bảng con (chọn màn, cài đặt, thành tích).
import {FEATS} from './campaign-carry.js';
import {ENDINGS} from './campaign-text.js';
import {STAGE2_WAVES} from './stage2-run.js';
import {STAGE3_ENCOUNTERS} from './stage3-run.js';
import {showRoster} from './character-ui.js';
import {ACHIEVEMENTS, DIFFICULTIES, STAR_RULES} from './progress.js';
import {tuningNote} from './stage1-tuning.js';
import {STAGE1_ENCOUNTERS} from './stage1-run.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// Vị trí các đống lửa trong tranh (tỉ lệ theo khung ảnh 1086×1448) để đặt ánh lửa nhấp nháy và tàn lửa bay.
const FIRES = [
  {x: .31, y: .72, r: .12}, {x: .73, y: .67, r: .10}, {x: .954, y: .64, r: .14}
];
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Mắt robot trong tranh (tỉ lệ theo khung ảnh) để đặt ánh xanh nhịp thở.
const VISOR = {x: .428, y: .251};
// Mẹo chơi chạy dưới thanh nạp ở màn "Nhấn phím bất kỳ".
export const TIPS = [
  'Xòe tay trái đúng lúc địch vung đòn để đỡ hoàn hảo, rồi đấm phản kích gây gấp đôi sát thương.',
  'Đấm hai cú liền tay trong 1,6 giây là combo đổi tay: địch khựng lại một nhịp.',
  'Giữ nắm tay phải 1 giây tới khi vòng sáng đầy rồi xòe ra để tung đấm nạp lực.',
  'Phá mỗi chốt được hồi 20 máu. Thua thì đánh lại đúng chốt đó, chốt đã phá vẫn giữ.',
  'Ba ngón tay phải, gập hẳn ngón út: sóng xung kích đẩy lùi địch đang vung đòn.',
  'Chơi lần đầu? Vào Luyện cử chỉ tay để tập từng động tác với hình nộm.',
  'Mất 20 máu trở xuống và đỡ hoàn hảo đủ số địch là được 3 sao ở chốt đó.',
  'Lần đầu bật camera trình duyệt có thể hỏi quyền. Ảnh chỉ xử lý trên máy bạn.'
];

// Chỗ đang đứng trong chiến dịch, cho nút Chơi tiếp và thẻ Chọn màn.
export function campaignPlace(c) {
  if (c.stage === 2) return `Màn 2 · ${c.s2?.phase === 'defense' ? STAGE2_WAVES[c.s2.index]?.label.split(' · ')[0] ?? 'Trạm năng lượng' : 'Bãi biến áp'} · ${c.s2?.hp ?? 100} máu`;
  return `Màn 3 · ${c.s3 && c.s3.phase !== 'street' ? 'Trước quảng trường' : 'Đại lộ'} · ${c.s3?.hp ?? 100} máu`;
}

export class TitleScreen {
  constructor(progress, handlers) {
    this.progress = progress;
    this.h = handlers;
    this.root = $('title');
    this.menu = $('titleMenu');
    this.panel = $('titlePanel');
    this.art = $('titleArt');
    this.canvas = $('titleFx');
    this.ctx = this.canvas.getContext('2d');
    this.visible = true;
    this.splash = true;
    this.confirmNew = false;
    this.drops = [];
    this.embers = [];
    this.last = performance.now();
    this.status = {art: 'loading', hands: 'loading'};
    for (const f of FIRES) {
      const glow = document.createElement('i');
      glow.className = 'title-fire';
      glow.style.left = `${f.x * 100}%`; glow.style.top = `${f.y * 100}%`;
      glow.style.setProperty('--r', `${f.r * 100}%`);
      glow.style.animationDelay = `${-Math.random() * 2}s`;
      this.art.appendChild(glow);
    }
    const visor = document.createElement('i');
    visor.className = 'title-visor';
    visor.style.left = `${VISOR.x * 100}%`; visor.style.top = `${VISOR.y * 100}%`;
    this.art.appendChild(visor);
    this.root.classList.add('is-splash');
    // Màn "Nhấn phím bất kỳ": phím hay chuột đầu tiên mở menu.
    this.root.addEventListener('pointerdown', () => this.leaveSplash());
    addEventListener('keydown', e => { if (this.visible && this.splash && !e.metaKey && !e.ctrlKey) { e.preventDefault(); this.leaveSplash(); } }, true);
    this.root.addEventListener('pointermove', e => {
      if (reduceMotion()) return;
      this.root.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3));
      this.root.style.setProperty('--py', (e.clientY / innerHeight - .5).toFixed(3));
    });
    this.root.addEventListener('pointerover', e => { if (e.target.closest?.('button:not(:disabled)')) this.h.hover?.(); });
    this.root.addEventListener('click', e => { if (e.target.closest?.('button:not(:disabled)')) this.h.click?.(); }, true);
    this.tipIndex = Math.floor(Math.random() * TIPS.length);
    this.showTip();
    this.tipTimer = setInterval(() => { if (this.visible) { this.tipIndex = (this.tipIndex + 1) % TIPS.length; this.showTip(); } }, 6500);
    this.scheduleLightning();
    this.root.addEventListener('keydown', e => this.onKey(e));
    addEventListener('resize', () => this.resize());
    this.resize();
    this.setStatus('art', 'loading');
    requestAnimationFrame(t => this.tick(t));
  }

  leaveSplash() {
    if (!this.splash || this.status.art !== 'ready') return;
    this.splash = false;
    this.h.unlockAudio?.();
    this.h.click?.();
    this.root.classList.remove('is-splash');
    this.renderMenu();
    this.focusFirst();
  }
  showTip() {
    const el = $('titleTip');
    el.classList.remove('in'); void el.offsetWidth;
    el.textContent = TIPS[this.tipIndex];
    el.classList.add('in');
  }
  // Chớp giật: loé sáng hai nhịp rồi sấm tới sau, như đêm mưa ngoài cổng thành.
  scheduleLightning() {
    clearTimeout(this.lightTimer);
    this.lightTimer = setTimeout(() => { this.lightning(); this.scheduleLightning(); }, 9000 + Math.random() * 14000);
  }
  lightning() {
    if (!this.visible || document.hidden || reduceMotion()) return;
    const f = $('titleFlash');
    f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    setTimeout(() => this.h.thunder?.(), 500 + Math.random() * 900);
  }

  // ---- Hiện/ẩn ----
  show() {
    this.visible = true;
    this.root.classList.remove('hidden', 'leaving');
    document.body.classList.add('on-title');
    this.closePanel();
    this.renderMenu();
    this.focusFirst();
  }
  hide() {
    if (!this.visible) return;
    this.visible = false;
    document.body.classList.remove('on-title');
    if (reduceMotion()) { this.root.classList.add('hidden'); return; }
    this.root.classList.add('leaving');
    setTimeout(() => { if (!this.visible) this.root.classList.add('hidden'); }, 450);
  }
  focusFirst() {
    if (this.splash) return;
    requestAnimationFrame(() => {
      if(this.visible)(this.panelOpen?this.panel:this.menu).querySelector('button:not(:disabled)')?.focus();
    });
  }

  setStatus(key, value) {
    this.status[key] = value;
    const art = {loading: 'Đang nạp đồ họa…', ready: 'Đồ họa sẵn sàng', error: 'Lỗi nạp đồ họa — tải lại trang'}[this.status.art];
    const hands = {loading: 'Đang nạp nhận diện tay…', standby: 'Nhận diện tay sẵn sàng (bật khi dùng camera)', ready: 'Nhận diện tay sẵn sàng', server: 'Nhận diện tay chạy qua máy chủ', error: 'Chưa nạp được nhận diện tay'}[this.status.hands];
    const done = (this.status.art === 'ready') + (this.status.hands !== 'loading');
    $('titleStatus').innerHTML = `<i class="${this.status.art === 'ready' ? 'ok' : ''}"></i>${esc(art)}<span>·</span><i class="${['ready', 'server', 'standby'].includes(this.status.hands) ? 'ok' : ''}"></i>${esc(hands)}`;
    $('titleLoad').style.width = `${done * 50}%`;
    $('titleLoadPct').textContent = `${done * 50}%`;
    this.root.classList.toggle('is-loaded', done === 2);
    this.root.classList.toggle('can-start', this.status.art === 'ready');
    this.renderMenu();
  }

  // ---- Menu chính ----
  renderMenu() {
    const p = this.progress, save = p.data.stage1, ready = this.status.art === 'ready';
    const items = [];
    const back = this.h.canReturn?.();
    if (back) items.push({id: 'return', label: 'Quay lại trận', note: back, primary: true});
    if (save) {
      const next = STAGE1_ENCOUNTERS[save.index];
      items.push({id: 'continue', label: 'Chơi tiếp', note: `Màn 1 · ${next ? next.short : ''} · ${save.hp} máu`, primary: !back, disabled: !ready});
      items.push({id: 'new', label: this.confirmNew ? 'Bấm lần nữa để chơi lại từ đầu' : 'Chơi mới', note: this.confirmNew ? 'Tiến độ đang dở sẽ bị xoá (giữ sao, thành tích)' : '', disabled: !ready, warn: this.confirmNew});
    } else if (this.liveCampaign) {
      const c = this.liveCampaign;
      items.push({id: 'continue', label: 'Chơi tiếp', note: campaignPlace(c), primary: !back, disabled: !ready});
      items.push({id: 'new', label: this.confirmNew ? 'Bấm lần nữa để chơi lại từ Màn 1' : 'Chiến dịch mới', note: this.confirmNew ? 'Lõi, thẻ, đồ và các quyết định sẽ bị xoá (giữ sao, thành tích)' : '', disabled: !ready, warn: this.confirmNew});
    } else {
      items.push({id: 'new', label: p.data.completed.stage1 ? 'Chơi lại Màn 1' : 'Bắt đầu', note: 'Màn 1 · Cổng thành phố', primary: !back, disabled: !ready});
    }
    const unlocked = ACHIEVEMENTS.filter(a => p.has(a.id)).length + (this.h?.campaign?.feats.length ?? 0);
    items.push({id: 'stages', label: 'Chọn màn'});
    items.push({id: 'training', label: 'Luyện cử chỉ tay', note: p.has('hoc-viec') ? 'Đã hoàn thành' : 'Nên làm trước lần chơi đầu', disabled: !ready});
    items.push({id: 'settings', label: 'Cài đặt'});
    items.push({id: 'achievements', label: 'Thành tích', note: `${unlocked}/${ACHIEVEMENTS.length + FEATS.length}`});
    items.push({id: 'characters', label: 'Hồ sơ nhân vật', disabled: !ready});
    const focused = document.activeElement?.dataset?.menu;
    this.menu.innerHTML = items.map(it => `<button type="button" data-menu="${it.id}" class="plate ${it.primary ? 'is-primary' : ''} ${it.warn ? 'is-warn' : ''}" ${it.disabled ? 'disabled' : ''}><b>${esc(it.label)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ''}</button>`).join('');
    for (const b of this.menu.querySelectorAll('button')) b.onclick = () => this.choose(b.dataset.menu);
    if (focused && this.visible && !this.panelOpen) this.menu.querySelector(`[data-menu="${focused}"]`)?.focus();
  }

  // Chiến dịch đang dở ở Màn 2 hoặc Màn 3 (đã tới cảnh kết thì không còn "chơi tiếp").
  get liveCampaign() { const c = this.h?.campaign?.get(); return c && !c.done ? c : null; }

  choose(id) {
    this.h.unlockAudio?.();
    if (id !== 'new') this.confirmNew = false;
    if (id === 'return') { this.h.returnToGame(); return; }
    if (id === 'continue') { this.h.play(this.progress.hasContinue ? {resume: true} : {resume: false, campaign: {}}); return; }
    if (id === 'new') {
      if ((this.progress.hasContinue || this.liveCampaign) && !this.confirmNew) { this.confirmNew = true; this.renderMenu(); this.menu.querySelector('[data-menu="new"]')?.focus(); return; }
      this.confirmNew = false;
      this.h.play({resume: false});
      return;
    }
    if (id === 'training') { this.h.training(); return; }
    this.openPanel(id);
  }

  // ---- Bảng con ----
  openPanel(kind) {
    this.menu.inert = true;
    this.panelOpen = kind;
    this.root.classList.add('panel-open');
    this.panel.classList.remove('hidden');
    const body = {characters: () => '<div class="roster">Đang nạp hồ sơ…</div>', stages: () => this.stagesHtml(), settings: () => this.settingsHtml(), achievements: () => this.achievementsHtml()}[kind]();
    const title = {characters: 'Hồ sơ nhân vật', stages: 'Chọn màn', settings: 'Cài đặt', achievements: 'Thành tích'}[kind];
    this.panel.innerHTML = `<div class="tp-head"><button type="button" class="tp-back plate" data-back>← Quay lại</button><h2>${title}</h2></div><div class="tp-body">${body}</div>`;
    this.panel.querySelector('[data-back]').onclick = () => this.closePanel(true);
    if (kind === 'characters') showRoster(this.panel);
    if (kind === 'settings') this.bindSettings();
    if (kind === 'stages') this.bindStages();
    this.focusFirst();
  }
  closePanel(refocus = false) {
    const was = this.panelOpen;
    this.menu.inert = false;
    this.panelOpen = null;
    this.root.classList.remove('panel-open');
    this.panel.classList.add('hidden');
    this.panel.innerHTML = '';
    if (refocus && was) requestAnimationFrame(() => this.menu.querySelector(`[data-menu="${was}"]`)?.focus());
  }

  stagesHtml() {
    const p = this.progress;
    const rows = STAGE1_ENCOUNTERS.map(e => `<li><span>${esc(e.short)}</span><b class="stars s${p.starsOf(e.id)}" aria-label="${p.starsOf(e.id)} trên 3 sao">${starText(p.starsOf(e.id))}</b></li>`).join('');
    const done = p.data.completed.stage1;
    const choice = done?.choice === 'engineers' ? 'Đã đón đội kỹ sư' : done?.choice === 'civilians' ? 'Đã mở đường hầm sơ tán' : '';
    return `<div class="stage-cards">
      <article class="stage-card open"><div class="sc-thumb" data-num="I" style="background-image:url(/assets/manchester-gate-siege.webp)"></div><div class="sc-main"><h3>Cổng thành phố</h3><p>Phố Stretford, sân vận động đổ nát, trại quân MU2026. 3 chốt chặn và trận ở cổng thành, ${STAGE1_ENCOUNTERS.reduce((n,e)=>n+e.enemies,0)} địch trước báo động.</p>
        <ul class="sc-stars">${rows}</ul>
        <p class="sc-state">${done ? `Đã hoàn thành · ${esc(choice)}` : p.hasContinue ? `Đang dở · ${esc(STAGE1_ENCOUNTERS[p.data.stage1.index]?.short ?? '')}` : 'Chưa chơi'}</p>
        <div class="sc-actions">${p.hasContinue ? '<button type="button" class="plate" data-stage="continue">Chơi tiếp</button>' : ''}<button type="button" class="plate" data-stage="new">${p.hasContinue ? 'Chơi lại từ đầu' : 'Vào màn'}</button></div></div></article>
      ${this.campaignCard(2)}
      ${this.campaignCard(3)}
    </div>
    <p class="tp-note">Sao mỗi trận: ${STAR_RULES.map((r, i) => `${'★'.repeat(i + 1)} ${esc(r)}`).join(' · ')}.</p>`;
  }
  // Thẻ Màn 2 và Màn 3: mở khi đã tới màn đó trong chiến dịch (Màn 2 mở ngay khi Màn 1 đã xong).
  campaignCard(n) {
    const c = this.h.campaignRecord?.(), open = !!c && (n === 2 || c.stage === 3), here = open && c.stage === n && !c.done && !!this.h.campaign.get();
    const stars = this.h.campaign?.stars(n) ?? {}, rows = (n === 2 ? STAGE2_WAVES.map(w => [w.id, w.label.split(' · ')[1] ?? w.label]) : STAGE3_ENCOUNTERS.map(e => [e.boss ? 'ke-pha-thanh' : e.id, e.label]))
      .map(([id, name]) => `<li><span>${esc(name)}</span><b class="stars s${stars[id] ?? 0}" aria-label="${stars[id] ?? 0} trên 3 sao">${starText(stars[id] ?? 0)}</b></li>`).join('');
    const about = n === 2 ? ['II', 'Trạm năng lượng', 'Bãi biến áp rồi sân máy phát. Giữ máy phát qua bốn đợt, hạ XE PHÁO ĐIỆN TỪ và chọn mạch cấp điện.', 'power-station']
      : ['III', 'Quảng trường trung tâm', 'Đại lộ, hàng rào rồi trận cuối với KẺ PHÁ THÀNH. Ba kết cục theo ba quyết định.', 'central-square'];
    const past = n === 2 ? c?.stage === 3 : c?.done;
    const state = !open ? (n === 2 ? 'Phá xong cổng thành ở Màn 1 để mở' : 'Khởi động xong trạm năng lượng ở Màn 2 để mở') : here ? `Đang dở · ${campaignPlace(c)}` : past ? 'Đã hoàn thành' : 'Sẵn sàng';
    const ends = n === 3 && this.h.campaign ? `<p class="sc-ends">Kết cục đã mở: ${['A', 'B', 'C'].map(k => this.h.campaign.endings.includes(k) ? `${k} · ${ENDINGS[k].name}` : `${k} · ???`).join('  ·  ')}</p>` : '';
    return `<article class="stage-card ${open ? 'open' : 'locked'}"><div class="sc-thumb" data-num="${about[0]}" style="background-image:url(/assets/manchester-${about[3]}.webp)"></div><div class="sc-main"><h3>${about[1]}</h3><p>${about[2]}</p>
      ${open ? `<ul class="sc-stars">${rows}</ul>${ends}` : ''}<p class="sc-state">${esc(state)}</p>
      ${open ? `<div class="sc-actions">${here ? `<button type="button" class="plate" data-campaign="${n}">Chơi tiếp</button>` : ''}<button type="button" class="plate" data-campaign="${n}" data-replay="1"${past ? ' data-warn="1"' : ''}>${here || past ? 'Chơi lại từ đầu màn' : 'Vào màn'}</button></div>` : ''}</div></article>`;
  }
  // Chơi lại một màn đã xong sẽ xoá các lựa chọn về sau nên hỏi lại trước.
  askReplay(b, text, go) {
    const actions = b.parentElement, note = document.createElement('p');
    note.textContent = text; note.setAttribute('role', 'alert');
    const cancel = document.createElement('button'), confirm = document.createElement('button');
    for (const x of [cancel, confirm]) { x.type = 'button'; x.className = 'plate'; }
    cancel.textContent = 'Hủy'; confirm.textContent = 'Chơi lại màn này';
    cancel.onclick = () => this.openPanel('stages'); confirm.onclick = go;
    actions.before(note); actions.replaceChildren(confirm, cancel); cancel.focus();
  }
  bindStages() {
    for (const b of this.panel.querySelectorAll('[data-campaign]')) b.onclick = () => {
      this.h.unlockAudio?.();
      const stage = Number(b.dataset.campaign), replay = !!b.dataset.replay, go = () => this.h.play({resume: false, campaign: {stage, replay}});
      if (replay && this.h.campaign.get() && (b.dataset.warn || b.textContent.includes('Chơi lại')))
        this.askReplay(b, stage === 2 ? 'Về lúc vừa xong Màn 1. Mạch đã chọn và tiến độ Màn 3 sẽ bị xoá.' : 'Về lúc vừa vào Màn 3. Hai quyết định trước vẫn giữ.', go);
      else go();
    };
    for (const b of this.panel.querySelectorAll('[data-stage]')) b.onclick = () => {
      this.h.unlockAudio?.();
      if(b.dataset.stage==='new' && !this.progress.hasContinue && this.liveCampaign){
        this.askReplay(b, 'Chơi lại Màn 1 sẽ xoá chiến dịch đang dở. Sao và thành tích vẫn giữ.', () => this.h.play({resume: false}));
        return;
      }
      if(b.dataset.stage==='new' && this.progress.hasContinue){
        // Tách nút xác nhận khỏi vị trí nút chơi lại để không xóa do bấm đúp.
        const actions=b.parentElement;
        const note=document.createElement('p');
        note.textContent='Xóa ván đang dở? Sao và thành tích vẫn được giữ.';
        note.setAttribute('role','alert');
        const cancel=document.createElement('button'), confirm=document.createElement('button');
        for(const button of [cancel,confirm]){button.type='button';button.className='plate';}
        cancel.textContent='Hủy';confirm.textContent='Xác nhận xóa ván';
        cancel.onclick=()=>this.openPanel('stages');
        confirm.onclick=()=>this.h.play({resume:false});
        actions.before(note);
        actions.replaceChildren(confirm,cancel);
        cancel.focus();
        return;
      }
      this.h.play({resume: b.dataset.stage === 'continue'});
    };
  }

  settingsHtml() {
    const s = this.progress.settings;
    const pct = v => Math.round(v * 100);
    const sensLabel = v => v <= .24 ? 'Nhạy' : v >= .36 ? 'Chắc tay' : 'Vừa';
    return `<div class="settings">
      <label class="set-row"><span>Nhạc nền (mưa)<small id="setMusicVal">${pct(s.music)}%</small></span><input type="range" min="0" max="100" step="5" value="${pct(s.music)}" data-set="music"></label>
      <label class="set-row"><span>Tiếng hiệu ứng<small id="setSfxVal">${pct(s.sfx)}%</small></span><input type="range" min="0" max="100" step="5" value="${pct(s.sfx)}" data-set="sfx"></label>
      <label class="set-row"><span>Độ nhạy cú đấm<small id="setSensVal">${sensLabel(s.punchSensitivity)}</small></span><input type="range" min="20" max="40" step="2" value="${Math.round(s.punchSensitivity * 100)}" data-set="punchSensitivity"><em>Nhạy: chỉ cần nắm hờ là đấm. Chắc tay: phải nắm hẳn, ít đấm nhầm.</em></label>
      <div class="set-row"><span>Độ khó</span><div class="seg" role="radiogroup" aria-label="Độ khó">${Object.entries(DIFFICULTIES).map(([k, d]) => `<button type="button" role="radio" aria-checked="${s.difficulty === k}" data-diff="${k}">${d.label}</button>`).join('')}</div><em id="diffNote">${this.diffNote(s.difficulty)}</em></div>
      <label class="set-row toggle"><span>Hiện hình camera và xương bàn tay</span><input type="checkbox" data-set="showCamera" ${s.showCamera ? 'checked' : ''}></label>
      <label class="set-row toggle"><span>Chống trôi WASD<em>Tự ngắt hướng cũ khi máy chỉ lặp một phím. Tắt nếu muốn giữ chéo lâu và bàn phím nhận đủ lần nhả.</em></span><input type="checkbox" data-set="guardDrift" ${s.guardDrift!==false?'checked':''}></label>
      <label class="set-row toggle"><span>Thuận tay trái<em>Tay phải đi và đỡ, tay trái đấm và tung chiêu.</em></span><input type="checkbox" data-set="leftHanded" ${s.leftHanded ? 'checked' : ''}></label>
      <div class="set-row danger"><span>Xoá tiến độ, sao và thành tích<em>Giữ nguyên cài đặt.</em></span><button type="button" class="plate" data-reset>Xoá</button></div>
    </div>`;
  }
  diffNote(k) { return tuningNote(k); }
  bindSettings() {
    const sensLabel = v => v <= .24 ? 'Nhạy' : v >= .36 ? 'Chắc tay' : 'Vừa';
    for (const input of this.panel.querySelectorAll('[data-set]')) {
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', () => {
        const key = input.dataset.set;
        const value = input.type === 'checkbox' ? input.checked : Number(input.value) / 100;
        const saved = this.progress.setSetting(key, value);
        if (key === 'music') $('setMusicVal').textContent = `${Math.round(saved * 100)}%`;
        if (key === 'sfx') $('setSfxVal').textContent = `${Math.round(saved * 100)}%`;
        if (key === 'punchSensitivity') $('setSensVal').textContent = sensLabel(saved);
        this.h.settingsChanged(key);
      });
    }
    for (const b of this.panel.querySelectorAll('[data-diff]')) b.onclick = () => {
      this.progress.setSetting('difficulty', b.dataset.diff);
      for (const o of this.panel.querySelectorAll('[data-diff]')) o.setAttribute('aria-checked', String(o === b));
      $('diffNote').textContent = this.diffNote(b.dataset.diff);
      this.h.settingsChanged('difficulty');
    };
    const reset = this.panel.querySelector('[data-reset]');
    reset.onclick = () => {
      if (reset.dataset.armed) { this.progress.reset(); reset.textContent = 'Đã xoá'; reset.disabled = true; this.renderMenu(); return; }
      reset.dataset.armed = '1'; reset.textContent = 'Bấm lần nữa để xoá';
    };
  }

  achievementsHtml() {
    const p = this.progress, t = p.data.totals;
    const list = ACHIEVEMENTS.map(a => {
      const at = p.data.achievements[a.id];
      const when = at ? new Date(at).toLocaleDateString('vi-VN') : '';
      return `<li class="${at ? 'got' : ''}"><span class="ach-icon" aria-hidden="true">${a.icon}</span><div><b>${esc(a.title)}</b><p>${esc(a.text)}</p></div><small>${at ? `Mở ${when}` : 'Chưa mở'}</small></li>`;
    }).join('');
    const got = this.h.campaign?.feats ?? [];
    const feats = FEATS.map(f => `<li class="${got.includes(f.id) ? 'got' : ''}"><span class="ach-icon" aria-hidden="true">${f.stage === 2 ? '⚡' : '♜'}</span><div><b>${esc(f.name)}</b><p>${esc(f.text)}</p></div><small>${got.includes(f.id) ? `Đã mở · Màn ${f.stage}` : 'Chưa mở'}</small></li>`).join('');
    return `<p class="tp-note">Đã mở ${ACHIEVEMENTS.filter(a => p.has(a.id)).length + got.length}/${ACHIEVEMENTS.length + FEATS.length} · cộng dồn: hạ ${t.kills} địch · ${t.perfects} lần đỡ hoàn hảo · ${t.combos} combo đổi tay.</p><ul class="ach-list">${list}${feats}</ul>`;
  }

  // ---- Bàn phím: ↑/↓ chọn, Esc quay lại ----
  onKey(e) {
    if (!this.visible) return;
    if (e.key === 'Escape' && this.panelOpen) { e.preventDefault(); this.closePanel(true); return; }
    if (e.target.tagName==='SELECT') return;
    if (!['ArrowUp', 'ArrowDown'].includes(e.key) || e.target.type === 'range') return;
    const scope = this.panelOpen ? this.panel : this.menu;
    const items = [...scope.querySelectorAll('button:not(:disabled), input')];
    if (!items.length) return;
    e.preventDefault();
    const i = items.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next].focus();
  }

  // ---- Mưa + tàn lửa ----
  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(innerWidth * dpr); this.canvas.height = Math.round(innerHeight * dpr);
    this.dpr = dpr;
    const count = Math.round(innerWidth * innerHeight / 3800);
    this.drops = Array.from({length: count}, () => this.newDrop(true));
  }
  newDrop(anywhere) {
    const z = Math.random();
    return {x: Math.random() * (innerWidth + 200) - 100, y: anywhere ? Math.random() * innerHeight : -30,
      len: 10 + z * 22, speed: 520 + z * 620, alpha: .08 + z * .22, w: z > .8 ? 1.4 : 1};
  }
  tick(now) {
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    if (this.visible && !document.hidden && !reduceMotion()) this.draw(dt);
    requestAnimationFrame(t => this.tick(t));
  }
  draw(dt) {
    const c = this.ctx, d = this.dpr;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, innerWidth, innerHeight);
    // Mưa xiên theo gió.
    c.lineCap = 'round';
    for (const r of this.drops) {
      r.y += r.speed * dt; r.x -= r.speed * .18 * dt;
      if (r.y > innerHeight + 30 || r.x < -60) Object.assign(r, this.newDrop(false));
      c.strokeStyle = `rgba(190,215,235,${r.alpha})`; c.lineWidth = r.w;
      c.beginPath(); c.moveTo(r.x, r.y); c.lineTo(r.x + r.len * .18, r.y - r.len); c.stroke();
    }
    // Tàn lửa bay lên từ các đống lửa trong tranh.
    const box = this.art.getBoundingClientRect();
    if (this.embers.length < 70 && Math.random() < dt * 30) {
      const f = FIRES[Math.floor(Math.random() * FIRES.length)];
      this.embers.push({x: box.left + f.x * box.width + (Math.random() - .5) * 30, y: box.top + f.y * box.height,
        vx: (Math.random() - .7) * 30, vy: -40 - Math.random() * 70, life: 0, max: 1.4 + Math.random() * 1.8, size: .8 + Math.random() * 1.6});
    }
    c.globalCompositeOperation = 'lighter';
    this.embers = this.embers.filter(e => {
      e.life += dt; e.x += (e.vx + Math.sin(e.life * 6) * 12) * dt; e.y += e.vy * dt; e.vy *= .995;
      const a = Math.max(0, 1 - e.life / e.max);
      c.fillStyle = `rgba(255,${150 + Math.round(a * 80)},70,${a * .9})`;
      c.beginPath(); c.arc(e.x, e.y, e.size, 0, Math.PI * 2); c.fill();
      return e.life < e.max;
    });
    c.globalCompositeOperation = 'source-over';
  }
}
