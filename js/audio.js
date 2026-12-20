// Sound: recorded narration, words and single sounds, plus forest ambience and effects made in code.
import { LINES } from './data.js';
import { clamp, rand } from './util.js';

export class Sound {
  constructor() { this.ctx = null; this.raw = new Map(); this.buf = new Map(); this.voice = null; this.muted = false; this.beat = 0; this.beatT = 0; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const bus = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.master = bus(this.muted ? 0 : 1, ctx.destination);
    this.vBus = bus(1.25, this.master); this.sBus = bus(0.75, this.master); this.aBus = bus(1, this.master);
    const nb = this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (b, filter) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = bus(0, this.aBus); if (filter) { s.connect(filter); filter.connect(g); } else s.connect(g); s.start(); return g; };
    this.birds = bus(0, this.aBus);
    fetch('audio/forest-ambience.mp3').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => {
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = b.duration - 0.06; s.connect(this.birds); s.start();
    }).catch(() => {});
    this.crickets = loop(this.makeCrickets()); this.fire = loop(this.makeCrackle());
    const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 320; wf.Q.value = 0.9; this.wind = loop(nb, wf);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 170; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    // low drone for scary parts
    this.drone = bus(0, this.aBus);
    for (const [f, t] of [[49, 'sawtooth'], [51.9, 'sawtooth'], [73.5, 'sine']]) { const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(); o.type = t; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 190; o.connect(lp); lp.connect(this.drone); o.start(); }
  }
  makeCrickets() {
    const sr = 22050, len = sr * 4, b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    for (const [f, per, off] of [[4300, 0.8, 0], [4750, 1, 0.3], [3900, 2, 1.1]]) for (let t0 = off; t0 < 4; t0 += per) for (let k = 0; k < 3; k++) {
      const st = Math.floor((t0 + k * 0.035) * sr), n = Math.floor(0.022 * sr);
      for (let i = 0; i < n && st + i < len; i++) d[st + i] += Math.sin(2 * Math.PI * f * i / sr) * Math.sin(Math.PI * i / n) * 0.12;
    }
    return b;
  }
  makeCrackle() {
    const sr = 22050, len = sr * 3, b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0); let br = 0;
    for (let i = 0; i < len; i++) { br = br * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = br * 0.9; }
    for (let k = 0; k < 70; k++) { const st = Math.floor(Math.random() * (len - 400)), n = 40 + Math.floor(Math.random() * 260), a = 0.15 + Math.random() * 0.5; for (let i = 0; i < n; i++) d[st + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (n * 0.25)); }
    for (let i = 0; i < 800; i++) { d[i] *= i / 800; d[len - 1 - i] *= i / 800; }
    return b;
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 1; }
  // m = { birds, night, fire, wind, scare } each 0..1
  mix(m, dt) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, duck = this.voice ? 0.45 : 1, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.5);
    set(this.birds, m.birds * 0.7 * duck); set(this.crickets, m.night * 0.1 * duck); set(this.fire, m.fire * 0.5 * duck); set(this.wind, m.wind * 0.5 * duck); set(this.drone, m.scare * 0.16 * duck);
    if (this.beat > 0 && (this.beatT -= dt) <= 0) { this.beatT = 60 / this.beat; this.tone(58, 0.12, { vol: 0.75, to: 42 }); this.tone(52, 0.12, { vol: 0.55, to: 38, delay: 0.2 }); }
  }
  // ---- recorded clips ----
  fetchRaw(id) { if (!this.raw.has(id)) this.raw.set(id, fetch(`audio/${id}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => { this.raw.delete(id); return null; })); return this.raw.get(id); }
  preload(ids) { const q = ids.filter(i => !this.raw.has(i)); const run = async () => { while (q.length) await this.fetchRaw(q.shift()); }; run(); run(); run(); }
  async get(id) {
    if (this.buf.has(id)) return this.buf.get(id);
    const raw = await this.fetchRaw(id); if (!raw || !this.ctx) return null;
    try { const b = await this.ctx.decodeAudioData(raw.slice(0)); this.buf.set(id, b); return b; } catch { return null; }
  }
  stopVoice() { if (this.voice) { try { this.voice.stop(); } catch {} this.voice = null; } }
  // starts a clip and gives back its length in seconds
  async play(id) {
    const b = await this.get(id);
    this.stopVoice();
    if (!b) return LINES[id] ? LINES[id].split(' ').length / 2.6 : 0.6;
    const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.vBus); s.onended = () => { if (this.voice === s) this.voice = null; };
    this.voice = s; s.start(); return b.duration;
  }
  // ---- made-in-code effects ----
  tone(f, dur, { type = 'sine', vol = 0.3, a = 0.005, to = null, delay = 0, pan = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    p.pan.value = pan; o.connect(g); g.connect(p); p.connect(this.sBus); o.start(t); o.stop(t + a + dur + 0.05);
  }
  noise(dur, { type = 'bandpass', f = 1000, q = 1, vol = 0.3, a = 0.005, to = null, delay = 0, pan = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
    p.pan.value = pan; s.connect(fl); fl.connect(g); g.connect(p); p.connect(this.sBus); s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
  }
  fx(name, o = {}) {
    const N = (d, q) => this.noise(d, { pan: o.pan || 0, ...q }), T = (f, d, q) => this.tone(f, d, { pan: o.pan || 0, ...q });
    switch (name) {
      case 'step': N(0.09, { type: 'lowpass', f: rand(700, 1100), vol: o.vol || 0.14 }); break;
      case 'good': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.18, { vol: 0.2, type: 'triangle', delay: i * 0.08 })); break;
      case 'bad': T(300, 0.22, { vol: 0.18, to: 210, type: 'triangle' }); T(230, 0.25, { vol: 0.16, to: 170, type: 'triangle', delay: 0.16 }); break;
      case 'big': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.35, { vol: 0.15, type: 'triangle', delay: i * 0.08 })); N(0.9, { type: 'highpass', f: 5000, vol: 0.05 }); break;
      case 'pop': T(420, 0.09, { vol: 0.25, to: 900 }); break;
      case 'tap': T(850, 0.04, { vol: 0.1 }); break;
      case 'open': N(0.2, { f: 700, to: 1600, vol: 0.25 }); T(200, 0.1, { type: 'triangle', vol: 0.25 }); break;
      case 'bang': T(900, 0.07, { type: 'square', vol: 0.1, to: 600 }); T(180, 0.1, { vol: 0.5, to: 90 }); N(0.05, { f: 2500, vol: 0.3 }); break;
      case 'cloth': N(0.5, { f: 500, to: 1800, q: 0.6, vol: 0.3, a: 0.08 }); break;
      case 'whoosh': N(0.8, { f: 300, to: 1800, q: 1, vol: 0.4, a: 0.2 }); break;
      case 'splash': N(0.5, { type: 'lowpass', f: 3000, to: 300, vol: 0.45 }); N(0.25, { type: 'highpass', f: 2500, vol: 0.1 }); break;
      case 'plop': T(700, 0.09, { vol: 0.3, to: 180 }); N(0.08, { type: 'lowpass', f: 1500, vol: 0.2 }); break;
      case 'rub': N(0.09, { f: rand(1500, 2300), q: 1.5, vol: 0.18 }); break;
      case 'whoomp': N(0.8, { type: 'lowpass', f: 250, to: 1500, vol: 0.7, a: 0.05 }); break;
      case 'bubble': for (let i = 0; i < 5; i++) T(rand(300, 800), 0.05, { vol: 0.1, delay: i * 0.1, to: 900 }); break;
      case 'eat': for (let i = 0; i < 3; i++) N(0.08, { f: 1500, q: 0.6, vol: 0.25, delay: i * 0.28 }); break;
      case 'owl': T(380, 0.38, { vol: 0.28, to: 340, a: 0.06 }); T(400, 0.18, { vol: 0.22, to: 370, a: 0.03, delay: 0.7 }); T(390, 0.6, { vol: 0.26, to: 330, a: 0.06, delay: 0.95 }); break;
      case 'frog': for (let i = 0; i < 2; i++) T(170, 0.16, { type: 'sawtooth', vol: 0.16, to: 240, delay: i * 0.26 }); break;
      case 'squeak': T(1500, 0.09, { vol: 0.12, to: 2100 }); T(1700, 0.08, { vol: 0.1, to: 2200, delay: 0.14 }); break;
      case 'bark': for (let i = 0; i < (o.n || 2); i++) { T(520, 0.1, { type: 'sawtooth', vol: (o.vol || 0.2), to: 260, delay: i * 0.26 }); N(0.08, { f: 1200, vol: (o.vol || 0.2) * 0.9, delay: i * 0.26 }); } break;
      case 'whine': T(900, 0.5, { vol: 0.09, to: 620, a: 0.08 }); T(820, 0.5, { vol: 0.08, to: 560, a: 0.08, delay: 0.6 }); break;
      case 'twig': N(0.05, { type: 'highpass', f: 2200, vol: 0.5 }); T(900, 0.05, { type: 'square', vol: 0.12, to: 250 }); N(0.25, { f: 1400, vol: 0.12, delay: 0.08 }); break;
      case 'rustle': for (let i = 0; i < 4; i++) N(0.14, { f: rand(1400, 2300), q: 0.7, vol: 0.2, delay: i * 0.13 }); break;
      case 'thud': T(62, 0.24, { vol: o.vol || 0.6, to: 38 }); N(0.12, { type: 'lowpass', f: 320, vol: (o.vol || 0.6) * 0.6 }); break;
      case 'growl': { const v = o.vol || 0.3; for (let i = 0; i < 9; i++) T(rand(62, 92), 0.16, { type: 'sawtooth', vol: v * 0.7, delay: i * 0.1, to: rand(50, 70) }); N(1, { type: 'lowpass', f: 420, vol: v * 0.7, a: 0.15 }); break; }
      case 'roar': T(170, 1.2, { type: 'sawtooth', vol: 0.3, to: 60, a: 0.08 }); T(121, 1.3, { type: 'sawtooth', vol: 0.3, to: 52, a: 0.1 }); N(1.3, { type: 'lowpass', f: 1500, to: 300, vol: 0.55, a: 0.06 }); break;
      case 'sting': for (const f of [622, 659, 932, 988]) T(f, 1.1, { type: 'sawtooth', vol: 0.07, a: 0.01, to: f * 0.94 }); T(70, 0.9, { vol: 0.6, to: 40 }); break;
      case 'sniff': for (let i = 0; i < 3; i++) N(0.18, { f: 1100, to: 1900, q: 0.8, vol: 0.28, a: 0.05, delay: i * 0.34 }); break;
      case 'breath': N(1.3, { type: 'lowpass', f: 700, vol: 0.28, a: 0.5 }); break;
      case 'zip': for (let i = 0; i < 16; i++) N(0.02, { f: 2200 + i * 70, vol: 0.2, delay: i * 0.028 }); break;
      case 'magic': for (let i = 0; i < 9; i++) T(700 * Math.pow(1.122, i * 1.5), 0.4, { vol: 0.08, delay: i * 0.06 }); break;
      case 'grind': N(1.4, { type: 'lowpass', f: 380, vol: 0.6, a: 0.2 }); break;
      case 'happy': T(150, 0.3, { type: 'triangle', vol: 0.4, to: 230, a: 0.05 }); T(190, 0.4, { type: 'triangle', vol: 0.4, to: 280, a: 0.05, delay: 0.32 }); break;
    }
  }
}
