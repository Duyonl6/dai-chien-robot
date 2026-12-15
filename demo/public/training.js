// Bài luyện cử chỉ tay: lần lượt từng cử chỉ, làm đúng thì qua bước. Có hình nộm để đấm thử.
// TrainingCourse không đụng DOM (test được); TrainingView vẽ hình nộm và danh sách bước.

// kind 'hold': giữ cử chỉ đủ `need` giây. kind 'count': làm đủ `need` lần.
export const TRAINING_STEPS = Object.freeze([
  {id: 'move',   kind: 'hold',  need: .6, hand: 'left',  title: 'Đi',           how: 'Chỉ ngón trỏ tay trái theo hướng muốn đi.',            key: 'Giữ W / A / S / D'},
  {id: 'guard',  kind: 'hold',  need: .6, hand: 'left',  title: 'Đỡ đòn',       how: 'Xòe tay trái.',                                        key: 'Giữ Space'},
  {id: 'crouch', kind: 'hold',  need: .6, hand: 'left',  title: 'Cúi né',       how: 'Giơ chữ V bằng tay trái.',                             key: 'Giữ C hoặc ↓'},
  {id: 'punch',  kind: 'count', need: 3,  hand: 'right', title: 'Đấm',          how: 'Nắm tay phải, mở hờ rồi nắm lại. Đấm hình nộm 3 cú.',  key: 'J / K ba lần'},
  {id: 'power',  kind: 'count', need: 1,  hand: 'right', title: 'Đấm nạp lực',  how: 'Giữ nắm tay phải tới khi vòng sáng đầy (1 giây) rồi xòe.', key: 'Giữ L 1 giây rồi thả'},
  {id: 'pulse',  kind: 'count', need: 1,  hand: 'right', title: 'Sóng xung kích', how: 'Ba ngón tay phải, gập hẳn ngón út.',                key: 'F'},
  {id: 'dash',   kind: 'count', need: 1,  hand: 'left',  title: 'Lướt',         how: 'Chỉ ngón trỏ tay trái nằm ngang sang trái hoặc phải.',  key: '← hoặc →'}
]);

// Chuyển kết quả HandInput.update (hoặc phím đang giữ) thành tín hiệu cho từng bước.
export function signalsFromHands(state) {
  return {
    move: !!state.move && !state.guard && !state.crouch,
    guard: !!state.guard, crouch: !!state.crouch,
    punch: !!state.punch, power: !!state.power, pulse: !!state.pulse, dash: !!state.dash
  };
}

export class TrainingCourse {
  constructor(steps = TRAINING_STEPS) { this.steps = steps; this.reset(); }
  reset() { this.index = 0; this.progress = 0; this.done = false; this.justCompleted = null; }
  get step() { return this.steps[this.index] ?? null; }
  // 0…1 cho bước hiện tại.
  get fraction() { const s = this.step; return s ? Math.min(1, this.progress / s.need) : 1; }

  // signals: {move, guard, crouch: bool đang giữ; punch, power, pulse, dash: bool xảy ra ở khung này}
  update(signals, dt) {
    this.justCompleted = null;
    const s = this.step;
    if (!s) return null;
    if (s.kind === 'hold') {
      // Giữ liên tục: buông ra thì tụt dần chứ không về 0 ngay (nhận diện có thể nháy một khung).
      this.progress = signals[s.id] ? this.progress + dt : Math.max(0, this.progress - dt * .5);
    } else if (signals[s.id]) {
      this.progress += 1;
    }
    if (this.progress >= s.need) {
      this.justCompleted = s;
      this.index++; this.progress = 0;
      if (this.index >= this.steps.length) this.done = true;
    }
    return this.justCompleted;
  }

  skip() { if (this.step) { this.index++; this.progress = 0; if (this.index >= this.steps.length) this.done = true; } }
}

// ---- Giao diện ----
// Tranh bãi tập: nạp khi tạo cảnh (không nạp lúc chạy test trong Node).
import {trainingFrame} from './characters.js';
const ART = {};
function loadArt() {
  if (ART.ground) return;
  for (const [k, src] of [['ground', './assets/train-ground.webp'], ['dummy', './assets/dummy.webp'], ['hero', './assets/ronaldo-sprites.webp']]) { ART[k] = new Image(); ART[k].src = src; }
}

