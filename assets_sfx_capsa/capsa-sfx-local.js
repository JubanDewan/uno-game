/**
 * LocalCapsaAudio — Manajer Audio 100% Lokal (Offline) untuk Capsa Banting
 * - Tanpa URL internet / tanpa CDN
 * - Near-zero latency dengan Web Audio API AudioBuffer (bisa diputar bertumpuk)
 * - Auto-unlock mobile autoplay (Android/iOS) pada interaksi pertama pengguna
 * - Auto-fallback prosedural Web Audio API jika dibuka langsung lewat file://
 */
(function (global) {
  'use strict';

  const DEFAULT_SOUNDS = {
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

  class LocalCapsaAudio {
    constructor(options = {}) {
      this.basePath = (options.basePath || './assets/sfx/capsa/').replace(/\/?$/, '/');
      this.soundMap = Object.assign({}, DEFAULT_SOUNDS, options.sounds || {});
      this.masterVolume = typeof options.volume === 'number' ? options.volume : 0.9;
      this.isMuted = Boolean(options.muted);
      this.ctx = null;
      this.masterGain = null;
      this.buffers = new Map();
      this.htmlPool = new Map();
      this._preloading = null;

      this._bindAutoUnlock();
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0 : this.masterVolume;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _bindAutoUnlock() {
      const unlock = () => {
        this._ensureContext();
        this.preloadAll();
        global.removeEventListener('pointerdown', unlock, true);
        global.removeEventListener('touchstart', unlock, true);
        global.removeEventListener('keydown', unlock, true);
      };
      global.addEventListener('pointerdown', unlock, true);
      global.addEventListener('touchstart', unlock, true);
      global.addEventListener('keydown', unlock, true);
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

    toggleMute() {
      this.setMuted(!this.isMuted);
      return this.isMuted;
    }

    /**
     * Memuat seluruh file WAV lokal ke memori AudioBuffer secara paralel.
     * Aman dipanggil berulang kali (hanya menjalankan fetch sekali).
     */
    async preloadAll() {
      if (this._preloading) return this._preloading;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const keys = Object.keys(this.soundMap);
      this._preloading = Promise.all(
        keys.map(async (key) => {
          const entry = this.soundMap[key];
          const url = this.basePath + entry.file;
          try {
            const res = await fetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const arrBuf = await res.arrayBuffer();
            const audioBuf = await ctx.decodeAudioData(arrBuf);
            this.buffers.set(key, audioBuf);
          } catch (_) {
            // Jika dibuka via file:// (CORS fetch diblokir), siapkan fallback HTML5 Audio lokal
            try {
              const audioEl = new Audio(url);
              audioEl.preload = 'auto';
              this.htmlPool.set(key, audioEl);
            } catch (__) {
              // Akan jatuh ke fallback prosedural Web Audio API
            }
          }
        })
      );
      return this._preloading;
    }

    /**
     * Memutar satu efek suara lokal berdasarkan nama kuncinya
     * @param {string} key - Contoh: 'slide', 'fan', 'slamHeavy', 'chime', 'pass', 'roundWin'
     * @param {object} opts - { volume?: number, playbackRate?: number, delay?: number }
     */
    play(key, opts = {}) {
      if (this.isMuted) return;
      const entry = this.soundMap[key];
      if (!entry) return;

      const ctx = this._ensureContext();
      const gainVal = (typeof opts.volume === 'number' ? opts.volume : entry.volume);
      const rate = typeof opts.playbackRate === 'number' ? opts.playbackRate : 1.0;
      const delaySec = Math.max(0, Number(opts.delay) || 0);

      // Jalur 1 (Utama): Web Audio AudioBuffer lokal (near zero-latency, polyphonic)
      if (ctx && this.buffers.has(key)) {
        const src = ctx.createBufferSource();
        const gainNode = ctx.createGain();
        src.buffer = this.buffers.get(key);
        src.playbackRate.value = rate;
        gainNode.gain.value = gainVal;
        src.connect(gainNode);
        gainNode.connect(this.masterGain);
        src.start(ctx.currentTime + delaySec);
        return;
      }

      // Jalur 2: Fallback HTML5 Audio lokal (untuk pembukaan file:// langsung)
      const fireFallback = () => {
        if (this.htmlPool.has(key)) {
          const baseEl = this.htmlPool.get(key);
          const clone = baseEl.cloneNode(true);
          clone.volume = Math.max(0, Math.min(1, gainVal * this.masterVolume));
          clone.playbackRate = rate;
          clone.play().catch(() => this._playProceduralFallback(key, gainVal));
        } else {
          this._playProceduralFallback(key, gainVal);
        }
      };

      if (delaySec > 0) {
        setTimeout(fireFallback, delaySec * 1000);
      } else {
        fireFallback();
      }
    }

    /**
     * Memutar lapisan audio otomatis berdasarkan tingkatan animasi Capsa
     * @param {'normal'|'fan'|'heavy'|'legendary'} tier
     * @param {boolean} withBannerChime - Tambahkan denting kristal jika banner kombo tampil
     */
    playForTier(tier, withBannerChime = false) {
      if (tier === 'legendary') {
        this.play('slamLegendary');
        if (withBannerChime) this.play('chime', { delay: 0.08, volume: 0.7 });
      } else if (tier === 'heavy') {
        this.play('slamHeavy');
        if (withBannerChime) this.play('chime', { delay: 0.06, volume: 0.75 });
      } else if (tier === 'fan') {
        this.play('fan');
        if (withBannerChime) this.play('chime', { delay: 0.12, volume: 0.65 });
      } else {
        // Sedikit variasi pitch halus agar adu kartu tunggal terasa alami
        const subtleRate = 0.96 + Math.random() * 0.08;
        this.play('slide', { playbackRate: subtleRate });
      }
    }

    /**
     * Fallback prosedural 100% offline jika file lokal tidak tersedia sama sekali
     */
    _playProceduralFallback(key, gainVal) {
      const ctx = this._ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();

      if (key === 'slamHeavy' || key === 'slamLegendary') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
        g.gain.setValueAtTime(0.5 * gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      } else if (key === 'chime' || key === 'roundWin' || key === 'turnNotify' || key === 'oneCardWarning') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(key === 'roundWin' ? 1174.66 : 987.77, now);
        g.gain.setValueAtTime(0.22 * gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.09);
        g.gain.setValueAtTime(0.25 * gainVal, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      }

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  // Ekspor universal (Browser Global & CommonJS/Module)
  global.LocalCapsaAudio = LocalCapsaAudio;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LocalCapsaAudio;
  }
})(typeof window !== 'undefined' ? window : globalThis);
