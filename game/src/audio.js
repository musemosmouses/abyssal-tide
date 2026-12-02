// ABYSSAL TIDE — every sound is synthesized with WebAudio. One job: bleeps,
// booms and the slow deep-sea bassline. No audio files, no network.
// Everything is a no-op until the first player gesture creates the context,
// so the deterministic screenshot sim stays silent and identical.
'use strict';

const TideAudio = {
  ctx: null,
  master: null,
  muted: false,
  _beat: 0,
  _nextNote: 0,
  _bassNotes: [55, 0, 65.41, 0, 49, 0, 58.27, 0, 55, 0, 65.41, 0, 73.42, 0, 61.74, 0],

  ensure: function () {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  },

  noise: function (dur, vol, low) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = low || 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t0);
  },

  shoot: function () { this.tone(740, 0.09, 'square', 0.10, 320); },
  pop: function () { this.tone(1180, 0.08, 'sine', 0.14, 1900); },
  gold: function () { this.tone(1568, 0.16, 'sine', 0.16, 2349); },
  boom: function () { this.noise(0.35, 0.30, 700); this.tone(120, 0.3, 'sine', 0.22, 40); },
  hurt: function () { this.tone(220, 0.3, 'sawtooth', 0.22, 55); this.noise(0.2, 0.16, 500); },
  power: function () {
    const self = this;
    [523, 659, 784, 1047].forEach(function (f, i) {
      setTimeout(function () { self.tone(f, 0.12, 'triangle', 0.14); }, i * 55);
    });
  },
  jingle: function () {
    const self = this;
    [392, 523, 659].forEach(function (f, i) {
      setTimeout(function () { self.tone(f, 0.14, 'triangle', 0.12); }, i * 80);
    });
  },
  roar: function () { this.tone(90, 0.7, 'sawtooth', 0.25, 38); this.noise(0.6, 0.18, 300); },
  over: function () {
    const self = this;
    [330, 262, 196, 131].forEach(function (f, i) {
      setTimeout(function () { self.tone(f, 0.4, 'triangle', 0.15); }, i * 220);
    });
  },
  bubble: function () { this.tone(900 + Math.random() * 500, 0.12, 'sine', 0.05, 1600); },

  // Slow bassline: one low note every half second while the game runs.
  tick: function (dt) {
    if (!this.ctx || this.muted) return;
    this._beat += dt;
    if (this._beat < 0.5) return;
    this._beat -= 0.5;
    const n = this._bassNotes[this._nextNote % this._bassNotes.length];
    this._nextNote++;
    if (n) this.tone(n, 0.45, 'triangle', 0.07);
  },

  toggleMute: function () {
    this.muted = !this.muted;
    return this.muted;
  },
};

