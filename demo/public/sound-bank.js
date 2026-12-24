// Âm thanh thật (phiếu 12, 24/12/2026): tiếng hiệu ứng CC0 của Kenney + nhạc nền tự soạn (tai-lieu/hoan-thien-12/am_thanh.py).
// Bảng assets/am-thanh/am-thanh.json: sự kiện → vài biến thể file, âm lượng, cao độ. File chưa nạp xong thì play() trả false
// để app.js phát tiếng bíp cũ thay thế, nên game không bao giờ câm vì thiếu file.

export const MUSIC_FOR = Object.freeze({title: 'cho', 1: 'man1', 2: 'man2', 3: 'man3', ending: 'ket'});
export const MUSIC_GAME = 0.55;      // nhạc trong trận nhỏ hơn màn hình chờ cho khỏi lấn tiếng đánh
const FADE = 1.6;

// Chọn biến thể không lặp lại ngay biến thể vừa phát.
export function pickVariant(count, last, rnd = Math.random) {
  if (count <= 1) return 0;
  if (last < 0 || last >= count) return Math.floor(rnd() * count);
  const i = Math.floor(rnd() * (count - 1));
  return i >= last ? i + 1 : i;
}

// Nhạc MP3 có đoạn im lặng đầu do bộ mã hoá chèn: tìm mẫu đầu tiên có tiếng để vòng lặp nối liền.
export function leadingSilence(data, limit = 4096, threshold = 1e-3) {
  const n = Math.min(limit, data.length);
  for (let i = 0; i < n; i++) if (Math.abs(data[i]) > threshold) return i;
  return 0;
}

export class SoundBank {
  constructor(base = './assets/am-thanh/') {
    this.base = base; this.ctx = null; this.meta = null; this.buffers = new Map(); this.last = new Map();
    this.musicLevel = 0.5; this.scene = 'title'; this.track = null; this.wanted = null; this.loading = new Map();
  }

  async start(ctx) {
    if (this.ctx || !ctx) return;
    this.ctx = ctx;
    this.sfxOut = ctx.createGain(); this.sfxOut.connect(ctx.destination);
    this.musicOut = ctx.createGain(); this.musicOut.gain.value = 0; this.musicOut.connect(ctx.destination);
    try {
      this.meta = await fetch(this.base + 'am-thanh.json').then(r => r.json());
    } catch { this.meta = null; return; }
    if (this.wanted) this.music(this.wanted, true);
    // nạp tiếng hiệu ứng ngầm, tiếng hay dùng trước
    const first = ['hit', 'block', 'perfect', 'hurt', 'dash', 'combo', 'ui-click', 'ui-hover', 'footstep', 'kill'];
    const order = [...first, ...Object.keys(this.meta.sfx).filter(k => !first.includes(k))];
    for (const ev of order) for (const f of this.meta.sfx[ev].files) await this.load(f);
  }

  load(file) {
    if (this.buffers.has(file)) return Promise.resolve(this.buffers.get(file));
    if (this.loading.has(file)) return this.loading.get(file);
    const p = fetch(this.base + file).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b))
      .then(buf => { this.buffers.set(file, buf); return buf; }).catch(() => null);
    this.loading.set(file, p);
    return p;
  }

  // level: âm lượng tiếng hiệu ứng trong Cài đặt (0..1). Trả true nếu đã phát file thật.
  play(type, level = 1, {rate = 1, gain = 1} = {}) {
    const m = this.meta?.sfx?.[type];
    if (!this.ctx || !m || level <= 0) return false;
    const i = pickVariant(m.files.length, this.last.get(type) ?? -1);
    const buf = this.buffers.get(m.files[i]);
    if (!buf) { this.load(m.files[i]); return false; }
    this.last.set(type, i);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = buf;
    s.playbackRate.value = m.rate * rate * (0.94 + Math.random() * 0.12);
    g.gain.value = Math.min(1.4, m.volume * level * gain * 0.9);
    s.connect(g).connect(this.sfxOut);
    s.start();
    return true;
  }

  setMusicLevel(level) {
    this.musicLevel = level;
    this.applyMusicLevel();
  }
  setScene(scene) { this.scene = scene; this.applyMusicLevel(); }
  applyMusicLevel() {
    if (!this.ctx) return;
    const target = this.musicLevel * (this.scene === 'title' ? 1 : MUSIC_GAME);
    this.musicOut.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  }

  // Đổi bài nhạc nền (cho / man1 / man2 / man3 / ket), mờ chéo 1,6 giây. Cùng bài thì để nguyên.
  async music(name, force = false) {
    this.wanted = name;
    if (!this.ctx || !this.meta) return;
    if (!force && (this.track?.name === name || this.pending === name)) return;
    const info = this.meta.music[name];
    if (!info) return;
    this.pending = name;
    const buf = await this.load(info.file);
    if (this.pending === name) this.pending = null;
    if (!buf || this.wanted !== name) return;
    const now = this.ctx.currentTime;
    if (this.track) {
      const old = this.track;
      old.gain.gain.setTargetAtTime(0, now, FADE / 4);
      setTimeout(() => { try { old.src.stop(); } catch {} }, FADE * 1500);
    }
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain();
    src.buffer = buf; src.loop = true;
    const start = leadingSilence(buf.getChannelData(0)) / buf.sampleRate;
    src.loopStart = start;
    src.loopEnd = Math.min(buf.duration, start + info.seconds);
    gain.gain.value = 0; gain.gain.setTargetAtTime(1, now, FADE / 4);
    src.connect(gain).connect(this.musicOut);
    src.start(now, start);
    this.track = {name, src, gain};
    this.applyMusicLevel();
  }
}
