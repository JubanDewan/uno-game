// Card+ Poker (Capsa Banting) — 100% Local Offline Hybrid Audio Manager
// Zero external URLs / zero CDN. Loads local WAVs from ./assets_sfx_capsa/ into
// Web Audio API AudioBuffer for near zero-latency polyphonic playback, with automatic
// procedural Web Audio API fallback (filtered noise, pitch-dropped sub-bass, harmonic chimes).

export const CAPSA_SOUNDS = {
  slide:          { file: 'card-slide.wav',          volume: 0.85 },
  fan:            { file: 'card-fan.wav',            volume: 0.90 },
  slamHeavy:      { file: 'card-slam-heavy.wav',     volume: 0.95 },
  slamLegendary:  { file: 'card-slam-legendary.wav', volume: 1.00 },
  chime:          { file: 'combo-chime.wav',         volume: 0.78 },
  select:         { file: 'card-select.wav',         volume: 0.65 },
  deselect:       { file: 'card-deselect.wav',       volume: 0.60 },
  deal:           { file: 'card-deal.wav',           volume: 0.75 },
  shuffle:        { file: 'card-shuffle.wav',        volume: 0.85 },
  pass:           { file: 'turn-pass.wav',           volume: 0.80 },
  turnNotify:     { file: 'turn-notify.wav',         volume: 0.75 },
  oneCardWarning: { file: 'one-card-warning.wav',    volume: 0.88 },
  tableClear:     { file: 'table-clear.wav',         volume: 0.80 },
  invalidMove:    { file: 'invalid-move.wav',        volume: 0.75 },
  roundWin:       { file: 'round-win.wav',           volume: 0.92 },
  roundLose:      { file: 'round-lose.wav',          volume: 0.82 }
};

export class LocalCapsaAudio {
  constructor(options = {}) {
    this.basePath = String(options.basePath || './assets_sfx_capsa/').replace(/\/?$/, '/');
    this.soundMap = { ...CAPSA_SOUNDS, ...(options.sounds || {}) };
    this.masterVolume = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : 0.9;
    this.isMuted = Boolean(options.muted);
    this.forceProcedural = Boolean(options.forceProcedural);

    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.buffers = new Map();
    this.htmlPool = new Map();
    this._preloading = null;
    this._timers = new Set();

    this._bindAutoUnlock();
  }

