/**
 * Card+ Online - BGMManager (Web Audio API)
 * Mendukung true gapless looping (tanpa jeda di akhir loop), smooth crossfade antar mode,
 * auto-ducking saat SFX penting / voice chat aktif, dan pause otomatis saat tab di latar belakang.
 */
export class BGMManager {
  constructor(basePath = './card_plus_bgm_assets') {
    this.basePath = basePath.replace(/\/$/, '');
    this.ctx = null;
    this.masterGain = null;
    this.envGain = null;
    this.duckGain = null;
    this.filterNode = null;
    this.buffers = new Map();
    this.meta = new Map();
    this.modeMapping = {};
    this.current = null; // { id, source, gain }
    this.volume = Number(this._stGet('cardplus_bgm_vol') ?? 0.55);
    this.muted = this._stGet('cardplus_bgm_muted') === 'true';
    this.muffleEnabled = this._stGet('cardplus_bgm_muffle') !== 'false';
    this._unlocked = false;
    this._paused = false;
    this._voiceDuck = false;
    this._uiMuffle = false;
    this._muffleFreq = 800;
    this._targetId = null;
    this._pending = null;
    this._reqSeq = 0;
    this._playbackRate = 1.0;
    this._initPromise = null;
    this._trackPromises = new Map();
  }

  _stGet(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }

