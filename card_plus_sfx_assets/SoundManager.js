/**
 * Card+ Online - SoundManager (Web Audio API)
 * Ringan, zero-latency, mendukung random pitch jitter, preload tangguh & variasi lempar kartu otomatis.
 */
export class SoundManager {
  constructor(basePath = './card_plus_sfx_assets') {
    this.basePath = basePath.replace(/\/$/, '');
    this.ctx = null;
    this.buffers = new Map();
    this.meta = new Map();
    this.groups = {};
    this.masterVolume = Number(this._stGet('cardplus_sfx_vol') ?? 0.85);
    this.muted = this._stGet('cardplus_sfx_muted') === 'true';
    this._lastGroupIdx = {};
    this._raw = new Map();
    this._manifestPromise = null;
    this._preloadPromise = null;
    this._itemPromises = new Map();
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async _loadManifest() {
    if (this._manifestPromise) return this._manifestPromise;
    this._manifestPromise = (async () => {
      const res = await fetch(`${this.basePath}/manifest.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status} manifest.json`);
      const manifest = await res.json();
      this.groups = manifest.variation_groups || {};
      for (const item of manifest.sounds || []) {
        this.meta.set(item.id, item);
      }
      return manifest;
    })().catch((err) => {
      this._manifestPromise = null;
      throw err;
    });
    return this._manifestPromise;
  }

  async _decodeRaw(id, rawBuf) {
    const ctx = this._ensureContext();
    if (!ctx) return null;
    try {
      const decoded = await ctx.decodeAudioData(rawBuf.slice(0));
      this.buffers.set(id, decoded);
      this._raw.delete(id);
      return decoded;
    } catch {
      this._raw.set(id, rawBuf);
      return null;
    }
  }

  async _loadItem(id) {
    if (this.buffers.has(id)) return this.buffers.get(id);
    if (this._raw.has(id)) return this._decodeRaw(id, this._raw.get(id));
    if (this._itemPromises.has(id)) return this._itemPromises.get(id);

    const job = (async () => {
      if (!this.meta.size) await this._loadManifest();
      const item = this.meta.get(id);
      if (!item) return null;
      const audioRes = await fetch(`${this.basePath}/${item.file}`);
      if (!audioRes.ok) throw new Error(`HTTP ${audioRes.status} ${item.file}`);
      const arrayBuf = await audioRes.arrayBuffer();
      return this._decodeRaw(id, arrayBuf);
    })().catch(() => null).finally(() => {
      this._itemPromises.delete(id);
    });

    this._itemPromises.set(id, job);
    return job;
  }

  /** Aktifkan AudioContext saat interaksi pengguna dan dekode buffer yang tertunda */
  unlock() {
    this._ensureContext();
    if (this._raw.size) {
      for (const [id, rawBuf] of [...this._raw.entries()]) {
        this._decodeRaw(id, rawBuf);
      }
    }
    if (!this._preloadPromise) {
      this.preload().catch(() => {});
    }
  }

  /** Muat manifest.json dan decode semua 34 file WAV ke memori */
  async preload() {
    if (this._preloadPromise) return this._preloadPromise;
    this._preloadPromise = (async () => {
      const manifest = await this._loadManifest();
      await Promise.allSettled(
        (manifest.sounds || []).map((item) => this._loadItem(item.id))
      );
      return this.buffers.size;
    })().catch((err) => {
      this._preloadPromise = null;
      throw err;
    });
    return this._preloadPromise;
  }

  _startBuffer(id, buffer, { volume = null, pitch = 1.0, jitter = 0.0 } = {}) {
    if (this.muted || !buffer) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const info = this.meta.get(id);
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    // Sedikit variasi pitch acak agar suara tidak terdengar kaku/robotik
    const randomOffset = jitter > 0 ? (Math.random() * 2 - 1) * jitter : 0;
    src.playbackRate.value = Math.max(0.5, pitch + randomOffset);

    const gainNode = ctx.createGain();
    const baseVol = volume ?? (info ? info.recommended_volume : 0.85);
    gainNode.gain.value = Math.max(0, Math.min(1.5, baseVol * this.masterVolume));

    src.connect(gainNode);
    gainNode.connect(ctx.destination);
    src.start(0);
  }

  /** Putar 1 sound effect berdasarkan ID */
  play(id, opts = {}) {
    if (this.muted || !id) return;
    this._ensureContext();
    const buffer = this.buffers.get(id);
    if (buffer) {
      this._startBuffer(id, buffer, opts);
      return;
    }
    // Muat & putar on-demand jika preload belum selesai
    this._loadItem(id).then((decoded) => {
      if (decoded && !this.muted) this._startBuffer(id, decoded, opts);
    });
  }

  /** Putar variasi acak tanpa mengulang variasi yang persis sama berturut-turut */
  playCardThrow() {
    const list = this.groups.card_play || ['card_play_1', 'card_play_2', 'card_play_3'];
    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === this._lastGroupIdx.card_play) {
      idx = (idx + 1) % list.length;
    }
    this._lastGroupIdx.card_play = idx;
    this.play(list[idx], { jitter: 0.045 });
  }

  /** Helper otomatis: putar SFX kartu aksi berdasarkan jenis/value kartu UNO */
  playCardAction(value, { flipToSide = 'dark' } = {}) {
    const v = String(value).toLowerCase();
    if (v === 'skip') return this.play('action_skip');
    if (v === 'skip_everyone' || v === 'wild_skip_two') return this.play('action_skip_everyone');
    if (v === 'reverse' || v === 'wild_reverse') return this.play('action_reverse');
    if (v === 'draw1' || v === 'draw2' || v === 'wild_draw2' || v === 'wild_targeted_draw2') {
      return this.play('action_draw_plus2');
    }
    if (['draw4', 'draw5', 'wild_draw4', 'wild_reverse_draw4', 'wild_draw6', 'wild_draw10', 'wild_draw_color'].includes(v)) {
      return this.play('action_draw_heavy');
    }
    if (v === 'wild') return this.play('action_wild_open');
    if (v === 'flip') return this.play(flipToSide === 'dark' ? 'action_flip_dark' : 'action_flip_light');
    if (v === 'wild_forced_swap' || v === 'swap' || v === 'pass_all') return this.play('action_swap_hands');
    if (v === 'discard_all') return this.play('action_discard_all');
    if (v === 'wild_color_roulette') return this.play('action_roulette_spin');
    return this.playCardThrow();
  }

  _stGet(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }

  _stSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }

  setVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, Number(val)));
    this._stSet('cardplus_sfx_vol', String(this.masterVolume));
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    this._stSet('cardplus_sfx_muted', String(this.muted));
  }
}