export class TrainingView {
  constructor(root, course) {
    this.root = root; this.course = course;
    loadArt();
    this.canvas = root.querySelector('#dummy');
    this.ctx = this.canvas.getContext('2d');
    this.list = root.querySelector('#trainSteps');
    this.hint = root.querySelector('#trainHint');
    this.bar = root.querySelector('#trainBar');
    this.hits = []; this.shake = 0; this.lean = 0; this.pose = 'idle'; this.poseUntil = 0; this.time = 0;
    this.mode = 'camera';
    this.render();
  }

  setMode(mode) { this.mode = mode; this.render(); }

  // Hình nộm phản ứng + Ronaldo ra đòn tương ứng: đấm thì lao tới, xung kích đẩy hình nộm lùi.
  react(type) {
    const power = type === 'power';
    if (type === 'punch' || power) {
      this.shake = power ? 1 : .55; this.lean = power ? 1 : .5;
      this.hits.push({x: (Math.random() - .5) * .25, y: -.62 + (Math.random() - .5) * .18, life: 0, big: power});
      this.sparks(power ? 26 : 12);
    }
    if (type === 'pulse') { this.lean = 1.2; this.hits.push({ring: true, life: 0}); this.sparks(8); }
    const pose = {punch: 'attack', power: 'attack', pulse: 'attack', guard: 'guard', crouch: 'crouch', move: 'walk', dash: 'walk'}[type];
    if (pose) { this.pose = pose; this.poseKind = type; this.poseAt = this.time; this.poseUntil = this.time + (type === 'move' || type === 'guard' || type === 'crouch' ? .35 : .32); }
  }
  sparks(n) {
    this.spark ??= [];
    for (let k = 0; k < n; k++) this.spark.push({x: 0, y: -.6 + (Math.random() - .5) * .2, vx: -(.3 + Math.random() * 1.2), vy: -(Math.random() * 1.4) + .2, life: 0, max: .3 + Math.random() * .4});
  }

  render() {
    const c = this.course;
    this.list.innerHTML = c.steps.map((s, i) => {
      const state = i < c.index ? 'done' : i === c.index ? 'now' : '';
      return `<li class="${state}"><i>${i < c.index ? '✓' : i + 1}</i><span>${s.title}</span></li>`;
    }).join('');
    const s = c.step;
    if (!s) {
      this.hint.innerHTML = '<b>Xong cả 7 cử chỉ!</b><p>Bạn đã sẵn sàng điều khiển Ronaldo.</p>';
      this.bar.style.width = '100%';
      return;
    }
    const hand = s.hand === 'left' ? '<em class="hl">TAY TRÁI</em>' : '<em class="hr">TAY PHẢI</em>';
    this.hint.innerHTML = `<small>Bước ${c.index + 1}/${c.steps.length} · ${hand}</small><b>${s.title}</b><p>${this.mode === 'keyboard' ? `Phím: <kbd>${s.key}</kbd>` : s.how}</p>${s.kind === 'count' && s.need > 1 ? `<p class="cnt">${Math.min(s.need, Math.floor(c.progress))}/${s.need}</p>` : ''}`;
  }

