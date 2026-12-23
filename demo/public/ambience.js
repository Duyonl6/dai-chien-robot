// Tiếng mưa đêm tạo bằng Web Audio (không cần file nhạc): nhiễu trắng lọc thành mưa rơi,
// thêm một nốt trầm rất nhỏ và tiếng sấm xa thỉnh thoảng. Màn hình chờ to hơn, trong trận nhỏ lại.
export class Ambience {
  constructor() { this.ctx = null; this.level = 0.5; this.scene = 'title'; this.thunderTimer = null; }

  start(ctx) {
    if (this.ctx || !ctx) return;
    this.ctx = ctx;
    const seconds = 3, buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buffer;
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);

    const rain = ctx.createBufferSource(); rain.buffer = buffer; rain.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const rainGain = ctx.createGain(); rainGain.gain.value = .32;
    rain.connect(hp).connect(lp).connect(rainGain).connect(this.master); rain.start();

    const low = ctx.createBufferSource(); low.buffer = buffer; low.loop = true; low.playbackRate.value = .5;
    const lowLp = ctx.createBiquadFilter(); lowLp.type = 'lowpass'; lowLp.frequency.value = 320;
    const lowGain = ctx.createGain(); lowGain.gain.value = .22;
    low.connect(lowLp).connect(lowGain).connect(this.master); low.start();

    const drone = ctx.createOscillator(); drone.type = 'sine'; drone.frequency.value = 55;
    const droneGain = ctx.createGain(); droneGain.gain.value = .035;
    drone.connect(droneGain).connect(this.master); drone.start();

    this.apply();
  }

  scheduleThunder() {
    clearTimeout(this.thunderTimer);
    this.thunderTimer = setTimeout(() => { this.thunder(); this.scheduleThunder(); }, 14000 + Math.random() * 20000);
  }

  thunder() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.target() < .01) return;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.playbackRate.value = .25;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
    const g = ctx.createGain(), t = ctx.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + .4); g.gain.exponentialRampToValueAtTime(.001, t + 4.5);
    src.connect(lp).connect(g).connect(this.master); src.start(t); src.stop(t + 4.6);
  }

  // Tiếng nút bấm: cạch kim loại ngắn. hover: tiếng tích nhỏ hơn.
  click(level = 1, hover = false) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || level <= 0) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = hover ? 3200 : 1900; bp.Q.value = hover ? 6 : 3;
    const g = ctx.createGain(); g.gain.setValueAtTime((hover ? .05 : .22) * level, t); g.gain.exponentialRampToValueAtTime(.001, t + (hover ? .04 : .09));
    src.connect(bp).connect(g).connect(ctx.destination); src.start(t, Math.random()); src.stop(t + .1);
    if (!hover) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'square'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(260, t + .06);
      og.gain.setValueAtTime(.03 * level, t); og.gain.exponentialRampToValueAtTime(.001, t + .07);
      o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + .08);
    }
  }

  // Tiếng máy ở Màn 2–3: máy phát rì rầm mạnh dần theo % khởi động, thiết bị gây nhiễu rít và chập chờn. null: tắt.
  hum(kind, level = 1) {
    if (!this.ctx) return;
    const key = kind ? `${kind}|${Math.round(level * 10)}` : '';
    if (key === this.humKey) return;
    this.humKey = key;
    const ctx = this.ctx, t = ctx.currentTime;
    if (this.humNode && this.humNode.kind !== kind) { this.humNode.gain.gain.setTargetAtTime(0, t, .25); for (const n of this.humNode.nodes) n.stop(t + 1.5); this.humNode = null; }
    if (!kind) return;
    if (!this.humNode) {
      const gain = ctx.createGain(), nodes = []; gain.gain.value = 0; gain.connect(this.master);
      const osc = (type, freq, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; g.gain.value = vol; o.connect(g).connect(gain); o.start(); nodes.push(o); return g; };
      if (kind === 'generator') { osc('sawtooth', 48, .05); osc('triangle', 96, .09); }
      else {
        osc('sine', 1240, .018); osc('triangle', 62, .07);
        const wave = osc('sine', 1310, .018), lfo = ctx.createOscillator(), depth = ctx.createGain();
        lfo.frequency.value = 5.5; depth.gain.value = .014; lfo.connect(depth).connect(wave.gain); lfo.start(); nodes.push(lfo);
      }
      this.humNode = {kind, gain, nodes};
    }
    this.humNode.gain.gain.setTargetAtTime(level, t, .5);
  }

  target() { return this.level * (this.scene === 'title' ? 1 : .35); }

  setLevel(level) { this.level = level; this.apply(); }
  setScene(scene) { this.scene = scene; this.apply(); }

  apply() {
    if (!this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.target() * .6, t, .6);
  }
}