  _stSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }

  _openCutoffHz() {
    const sr = (this.ctx && this.ctx.sampleRate) || 44100;
    return Math.min(20000, Math.floor(sr * 0.45));
  }

  _envTarget() {
    const voiceFactor = this._voiceDuck ? 0.35 : 1.0;
    const uiFactor = (this._uiMuffle && this.muffleEnabled) ? 0.86 : 1.0;
    return voiceFactor * uiFactor;
  }

  _applyEnvGain(ramp = 0.12) {
    if (!this.envGain || !this.ctx) return;
    this.envGain.gain.setTargetAtTime(this._envTarget(), this.ctx.currentTime, ramp);
  }

  _applyFilter(duration = 0.28) {
    if (!this.filterNode || !this.ctx) return;
    const now = this.ctx.currentTime;
    const openHz = this._openCutoffHz();
    const active = Boolean(this._uiMuffle && this.muffleEnabled);
    const targetHz = active ? Math.max(200, Math.min(openHz, this._muffleFreq)) : openHz;
    const targetQ = active ? 0.95 : 0.707;
    const dur = Math.max(0.04, Number(duration) || 0.28);
    try {
      const fp = this.filterNode.frequency;
      const curHz = Math.max(40, Math.min(openHz, fp.value || openHz));
      fp.cancelScheduledValues(now);
      fp.setValueAtTime(curHz, now);
      fp.exponentialRampToValueAtTime(targetHz, now + dur);

      const qp = this.filterNode.Q;
      const curQ = Math.max(0.1, qp.value || 0.707);
      qp.cancelScheduledValues(now);
      qp.setValueAtTime(curQ, now);
      qp.linearRampToValueAtTime(targetQ, now + dur);
    } catch (_) {
      this.filterNode.frequency.setTargetAtTime(targetHz, now, dur * 0.32);
      this.filterNode.Q.setTargetAtTime(targetQ, now, dur * 0.32);
    }
    this._applyEnvGain(0.12);
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.duckGain = this.ctx.createGain();
      this.duckGain.gain.value = 1.0;

      const openHz = this._openCutoffHz();
      const muffledNow = Boolean(this._uiMuffle && this.muffleEnabled);
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = muffledNow ? Math.max(200, Math.min(openHz, this._muffleFreq)) : openHz;
      this.filterNode.Q.value = muffledNow ? 0.95 : 0.707;

      this.envGain = this.ctx.createGain();
      this.envGain.gain.value = this._envTarget();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = (this.muted || this._paused) ? 0 : this.volume;

      this.duckGain.connect(this.filterNode);
      this.filterNode.connect(this.envGain);
      this.envGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this._unlocked && !this._paused && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _applyMasterGain(ramp = 0.06) {
    if (!this.masterGain || !this.ctx) return;
    const target = (this.muted || this._paused) ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, ramp);
  }

  /** Muat manifest.json dan daftar metadata (audio dimuat on-demand atau preloadAll) */
  async init({ preloadAll = false } = {}) {
    if (!this._initPromise) {
      this._initPromise = (async () => {
        const res = await fetch(`${this.basePath}/manifest.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status} manifest.json`);
        const manifest = await res.json();
        this.modeMapping = manifest.mode_mapping || {};
        (manifest.tracks || []).forEach((t) => this.meta.set(t.id, t));
        return manifest.tracks.length;
      })().catch((err) => {
        this._initPromise = null;
        throw err;
      });
    }
    const count = await this._initPromise;

    if (preloadAll) {
      this._ensureContext();
      await Promise.allSettled([...this.meta.keys()].map((id) => this.loadTrack(id)));
    }
    return count;
  }

  /** Aktifkan AudioContext saat interaksi pengguna pertama dan mulai lagu tertunda */
  unlock() {
    this._unlocked = true;
    const ctx = this._ensureContext();
    if (ctx && !this._paused && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
      ctx.resume().catch(() => {});
    }
    if (this._pending && !this.muted && !this._paused) {
      const p = this._pending;
      this._pending = null;
      this.crossfadeTo(p.id, p.fadeSeconds, p.opts).catch(() => {});
    }
  }

  async loadTrack(id) {
    if (!this.meta.size) await this.init();
    if (this.buffers.has(id)) return this.buffers.get(id);
    if (this._trackPromises.has(id)) return this._trackPromises.get(id);

    const info = this.meta.get(id);
    if (!info) throw new Error(`BGM track tidak ditemukan: ${id}`);

    const job = (async () => {
      const ctx = this._ensureContext();
      if (!ctx) return null;
      const res = await fetch(`${this.basePath}/${info.file}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} ${info.file}`);
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr.slice(0));
      this.buffers.set(id, decoded);
      return decoded;
    })().finally(() => {
      this._trackPromises.delete(id);
    });

    this._trackPromises.set(id, job);
    return job;
  }

  /** Putar atau transisi halus (crossfade) ke loop BGM baru */
  async crossfadeTo(id, fadeSeconds = 1.0, opts = {}) {
    if (!id) return;
    if (!this.meta.size) await this.init();
    if (!this.meta.has(id)) return;

    this._targetId = id;

    // Jika muted, paused, atau belum ada gesture pengguna, simpan saja sebagai target tertunda
    if (this.muted || this._paused || !this._unlocked) {
      this._pending = { id, fadeSeconds, opts };
      return;
    }

    if (this.current && this.current.id === id) {
      this._pending = null;
      return;
    }

    const seq = ++this._reqSeq;
    const buffer = await this.loadTrack(id);
    if (!buffer || seq !== this._reqSeq || this._targetId !== id || this.muted || this._paused) {
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const info = this.meta.get(id);
    const trackGainVal = info?.recommended_volume ?? 0.55;
    const fade = Math.max(0.05, Number(fadeSeconds) || 0.05);

    // Fade-out track lama jika sedang berputar
    if (this.current) {
      const old = this.current;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
      old.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
      try {
        old.source.stop(now + fade + 0.06);
      } catch (_) {}
    }

    // Buat source baru dengan true gapless Web Audio looping
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = buffer.duration;
    source.playbackRate.setValueAtTime(this._playbackRate, now);

    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(trackGainVal, now + fade);

    source.connect(gainNode);
    gainNode.connect(this.duckGain);

    const startOffset = Number(opts.startOffset) || 0;
    const offset = startOffset > 0 ? (startOffset % buffer.duration) : 0;
    source.start(now, offset);

    this.current = { id, source, gain: gainNode };
    this._pending = null;
  }

  /** Helper otomatis: cocokkan BGM dengan mode permainan Card+ Online */
  async playForMode(modeKey, fadeSeconds = 1.0) {
    if (!this.meta.size) await this.init();
    const trackId = this.modeMapping[modeKey] || 'bgm_lobby_chill';
    return this.crossfadeTo(trackId, fadeSeconds);
  }

  /** Ubah tempo/kecepatan BGM secara halus untuk efek ketegangan dinamis (Climax Mode) */
  setPlaybackRate(rate = 1.0, rampSeconds = 0.65) {
    const target = Math.max(0.85, Math.min(1.18, Number(rate) || 1.0));
    this._playbackRate = target;
    if (!this.current || !this.current.source || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const pr = this.current.source.playbackRate;
      pr.cancelScheduledValues(now);
      pr.setValueAtTime(pr.value, now);
      pr.linearRampToValueAtTime(target, now + Math.max(0.05, Number(rampSeconds) || 0.5));
    } catch (_) {}
  }

  /** Turunkan volume BGM sementara (ducking) saat SFX penting seperti UNO! atau Victory berbunyi */
  duck(factor = 0.35, holdSeconds = 1.2, recoverSeconds = 0.6) {
    if (!this.ctx || !this.duckGain || this.muted || this._paused) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setValueAtTime(this.duckGain.gain.value, now);
    this.duckGain.gain.linearRampToValueAtTime(factor, now + 0.12);
    this.duckGain.gain.setValueAtTime(factor, now + 0.12 + holdSeconds);
    this.duckGain.gain.linearRampToValueAtTime(1.0, now + 0.12 + holdSeconds + recoverSeconds);
  }

  /** Redupkan BGM selama voice chat aktif agar suara pemain tetap jelas */
  setVoiceDuck(active) {
    this._voiceDuck = Boolean(active);
    this._applyEnvGain(0.12);
  }

  /** Aktifkan / nonaktifkan efek low-pass filter lembut saat panel UI (Chat, Setelan, dll.) terbuka */
  setUiMuffle(active, { freq = 800, duration = 0.28 } = {}) {
    const on = Boolean(active);
    const nextFreq = Math.max(200, Math.min(20000, Number(freq) || 800));
    const changed = on !== this._uiMuffle || (on && nextFreq !== this._muffleFreq);
    this._uiMuffle = on;
    this._muffleFreq = nextFreq;
    if (changed) this._applyFilter(duration);
  }

  /** Preferensi pengguna: apakah efek low-pass saat buka panel aktif */
  setMuffleEnabled(flag) {
    this.muffleEnabled = Boolean(flag);
    this._stSet('cardplus_bgm_muffle', String(this.muffleEnabled));
    this._applyFilter(0.24);
  }

  /** Jeda/lanjutkan BGM saat tab pindah ke latar belakang */
  setPaused(flag) {
    this._paused = Boolean(flag);
    if (!this.ctx) return;
    if (this._paused) {
      this._applyMasterGain(0.05);
      if (this.ctx.state === 'running') {
        setTimeout(() => {
          if (this._paused && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, 120);
      }
    } else {
      if (this._unlocked && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
        this.ctx.resume().catch(() => {});
      }
      this._applyMasterGain(0.08);
      if (this._unlocked && !this.muted && this._targetId && (!this.current || this.current.id !== this._targetId)) {
        this.crossfadeTo(this._targetId, 0.6).catch(() => {});
      }
    }
  }

  stop(fadeSeconds = 0.6) {
    this._reqSeq++;
    this._pending = null;
    if (!this.current || !this.ctx) return;
    const now = this.ctx.currentTime;
    const old = this.current;
    this.current = null;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
    old.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
    try {
      old.source.stop(now + fadeSeconds + 0.06);
    } catch (_) {}
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    this._stSet('cardplus_bgm_vol', String(this.volume));
    this._applyMasterGain(0.05);
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    this._stSet('cardplus_bgm_muted', String(this.muted));
    this._applyMasterGain(0.05);
    if (!this.muted && this._unlocked && !this._paused && this._targetId && (!this.current || this.current.id !== this._targetId)) {
      this.crossfadeTo(this._targetId, 0.7).catch(() => {});
    }
  }
}
