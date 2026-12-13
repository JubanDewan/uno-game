/**
 * Card+ Online — DominoAssets Manager
 * Mendukung:
 * - Zero-lag 8x4 WebP Spritesheet rendering untuk 4 tema batu domino (Classic Ivory, Gaple Indonesia, Royal Dark Neon, Warm Wood)
 * - Orientasi fleksibel 0°, 90°, 180°, 270° (vertikal untuk tangan / balak, horizontal untuk rantai papan)
 * - Pemutar Web Audio API bawaan untuk 10 SFX Domino (clack, balak, kocok, ketuk meja lewat, gaple, menang)
 */
export class DominoAssets {
  constructor(basePath = './card_plus_domino_assets') {
    this.basePath = basePath.replace(/\/$/, '');
    this.manifest = null;
    this.theme = localStorage.getItem('cardplus_domino_theme') || 'classic_ivory_color';
    this.ctx = null;
    this.sfxBuffers = new Map();
    this.sfxVolume = 0.85;
  }

  async init({ preloadSfx = true } = {}) {
    const res = await fetch(`${this.basePath}/manifest.json`);
    this.manifest = await res.json();

    // Pre-decode spritesheet tema aktif
    this._predecode(`${this.basePath}/${this.manifest.tile_themes[this.theme].spritesheet_webp}`);

    if (preloadSfx) {
      await this.preloadSfx();
    }
    return this.manifest;
  }

  _predecode(src) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (img.decode) img.decode().catch(() => {});
  }

  setTileTheme(themeKey) {
    if (!this.manifest?.tile_themes?.[themeKey]) return;
    this.theme = themeKey;
    localStorage.setItem('cardplus_domino_theme', themeKey);
    this._predecode(`${this.basePath}/${this.manifest.tile_themes[themeKey].spritesheet_webp}`);
  }

  /** Normalisasi pasangan (a, b) menjadi ID kanonis 'domino_min_max' + info apakah perlu diputar 180° */
  resolveTile(a, b) {
    if (a === null || b === null) return { id: 'domino_back', flipped: false };
    if (a <= b) return { id: `domino_${a}_${b}`, flipped: false };
    return { id: `domino_${b}_${a}`, flipped: true };
  }

  /** Kembalikan style CSS spritesheet untuk 1 batu domino (instan, zero-lag) */
  getTileSpriteStyle(a, b, { theme = null, rotationDeg = 0 } = {}) {
    const th = theme || this.theme;
    const thMeta = this.manifest.tile_themes[th];
    const { id, flipped } = this.resolveTile(a, b);
    const frame = thMeta.tiles[id] || thMeta.tiles.domino_back;
    const px = (frame.col * 100) / 7; // 8 cols -> 0..7
    const py = (frame.row * 100) / 3; // 4 rows -> 0..3
    const finalRot = (rotationDeg + (flipped ? 180 : 0)) % 360;
    return {
      backgroundImage: `url("${this.basePath}/${thMeta.spritesheet_webp}")`,
      backgroundSize: '800% 400%',
      backgroundPosition: `${px}% ${py}%`,
      backgroundRepeat: 'no-repeat',
      transform: finalRot ? `rotate(${finalRot}deg)` : ''
    };
  }

  /** URL gambar satuan (SVG atau WebP) bila dibutuhkan */
  getTileUrl(a, b, { theme = null, ext = 'webp' } = {}) {
    const th = theme || this.theme;
    const { id } = this.resolveTile(a, b);
    return `${this.basePath}/tiles/${th}/${ext}/${id}.${ext}`;
  }

  async preloadSfx() {
    if (!this.manifest?.sfx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx) this.ctx = new Ctx();
    await Promise.all(
      this.manifest.sfx.map(async (item) => {
        try {
          const r = await fetch(`${this.basePath}/${item.file}`);
          const buf = await this.ctx.decodeAudioData(await r.arrayBuffer());
          this.sfxBuffers.set(item.id, buf);
        } catch (_) {}
      })
    );
  }

  playSfx(sfxId, { jitter = 0.04 } = {}) {
    const buf = this.sfxBuffers.get(sfxId);
    if (!buf || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * jitter;
    const g = this.ctx.createGain();
    g.gain.value = this.sfxVolume;
    src.connect(g);
    g.connect(this.ctx.destination);
    src.start(0);
  }
}