  _ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _ensureNoiseBuffer(ctx) {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.65);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  _bindAutoUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      this._ensureContext();
      this.preloadAll();
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  setVolume(vol) {
    this.masterVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.masterVolume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isMuted ? 0 : this.masterVolume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  sync(muted, volume) {
    if (typeof muted === 'boolean') this.setMuted(muted);
    if (typeof volume === 'number') this.setVolume(volume);
  }

  toggleMute() {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  async preloadAll() {
    if (this.forceProcedural) return;
    if (this._preloading) return this._preloading;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const keys = Object.keys(this.soundMap);
    this._preloading = Promise.all(
      keys.map(async (key) => {
        const entry = this.soundMap[key];
        if (!entry || !entry.file) return;
        const url = this.basePath + entry.file;
        try {
          const res = await fetch(url);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const arrBuf = await res.arrayBuffer();
          const audioBuf = await ctx.decodeAudioData(arrBuf);
          this.buffers.set(key, audioBuf);
        } catch {
          // Local HTML5 Audio fallback when opened directly via file://
          try {
            if (typeof Audio !== 'undefined') {
              const el = new Audio(url);
              el.preload = 'auto';
              this.htmlPool.set(key, el);
            }
          } catch {
            // Procedural Web Audio API fallback handles playback automatically
          }
        }
      })
    );
    return this._preloading;
  }

  play(key, opts = {}) {
    if (this.isMuted || this.masterVolume <= 0.001) return false;
    const entry = this.soundMap[key];
    if (!entry) return false;

    const ctx = this._ensureContext();
    const gainVal = typeof opts.volume === 'number' ? opts.volume : entry.volume;
    const rate = typeof opts.playbackRate === 'number' ? opts.playbackRate : 1.0;
    const delaySec = Math.max(0, Number(opts.delay) || 0);

    // Path 1 (Primary): Decoded local AudioBuffer (near zero-latency, polyphonic)
    if (!this.forceProcedural && ctx && this.buffers.has(key)) {
      const src = ctx.createBufferSource();
      const gainNode = ctx.createGain();
      src.buffer = this.buffers.get(key);
      src.playbackRate.value = rate;
      gainNode.gain.value = gainVal;
      src.connect(gainNode);
      gainNode.connect(this.masterGain);
      src.start(ctx.currentTime + delaySec);
      return 'buffer';
    }

    // Path 2 / 3: Local HTML5 Audio clone -> Procedural Web Audio API offline synth
    const fireFallback = () => {
      if (this.isMuted || this.masterVolume <= 0.001) return;
      if (!this.forceProcedural && this.htmlPool.has(key)) {
        const baseEl = this.htmlPool.get(key);
        const clone = baseEl.cloneNode(true);
        clone.volume = Math.max(0, Math.min(1, gainVal * this.masterVolume));
        clone.playbackRate = rate;
        clone.play().catch(() => this._playProceduralFallback(key, gainVal, 0));
      } else {
        this._playProceduralFallback(key, gainVal, 0);
      }
    };

    if (!this.forceProcedural && this.htmlPool.has(key)) {
      if (delaySec > 0) {
        const tid = setTimeout(() => { this._timers.delete(tid); fireFallback(); }, delaySec * 1000);
        this._timers.add(tid);
      } else {
        fireFallback();
      }
      return 'html';
    }

    // Direct sample-accurate procedural scheduling on AudioContext timeline
    if (ctx) {
      this._playProceduralFallback(key, gainVal, delaySec);
      return 'procedural';
    }
    return false;
  }

  /**
   * Play tier-matched slam & optional metallic chime precisely synced to card impact.
   * @param {'normal'|'fan'|'heavy'|'legendary'} tier
   * @param {{ withBannerChime?: boolean, impactDelayMs?: number }} opts
   */
  playForTier(tier, opts = {}) {
    const withBannerChime = typeof opts === 'boolean' ? opts : Boolean(opts.withBannerChime);
    const delaySec = typeof opts === 'object' && opts.impactDelayMs ? Math.max(0, opts.impactDelayMs / 1000) : 0;

    if (tier === 'legendary') {
      this.play('slamLegendary', { delay: delaySec });
      if (withBannerChime) this.play('chime', { delay: delaySec + 0.075, volume: 0.74 });
    } else if (tier === 'heavy') {
      this.play('slamHeavy', { delay: delaySec });
      if (withBannerChime) this.play('chime', { delay: delaySec + 0.06, volume: 0.76 });
    } else if (tier === 'fan') {
      this.play('fan', { delay: delaySec });
      if (withBannerChime) this.play('chime', { delay: delaySec + 0.11, volume: 0.66 });
    } else {
      const subtleRate = 0.96 + Math.random() * 0.08;
      this.play('slide', { playbackRate: subtleRate, delay: delaySec });
    }
  }

  /**
   * 100% offline procedural Web Audio API fallback synthesizer:
   * - Filtered noise for card paper friction, fan riffle, pass tap & sweep
   * - Pitch-dropped sine oscillator for weighty table bass impact
   * - Triangle/sine harmonic chimes for combo banners & victory fanfare
   */
  _playProceduralFallback(key, gainVal = 0.85, delaySec = 0) {
    const ctx = this._ensureContext();
    if (!ctx || !this.masterGain) return;
    const t0 = ctx.currentTime + Math.max(0, delaySec);
    const gScale = Math.max(0.05, Math.min(1.2, gainVal));

    const playNoiseBurst = ({ start = t0, dur = 0.12, freq = 1800, q = 1.4, type = 'bandpass', peak = 0.28 }) => {
      const src = ctx.createBufferSource();
      src.buffer = this._ensureNoiseBuffer(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = type;
      flt.frequency.setValueAtTime(freq, start);
      flt.Q.setValueAtTime(q, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak * gScale, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      src.start(start);
      src.stop(start + dur + 0.02);
    };

    const playBassDrop = ({ start = t0, fStart = 160, fEnd = 38, dur = 0.26, peak = 0.52 }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, fEnd), start + dur * 0.82);
      g.gain.setValueAtTime(peak * gScale, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    const playTone = ({ start = t0, freq = 880, endFreq = null, type = 'triangle', dur = 0.3, peak = 0.22 }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(peak * gScale, start + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };

    if (key === 'slamLegendary') {
      playBassDrop({ fStart: 175, fEnd: 32, dur: 0.42, peak: 0.62 });
      playNoiseBurst({ dur: 0.16, freq: 1200, q: 0.9, peak: 0.42 });
      [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        playTone({ start: t0 + 0.04 + i * 0.045, freq: f, type: i % 2 ? 'sine' : 'triangle', dur: 0.48, peak: 0.18 });
      });
    } else if (key === 'slamHeavy') {
      playBassDrop({ fStart: 158, fEnd: 38, dur: 0.28, peak: 0.54 });
      playNoiseBurst({ dur: 0.11, freq: 1450, q: 1.1, peak: 0.36 });
      playTone({ start: t0 + 0.02, freq: 659.25, type: 'triangle', dur: 0.22, peak: 0.12 });
    } else if (key === 'fan') {
      for (let i = 0; i < 4; i++) {
        playNoiseBurst({ start: t0 + i * 0.036, dur: 0.075, freq: 1900 + i * 320, q: 1.6, peak: 0.22 });
      }
      playBassDrop({ start: t0 + 0.12, fStart: 190, fEnd: 74, dur: 0.13, peak: 0.2 });
    } else if (key === 'chime') {
      [987.77, 1244.51, 1479.98].forEach((f, i) => {
        playTone({ start: t0 + i * 0.05, freq: f, type: i === 2 ? 'sine' : 'triangle', dur: 0.42, peak: 0.18 });
      });
    } else if (key === 'roundWin') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone({ start: t0 + i * 0.085, freq: f, type: 'triangle', dur: 0.52, peak: 0.22 });
      });
    } else if (key === 'roundLose') {
      playTone({ start: t0, freq: 392, endFreq: 261.63, type: 'triangle', dur: 0.46, peak: 0.2 });
    } else if (key === 'oneCardWarning') {
      playTone({ start: t0, freq: 880, type: 'triangle', dur: 0.16, peak: 0.24 });
      playTone({ start: t0 + 0.14, freq: 1174.66, type: 'triangle', dur: 0.24, peak: 0.26 });
    } else if (key === 'turnNotify') {
      playTone({ start: t0, freq: 740, type: 'sine', dur: 0.18, peak: 0.16 });
      playTone({ start: t0 + 0.08, freq: 987.77, type: 'sine', dur: 0.22, peak: 0.14 });
    } else if (key === 'invalidMove') {
      playTone({ start: t0, freq: 220, endFreq: 145, type: 'sawtooth', dur: 0.18, peak: 0.14 });
    } else if (key === 'tableClear') {
      playNoiseBurst({ dur: 0.22, freq: 950, q: 0.8, peak: 0.28 });
    } else if (key === 'shuffle') {
      for (let i = 0; i < 6; i++) {
        playNoiseBurst({ start: t0 + i * 0.045, dur: 0.055, freq: 1700 + (i % 3) * 400, q: 1.5, peak: 0.18 });
      }
    } else if (key === 'pass') {
      playBassDrop({ fStart: 195, fEnd: 82, dur: 0.085, peak: 0.24 });
      playBassDrop({ start: t0 + 0.085, fStart: 175, fEnd: 74, dur: 0.09, peak: 0.18 });
    } else if (key === 'select' || key === 'deselect' || key === 'deal') {
      playNoiseBurst({ dur: 0.055, freq: key === 'deselect' ? 1400 : 2500, q: 2.0, peak: 0.18 });
    } else {
      // 'slide' default: crisp card swipe + soft felt tap
      playNoiseBurst({ dur: 0.09, freq: 2100, q: 1.4, peak: 0.24 });
      playBassDrop({ start: t0 + 0.025, fStart: 230, fEnd: 82, dur: 0.095, peak: 0.22 });
    }
  }

  getStats() {
    return {
      basePath: this.basePath,
      loadedBuffers: this.buffers.size,
      htmlFallbacks: this.htmlPool.size,
      totalSounds: Object.keys(this.soundMap).length,
      muted: this.isMuted,
      volume: this.masterVolume,
      ctxState: this.ctx ? this.ctx.state : 'uninitialized'
    };
  }
}

export const capsaAudio = new LocalCapsaAudio({ basePath: './assets_sfx_capsa/' });

if (typeof window !== 'undefined') {
  window.LocalCapsaAudio = LocalCapsaAudio;
}