  frame(dt) {
    this.time += dt;
    this.bar.style.width = `${Math.round(this.course.fraction * 100)}%`;
    const cv = this.canvas, r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
    const g = this.ctx, w = r.width, h = r.height;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    this.shake = Math.max(0, this.shake - dt * 3); this.lean = Math.max(0, this.lean - dt * 2.4);
    // Nền bãi tập (phủ kín khung, lệch xuống để thấy mặt sân)
    if (ART.ground.complete && ART.ground.naturalWidth) {
      const img = ART.ground, k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      g.drawImage(img, (w - iw) / 2, (h - ih) * .7, iw, ih);
    } else { g.fillStyle = '#16120d'; g.fillRect(0, 0, w, h); }
    const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, '#0a0806aa'); fade.addColorStop(.45, '#0a080622'); fade.addColorStop(1, '#0a080688');
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    const base = h * .9, size = h * .62;
    const shadow = (x, rx) => { g.save(); g.translate(x, base); g.scale(1, .28); const sg = g.createRadialGradient(0, 0, 0, 0, 0, rx); sg.addColorStop(0, 'rgba(0,0,0,.65)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); };
    // Hình nộm: rung và nghiêng quanh đế
    const dx = w * .66 + Math.sin(this.time * 60) * this.shake * 5;
    shadow(dx, size * .32);
    if (ART.dummy.complete && ART.dummy.naturalWidth) {
      const dh = size * 1.02, dw = dh * ART.dummy.naturalWidth / ART.dummy.naturalHeight;
      g.save(); g.translate(dx, base); g.rotate(this.lean * .2);
      g.drawImage(ART.dummy, -dw / 2, -dh * .99, dw, dh);
      if (this.shake > .3) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (this.shake - .3) * .6; g.drawImage(ART.dummy, -dw / 2, -dh * .99, dw, dh); }
      g.restore();
    }
    // Ronaldo: tư thế theo cử chỉ vừa làm
    const active = this.time < this.poseUntil, pose = active ? this.pose : 'idle', t = active ? (this.time - this.poseAt) / (this.poseUntil - this.poseAt) : 0;
    let rx = w * .34, ry = 0, lean = 0;
    if (pose === 'attack') { const k = Math.sin(Math.min(1, t) * Math.PI); rx += k * w * (this.poseKind === 'power' ? .1 : .065); lean = k * .08; }
    if (pose === 'walk') { rx += Math.sin(this.time * 9) * 6 + (this.poseKind === 'dash' ? Math.sin(t * Math.PI) * -w * .07 : 0); ry = -Math.abs(Math.sin(this.time * 9)) * 4; }
    if (pose === 'idle') ry = Math.sin(this.time * 2.2) * 1.5;
    shadow(rx, size * .26);
    if (this.actor || (ART.hero.complete && ART.hero.naturalWidth)) {
      const cell = {idle: 0, walk: 1, attack: 2, guard: 3, crouch: 4}[pose] ?? 0, T = 224;
      g.save(); g.translate(rx, base + ry); g.rotate(lean);
      if (this.poseKind === 'power' && active) { g.shadowColor = '#ffb35c'; g.shadowBlur = 24; }
      if (pose === 'guard' && active) { g.shadowColor = '#7bf4cc'; g.shadowBlur = 18; }
      if(this.actor)this.actor.draw(g,trainingFrame(this.actor,active?this.poseKind:null,this.poseKind==='move'?this.time%.62/.62:t,pose),0,0,size,false);
      else g.drawImage(ART.hero, cell % 3 * T, Math.floor(cell / 3) * T, T, T, -size * .5, -size * .925, size, size);
      g.restore();
    }
    // Chữ tư thế nổi trên đầu
    if (active && pose !== 'attack') {
      g.font = '800 15px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillStyle = pose === 'guard' ? '#7bf4cc' : '#ffd58f';
      g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText({guard: 'ĐỠ', crouch: 'CÚI NÉ', walk: this.poseKind === 'dash' ? 'LƯỚT' : 'ĐI'}[pose] || '', rx, base - size * .98); g.shadowBlur = 0;
    }
    // Tia đấm, tia lửa, vòng xung kích
    const hx = w * .66;
    this.hits = this.hits.filter(hit => {
      hit.life += dt;
      const a = Math.max(0, 1 - hit.life / .45);
      if (hit.ring) {
        g.strokeStyle = `rgba(145,224,211,${a})`; g.lineWidth = 4;
        g.beginPath(); g.ellipse(rx + size * .2, base - size * .5, 30 + hit.life * 420, (30 + hit.life * 420) * .6, 0, 0, Math.PI * 2); g.stroke();
      } else {
        const x = hx + hit.x * size, y = base + hit.y * size, s = (hit.big ? 44 : 26) * (1 + hit.life * 2);
        g.strokeStyle = hit.big ? `rgba(255,236,140,${a})` : `rgba(255,190,120,${a})`; g.lineWidth = hit.big ? 4 : 3;
        for (let k = 0; k < 10; k++) { const q = k / 10 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(q) * s * .4, y + Math.sin(q) * s * .4); g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); g.stroke(); }
      }
      return hit.life < .45;
    });
    g.globalCompositeOperation = 'lighter';
    this.spark = (this.spark || []).filter(p => {
      p.life += dt; p.vy += dt * 2.6; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = `rgba(255,${170 + Math.random() * 60 | 0},90,${a})`;
      g.fillRect(hx - size * .08 + p.x * size, base + p.y * size, 3, 3);
      return p.life < p.max;
    });
    g.globalCompositeOperation = 'source-over';
  }
}
