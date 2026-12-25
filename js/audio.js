'use strict';
// Все звуки синтезируются на лету через Web Audio — никаких файлов не нужно
const Sfx = {
  ctx: null, on: true, last: {},
  ready() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(f, dur, type = 'square', vol = 0.15, slide = 0, delay = 0) {
    const c = this.ctx; if (!c) return;
    const t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  },
  noise(dur, vol, freq = 1000, delay = 0) {
    const c = this.ctx; if (!c) return;
    const n = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + delay);
  },
  play(name) {
    if (!this.on || !this.ctx) return;
    const now = performance.now(); if (this.last[name] && now - this.last[name] < 45) return; this.last[name] = now;
    switch (name) {
      case 'jump': this.tone(300, .15, 'square', .07, 300); break;
      case 'shoot': this.noise(.08, .16, 1800); this.tone(180, .06, 'square', .07, -100); break;
      case 'sniper': this.noise(.25, .3, 1200); this.tone(120, .2, 'sawtooth', .1, -80); break;
      case 'shotgun': this.noise(.22, .3, 900); this.tone(90, .15, 'sawtooth', .1, -50); break;
      case 'laser': this.tone(1200, .1, 'sawtooth', .05, -900); break;
      case 'plasma': this.tone(500, .15, 'sine', .1, 500); break;
      case 'swing': this.noise(.09, .07, 600); break;
      case 'saw': this.noise(.1, .09, 300); break;
      case 'hit': this.noise(.08, .2, 400); this.tone(160, .08, 'square', .09, -80); break;
      case 'hurt': this.tone(220, .15, 'sawtooth', .08, -150); break;
      case 'explode': this.noise(.6, .4, 200); this.tone(60, .4, 'sine', .25, -40); break;
      case 'pickup': this.tone(660, .08, 'square', .07); this.tone(990, .12, 'square', .07, 0, .07); break;
      case 'key': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .12, 'triangle', .09, 0, i * .07)); break;
      case 'door': this.tone(120, .3, 'sawtooth', .08, 60); this.noise(.2, .08, 300); break;
      case 'click': this.tone(500, .05, 'square', .05); break;
      case 'death': this.tone(300, .4, 'sawtooth', .1, -250); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, .25, 'triangle', .1, 0, i * .11)); break;
      case 'bounce': this.tone(200, .2, 'sine', .12, 500); break;
      case 'break': this.noise(.2, .22, 700); break;
      case 'teleport': this.tone(400, .25, 'sine', .08, 800); break;
      case 'count': this.tone(440, .1, 'square', .07); break;
      case 'go': this.tone(880, .3, 'square', .09); break;
      case 'throw': this.noise(.1, .05, 900); break;
      case 'bow': this.noise(.12, .1, 2400); this.tone(700, .08, 'triangle', .05, -400); break;
      case 'thump': this.tone(100, .2, 'sine', .2, -60); this.noise(.1, .15, 500); break;
      case 'rocket': this.noise(.4, .2, 800); this.tone(150, .35, 'sawtooth', .08, 200); break;
      case 'land': this.noise(.05, .06, 300); break;
    }
  },
};
