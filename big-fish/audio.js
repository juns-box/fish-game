(function () {
  'use strict';
  /* 多层合成 BGM：主旋律 + 低音 + 和声垫 + 水泡/轻打击，按海域换调式音色节奏 */
  var REGION_MUSIC = [
    { root: 261.63, scale: [0, 2, 4, 7, 9, 12, 14, 16], tempo: 112, wave: 'triangle', density: 0.62, bassWave: 'sine', bright: 1 },
    { root: 220.00, scale: [0, 3, 5, 7, 10, 12, 15, 17], tempo: 92, wave: 'triangle', density: 0.5, bassWave: 'sine', bright: 0.8 },
    { root: 293.66, scale: [0, 2, 4, 7, 9, 12, 14, 16], tempo: 126, wave: 'triangle', density: 0.7, bassWave: 'triangle', bright: 1.1 },
    { root: 196.00, scale: [0, 3, 5, 7, 10, 12, 15, 17], tempo: 84, wave: 'sine', density: 0.46, bassWave: 'sine', bright: 0.65 },
    { root: 329.63, scale: [0, 2, 4, 7, 9, 12, 14, 16], tempo: 74, wave: 'sine', density: 0.34, bassWave: 'sine', bright: 1.2 },
    { root: 110.00, scale: [0, 3, 5, 6, 10, 12, 15, 18], tempo: 64, wave: 'sawtooth', density: 0.3, bassWave: 'sawtooth', bright: 0.35 }
  ];

  class SoundEngine {
    constructor() {
      this.ctx = null;
      try { this.muted = localStorage.getItem('fish_game_muted') === '1'; } catch (e) { this.muted = false; }
      this.lastDashAt = 0;
      this.tension = 0;
      this.region = 0;
      this.wantBgm = false;
      this.bgmTimer = null;
      this.step = 0;
      this.nextTime = 0;
      this.melodyIdx = 3;
      this.musicGain = null;
      this.master = null;
      this.noiseBuf = null;
    }

    ensureContext() {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.85;
        var lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 5200;
        this.musicGain.connect(lp); lp.connect(this.master);
        var len = this.ctx.sampleRate * 0.5;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        var d = this.noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }

    setRegion(i) {
      i = Math.max(0, Math.min(5, i | 0));
      if (i === this.region) return;
      this.region = i;
      this.melodyIdx = 3;
      if (this.ctx && this.musicGain && this.bgmTimer) {
        var t = this.ctx.currentTime;
        this.musicGain.gain.cancelScheduledValues(t);
        this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, t);
        this.musicGain.gain.linearRampToValueAtTime(0.25, t + 0.45);
        this.musicGain.gain.linearRampToValueAtTime(0.85, t + 1.25);
      }
    }

    setTension(v) { this.tension = Math.max(0, Math.min(1, v)); }

    startBgm() {
      this.wantBgm = true;
      if (this.muted || this.bgmTimer) return;
      var ctx = this.ensureContext();
      if (!ctx) return;
      this.step = 0;
      this.nextTime = ctx.currentTime + 0.08;
      var self = this;
      this.bgmTimer = setInterval(function () { self.schedule(); }, 90);
      this.schedule();
    }

    stopBgm() {
      this.wantBgm = false;
      if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    }

    noteFreq(semi) {
      var cfg = REGION_MUSIC[this.region];
      return cfg.root * Math.pow(2, semi / 12);
    }

    tone(freq, time, dur, type, vol, dest, slideTo) {
      var ctx = this.ctx;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, time + dur);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(vol, time + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g); g.connect(dest || this.musicGain);
      osc.start(time); osc.stop(time + dur + 0.05);
    }

    bubble(time, vol) {
      var f = 620 + ((this.step * 137) % 520);
      this.tone(f, time, 0.14, 'sine', vol, this.musicGain, f * 1.9);
    }

    shaker(time, vol) {
      var ctx = this.ctx;
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 6500;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
      src.connect(hp); hp.connect(g); g.connect(this.musicGain);
      src.start(time); src.stop(time + 0.07);
    }

    kick(time, vol) {
      this.tone(96, time, 0.22, 'sine', vol, this.master, 44);
    }

    schedule() {
      if (!this.ctx || this.muted) return;
      var cfg = REGION_MUSIC[this.region];
      var stepDur = 60 / cfg.tempo / 2; /* 八分音符 */
      while (this.nextTime < this.ctx.currentTime + 0.22) {
        var t = this.nextTime;
        var s = this.step;
        var inBar = s % 8;
        /* 和声垫：每小节开头 */
        if (inBar === 0) {
          this.tone(this.noteFreq(cfg.scale[0]) / 2, t, stepDur * 8, 'sine', 0.028, this.musicGain);
          this.tone(this.noteFreq(cfg.scale[2]) / 2, t, stepDur * 8, 'sine', 0.02, this.musicGain);
        }
        /* 低音：强拍根音、弱拍五度 */
        if (inBar === 0 || inBar === 4) {
          this.tone(this.noteFreq(0) / 2, t, stepDur * 3.4, cfg.bassWave, 0.085, this.musicGain);
        } else if (inBar === 6) {
          this.tone(this.noteFreq(7) / 2, t, stepDur * 1.8, cfg.bassWave, 0.055, this.musicGain);
        }
        /* 主旋律：音阶上游走，密度按海域 */
        var gate = ((s * 2654435761) >>> 8) % 100 / 100;
        if (gate < cfg.density && inBar !== 7) {
          var move = [0, 1, -1, 2, -2, 1, 0, -1][(s * 7 + this.region * 3) % 8];
          this.melodyIdx = Math.max(0, Math.min(cfg.scale.length - 1, this.melodyIdx + move));
          var semi = cfg.scale[this.melodyIdx] + 12;
          var dur = stepDur * (this.region >= 4 ? 3.2 : 1.7);
          this.tone(this.noteFreq(semi), t, dur, cfg.wave, 0.062 * cfg.bright, this.musicGain);
          if (this.region === 2 && inBar % 2 === 0) {
            this.tone(this.noteFreq(semi) * 2, t, dur * 0.7, 'sine', 0.016, this.musicGain);
          }
        }
        /* 水泡点缀 + 轻打击 */
        if (s % 5 === 3) this.bubble(t + stepDur * 0.5, 0.014);
        if (this.region !== 4 && this.region !== 5 && inBar % 2 === 1) this.shaker(t, 0.011);
        /* 紧张层：心跳低鼓 */
        if (this.tension > 0.25) {
          if (inBar === 0) this.kick(t, 0.16 * this.tension);
          if (inBar === 1) this.kick(t + stepDur * 0.45, 0.11 * this.tension);
          if (this.tension > 0.75 && inBar === 4) this.kick(t, 0.13 * this.tension);
        }
        this.step++;
        this.nextTime += stepDur;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      try { localStorage.setItem('fish_game_muted', this.muted ? '1' : '0'); } catch (e) {}
      if (this.muted) {
        if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
      } else if (this.wantBgm) {
        this.startBgm();
      }
      return this.muted;
    }

    /* ---------- 音效 ---------- */
    sfx(freq, delay, dur, type, vol, slideTo) {
      if (this.muted) return;
      var ctx = this.ensureContext();
      if (!ctx) return;
      this.tone(freq, ctx.currentTime + (delay || 0), dur, type || 'sine', vol || 0.09, this.master, slideTo);
    }
    playClick() { this.sfx(880, 0, 0.09, 'triangle', 0.06, 660); }
    playEat(combo) {
      var base = Math.min(300 + (combo || 1) * 34, 760);
      this.sfx(base, 0, 0.13, 'sine', 0.11, base * 1.7);
      this.sfx(base * 2, 0.03, 0.09, 'triangle', 0.05);
    }
    playPearl() { [1318.5, 1568, 2093].forEach((f, i) => this.sfx(f, i * 0.055, 0.22, 'sine', 0.07)); }
    playEvolve() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.sfx(f, i * 0.085, 0.42, 'triangle', 0.1)); }
    playDash() {
      var now = Date.now();
      if (now - this.lastDashAt < 260) return;
      this.lastDashAt = now;
      this.sfx(240, 0, 0.2, 'sine', 0.06, 620);
    }
    playShieldBreak() { this.sfx(1180, 0, 0.24, 'square', 0.05, 320); }
    playShock() { this.sfx(1400, 0, 0.18, 'sawtooth', 0.045, 180); }
    playGold() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.sfx(f, i * 0.07, 0.34, 'triangle', 0.09)); }
    playBoss() { [98, 98, 130.8].forEach((f, i) => this.sfx(f, i * 0.22, 0.5, 'sawtooth', 0.1, f * 0.94)); }
    playHit() { this.sfx(160, 0, 0.3, 'sine', 0.16, 60); }
    playEvent() { [587.3, 880].forEach((f, i) => this.sfx(f, i * 0.12, 0.3, 'triangle', 0.08)); }
    playGameOver() { [330, 277.18, 220, 146.83].forEach((f, i) => this.sfx(f, i * 0.13, 0.42, 'triangle', 0.1)); }
  }

  window.SoundEngine = SoundEngine;
})();
